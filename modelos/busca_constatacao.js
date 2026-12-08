/**
 * busca_constatacao.js
 * Modelos da categoria: Busca e Apreensão / Constatação / Posse.
 */
(function (global) {
  'use strict';

  const modelos = [
    {
      id: 'auto_busca_apreensao_positiva',
      categoria: 'busca_constatacao',
      label: 'Auto de Busca e Apreensão Positiva',
      descricao: 'Apreensão efetiva do bem indicado no mandado com entrega ao depositário/requerente.',
      docKind: 'AUTO',
      docTitle: 'AUTO DE BUSCA, APREENSÃO E DEPÓSITO',
      fields: ['penhora'],
      requiresDepositarioSignature: true,
      recusaAssinatura: false,
      buildBody(ctx) {
        const bem = ctx.dyn.descricaoBem || '[DESCRIÇÃO DO BEM APREENDIDO]';
        const valStr = (ctx.dyn.valorBem || '').trim();
        const extenso = valStr ? ctx.utils.valorMonetarioPorExtenso(valStr) : '';
        const valorLinha = valStr
          ? `**Estado e Valor Estimado:** Avaliado em **R$ ${valStr}${extenso ? ` (${extenso})` : ''}**, nas condições em que se encontra.`
          : '';
        const depNome = ctx.dyn.depositarioNome || '[NOME DO DEPOSITÁRIO / REPRESENTANTE]';
        const depCpf = ctx.dyn.depositarioCpf ? `, CPF nº ${ctx.dyn.depositarioCpf}` : '';

        const paras = [
          `Aos **${ctx.dateParts.dia}** dias do mês de **${ctx.dateParts.mes}** do ano de **${ctx.dateParts.ano}**, ${ctx.asHora}, nesta cidade de **${ctx.oficial.comarca}**, no endereço **${ctx.endereco}**, em cumprimento ao r. Mandado de Busca e Apreensão expedido em desfavor de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, procedi à **BUSCA E APREENSÃO** do seguinte bem:`,
          `**Bem apreendido:** ${bem}.`
        ];
        if (valorLinha) paras.push(valorLinha);
        paras.push(
          `**Entrega e Depósito:** Ato contínuo, efetuei a entrega do bem apreendido ao(à) **DEPOSITÁRIO(A) FIEL** **${depNome}**${depCpf}, que o recebeu mediante conferência, assumindo o encargo na forma da lei.`
        );
        return paras;
      }
    },
    {
      id: 'negativa_busca_nao_localizado',
      categoria: 'busca_constatacao',
      label: 'Negativa — Bem não localizado',
      descricao: 'Diligência de busca e apreensão sem localização do bem no endereço indicado.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado de Busca e Apreensão retro, dirigi-me ao endereço **${ctx.endereco}**, no dia ${ctx.dataExtenso}, ${ctx.asHora}, e ali sendo, **DEIXEI DE PROCEDER À APREENSÃO** do bem indicado nos autos, pertencente/vinculado a ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, uma vez que **não foi localizado no local** nem nas imediações.`,
          `Diante do exposto, devolvo o mandado ao Juízo para ciência da parte interessada e eventual indicação de novo paradeiro do bem.`
        ];
      }
    },
    {
      id: 'auto_constatacao',
      categoria: 'busca_constatacao',
      label: 'Auto de Constatação',
      descricao: 'Verificação in loco de fatos, posse, estado de imóvel ou situação determinada pelo Juízo.',
      docKind: 'AUTO',
      docTitle: 'AUTO DE CONSTATAÇÃO',
      fields: ['constatacao'],
      requiresDepositarioSignature: false,
      recusaAssinatura: false,
      buildBody(ctx) {
        const relato = ctx.dyn.relatoConstatacao || '[DESCREVER OS FATOS E CIRCUNSTÂNCIAS CONSTATADOS NO LOCAL]';
        return [
          `Aos **${ctx.dateParts.dia}** dias do mês de **${ctx.dateParts.mes}** do ano de **${ctx.dateParts.ano}**, ${ctx.asHora}, nesta cidade de **${ctx.oficial.comarca}**, em cumprimento ao r. Mandado retro, compareci ao endereço **${ctx.endereco}**, referente a ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, e ali sendo, **CONSTATEI** o seguinte:`,
          `${relato}`,
          `Nada mais havendo a constatar, lavrei o presente Auto, que segue devidamente assinado por mim, Oficial de Justiça.`
        ];
      }
    },
    {
      id: 'medida_protetiva_urgencia',
      categoria: 'busca_constatacao',
      label: 'Medida Protetiva de Urgência (Intimação)',
      descricao: 'Intimação pessoal acerca de Medidas Protetivas de Urgência (Lei Maria da Penha) com advertência legal.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO — MEDIDA PROTETIVA DE URGÊNCIA',
      fields: [],
      buildBody(ctx) {
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado de **Medida Protetiva de Urgência**, dirigi-me ao endereço **${ctx.endereco}**, no dia ${ctx.dataExtenso}, ${ctx.asHora}, e ali sendo, procedi à **INTIMAÇÃO** pessoal de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, dando-lhe integral ciência de todas as medidas protetivas deferidas pelo Juízo.`,
          `Cientifiquei expressamente o(a) intimado(a) de que o descumprimento de qualquer das determinações judiciais configura crime previsto no **art. 24-A da Lei nº 11.340/2006**, sujeitando-o(a) à prisão em flagrante e demais sanções legais, entregando-lhe a contrafé e colhendo sua assinatura de ciência.`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
