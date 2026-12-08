/**
 * default_data.js
 * Dados padrão do Oficial de Justiça e listas auxiliares.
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
    { id: 'notificacao_positiva', label: 'Notificação / Intimação / Citação — Positivo' },
    { id: 'notificacao_negativa', label: 'Notificação / Intimação / Citação — Negativo' },
    { id: 'penhora_positiva', label: 'Penhora — Positivo' },
    { id: 'penhora_negativa', label: 'Penhora — Negativo' }
  ];

  const VINCULOS_TERCEIRO = [
    'familiar',
    'cônjuge',
    'porteiro(a)',
    'vizinho(a)',
    'secretário(a)',
    'funcionário(a)',
    'morador(a) do local'
  ];

  global.OficialDefaults = {
    DEFAULT_OFICIAL,
    CATEGORIAS_MODELOS,
    VINCULOS_TERCEIRO
  };
})(window);
