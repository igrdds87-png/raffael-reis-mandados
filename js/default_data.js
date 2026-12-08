/**
 * default_data.js
 * Dados padrão do Oficial de Justiça, categorias e listas auxiliares.
 */
(function (global) {
  'use strict';

  const DEFAULT_OFICIAL = {
    nome: 'Raffael Reis',
    cargo: 'Oficial de Justiça',
    matricula: '',
    comarca: 'Macapá/AP',
    juizo: 'Central de Mandados'
  };

  const CATEGORIAS_MODELOS = [
    { id: 'citacao_intimacao', label: 'Citação e Intimação' },
    { id: 'diligencias_negativas', label: 'Diligências Negativas' },
    { id: 'penhora_avaliacao', label: 'Penhora, Avaliação e Arresto (Arts. 829-846 CPC)' },
    { id: 'busca_constatacao', label: 'Busca e Apreensão / Constatação / Posse' }
  ];

  const TIPOS_ATO = [
    { value: 'Citação', label: 'Citação' },
    { value: 'Intimação', label: 'Intimação' },
    { value: 'Citação e Intimação', label: 'Citação e Intimação' },
    { value: 'Notificação', label: 'Notificação' }
  ];

  const VINCULOS_INFORMANTE = [
    'Vizinho(a)',
    'Porteiro(a)',
    'Atual morador(a)',
    'Síndico(a)',
    'Familiar',
    'Funcionário(a) do local',
    'Comerciante próximo'
  ];

  const MEIOS_ELETRONICOS = [
    'WhatsApp',
    'E-mail institucional',
    'WhatsApp e E-mail'
  ];

  global.OficialDefaults = {
    DEFAULT_OFICIAL,
    CATEGORIAS_MODELOS,
    TIPOS_ATO,
    VINCULOS_INFORMANTE,
    MEIOS_ELETRONICOS
  };
})(window);
