/**
 * diligencia.js
 * GRUPO 3: DILIGÊNCIA (Averiguação / Constatação) — Positiva e Negativa.
 */
(function (global) {
  'use strict';

  const modelos = [
    {
      id: 'diligencia_positiva',
      grupo: 'diligencia',
      resultado: 'positivo',
      label: 'Diligência Positiva',
      descricao: 'Comparecimento/contato com confirmação de envio da resposta ao e-mail da Vara.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['dilig_pos'],
      buildBody(ctx) {
        const orgao = (ctx.dyn.orgaoLocal || '').trim() || '[ORGAO_LOCAL]';
        const inter = (ctx.dyn.interlocutorCargo || '').trim() || '[INTERLOCUTOR_CARGO]';
        const emailVara = (ctx.dyn.emailVara || '').trim() || '[EMAIL_VARA]';
        const horaConf = ctx.dyn.horaConfirmacao
          ? ctx.utils.formatHoraOficial(ctx.dyn.horaConfirmacao)
          : ctx.horaOficial;

        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco} (${orgao}), onde mantive contato com ${inter}. Na ocasião, às ${horaConf}, foi confirmado o envio da resposta solicitada ao e-mail institucional ${emailVara}. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'diligencia_negativa',
      grupo: 'diligencia',
      resultado: 'negativo',
      label: 'Diligência Negativa',
      descricao: 'Identificação de morador com transcrição ipsis litteris da declaração.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['dilig_neg'],
      buildBody(ctx) {
        const morador = ctx.utils.trimTrailingDots(ctx.dyn.moradorInterlocutor) || '[INTERLOCUTOR_MORADOR]';
        const decl = ctx.utils.trimTrailingDots(ctx.dyn.declaracaoExata) || '[DECLARACAO_EXATA]';
        const horaFim = ctx.dyn.horaEncerramento
          ? ctx.utils.formatHoraOficial(ctx.dyn.horaEncerramento)
          : ctx.horaOficial;

        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, identifiquei o(a) morador(a) ${morador}, o(a) qual, indagado(a) sobre os ocupantes e proprietários do imóvel, declarou ipsis litteris: "${decl}". Encerrei a diligência às ${horaFim} e devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
