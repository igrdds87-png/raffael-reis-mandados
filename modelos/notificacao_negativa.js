/**
 * notificacao_negativa.js
 * Modelos oficiais de Notificação / Intimação / Citação — Negativo.
 */
(function (global) {
  'use strict';

  function buildNegativa(ctx, clausulaMotivo) {
    return [
      `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}.`,
      `No local, **${ctx.verboNegativo}** ${ctx.tratamento} **${ctx.nome}** tendo em vista que ${clausulaMotivo}.`,
      `Assim, devolvo o mandado para análise superior do juízo e me coloco à disposição para novas determinações.`
    ];
  }

  const modelos = [
    {
      id: 'notif_neg_pf_mudou_se',
      categoria: 'notificacao_negativa',
      label: 'Pessoa Física mudou-se',
      descricao: 'Destinatário não reside mais no endereço indicado no mandado.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return buildNegativa(ctx, 'fui informado(a) de que mudou-se do referido endereço, não sendo sabido seu atual paradeiro');
      }
    },
    {
      id: 'notif_neg_morador_desconhece',
      categoria: 'notificacao_negativa',
      label: 'Atual morador desconhece o destinatário',
      descricao: 'O atual morador do imóvel informou desconhecer o destinatário.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['morador_atual'],
      buildBody(ctx) {
        const morador = (ctx.dyn.moradorAtual || '').trim();
        const trecho = morador
          ? `o(a) atual morador(a) do imóvel, Sr.(a) ${morador}, informou desconhecer o(a) destinatário(a)`
          : 'o(a) atual morador(a) do imóvel informou desconhecer o(a) destinatário(a)';
        return buildNegativa(ctx, trecho);
      }
    },
    {
      id: 'notif_neg_pj_nao_funciona',
      categoria: 'notificacao_negativa',
      label: 'Pessoa Jurídica não funciona no local',
      descricao: 'A empresa destinatária não funciona mais ou não está estabelecida no endereço.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return buildNegativa(ctx, 'a referida pessoa jurídica não funciona no local indicado');
      }
    },
    {
      id: 'notif_neg_outra_pj',
      categoria: 'notificacao_negativa',
      label: 'Atualmente funciona outra pessoa jurídica',
      descricao: 'No endereço indicado funciona atualmente outra empresa.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['empresa_atual'],
      buildBody(ctx) {
        const emp = (ctx.dyn.empresaAtual || '').trim();
        const trecho = emp
          ? `atualmente funciona no local outra pessoa jurídica, denominada ${emp}`
          : 'atualmente funciona no local outra pessoa jurídica';
        return buildNegativa(ctx, trecho);
      }
    },
    {
      id: 'notif_neg_nao_encontrei_endereco',
      categoria: 'notificacao_negativa',
      label: 'Não encontrei o endereço',
      descricao: 'Endereço não localizado após diligências na região indicada.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, empreendi diligências visando localizar o endereço ${ctx.endereco}.`,
          `No local, **${ctx.verboNegativo}** ${ctx.tratamento} **${ctx.nome}** tendo em vista que não encontrei o endereço indicado no mandado.`,
          `Assim, devolvo o mandado para análise superior do juízo e me coloco à disposição para novas determinações.`
        ];
      }
    },
    {
      id: 'notif_neg_imovel_fechado',
      categoria: 'notificacao_negativa',
      label: 'Imóvel fechado / não atendido por ninguém',
      descricao: 'Imóvel encontrado fechado e sem atendimento no momento da diligência.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return buildNegativa(ctx, 'o imóvel encontrava-se fechado e não fui atendido por ninguém');
      }
    },
    {
      id: 'notif_neg_imovel_abandonado',
      categoria: 'notificacao_negativa',
      label: 'Imóvel abandonado',
      descricao: 'Imóvel com sinais visíveis de abandono / desocupado.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return buildNegativa(ctx, 'o imóvel encontra-se aparentemente abandonado e desocupado');
      }
    },
    {
      id: 'notif_neg_ninguem_atendeu',
      categoria: 'notificacao_negativa',
      label: 'Ninguém atendeu no endereço',
      descricao: 'Diligências realizadas no endereço sem atendimento após múltiplas visitas.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['num_visitas'],
      buildBody(ctx) {
        const visitas = (ctx.dyn.numVisitas || '').trim();
        const trecho = visitas
          ? `apesar de comparecer ao local por ${visitas} vezes, ninguém atendeu no endereço`
          : 'ninguém atendeu no endereço';
        return buildNegativa(ctx, trecho);
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
