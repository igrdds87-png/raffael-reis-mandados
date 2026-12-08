/**
 * diligencias_negativas.js
 * Modelos da categoria: Diligências Negativas.
 */
(function (global) {
  'use strict';

  const modelos = [
    {
      id: 'negativa_mudou_se',
      categoria: 'diligencias_negativas',
      label: 'Negativa — Mudou-se',
      descricao: 'Destinatário não reside ou não se estabelece mais no endereço indicado.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['informante'],
      buildBody(ctx) {
        const infNome = ctx.dyn.informanteNome || '[NOME DO INFORMANTE]';
        const infVinculo = ctx.dyn.informanteVinculo || 'Vizinho(a)';
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, dirigi-me ao endereço **${ctx.endereco}**, no dia ${ctx.dataExtenso}, ${ctx.asHora}, e ali sendo, **DEIXEI DE PROCEDER** à **${ctx.tipoAto.toUpperCase()}** de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, em razão de não mais residir/estar estabelecido(a) no local.`,
          `Segundo informações prestadas por **${infNome}** (${infVinculo}), ${ctx.destinatario} **mudou-se** do referido endereço há algum tempo, sendo desconhecido o seu paradeiro atual.`
        ];
      }
    },
    {
      id: 'negativa_desconhecido',
      categoria: 'diligencias_negativas',
      label: 'Negativa — Desconhecido no local',
      descricao: 'Destinatário totalmente desconhecido pelos moradores/vizinhos do endereço.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['informante'],
      buildBody(ctx) {
        const infNome = ctx.dyn.informanteNome || '[NOME DO INFORMANTE]';
        const infVinculo = ctx.dyn.informanteVinculo || 'Vizinho(a)';
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, dirigi-me ao endereço **${ctx.endereco}**, no dia ${ctx.dataExtenso}, ${ctx.asHora}, e ali sendo, **DEIXEI DE PROCEDER** à **${ctx.tipoAto.toUpperCase()}** de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, visto que é pessoa **desconhecida** no local.`,
          `Fui atendido(a) por **${infNome}** (${infVinculo}), que declarou desconhecer ${ctx.destinatario} e informou que o mesmo nunca residiu ou trabalhou naquele endereço.`
        ];
      }
    },
    {
      id: 'negativa_endereco_insuficiente',
      categoria: 'diligencias_negativas',
      label: 'Negativa — Endereço insuficiente / não localizado',
      descricao: 'Logradouro, numeração ou referências insuficientes para localização do imóvel.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, empreendi diligências no dia ${ctx.dataExtenso}, ${ctx.asHora}, visando localizar o endereço **${ctx.endereco}**, porém **DEIXEI DE PROCEDER** à **${ctx.tipoAto.toUpperCase()}** de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, por se tratar de **endereço insuficiente / não localizado**.`,
          `Apesar de percorrer a região indicada e colher informações com moradores locais, não foi possível identificar a numeração ou o imóvel correspondente, motivo pelo qual devolvo o mandado para eventual complementação de endereço e pontos de referência.`
        ];
      }
    },
    {
      id: 'negativa_imovel_fechado',
      categoria: 'diligencias_negativas',
      label: 'Negativa — Imóvel fechado / ausente (3 tentativas)',
      descricao: 'Diligências infrutíferas em três datas e horários distintos sem atendimento no local.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['tentativas_fechado'],
      buildBody(ctx) {
        const t1 = ctx.utils.formatDateTimeInline(ctx.dyn.t1Data, ctx.dyn.t1Hora);
        const t2 = ctx.utils.formatDateTimeInline(ctx.dyn.t2Data, ctx.dyn.t2Hora);
        const t3 = ctx.utils.formatDateTimeInline(ctx.dataISO, ctx.horaHHMM);
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, compareci ao endereço **${ctx.endereco}** em **três oportunidades distintas**, a saber: 1ª tentativa em **${t1}**; 2ª tentativa em **${t2}**; e 3ª tentativa em **${t3}**.`,
          `Em todas as ocasiões o imóvel encontrava-se **fechado**, sem sinais de atendimento às chamadas, razão pela qual **DEIXEI DE PROCEDER** à **${ctx.tipoAto.toUpperCase()}** de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, devolvendo o expediente ao Juízo para os fins de direito.`
        ];
      }
    },
    {
      id: 'negativa_falecido',
      categoria: 'diligencias_negativas',
      label: 'Negativa — Falecido',
      descricao: 'Informação colhida no local de que o destinatário já veio a óbito.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['informante'],
      buildBody(ctx) {
        const infNome = ctx.dyn.informanteNome || '[NOME DO INFORMANTE]';
        const infVinculo = ctx.dyn.informanteVinculo || 'Familiar';
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, dirigi-me ao endereço **${ctx.endereco}**, no dia ${ctx.dataExtenso}, ${ctx.asHora}, e ali sendo, **DEIXEI DE PROCEDER** à **${ctx.tipoAto.toUpperCase()}** de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, em virtude da informação de que **já faleceu**.`,
          `A notícia do óbito foi prestada por **${infNome}** (${infVinculo}), motivo pelo qual restituo o mandado ao Juízo para as providências cabíveis.`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
