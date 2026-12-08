/**
 * citacao_intimacao.js
 * Modelos da categoria: Citação e Intimação.
 */
(function (global) {
  'use strict';

  const modelos = [
    {
      id: 'citacao_positiva_assinou',
      categoria: 'citacao_intimacao',
      label: 'Positiva Pessoal (Assinou contrafé)',
      descricao: 'Cumprimento pessoal com leitura do mandado, entrega de contrafé e assinatura de ciência.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, dirigi-me ao endereço **${ctx.endereco}**, no dia ${ctx.dataExtenso}, ${ctx.asHora}, e ali sendo, após as formalidades legais, procedi à **${ctx.tipoAto.toUpperCase()}** pessoal de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, dando-lhe integral ciência do inteiro teor do mandado, fazendo-lhe a leitura respectiva, entregando-lhe a contrafé e cópias que o acompanham, do que bem ciente ficou, exarando sua assinatura no mandado.`
        ];
      }
    },
    {
      id: 'citacao_positiva_recusa',
      categoria: 'citacao_intimacao',
      label: 'Positiva Pessoal (Recusou-se a assinar)',
      descricao: 'Cumprimento pessoal em que a parte tomou ciência, mas recusou-se a apor assinatura.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: [],
      buildBody(ctx) {
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, dirigi-me ao endereço **${ctx.endereco}**, no dia ${ctx.dataExtenso}, ${ctx.asHora}, e ali sendo, encontrei pessoalmente ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, a quem dei integral ciência do teor do mandado para fins de **${ctx.tipoAto.toUpperCase()}**, procedendo à sua leitura e oferecendo-lhe a respectiva contrafé.`,
          `Certifico, outrossim, que, embora devidamente ciente do ato, ${ctx.pronome} **recusou-se a exarar sua assinatura** na nota de ciência, ficando o ato plenamente aperfeiçoado nos termos do art. 251, inciso I, do Código de Processo Civil.`
        ];
      }
    },
    {
      id: 'citacao_positiva_pj',
      categoria: 'citacao_intimacao',
      label: 'Positiva Pessoa Jurídica (Recebido por representante/funcionário)',
      descricao: 'Cumprimento em sede de Pessoa Jurídica na pessoa de representante legal, gerente ou funcionário.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pj'],
      buildBody(ctx) {
        const recebedor = ctx.dyn.pjRecebedor || '[NOME DO RECEBEDOR]';
        const cargo = ctx.dyn.pjCargo || '[CARGO/VÍNCULO]';
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, dirigi-me ao endereço **${ctx.endereco}**, no dia ${ctx.dataExtenso}, ${ctx.asHora}, e ali sendo, procedi à **${ctx.tipoAto.toUpperCase()}** da pessoa jurídica **${ctx.nome}**${ctx.docSuffix}, na pessoa de **${recebedor}**, na qualidade de **${cargo}**, que recebeu o mandado, tomou ciência de todo o seu teor, recebeu a contrafé e apôs sua assinatura.`
        ];
      }
    },
    {
      id: 'citacao_positiva_eletronica',
      categoria: 'citacao_intimacao',
      label: 'Positiva Eletrônica (WhatsApp / E-mail)',
      descricao: 'Cumprimento por meio eletrônico com confirmação inequívoca de recebimento.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['eletronica'],
      buildBody(ctx) {
        const meio = ctx.dyn.meioEletronico || 'WhatsApp';
        const contato = ctx.dyn.contatoEletronico || '[TELEFONE OU E-MAIL]';
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, no dia ${ctx.dataExtenso}, ${ctx.asHora}, procedi à **${ctx.tipoAto.toUpperCase()}** de ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, por meio eletrônico (**${meio}**), através do contato **${contato}**, encaminhando cópia integral do mandado e documentos anexos.`,
          `Certifico ainda que houve confirmação inequívoca de recebimento e leitura por parte do destinatário, ficando o ato devidamente cumprido, conforme comprovante que segue anexo aos autos.`
        ];
      }
    },
    {
      id: 'citacao_hora_certa',
      categoria: 'citacao_intimacao',
      label: 'Citação com Hora Certa (Arts. 252-253 CPC)',
      descricao: 'Suspeita de ocultação após tentativas anteriores, com intimação de pessoa da família/vizinho para retorno.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO — CITAÇÃO POR HORA CERTA',
      fields: ['hora_certa'],
      buildBody(ctx) {
        const t1 = ctx.utils.formatDateTimeInline(ctx.dyn.t1Data, ctx.dyn.t1Hora);
        const t2 = ctx.utils.formatDateTimeInline(ctx.dyn.t2Data, ctx.dyn.t2Hora);
        const advertido = ctx.dyn.hcAdvertido || '[NOME DA PESSOA ADVERTIDA]';
        const docAdvertido = ctx.dyn.hcDocAdvertido ? `, portador(a) do documento ${ctx.dyn.hcDocAdvertido}` : '';
        const retorno = ctx.utils.formatDateTimeInline(ctx.dyn.hcRetornoData, ctx.dyn.hcRetornoHora);
        return [
          `**CERTIFICO e dou fé** que, em cumprimento ao r. Mandado retro, compareci ao endereço **${ctx.endereco}** em duas oportunidades anteriores — em **${t1}** e em **${t2}** — sem lograr êxito em encontrar pessoalmente ${ctx.tratamento} **${ctx.nome}**${ctx.docSuffix}, havendo fundada suspeita de ocultação para furtar-se ao ato processual.`,
          `Assim, nos termos do **art. 252 do Código de Processo Civil**, intimei **${advertido}**${docAdvertido}, cientificando-o(a) de que retornaria no dia **${retorno}** a fim de efetuar a citação.`,
          `Retornando na data e hora designadas (${ctx.dataExtenso}, ${ctx.asHora}) e novamente não encontrando ${ctx.destinatario}, dei por feita a **CITAÇÃO POR HORA CERTA**, deixando a contrafé com a pessoa acima identificada, na forma do **art. 253 do CPC**.`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
