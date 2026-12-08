/**
 * manual_prompt.js
 * Motor determinístico de montagem das Certidões oficiais + auditoria pós-geração.
 */
(function (global) {
  'use strict';

  const VERBOS_MAP = {
    'Notificação': { pos: 'NOTIFIQUEI', neg: 'DEIXEI DE NOTIFICAR' },
    'Intimação': { pos: 'INTIMEI', neg: 'DEIXEI DE INTIMAR' },
    'Citação': { pos: 'CITEI', neg: 'DEIXEI DE CITAR' }
  };

  function buildDocument(state, oficial) {
    const utils = global.OficialUtils;
    const modelo = global.OficialModelos.getById(state.modeloId) || global.OficialModelos.getAll()[0];
    if (!modelo) {
      return { html: '', plain: '', docKind: 'CERTIDAO', alerts: ['Nenhum modelo encontrado.'] };
    }

    const natureza = state.natureza === 'PJ' ? 'PJ' : 'PF';
    const mandadoId = utils.trimTrailingDots(state.mandadoId) || '[ID_MANDADO]';
    const nome = utils.trimTrailingDots(state.nome) || '[NOME]';
    const endereco = utils.trimTrailingDots(state.endereco) || '[ENDERECO]';
    const subtipo = VERBOS_MAP[state.subtipoAto] ? state.subtipoAto : 'Notificação';
    const verbos = VERBOS_MAP[subtipo];

    const genero = utils.inferirGeneroArtigo(nome, natureza);
    const dataPontos = utils.formatDatePontos(state.dataISO);
    const horaOficial = utils.formatHoraOficial(state.horaHHMM);

    const ctx = {
      natureza,
      mandadoId,
      nome,
      endereco,
      subtipoAto: subtipo,
      verboPositivo: verbos.pos,
      verboNegativo: verbos.neg,
      dataISO: state.dataISO,
      horaHHMM: state.horaHHMM,
      dataPontos,
      horaOficial,
      artigo: genero.artigo,
      destinatario: genero.destinatario,
      executado: genero.executado,
      doExecutado: genero.doExecutado,
      aoExecutado: genero.aoExecutado,
      pronome: genero.pronome,
      dyn: state.dynamic || {},
      oficial: {
        nome: (oficial.nome || 'Raffael Reis').trim(),
        cargo: (oficial.cargo || 'Oficial de Justiça').trim(),
        matricula: (oficial.matricula || '').trim(),
        comarca: (oficial.comarca || 'Macapá/AP').trim(),
        juizo: (oficial.juizo || '').trim()
      },
      utils
    };

    const blocks = [];

    // 1) Título centralizado em negrito
    blocks.push({ type: 'title', text: `**${modelo.docTitle || 'CERTIDÃO'}**` });

    // 2) Corpo oficial vindo do módulo (remove pontos finais duplicados)
    const bodyParagraphs = modelo.buildBody(ctx) || [];
    bodyParagraphs.forEach((p) => {
      if (p && p.trim()) {
        blocks.push({ type: 'body', text: p.trim().replace(/\.{2,}/g, '.') });
      }
    });

    // 3) Observações adicionais (se informadas)
    const obs = utils.trimTrailingDots(state.observacoes);
    if (obs) {
      blocks.push({ type: 'body', text: `**Observações adicionais:** ${obs}.` });
    }

    const htmlParts = blocks.map((b) => {
      const inner = utils.markdownBoldToHtml(b.text).replace(/\n/g, '<br>');
      if (b.type === 'title') return `<p class="doc-title">${inner}</p>`;
      return `<p>${inner}</p>`;
    });

    const plainParts = blocks.map((b) => utils.stripMarkdownBold(b.text));
    const html = htmlParts.join('\n').replace(/\.{2,}/g, '.');
    const plain = plainParts.join('\n\n').replace(/\.{2,}/g, '.');

    const alerts = auditGeneratedTerm(plain, state, modelo);

    return {
      html,
      plain,
      docKind: modelo.docKind || 'CERTIDAO',
      alerts
    };
  }

  function auditGeneratedTerm(plainText, state, modelo) {
    const alerts = [];
    const text = String(plainText || '');

    const matches = text.match(/\[[A-ZÀ-Ú0-9_\s\/.\-]+\]/g);
    if (matches && matches.length > 0) {
      const unique = Array.from(new Set(matches));
      alerts.push(`Campos pendentes de preenchimento: ${unique.join(', ')}.`);
    }

    if (modelo && modelo.id === 'com_pos_empregado_pj' && state.natureza !== 'PJ') {
      alerts.push('Modalidade de Empresa (PJ) selecionada, mas a Natureza está como Pessoa Física.');
    }

    return alerts;
  }

  global.OficialPromptEngine = {
    buildDocument,
    auditGeneratedTerm
  };
})(window);
