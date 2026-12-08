/**
 * devolucao_adm.js
 * GRUPO 4: DEVOLUÇÃO / ADMINISTRATIVO (Sem diligência de campo).
 */
(function (global) {
  'use strict';

  const modelos = [
    {
      id: 'dev_adm_redistribuicao',
      grupo: 'devolucao',
      resultado: 'adm',
      label: 'Redistribuição de Zona',
      descricao: 'Devolução ao Distribuidor da Central de Mandados por zona territorial diversa.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['dev_zona'],
      buildBody(ctx) {
        const zonaRaw = ctx.utils.trimTrailingDots(ctx.dyn.zonaTerritorial);
        const zonaTexto = zonaRaw
          ? (/^zona\b/i.test(zonaRaw) ? zonaRaw : `zona ${zonaRaw}`)
          : 'zona [ZONA]';
        const comarca = ctx.utils.trimTrailingDots(ctx.dyn.comarcaZona);
        const comTrecho = comarca ? ` (${comarca})` : '';
        return [
          `Respeitosamente devolvo o presente mandado Id ${ctx.mandadoId} ao Distribuidor da Central de Mandados para fins de redistribuição à ${zonaTexto}${comTrecho}, tendo em vista que o endereço indicado (${ctx.endereco}) pertence à referida zona territorial.`
        ];
      }
    },
    {
      id: 'dev_adm_pedido_juizo',
      grupo: 'devolucao',
      resultado: 'adm',
      label: 'Pedido de Devolução pelo Juízo',
      descricao: 'Devolução sem cumprimento a pedido do próprio juízo.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `Respeitosamente devolvo o presente mandado Id ${ctx.mandadoId} (sem cumprimento) ao juízo competente, tendo em vista o pedido de devolução feito pelo juízo.`
        ];
      }
    },
    {
      id: 'dev_adm_reiteradas',
      grupo: 'devolucao',
      resultado: 'adm',
      label: 'Não Cumprido (Diligências negativas reiteradas)',
      descricao: 'Devolução por reiteradas diligências negativas anteriores no mesmo endereço.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `Certifico que **DEIXEI DE CUMPRIR** o presente mandado Id ${ctx.mandadoId}, tendo em vista que já foram realizadas diversas diligências com resultado negativo no mesmo endereço e em face da mesma parte destinatária. Assim, devolvo o mandado ao juízo para deliberação.`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
