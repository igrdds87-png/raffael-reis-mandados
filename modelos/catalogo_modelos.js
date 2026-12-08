/**
 * catalogo_modelos.js
 * Registrador central de modelos de Certidões e Autos (window.OficialModelos).
 */
(function (global) {
  'use strict';

  const registry = new Map();
  const orderedIds = [];

  function register(modelo) {
    if (!modelo || !modelo.id) return;
    if (!registry.has(modelo.id)) {
      orderedIds.push(modelo.id);
    }
    registry.set(modelo.id, modelo);
  }

  function registerMany(list) {
    if (!Array.isArray(list)) return;
    list.forEach(register);
  }

  function getById(id) {
    return registry.get(id) || null;
  }

  function getAll() {
    return orderedIds.map((id) => registry.get(id));
  }

  function getGroupedByCategory() {
    const categorias = (global.OficialDefaults && global.OficialDefaults.CATEGORIAS_MODELOS) || [];
    const map = new Map();
    categorias.forEach((cat) => {
      map.set(cat.id, { id: cat.id, label: cat.label, items: [] });
    });

    getAll().forEach((modelo) => {
      if (!map.has(modelo.categoria)) {
        map.set(modelo.categoria, { id: modelo.categoria, label: modelo.categoria, items: [] });
      }
      map.get(modelo.categoria).items.push(modelo);
    });

    return Array.from(map.values()).filter((g) => g.items.length > 0);
  }

  global.OficialModelos = {
    register,
    registerMany,
    getById,
    getAll,
    getGroupedByCategory
  };
})(window);
