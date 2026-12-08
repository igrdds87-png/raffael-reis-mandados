/**
 * penhora_avaliacao.js
 * Modelos da categoria: Penhora, Avaliação e Arresto (Arts. 829-846 CPC).
 */
(function (global) {
  'use strict';

  function formatValorComExtenso(ctx) {
    const valStr = (ctx.dyn.valorBem || '').trim();
    if (!valStr) return '**R$ [VALOR]**';
    const extenso = ctx.utils.valorMonetarioPorExtenso(valStr);
    return extenso ? `**R$ ${valStr} (${extenso})**` : `**R$ ${valStr}**`;
  }

  const modelos = [
    {
      id: 'auto_penhora_positivo',
      categoria: 'penhora_avaliacao',
      label: 'Auto Positivo de Penhora, Avaliação e Depósito',
      descricao: 'Lavratura de auto de penhora com descrição do bem, avaliação e assinatura do depositário fiel.',
      docKind: 'AUTO',
      docTitle: 'AUTO DE PENHORA, AVALIAÇÃO E DEPÓSITO',
      fields: ['penhora'],
      requiresDepositarioSignature: true,
      recusaAssinatura: false,
      buildBody(ctx) {
        const bem = ctx.dyn.descricaoBem || '[DESCRIÇÃO DETALHADA DO BEM]';
        const valor = formatValorComExtenso(ctx);
        const depNome = ctx.dyn.depositarioNome || ctx.nome;
        const depCpf = ctx.dyn.depositarioCpf ? `, inscrito(a) no CPF sob o nº ${ctx.dyn.depositarioCpf}` : '';
        return [
          `Aos **${ctx.dateParts.dia}** dias do mês de **${ctx.dateParts.mes}** do ano de **${ctx.dateParts.ano}**, ${ctx.asHora}, nesta cidade de **${ctx.oficial.comarca}**, no endereço **${ctx.endereco}**, em cumprimento ao r. Mandado expedido nos autos em epígrafe, após as formalidades legais, procedi à **PENHORA E AVALIAÇÃO** do(s) seguinte(s) bem(ns) de propriedade de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}:`,
          `**Bem(ns) penhorado(s):** ${bem}.`,
          `**Avaliação:** Avalio o(s) bem(ns) acima descrito(s) em ${valor}, levando em consideração o seu estado de conservação e o valor praticado no mercado local.`,
          `**Depósito:** Ato contínuo, nomeei e constituí como **DEPOSITÁRIO FIEL** o(a) Sr.(a) **${depNome}**${depCpf}, que aceitou o encargo, comprometendo-se a guardar e conservar o(s) bem(ns) sob as penas da lei, bem como a não aliená-lo(s) ou removê-lo(s) sem prévia autorização judicial.`,
          `Do que para constar, lavrei o presente Auto, que vai devidamente assinado por mim, Oficial de Justiça, e pelo(a) Depositário(a) Fiel.`
        ];
      }
    },
    {
      id: 'auto_penhora_recusa_depositario',
      categoria: 'penhora_avaliacao',
      label: 'Auto Positivo (Recusa de assinatura do depositário)',
      descricao: 'Penhora e avaliação efetivadas com certificação de recusa de assinatura pelo depositário.',
      docKind: 'AUTO',
      docTitle: 'AUTO DE PENHORA, AVALIAÇÃO E DEPÓSITO',
      fields: ['penhora'],
      requiresDepositarioSignature: false,
      recusaAssinatura: true,
      buildBody(ctx) {
        const bem = ctx.dyn.descricaoBem || '[DESCRIÇÃO DETALHADA DO BEM]';
        const valor = formatValorComExtenso(ctx);
        const depNome = ctx.dyn.depositarioNome || ctx.nome;
        const depCpf = ctx.dyn.depositarioCpf ? `, inscrito(a) no CPF sob o nº ${ctx.dyn.depositarioCpf}` : '';
        return [
          `Aos **${ctx.dateParts.dia}** dias do mês de **${ctx.dateParts.mes}** do ano de **${ctx.dateParts.ano}**, ${ctx.asHora}, nesta cidade de **${ctx.oficial.comarca}**, no endereço **${ctx.endereco}**, em cumprimento ao r. Mandado expedido nos autos em epígrafe, procedi à **PENHORA E AVALIAÇÃO** do(s) seguinte(s) bem(ns) pertencente(s) a ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}:`,
          `**Bem(ns) penhorado(s):** ${bem}.`,
          `**Avaliação:** Avalio o(s) bem(ns) descrito(s) em ${valor}, conforme pesquisa e estado atual de conservação.`,
          `**Depósito e Recusa de Assinatura:** Constituí como **DEPOSITÁRIO FIEL** o(a) Sr.(a) **${depNome}**${depCpf}, cientificando-o(a) de todos os deveres legais inerentes ao encargo. Entretanto, após tomar ciência do ato, **recusou-se a assinar o presente Auto**, fato que certifico sob a fé do meu ofício.`
        ];
      }
    },
    {
      id: 'negativa_sem_bens_penhoraveis',
      categoria: 'penhora_avaliacao',
      label: 'Negativa — Sem bens penhoráveis / Bem de Família (Lei 8.009/90)',
      descricao: 'Diligência negativa por inexistência de bens livres e desembaraçados ou impenhorabilidade legal.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, dirigi-me ao endereço **${ctx.endereco}**, no dia ${ctx.dataExtenso}, ${ctx.asHora}, e ali sendo, **DEIXEI DE PROCEDER À PENHORA** em desfavor de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, em virtude de **não encontrar bens livres e desembaraçados passíveis de constrição judicial**.`,
          `Verifiquei no local apenas móveis e utensílios domésticos indispensáveis à residência familiar, guarnecidos pela impenhorabilidade prevista na **Lei nº 8.009/90** e no **art. 833 do Código de Processo Civil**, razão pela qual devolvo o mandado ao Juízo.`
        ];
      }
    },
    {
      id: 'auto_arresto_executivo',
      categoria: 'penhora_avaliacao',
      label: 'Auto de Arresto Executivo (Art. 830 CPC)',
      descricao: 'Arresto de bens quando o executado não é encontrado para citação (Art. 830 do CPC).',
      docKind: 'AUTO',
      docTitle: 'AUTO DE ARRESTO EXECUTIVO',
      fields: ['penhora'],
      requiresDepositarioSignature: true,
      recusaAssinatura: false,
      buildBody(ctx) {
        const bem = ctx.dyn.descricaoBem || '[DESCRIÇÃO DETALHADA DO BEM]';
        const valor = formatValorComExtenso(ctx);
        const depNome = ctx.dyn.depositarioNome || '[NOME DO DEPOSITÁRIO]';
        const depCpf = ctx.dyn.depositarioCpf ? `, CPF nº ${ctx.dyn.depositarioCpf}` : '';
        return [
          `Aos **${ctx.dateParts.dia}** dias do mês de **${ctx.dateParts.mes}** do ano de **${ctx.dateParts.ano}**, ${ctx.asHora}, nesta cidade de **${ctx.oficial.comarca}**, no endereço **${ctx.endereco}**, em cumprimento ao r. Mandado retro e não tendo encontrado pessoalmente ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, procedi, com fundamento no **art. 830 do Código de Processo Civil**, ao **ARRESTO** de tantos bens quantos bastem para garantir a execução, recaindo a constrição sobre:`,
          `**Bem(ns) arrestado(s):** ${bem}.`,
          `**Valor estimado:** ${valor}.`,
          `**Depósito:** Nomeei como **DEPOSITÁRIO FIEL** o(a) Sr.(a) **${depNome}**${depCpf}, que assumiu o compromisso legal de guarda e conservação até ulterior deliberação judicial.`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
