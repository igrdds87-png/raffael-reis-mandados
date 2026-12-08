/**
 * notificacao_positiva.js
 * Modelos oficiais de Notificação / Intimação / Citação — Positivo.
 */
(function (global) {
  'use strict';

  function getObjetoAto(ctx) {
    if (ctx.dyn.dataAudiencia) {
      return `acerca da audiência designada para a data de **${ctx.utils.formatDatePontos(ctx.dyn.dataAudiencia)}**`;
    }
    return 'do inteiro teor do mandado';
  }

  const modelos = [
    {
      id: 'notif_pos_pf_pessoal',
      categoria: 'notificacao_positiva',
      label: 'PF — Recebida pessoalmente',
      descricao: 'Cumprimento pessoal com entrega de contrafé e assinatura de recibo.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['audiencia_opt'],
      buildBody(ctx) {
        const tratPF = ctx.natureza === 'PJ' ? 'o destinatário Sr.' : ctx.tratamento;
        const objeto = getObjetoAto(ctx);
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}, e **${ctx.verboPositivo}** ${tratPF} **${ctx.nome}** ${objeto}, que ficou ciente, aceitou contrafé e assinou recibo. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'notif_pos_pf_terceiro',
      categoria: 'notificacao_positiva',
      label: 'PF — Recebida por terceiro',
      descricao: 'Cumprimento recebido por familiar, porteiro, vizinho ou outro terceiro.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['terceiro', 'audiencia_opt'],
      buildBody(ctx) {
        const tratPF = ctx.natureza === 'PJ' ? 'o destinatário Sr.' : ctx.tratamento;
        const tercNome = (ctx.dyn.terceiroNome || '').trim() || '[NOME_TERCEIRO]';
        const tercVinc = (ctx.dyn.terceiroVinculo || '').trim() || '[VÍNCULO]';
        const objeto = getObjetoAto(ctx);
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}, e **${ctx.verboPositivo}** ${tratPF} **${ctx.nome}** na pessoa de **${tercNome}** (${tercVinc}), ${objeto}, que ficou ciente, aceitou contrafé e assinou recibo. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'notif_pos_pj_empregado',
      categoria: 'notificacao_positiva',
      label: 'PJ — Recebida por empregado',
      descricao: 'Cumprimento recebido por empregado/funcionário da empresa destinatária.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['empregado', 'audiencia_opt'],
      buildBody(ctx) {
        const empNome = (ctx.dyn.empregadoNome || '').trim() || '[NOME_EMPREGADO]';
        const empCargo = (ctx.dyn.empregadoCargo || '').trim();
        const cargoTrecho = empCargo ? `, ${empCargo}` : '';
        const objeto = getObjetoAto(ctx);
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}, e **${ctx.verboPositivo}** a empresa destinatária **${ctx.nome}** na pessoa de seu(sua) empregado(a) **${empNome}**${cargoTrecho}, ${objeto}, que ficou ciente, aceitou contrafé e assinou recibo. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'notif_pos_whatsapp',
      categoria: 'notificacao_positiva',
      label: 'PF ou PJ — Por WhatsApp',
      descricao: 'Cumprimento realizado via aplicativo WhatsApp com confirmação de ciência.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['whatsapp', 'audiencia_opt'],
      buildBody(ctx) {
        const telefone = (ctx.dyn.whatsappNumero || '').trim() || '[TELEFONE]';
        const objeto = getObjetoAto(ctx);
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, entrei em contato via aplicativo WhatsApp através do número **${telefone}**, e **${ctx.verboPositivo}** ${ctx.tratamento} **${ctx.nome}** ${objeto}, que confirmou ciência e recebimento do mandado e documentos anexos. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
