/**
 * default_data.js
 * Dados padrão do Oficial de Justiça, categorias de Notificação e listas auxiliares.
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
    { id: 'notificacao_positiva', label: 'Notificação Positiva (Audiência)' },
    { id: 'notificacao_negativa', label: 'Notificação Negativa' }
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
