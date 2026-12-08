/**
 * penhora_oficial.js
 * GRUPO 2: PENHORA (2A Móveis/Veículo, 2B Imóveis, 2C Créditos/Salário, 2D Penhora Geral Negativa).
 */
(function (global) {
  'use strict';

  function formatValor(ctx, valStr) {
    const v = (valStr || '').trim();
    if (!v) return 'R$ [VALOR] ([VALOR_EXTENSO])';
    const ext = ctx.utils.valorMonetarioPorExtenso(v);
    return ext ? `R$ ${v} (${ext})` : `R$ ${v}`;
  }

  const modelos = [
    /* ======================================================================
       2A. PENHORA POSITIVA — MÓVEIS / VEÍCULO
       ====================================================================== */
    {
      id: 'pen_pos_movel_maquinario',
      grupo: 'penhora',
      subgrupo: 'moveis',
      resultado: 'positivo',
      label: 'Bem móvel / Maquinário',
      descricao: 'Penhora e avaliação de bem móvel ou maquinário com nomeação de depositário fiel.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pen_movel'],
      buildBody(ctx) {
        const atend = ctx.utils.trimTrailingDots(ctx.dyn.atendente) || '[ATENDENTE]';
        const adv = ctx.utils.trimTrailingDots(ctx.dyn.advogadoInd);
        const bem = ctx.utils.trimTrailingDots(ctx.dyn.descricaoBem) || '[DESCRICAO_BEM]';
        const val = formatValor(ctx, ctx.dyn.valorBem);
        const dep = ctx.utils.trimTrailingDots(ctx.dyn.depositarioNome) || '[DEPOSITARIO]';
        const cpf = (ctx.dyn.depositarioCpf || '').trim() || '[CPF_DEP]';
        const rg = (ctx.dyn.depositarioRg || '').trim() || '[RG_DEP]';
        const cargoDep = (ctx.dyn.depositarioCargo || '').trim();
        const advTrecho = adv
          ? ` Em contato com o(a) advogado(a) ${adv}, foi indicado à penhora o bem abaixo descrito.`
          : '';
        const cargoTrecho = cargoDep ? ` (${cargoDep})` : '';

        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, fui atendido por ${atend}, o(a) qual, após tomar ciência acerca do conteúdo da presente ordem de penhora, franqueou minha entrada no imóvel.${advTrecho} Desta feita, **PENHOREI**: ${bem}. **AVALIAÇÃO** - Considerando o preço médio praticado no mercado, avalio o bem em ${val}. No ato, nomeei como **DEPOSITÁRIO FIEL** ${dep}${cargoTrecho}, CPF nº ${cpf}, RG nº ${rg}, o(a) qual recebeu cópia do mandado e do auto de penhora, bem como ficou ciente acerca do prazo para embargos. Seguem, em anexo, registro fotográfico e cópias do recibo e do auto de penhora. Devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'pen_pos_veiculo',
      grupo: 'penhora',
      subgrupo: 'moveis',
      resultado: 'positivo',
      label: 'Veículo',
      descricao: 'Penhora e avaliação de veículo com cláusula de não remoção ao depósito judicial.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pen_veiculo'],
      buildBody(ctx) {
        const atend = ctx.utils.trimTrailingDots(ctx.dyn.atendente) || '[ATENDENTE]';
        const desc = ctx.utils.trimTrailingDots(ctx.dyn.descricaoVeiculo) || '[DESCRICAO_VEICULO]';
        const val = formatValor(ctx, ctx.dyn.valorBem);
        const dep = ctx.utils.trimTrailingDots(ctx.dyn.depositarioNome) || '[DEPOSITARIO]';
        const cpf = (ctx.dyn.depositarioCpf || '').trim() || '[CPF_DEP]';
        const rg = (ctx.dyn.depositarioRg || '').trim() || '[RG_DEP]';
        const estadoVeic = ctx.dyn.estadoVeiculo === 'inoperante' ? 'inoperante' : 'funcionamento';
        const justificativa =
          estadoVeic === 'inoperante'
            ? 'uma vez que ele encontra-se inoperante e sua remoção demandaria custos elevados e desnecessários ao erário, em razão do transporte especializado que seria exigido'
            : 'uma vez que a remoção demandaria custos elevados e desnecessários ao erário, em razão do transporte especializado que seria exigido';

        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, fui atendido por ${atend}, o(a) qual tomou ciência acerca da presente ordem de penhora. Desta feita, **PENHOREI** o veículo assim descrito: ${desc}. **AVALIAÇÃO** - Considerando o preço médio praticado no mercado, avalio o veículo em ${val}.`,
          `No ato, nomeei como **DEPOSITÁRIO FIEL** ${dep}, CPF nº ${cpf}, RG nº ${rg}, o(a) qual recebeu cópia do mandado e do auto de penhora, bem como ficou ciente acerca do prazo para embargos. Deixei de remover o veículo para o depósito judicial, ${justificativa}, revelando-se mais conveniente que o bem permaneça sob a guarda do(a) depositário(a) fiel para sua preservação.`,
          `Seguem, em anexo, registro fotográfico e cópias do recibo e do auto de penhora. Devolvo o mandado devidamente cumprido.`
        ];
      }
    },

    /* ======================================================================
       2B. PENHORA — IMÓVEIS (POSITIVA E NEGATIVA)
       ====================================================================== */
    {
      id: 'pen_imovel_pos_desocupado',
      grupo: 'penhora',
      subgrupo: 'imoveis',
      resultado: 'positivo',
      label: 'Imóvel desocupado / Terreno',
      descricao: 'Penhora de imóvel desocupado ou terreno com comunicação ao Cartório de Imóveis.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pen_imovel_cartorio'],
      buildBody(ctx) {
        const cartorio = (ctx.dyn.cartorioImoveis || '').trim() || '[CARTORIO_IMOVEIS]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, constatei tratar-se de imóvel desocupado/terreno e procedi à **PENHORA** conforme Auto de Penhora em anexo, deixando de nomear depositário fiel em razão de o imóvel encontrar-se desocupado.`,
          `Em seguida, comuniquei o ${cartorio} para os devidos fins registrais. Seguem, em anexo, fotografias externas, cópia do recibo e do auto de penhora. Devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'pen_imovel_pos_arrombamento',
      grupo: 'penhora',
      subgrupo: 'imoveis',
      resultado: 'positivo',
      label: 'Com Arrombamento',
      descricao: 'Cumprimento de ordem de arrombamento com chaveiro, oficial acompanhante e testemunha.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pen_arrombamento'],
      buildBody(ctx) {
        const datasAnt = (ctx.dyn.datasAnteriores || '').trim() || '[DATAS_ANTERIORES]';
        const oficialAcomp = (ctx.dyn.oficialAcompanhante || '').trim() || '[OFICIAL_ACOMPANHANTE]';
        const advExeq = (ctx.dyn.advogadosExequente || '').trim() || '[ADVOGADOS_EXEQUENTE]';
        const testViz = (ctx.dyn.testemunhaVizinha || '').trim() || '[TESTEMUNHA_VIZINHA]';
        const telExec = (ctx.dyn.telCienciaExecutado || '').trim() || '[TELEFONE_EXECUTADO]';
        const qtdFotos = (ctx.dyn.qtdFotos || '').trim() || '[QTD_FOTOS]';

        return [
          `Certifico que, após diligências anteriores nos dias ${datasAnt} em que o imóvel encontrava-se fechado, compareci no dia ${ctx.dataPontos}, às ${ctx.horaOficial}, ao endereço ${ctx.endereco}, em cumprimento ao mandado Id ${ctx.mandadoId}, para efetivação da ordem de **ARROMBAMENTO** na presença do(a) Oficial(a) de Justiça acompanhante ${oficialAcomp}, dos advogados do exequente (${advExeq}) e de profissional chaveiro.`,
          `Realizada a abertura do imóvel sem danos, procedi à vistoria interna com registro de ${qtdFotos} fotografias, efetuando a penhora do bem e posteriormente o trancamento regular do imóvel. Colhi a assinatura de contrafé da testemunha vizinha ${testViz} e dei ciência telefônica a ${ctx.executado} **${ctx.nome}** através do número ${telExec}.`,
          `Deixei de promover a averbação em razão da ausência de matrícula informada nos autos e deixei de nomear depositário fiel por encontrar-se o imóvel desocupado. Seguem anexos: 1) Registro fotográfico (${qtdFotos} fotos); 2) Cópia do recibo/contrafé; 3) Auto de Penhora. Devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'pen_imovel_neg_cartorio_iptu',
      grupo: 'penhora',
      subgrupo: 'imoveis',
      resultado: 'negativo',
      label: 'Imóvel não pertence ao executado (Cartório x IPTU)',
      descricao: 'Divergência entre certidão do Cartório de Imóveis e cadastro de IPTU.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pen_imovel_neg_iptu'],
      buildBody(ctx) {
        const datasAnt = (ctx.dyn.datasAnteriores || '').trim() || '[DATAS_ANTERIORES]';
        const dataEnc = ctx.dyn.dataEncontroMorador
          ? ctx.utils.formatDatePontos(ctx.dyn.dataEncontroMorador)
          : ctx.dataPontos;
        const cartorio = (ctx.dyn.cartorioCertidao || '').trim() || '[CARTORIO_CERTIDAO]';
        const prop = (ctx.dyn.proprietarioRegistral || '').trim() || '[PROPRIETARIO_REGISTRAL]';

        return [
          `Certifico que, após diligências anteriores nos dias ${datasAnt} em que o imóvel encontrava-se fechado, retornei ao endereço ${ctx.endereco} no dia ${dataEnc}, às ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}.`,
          `Na ocasião, o morador apresentou Certidão emitida pelo ${cartorio} indicando que a propriedade do imóvel pertence a **${prop}**, divergindo da Inscrição Cadastral de IPTU da Prefeitura que subsidiou a presente ordem.`,
          `Desse modo, **DEIXEI, POR ORA, DE PENHORAR** o imóvel e submeto o expediente ao juízo para deliberação superior.`
        ];
      }
    },

    /* ======================================================================
       2C. PENHORA — CRÉDITOS / SALÁRIO
       ====================================================================== */
    {
      id: 'pen_creditos_pos',
      grupo: 'penhora',
      subgrupo: 'creditos',
      resultado: 'positivo',
      label: 'Penhora de Créditos — Positiva',
      descricao: 'Intimação de órgão ou terceiro para retenção de créditos em favor da execução.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pen_creditos_pos'],
      buildBody(ctx) {
        const rep = (ctx.dyn.repOrgao || '').trim() || '[REPRESENTANTE]';
        const cargo = (ctx.dyn.repCargo || '').trim();
        const obj = (ctx.dyn.objetoRetencao || '').trim() || '[OBJETO_RETENCAO]';
        const cargoTrecho = cargo ? `, ${cargo}` : '';

        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, **INTIMEI** a destinatária **${ctx.nome}** por meio de ${rep}${cargoTrecho} para promover a retenção de créditos (${obj}) em benefício das partes executadas, que ficou ciente, assinou recibo e aceitou contrafé. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'pen_salario_pos',
      grupo: 'penhora',
      subgrupo: 'creditos',
      resultado: 'positivo',
      label: 'Penhora de Salário — Positiva',
      descricao: 'Intimação do órgão/empregador para desconto salarial e comprovação de depósitos.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pen_salario_pos'],
      buildBody(ctx) {
        const rep = (ctx.dyn.repOrgao || '').trim() || '[REPRESENTANTE]';
        const cargo = (ctx.dyn.repCargo || '').trim();
        const cpf = (ctx.dyn.repCpf || '').trim();
        const obj = (ctx.dyn.objetoOrdem || '').trim() || 'comprovação dos depósitos/desconto salarial';
        const cargoTrecho = cargo ? `, ${cargo}` : '';
        const cpfTrecho = cpf ? `, CPF nº ${cpf}` : '';

        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, **INTIMEI** a destinatária **${ctx.nome}** por meio de ${rep}${cargoTrecho}${cpfTrecho} acerca do inteiro teor do mandado (${obj}), que ficou ciente, assinou recibo e aceitou contrafé. Assim, devolvo o mandado devidamente cumprido.`
        ];
      }
    },
    {
      id: 'pen_salario_neg_desligado',
      grupo: 'penhora',
      subgrupo: 'creditos',
      resultado: 'negativo',
      label: 'Penhora de Salário — Negativa (Executado desligado)',
      descricao: 'Empregador informa desligamento/exoneração do executado.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pen_salario_neg'],
      buildBody(ctx) {
        const rep = (ctx.dyn.repOrgao || '').trim() || '[REPRESENTANTE]';
        const cargo = (ctx.dyn.repCargo || '').trim();
        const execNome = (ctx.dyn.execDesligadoNome || '').trim() || '[EXECUTADO]';
        const execCpf = (ctx.dyn.execDesligadoCpf || '').trim() || '[CPF]';
        const perc = (ctx.dyn.percentualOrdem || '').trim() || '[PERCENTUAL]';
        const dataDesl = (ctx.dyn.dataDesligamento || '').trim() || '[DATA_DESLIGAMENTO]';
        const cargoTrecho = cargo ? `, ${cargo}` : '';

        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, intimei a destinatária **${ctx.nome}** por meio de ${rep}${cargoTrecho}, ocasião em que foi informada a impossibilidade de cumprimento da penhora de ${perc}% do salário, tendo em vista que **${execNome}**, CPF nº ${execCpf}, foi desligado(a)/exonerado(a) em ${dataDesl}. Assim, devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    },

    /* ======================================================================
       2D. PENHORA GERAL — NEGATIVA (10 MOTIVOS EXATOS)
       ====================================================================== */
    {
      id: 'pen_ger_neg_nao_atendido',
      grupo: 'penhora',
      subgrupo: 'geral_negativa',
      resultado: 'negativo',
      label: '1. Não atendido por ninguém',
      descricao: 'Tentativas em dias e horários diferentes sem atendimento no local.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['datas_tentativas'],
      buildBody(ctx) {
        const datas = (ctx.dyn.datasTentativas || '').trim() || '[DATAS_TENTATIVAS]';
        return [
          `Certifico que nos dias ${datas}, em horários diferentes, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. Todavia, em todas as oportunidades não fui atendido por ninguém. Desse modo, **DEIXEI DE PENHORAR** bens de ${ctx.executado} **${ctx.nome}**. Assim, devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    },
    {
      id: 'pen_ger_neg_nao_reside',
      grupo: 'penhora',
      subgrupo: 'geral_negativa',
      resultado: 'negativo',
      label: '2. Não reside no local',
      descricao: 'Executado não reside mais no endereço e não possui bens móveis no local.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['informante_simples'],
      buildBody(ctx) {
        const inf = (ctx.dyn.informanteNome || '').trim() || '[INFORMANTE]';
        const vinc = (ctx.dyn.informanteVinculo || '').trim();
        const vincTrecho = vinc ? `, ${vinc}` : '';
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, conversei com ${inf}${vincTrecho}, que informou que ${ctx.executado} **${ctx.nome}** não reside mais no endereço e não possui qualquer bem móvel no local. Desse modo, **DEIXEI DE PENHORAR** bens. Assim, devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    },
    {
      id: 'pen_ger_neg_outra_empresa',
      grupo: 'penhora',
      subgrupo: 'geral_negativa',
      resultado: 'negativo',
      label: '3. Não funciona PJ / Outra empresa atua no local (sem sucessão)',
      descricao: 'Empresa diversa atua no local, sem decisão declarando sucessão empresarial.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['outra_empresa_cnpj'],
      buildBody(ctx) {
        const razao = (ctx.dyn.empresaAtualRazao || '').trim() || '[RAZAO_SOCIAL_ATUAL]';
        const cnpj = (ctx.dyn.empresaAtualCnpj || '').trim() || '[CNPJ_ATUAL]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, constatei que atua empresa diversa, qual seja, **${razao}**, CNPJ nº ${cnpj}, impossibilitando a penhora do "fluxo de caixa" ou de bens no endereço por ausência de decisão jurisdicional declarando "sucessão empresarial". Desse modo, **DEIXEI DE PENHORAR** bens de ${ctx.executado} **${ctx.nome}**. Assim, devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    },
    {
      id: 'pen_ger_neg_empresa_fechada',
      grupo: 'penhora',
      subgrupo: 'geral_negativa',
      resultado: 'negativo',
      label: '4. Empresa fechada por dias seguidos',
      descricao: 'Imóvel fechado, sem fachada e sem funcionários em dias seguidos.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['datas_tentativas', 'obs_bens_interior'],
      buildBody(ctx) {
        const datas = (ctx.dyn.datasTentativas || '').trim() || '[DATAS_TENTATIVAS]';
        const obsInt = (ctx.dyn.obsBensInterior || '').trim();
        const extra = obsInt ? ` Observou-se ainda: ${obsInt}.` : '';
        return [
          `Certifico que nos dias ${datas}, em horários diversos, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. Em todas as oportunidades, o imóvel encontrava-se fechado, sem fachada e sem funcionários.${extra} Desse modo, **DEIXEI DE PENHORAR** bens de ${ctx.executado} **${ctx.nome}**. Assim, devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    },
    {
      id: 'pen_ger_neg_empresa_nao_funciona',
      grupo: 'penhora',
      subgrupo: 'geral_negativa',
      resultado: 'negativo',
      label: '5. Empresa não funciona no endereço',
      descricao: 'Executada não funciona no local e é desconhecida pelos lojistas vizinhos.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['empresas_perimetro'],
      buildBody(ctx) {
        const per = (ctx.dyn.empresasPerimetro || '').trim() || '[EMPRESAS_PERIMETRO]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, constatei que a executada **${ctx.nome}** não funciona no endereço, onde exercem atividades no perímetro ${per}, cujos lojistas vizinhos declararam desconhecê-la. Desse modo, **DEIXEI DE PENHORAR** bens. Assim, devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    },
    {
      id: 'pen_ger_neg_produto_insuficiente',
      grupo: 'penhora',
      subgrupo: 'geral_negativa',
      resultado: 'negativo',
      label: '6. Produto da alienação insuficiente (Art. 836, caput, CPC)',
      descricao: 'Bens de baixo valor venal insuficientes para garantir o débito.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pen_art836'],
      buildBody(ctx) {
        const bens = (ctx.dyn.bensEncontrados || '').trim() || '[BENS_ENCONTRADOS]';
        const valExec = (ctx.dyn.valorExecucao || '').trim() || '[VALOR_EXECUCAO]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, encontrei apenas ${bens}, bens de baixo valor venal, insuficientes para garantir o débito exequendo de R$ ${valExec}. Desse modo, com fundamento no **art. 836, caput, do Código de Processo Civil**, **DEIXEI DE PENHORAR** bens de ${ctx.executado} **${ctx.nome}**. Assim, devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    },
    {
      id: 'pen_ger_neg_bens_lar',
      grupo: 'penhora',
      subgrupo: 'geral_negativa',
      resultado: 'negativo',
      label: '7. Bens que guarnecem o lar e produto insuficiente (Art. 833, II c/c Art. 836, CPC)',
      descricao: 'Encontrados apenas utensílios domésticos que guarnecem o lar.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['valor_execucao'],
      buildBody(ctx) {
        const valExec = (ctx.dyn.valorExecucao || '').trim() || '[VALOR_EXECUCAO]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, encontrei apenas utensílios domésticos que guarnecem o lar, insuficientes frente ao débito de R$ ${valExec}. Desse modo, com fundamento no **art. 833, II, c/c art. 836, caput, ambos do Código de Processo Civil**, **DEIXEI DE PENHORAR** bens de ${ctx.executado} **${ctx.nome}**. Assim, devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    },
    {
      id: 'pen_ger_neg_local_abandonado',
      grupo: 'penhora',
      subgrupo: 'geral_negativa',
      resultado: 'negativo',
      label: '8. Local abandonado',
      descricao: 'Imóvel fechado com aspecto de abandono e sem funcionamento empresarial.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['datas_tentativas'],
      buildBody(ctx) {
        const datas = (ctx.dyn.datasTentativas || '').trim() || '[DATAS_TENTATIVAS]';
        return [
          `Certifico que nos dias ${datas}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. No local, constatei imóvel fechado, com aspecto de abandono e sem funcionamento empresarial. Desse modo, **DEIXEI DE PENHORAR** bens de ${ctx.executado} **${ctx.nome}**. Assim, devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    },
    {
      id: 'pen_ger_neg_endereco_nao_encontrado',
      grupo: 'penhora',
      subgrupo: 'geral_negativa',
      resultado: 'negativo',
      label: '9. Endereço não encontrado',
      descricao: 'Percorrida toda a extensão da via sem localizar número nem nome fantasia.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['pen_end_nao_encontrado'],
      buildBody(ctx) {
        const num = (ctx.dyn.numeracaoNaoLocalizada || '').trim() || '[NUMERACAO]';
        const fant = (ctx.dyn.nomeFantasia || '').trim() || '[NOME_FANTASIA]';
        return [
          `Certifico que no dia ${ctx.dataPontos}, por volta das ${ctx.horaOficial}, em cumprimento ao mandado Id ${ctx.mandadoId}, compareci ao endereço ${ctx.endereco}. Todavia, após percorrer toda a extensão da via, não localizei a numeração "${num}" nem referência ao nome fantasia "${fant}". Desse modo, **DEIXEI DE PENHORAR** bens de ${ctx.executado} **${ctx.nome}**. Assim, devolvo o mandado para deliberação superior do juízo.`
        ];
      }
    },
    {
      id: 'pen_ger_neg_acordo',
      grupo: 'penhora',
      subgrupo: 'geral_negativa',
      resultado: 'negativo',
      label: '10. Acordo processual',
      descricao: 'Aceitação de proposta de acordo nos autos.',
      docKind: 'CERTIDAO',
      docTitle: 'CERTIDÃO',
      fields: ['id_acordo'],
      buildBody(ctx) {
        const idAcordo = (ctx.dyn.idAcordo || '').trim() || '[ID_ACORDO]';
        return [
          `Certifico que, por ora, **DEIXEI DE PENHORAR** bens pertencentes ao destinatário do presente mandado Id ${ctx.mandadoId}, tendo em vista a aceitação da proposta de acordo (Id ${idAcordo}). Assim, devolvo o mandado ao juízo.`
        ];
      }
    }
  ];

  global.OficialModelos.registerMany(modelos);
})(window);
