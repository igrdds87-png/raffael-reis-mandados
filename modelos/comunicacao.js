/**
 * comunicacao.js
 * GRUPO 1: COMUNICAÇÃO (Notificação, Intimação ou Citação) — Positiva (5) e Negativa (7).
 */
(function (global) {
  'use strict';

  function getObjetoAto(ctx) {
    if (ctx.subtipoAto === 'Notificação') {
      const modo = ctx.dyn.objetoModo || 'audiencia';
      if (modo === 'inteiro_teor') {
        const comp = (ctx.dyn.objetoComplemento || '').trim();
        return comp
          ? `acerca do inteiro teor do mandado em questão (${comp})`
          : 'acerca do inteiro teor do mandado em questão';
      }
      const dataAud = ctx.dyn.dataAudiencia
        ? ctx.utils.formatDatePontos(ctx.dyn.dataAudiencia)
        : '[DATA_AUDIENCIA]';
      return `acerca da audiência designada para a data ${dataAud}`;
    }
    const comp = (ctx.dyn.objetoComplemento || '').trim();
    return comp
      ? `acerca do inteiro teor do mandado em questão (${comp})`
      : 'acerca do inteiro teor do mandado em questão';
  }

  function getReciboText(ctx) {
    return ctx.dyn.assinouRecibo === 'nao' ? 'não assinou recibo' : 'assinou recibo';
  }

  function fechoNegativo(ctx) {
    return `Desse modo, **${ctx.verboNegativo}** ${ctx.destinatario} **${ctx.nome}**. Assim, devolvo o mandado para deliberação superior do juízo.`;
  }

  const modelos = [
    /* ======================================================================
       1A. COMUNICAÇÃO POSITIVA (5 MODALIDADES)
       ====================================================================== */
    {
      id: 'com_pos_pessoal_pf',
      grupo: 'comunicacao',
      resultado: 'positivo',
      label: 'Pessoalmente (PF)',
      descricao: 'Cumprimento pessoal na pessoa do destinatário.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['objeto_ato', 'assinou_recibo'],
      buildBody(ctx) {
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, **${ctx.verboPositivo}** ${ctx.destinatario} **${ctx.nome}** ${getObjetoAto(ctx)}, que ficou ciente, ${getReciboText(ctx)} e aceitou contrafé. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'com_pos_terceiro_pf',
      grupo: 'comunicacao',
      resultado: 'positivo',
      label: 'Recebida por Terceiro (PF)',
      descricao: 'Recebida por familiar, vizinho, porteiro ou outro terceiro.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['objeto_ato', 'assinou_recibo', 'terceiro'],
      buildBody(ctx) {
        const tercNome = (ctx.dyn.terceiroNome || '').trim() || '[NOME_TERCEIRO]';
        const tercVinc = (ctx.dyn.terceiroVinculo || '').trim() || '[VINCULO]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}; na ocasião, **${ctx.verboPositivo}** ${ctx.destinatario} **${ctx.nome}** ${getObjetoAto(ctx)}, por meio de ${tercNome}, ${tercVinc} da parte destinatária, que ficou ciente, ${getReciboText(ctx)} e aceitou contrafé. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'com_pos_empregado_pj',
      grupo: 'comunicacao',
      resultado: 'positivo',
      label: 'Empresa — Recebida por Empregado (PJ)',
      descricao: 'Recebida por empregado ou representante da pessoa jurídica.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['objeto_ato', 'assinou_recibo', 'empregado'],
      buildBody(ctx) {
        const empNome = (ctx.dyn.empregadoNome || '').trim() || '[NOME_EMPREGADO]';
        const empCargo = (ctx.dyn.empregadoCargo || '').trim();
        const cargoTrecho = empCargo ? `, ${empCargo}` : '';
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, **${ctx.verboPositivo}** a destinatária **${ctx.nome}** ${getObjetoAto(ctx)}, por meio de ${empNome}${cargoTrecho}, que ficou ciente, ${getReciboText(ctx)} e aceitou contrafé. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'com_pos_whatsapp',
      grupo: 'comunicacao',
      resultado: 'positivo',
      label: 'Por WhatsApp (PF ou PJ)',
      descricao: 'Contato telefônico com envio de contrafé em PDF via WhatsApp.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['objeto_ato', 'whatsapp_com'],
      buildBody(ctx) {
        const tel = (ctx.dyn.whatsappNumero || '').trim() || '[TELEFONE]';
        const inter = (ctx.dyn.whatsappInterlocutor || '').trim();
        const paren = inter ? `${inter} - ${tel}` : tel;
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, entrei em contato telefônico com ${ctx.destinatario} **${ctx.nome}** (${paren}) e ${ctx.artigo} **${ctx.verboPositivo}** ${getObjetoAto(ctx)}, tendo ${ctx.pronome} recebido contrafé via PDF por aplicativo de mensagens WhatsApp e indicado ciente. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'com_pos_email',
      grupo: 'comunicacao',
      resultado: 'positivo',
      label: 'Por E-mail',
      descricao: 'Comunicação realizada por e-mail com envio de contrafé via PDF.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['objeto_ato', 'email_dest'],
      buildBody(ctx) {
        const email = (ctx.dyn.emailDestino || '').trim() || '[EMAIL]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, **${ctx.verboPositivo}** ${ctx.destinatario} **${ctx.nome}** (por e-mail ${email}) ${getObjetoAto(ctx)}, tendo enviado contrafé via PDF. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },

    /* ======================================================================
       1B. COMUNICAÇÃO NEGATIVA (7 MOTIVOS)
       ====================================================================== */
    {
      id: 'com_neg_endereco_nao_encontrado',
      grupo: 'comunicacao',
      resultado: 'negativo',
      label: 'Endereço não encontrado',
      descricao: 'Numeração ou lote não localizado após percorrer toda a via.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['numeracao_nao_localizada'],
      buildBody(ctx) {
        const num = (ctx.dyn.numeracaoNaoLocalizada || '').trim() || '[NUMERACAO]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. Todavia, não encontrei a numeração "${num}", mesmo após ter percorrido toda a extensão da via. ${fechoNegativo(ctx)}`
        ];
      }
    },
    {
      id: 'com_neg_nao_reside',
      grupo: 'comunicacao',
      resultado: 'negativo',
      label: 'Pessoa não reside no endereço',
      descricao: 'Destinatário mudou-se e não há informação sobre o endereço atual.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['nao_reside_info'],
      buildBody(ctx) {
        const inf = (ctx.dyn.informanteNome || '').trim();
        const vinc = (ctx.dyn.informanteVinculo || '').trim();
        const cidade = (ctx.dyn.cidadeMudanca || '').trim();
        const tempo = (ctx.dyn.tempoMudanca || '').trim();

        const quem = inf
          ? `conversei com ${inf}${vinc ? `, ${vinc}` : ''}, o(a) qual informou`
          : 'fui informado';

        let trechoMudanca = '';
        if (cidade && tempo) {
          trechoMudanca = ` (tendo se mudado para ${cidade} há ${tempo})`;
        } else if (cidade) {
          trechoMudanca = ` (tendo se mudado para ${cidade})`;
        } else if (tempo) {
          trechoMudanca = ` (tendo se mudado há ${tempo})`;
        }

        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, ${quem} que ${ctx.destinatario} não reside mais no endereço${trechoMudanca} e que nada se sabe informar sobre seu atual endereço. ${fechoNegativo(ctx)}`
        ];
      }
    },
    {
      id: 'com_neg_pj_nao_funciona',
      grupo: 'comunicacao',
      resultado: 'negativo',
      label: 'PJ não funciona no endereço',
      descricao: 'Empresa destinatária não funciona mais no local indicado.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pj_nao_funciona_info'],
      buildBody(ctx) {
        const tempo = (ctx.dyn.tempoEncerramento || '').trim();
        const repres = (ctx.dyn.representanteLegal || '').trim();
        const empAtual = (ctx.dyn.empresaAtual || '').trim();

        const tTempo = tempo ? ` há ${tempo}` : '';
        const tRep = repres ? ` ou de seu representante legal ${repres}` : '';
        const tEmp = empAtual ? `; atualmente funciona no endereço a empresa "${empAtual}"` : '';

        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, fui informado que a empresa destinatária não funciona mais no endereço${tTempo}, sem qualquer informação acerca da sua atual localização${tRep}${tEmp}. ${fechoNegativo(ctx)}`
        ];
      }
    },
    {
      id: 'com_neg_imovel_fechado',
      grupo: 'comunicacao',
      resultado: 'negativo',
      label: 'Imóvel fechado dias seguidos',
      descricao: 'Imóvel fechado em dias e horários diversos sem atendimento.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['datas_tentativas'],
      buildBody(ctx) {
        const datas = (ctx.dyn.datasTentativas || '').trim() || '[DATAS_TENTATIVAS]';
        return [
          `Certifico que nos dias ${datas}, em horários diversos, no cumprimento do mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. Todavia, em todas as oportunidades, encontrei o local fechado, não tendo sido atendido por ninguém no imóvel, mesmo após gritos e diversas batidas no portão. ${fechoNegativo(ctx)}`
        ];
      }
    },
    {
      id: 'com_neg_imovel_abandonado',
      grupo: 'comunicacao',
      resultado: 'negativo',
      label: 'Imóvel abandonado',
      descricao: 'Imóvel desocupado, trancado e com aspecto de abandono.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, não fui atendido por ninguém; constatei um imóvel desocupado, sem placa de identificação, trancado com cadeado e com aspecto de abandono, sem funcionamento. ${fechoNegativo(ctx)}`
        ];
      }
    },
    {
      id: 'com_neg_nao_atendido_morador',
      grupo: 'comunicacao',
      resultado: 'negativo',
      label: 'Não atendido por morador',
      descricao: 'Sem atendimento mesmo após gritos, batidas e interfone.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['datas_tentativas'],
      buildBody(ctx) {
        const datas = (ctx.dyn.datasTentativas || '').trim() || '[DATAS_TENTATIVAS]';
        return [
          `Certifico que nos dias ${datas}, em horários diferentes, no cumprimento do mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. Todavia, em todas as oportunidades não fui atendido por ninguém, mesmo após gritos, diversas batidas no portão e chamadas via interfone. ${fechoNegativo(ctx)}`
        ];
      }
    },
    {
      id: 'com_neg_nao_atendido_tel',
      grupo: 'comunicacao',
      resultado: 'negativo',
      label: 'Não atendido por telefone / WhatsApp',
      descricao: 'Tentativas telefônicas e por WhatsApp sem resposta.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['datas_tentativas', 'telefones_titulares'],
      buildBody(ctx) {
        const datas = (ctx.dyn.datasTentativas || '').trim() || '[DATAS_TENTATIVAS]';
        const tels = (ctx.dyn.telefonesTitulares || '').trim() || '[TELEFONES_TITULARES]';
        return [
          `Certifico que nos dias ${datas}, em horários diferentes, no cumprimento do mandado Id ${ctx.mandadoId}, tentei contato com os números telefônicos indicados no mandado (${tels}). Todavia, em todas as oportunidades não fui atendido, nem respondido por aplicativo de mensagens WhatsApp. ${fechoNegativo(ctx)}`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
