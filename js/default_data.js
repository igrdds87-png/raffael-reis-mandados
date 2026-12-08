/**
 * default_data.js
 * Dados padrão do Oficial de Justiça e listas auxiliares reais.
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

  const VINCULOS_TERCEIRO = [
    'marido',
    'esposa',
    'mãe',
    'pai',
    'filho(a)',
    'irmão(ã)',
    'vizinho(a)',
    'porteiro(a)',
    'familiar'
  ];

  global.OficialDefaults = {
    DEFAULT_OFICIAL,
    VINCULOS_TERCEIRO
  };
})(window);
