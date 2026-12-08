/**
 * penhora.js
 * Modelos oficiais de Penhora (Positivo e Negativo).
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
    // PENHORA — POSITIVO
    {
      id: 'penhora_pos_auto_deposito',
      categoria: 'penhora_positiva',
      label: 'Auto Positivo de Penhora, Avaliação e Depósito',
      descricao: 'Lavratura de auto de penhora com descrição dos bens, avaliação e assinatura do depositário fiel.',
      docKind: 'AUTO',
      docTitle: 'AUTO DE PENHORA, AVALIAÇÃO E DEPÓSITO',
      fields: ['penhora'],
      requiresDepositarioSignature: true,
      buildBody(ctx) {
        const bem = (ctx.dyn.descricaoBem || '').trim() || '[DESCRIÇÃO DOS BENS]';
        const valor = formatValorComExtenso(ctx);
        const depNome = (ctx.dyn.depositarioNome || '').trim() || ctx.nome;
        return [
          `No dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}, e procedi à **PENHORA E AVALIAÇÃO** do(s) seguinte(s) bem(ns) de propriedade de ${ctx.tratamento} **${ctx.nome}**:`,
          `**Bem(ns) penhorado(s):** ${bem}.`,
          `**Avaliação:** Avalio o(s) bem(ns) acima descrito(s) em ${valor}, considerando seu estado de conservação e o valor de mercado.`,
          `**Depósito:** Ato contínuo, nomeei como **DEPOSITÁRIO FIEL** o(a) Sr.(a) **${depNome}**, que aceitou o encargo e assinou o presente Auto, comprometendo-se a guardar e conservar o(s) bem(ns) sob as penas da lei.`
        ];
      }
    },
    {
      id: 'penhora_pos_recusa_depositario',
      categoria: 'penhora_positiva',
      label: 'Auto Positivo — Recusa de assinatura do depositário',
      descricao: 'Penhora e avaliação efetivadas com certificação de recusa de assinatura pelo depositário.',
      docKind: 'AUTO',
      docTitle: 'AUTO DE PENHORA, AVALIAÇÃO E DEPÓSITO',
      fields: ['penhora'],
      requiresDepositarioSignature: false,
      buildBody(ctx) {
        const bem = (ctx.dyn.descricaoBem || '').trim() || '[DESCRIÇÃO DOS BENS]';
        const valor = formatValorComExtenso(ctx);
        const depNome = (ctx.dyn.depositarioNome || '').trim() || ctx.nome;
        return [
          `No dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}, e procedi à **PENHORA E AVALIAÇÃO** do(s) seguinte(s) bem(ns) pertencente(s) a ${ctx.tratamento} **${ctx.nome}**:`,
          `**Bem(ns) penhorado(s):** ${bem}.`,
          `**Avaliação:** Avalio o(s) bem(ns) descrito(s) em ${valor}.`,
          `**Depósito e Recusa:** Constituí como **DEPOSITÁRIO FIEL** o(a) Sr.(a) **${depNome}**, cientificando-o(a) dos deveres legais do encargo. Contudo, após tomar ciência do ato, **recusou-se a assinar o presente Auto**, fato que certifico sob a fé do meu ofício.`
        ];
      }
    },
    {
      id: 'penhora_pos_arresto',
      categoria: 'penhora_positiva',
      label: 'Auto de Arresto Executivo',
      descricao: 'Arresto de bens quando o executado não é encontrado (Art. 830 do CPC).',
      docKind: 'AUTO',
      docTitle: 'AUTO DE ARRESTO EXECUTIVO',
      fields: ['penhora'],
      requiresDepositarioSignature: true,
      buildBody(ctx) {
        const bem = (ctx.dyn.descricaoBem || '').trim() || '[DESCRIÇÃO DOS BENS]';
        const valor = formatValorComExtenso(ctx);
        const depNome = (ctx.dyn.depositarioNome || '').trim() || '[NOME DO DEPOSITÁRIO]';
        return [
          `No dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco} e, não encontrando pessoalmente ${ctx.tratamento} **${ctx.nome}**, procedi, nos termos do **art. 830 do CPC**, ao **ARRESTO** do(s) seguinte(s) bem(ns):`,
          `**Bem(ns) arrestado(s):** ${bem}.`,
          `**Valor estimado:** ${valor}.`,
          `**Depósito:** Nomeei como **DEPOSITÁRIO FIEL** o(a) Sr.(a) **${depNome}**, que assumiu o compromisso legal de guarda e conservação até ulterior deliberação judicial.`
        ];
      }
    },

    // PENHORA — NEGATIVO
    {
      id: 'penhora_neg_sem_bens',
      categoria: 'penhora_negativa',
      label: 'Não encontrados bens penhoráveis / Bem de Família',
      descricao: 'Inexistência de bens livres e desembaraçados ou apenas bens guarnecidos pela Lei 8.009/90.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}.`,
          `No local, **DEIXEI DE PROCEDER À PENHORA** em desfavor de ${ctx.tratamento} **${ctx.nome}** tendo em vista que não foram encontrados bens livres e desembaraçados passíveis de constrição judicial, guarnecendo o imóvel apenas móveis indispensáveis à residência (Lei nº 8.009/90).`,
          `Assim, devolvo o mandado para análise superior do juízo e me coloco à disposição para novas determinações.`
        ];
      }
    },
    {
      id: 'penhora_neg_nao_localizado',
      categoria: 'penhora_negativa',
      label: 'Executado não localizado no endereço',
      descricao: 'Executado não encontrado nem reside/funciona mais no endereço indicado.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}.`,
          `No local, **DEIXEI DE PROCEDER À PENHORA** em desfavor de ${ctx.tratamento} **${ctx.nome}** tendo em vista que o(a) executado(a) não foi localizado(a) no endereço indicado.`,
          `Assim, devolvo o mandado para análise superior do juízo e me coloco à disposição para novas determinações.`
        ];
      }
    },
    {
      id: 'penhora_neg_imovel_fechado',
      categoria: 'penhora_negativa',
      label: 'Imóvel fechado / sem acesso',
      descricao: 'Imóvel fechado e sem acesso para verificação de bens penhoráveis.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}.`,
          `No local, **DEIXEI DE PROCEDER À PENHORA** em desfavor de ${ctx.tratamento} **${ctx.nome}** tendo em vista que o imóvel encontrava-se fechado e sem acesso.`,
          `Assim, devolvo o mandado para análise superior do juízo e me coloco à disposição para novas determinações.`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
