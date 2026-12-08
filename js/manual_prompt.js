/**
 * manual_prompt.js
 * Motor determinístico de montagem da Certidão ou Auto + auditoria formal pós-geração.
 */
(function (global) {
  'use strict';

  function buildDocument(state, oficial) {
    const utils = global.OficialUtils;
    const modelo = global.OficialModelos.getById(state.modeloId) || global.OficialModelos.getAll()[0];
    if (!modelo) {
      return { html: '', plain: '', docKind: 'CERTIDAO', alerts: ['Nenhum modelo encontrado.'] };
    }

    const natureza = state.natureza === 'PJ' ? 'PJ' : 'PF';
    const nome = (state.nome || '').trim() || '[NOME DO DESTINATÁRIO]';
    const endereco = (state.endereco || '').trim() || '[ENDEREÇO DA DILIGÊNCIA]';
    const docRaw = (state.documento || '').trim();
    const docLabel = natureza === 'PJ' ? 'CNPJ' : 'CPF';
    const docSuffix = docRaw ? `, inscrito(a) no ${docLabel} sob o nº ${docRaw}` : '';

    const genero = utils.inferirGeneroArtigo(nome, natureza);
    const dataExtenso = utils.formatDateExtenso(state.dataISO);
    const dateParts = utils.getDatePartsExtenso(state.dataISO);
    const asHora = utils.formatAsHora(state.horaHHMM);
    const dataAtualExtenso = utils.formatDateExtenso(utils.getTodayISO());

    const ctx = {
      natureza,
      nome,
      endereco,
      docSuffix,
      processo: (state.processo || '').trim(),
      tipoAto: state.tipoAto || 'Citação',
      dataISO: state.dataISO,
      horaHHMM: state.horaHHMM,
      dataExtenso,
      dateParts,
      asHora,
      artigo: genero.artigo,
      tratamento: genero.tratamento,
      destinatario: genero.destinatario,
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

    // 2) Cabeçalho processual opcional
    if (ctx.processo) {
      blocks.push({ type: 'processo', text: `**Processo nº** ${ctx.processo}` });
    }

    // 3) Corpo vindo do módulo
    const bodyParagraphs = modelo.buildBody(ctx) || [];
    bodyParagraphs.forEach((p) => {
      if (p && p.trim()) {
        blocks.push({ type: 'body', text: p.trim() });
      }
    });

    // 4) Observações adicionais (se informadas)
    const obs = (state.observacoes || '').trim();
    if (obs) {
      blocks.push({ type: 'body', text: `**Observações adicionais:** ${obs}` });
    }

    // 5) Fecho legal (sem assinatura nominal do Oficial, apenas texto + fecho)
    if (modelo.docKind === 'AUTO') {
      blocks.push({
        type: 'body',
        text: `${ctx.oficial.comarca}, ${dataAtualExtenso}.`
      });
      if (modelo.requiresDepositarioSignature) {
        const depNome = (ctx.dyn.depositarioNome || ctx.nome || '[DEPOSITÁRIO FIEL]').toUpperCase();
        blocks.push({
          type: 'signature',
          text: `____________________________________________\n**${depNome}** — Depositário(a) Fiel`
        });
      }
    } else {
      blocks.push({
        type: 'body',
        text: `O referido é verdade e dou fé. ${ctx.oficial.comarca}, ${dataAtualExtenso}.`
      });
    }

    // Montar HTML e texto puro
    const htmlParts = blocks.map((b) => {
      const inner = utils.markdownBoldToHtml(b.text).replace(/\n/g, '<br>');
      if (b.type === 'title') return `<p class="doc-title">${inner}</p>`;
      if (b.type === 'processo') return `<p class="doc-processo">${inner}</p>`;
      if (b.type === 'signature') return `<p class="doc-signature">${inner}</p>`;
      return `<p>${inner}</p>`;
    });

    const plainParts = blocks.map((b) => utils.stripMarkdownBold(b.text));
    const html = htmlParts.join('\n');
    const plain = plainParts.join('\n\n');

    const alerts = auditGeneratedTerm(plain, state, modelo);

    return {
      html,
      plain,
      docKind: modelo.docKind || 'CERTIDAO',
      alerts
    };
  }

  /**
   * Auditoria automática pós-geração:
   * Verifica placeholders vazios [CAMPO], inconsistências formais e dados essenciais.
   */
  function auditGeneratedTerm(plainText, state, modelo) {
    const alerts = [];
    const text = String(plainText || '');

    // 1) Placeholders não preenchidos
    const matches = text.match(/\[[A-ZÀ-Ú0-9_\s\/\-]+\]/g);
    if (matches && matches.length > 0) {
      const unique = Array.from(new Set(matches));
      alerts.push(`Campos pendentes de preenchimento: ${unique.join(', ')}.`);
    }

    // 2) Processo CNJ incompleto (se preenchido parcialmente)
    const procDigits = global.OficialUtils.onlyDigits(state.processo);
    if (procDigits.length > 0 && procDigits.length < 20) {
      alerts.push('Número do processo CNJ informado parece incompleto (esperado 20 dígitos).');
    }

    // 3) CPF/CNPJ incompleto (se preenchido)
    const docDigits = global.OficialUtils.onlyDigits(state.documento);
    if (docDigits.length > 0) {
      if (state.natureza === 'PF' && docDigits.length !== 11) {
        alerts.push('CPF informado não possui 11 dígitos.');
      } else if (state.natureza === 'PJ' && docDigits.length !== 14) {
        alerts.push('CNPJ informado não possui 14 dígitos.');
      }
    }

    // 4) Modelo de PJ usado com natureza PF
    if (modelo && modelo.id === 'citacao_positiva_pj' && state.natureza !== 'PJ') {
      alerts.push('Modelo de Pessoa Jurídica selecionado, mas a Natureza da Parte está como Pessoa Física.');
    }

    return alerts;
  }

  global.OficialPromptEngine = {
    buildDocument,
    auditGeneratedTerm
  };
})(window);
