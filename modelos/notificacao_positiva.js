/**
 * notificacao_positiva.js
 * Modelos oficiais de Notificação Positiva (Audiência).
 */
(function (global) {
  'use strict';

  function getDataAudiencia(ctx) {
    return ctx.dyn.dataAudiencia
      ? ctx.utils.formatDatePontos(ctx.dyn.dataAudiencia)
      : '[DATA_AUDIENCIA]';
  }

  const modelos = [
    {
      id: 'notif_pos_pf_pessoal',
      categoria: 'notificacao_positiva',
      label: 'Pessoa Física (recebida pessoalmente)',
      descricao: 'Notificação pessoal de audiência com entrega de contrafé e assinatura de recibo.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['audiencia'],
      buildBody(ctx) {
        const dataAud = getDataAudiencia(ctx);
        const tratPF = ctx.natureza === 'PJ' ? 'o destinatário Sr.' : ctx.tratamento;
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}, e **NOTIFIQUEI** ${tratPF} **${ctx.nome}** acerca da audiência designada para a data de **${dataAud}**, que ficou ciente, aceitou contrafé e assinou recibo. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'notif_pos_pf_terceiro',
      categoria: 'notificacao_positiva',
      label: 'Pessoa Física (recebida por terceiro)',
      descricao: 'Notificação de audiência recebida por familiar, porteiro, vizinho ou outro terceiro.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['audiencia', 'terceiro'],
      buildBody(ctx) {
        const dataAud = getDataAudiencia(ctx);
        const tratPF = ctx.natureza === 'PJ' ? 'o destinatário Sr.' : ctx.tratamento;
        const tercNome = (ctx.dyn.terceiroNome || '').trim() || '[NOME_TERCEIRO]';
        const tercVinc = (ctx.dyn.terceiroVinculo || '').trim() || '[VÍNCULO]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}, e **NOTIFIQUEI** ${tratPF} **${ctx.nome}** na pessoa de **${tercNome}** (${tercVinc}), acerca da audiência designada para a data de **${dataAud}**, que ficou ciente, aceitou contrafé e assinou recibo. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'notif_pos_pj_empregado',
      categoria: 'notificacao_positiva',
      label: 'Pessoa Jurídica (recebida por empregado)',
      descricao: 'Notificação de audiência recebida por empregado/funcionário da empresa destinatária.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['audiencia', 'empregado'],
      buildBody(ctx) {
        const dataAud = getDataAudiencia(ctx);
        const empNome = (ctx.dyn.empregadoNome || '').trim() || '[NOME_EMPREGADO]';
        const empCargo = (ctx.dyn.empregadoCargo || '').trim();
        const cargoTrecho = empCargo ? `, ${empCargo}` : '';
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}, e **NOTIFIQUEI** a empresa destinatária **${ctx.nome}** na pessoa de seu(sua) empregado(a) **${empNome}**${cargoTrecho}, acerca da audiência designada para a data de **${dataAud}**, que ficou ciente, aceitou contrafé e assinou recibo. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'notif_pos_whatsapp',
      categoria: 'notificacao_positiva',
      label: 'Pessoa Física ou Jurídica (por WhatsApp)',
      descricao: 'Notificação de audiência realizada via aplicativo WhatsApp com confirmação de ciência.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['audiencia', 'whatsapp'],
      buildBody(ctx) {
        const dataAud = getDataAudiencia(ctx);
        const telefone = (ctx.dyn.whatsappNumero || '').trim() || '[TELEFONE]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, entrei em contato via aplicativo WhatsApp através do número **${telefone}**, e **NOTIFIQUEI** ${ctx.tratamento} **${ctx.nome}** acerca da audiência designada para a data de **${dataAud}**, que confirmou ciência e recebimento do mandado e documentos anexos. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
