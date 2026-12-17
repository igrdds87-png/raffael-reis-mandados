/**
 * app.js
 * Controlador principal: navegação entre telas (Início -> Splash -> PIN -> Bancada),
 * animação de duplo ciclo da Balança, proteção por PIN de 6 dígitos com SHA-256,
 * tema Dourado Pastel / Branco & Preto, persistência local contra desligamento
 * e cópia dupla para o PJe.
 */
(function (global) {
  'use strict';

  const LS_OFICIAL_KEY = 'raffael_reis_oficial_cfg_v1';
  const LS_DRAFT_KEY = 'raffael_reis_diligencia_draft_v2';
  const LS_PIN_HASH_KEY = 'raffael_reis_pin_hash_v1';
  const LS_THEME_KEY = 'raffael_reis_theme_mode_v1';

  // Salt e hash SHA-256 do PIN inicial (nenhum PIN em texto puro no código)
  const PIN_SALT = 'IGRDDS::RR::';
  const DEFAULT_PIN_HASH = '8c5de3415e5714f54a98656b0f990ef6406f66dbabb7a11ba2bb34f53c79116f';

  const utils = global.OficialUtils;
  const defaults = global.OficialDefaults;
  const modelosApi = global.OficialModelos;
  const engine = global.OficialPromptEngine;

  let currentScreen = 'landing';
  let currentStep = 1;
  let oficialCfg = loadOficialConfig();
  let state = loadDraftState();
  let currentTheme = detectInitialTheme();

  function getStoredThemePreference() {
    try {
      const saved = localStorage.getItem(LS_THEME_KEY);
      return saved === 'dark' || saved === 'light' ? saved : null;
    } catch (_) {
      return null;
    }
  }

  function getSystemTheme() {
    if (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function detectInitialTheme() {
    return getStoredThemePreference() || getSystemTheme();
  }

  function applyThemeMode(mode, persistManual) {
    currentTheme = mode === 'dark' ? 'dark' : 'light';
    if (currentTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute('content', currentTheme === 'dark' ? '#0E1015' : '#FFFFFF');
    }

    if (persistManual) {
      try {
        localStorage.setItem(LS_THEME_KEY, currentTheme);
      } catch (_) {}
    }
  }

  function watchSystemThemeChanges() {
    if (!global.matchMedia) return;
    const mq = global.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e) => {
      if (!getStoredThemePreference()) {
        applyThemeMode(e.matches ? 'dark' : 'light', false);
      }
    };
    if (mq.addEventListener) {
      mq.addEventListener('change', handler);
    } else if (mq.addListener) {
      mq.addListener(handler);
    }
  }

  /* ========================================================================
     SHA-256 (Web Crypto com fallback puro em JS para file://)
     ======================================================================== */
  function sha256Fallback(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const maxWord = Math.pow(2, 32);
    const words = [];
    const asciiBitLength = ascii.length * 8;
    const hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};

    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    ascii += '\x80';
    while ((ascii.length % 64) - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash.unshift((temp1 + temp2) | 0);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }

    let result = '';
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  async function computePinHash(pin) {
    const payload = PIN_SALT + String(pin || '');
    if (global.crypto && global.crypto.subtle) {
      try {
        const data = new TextEncoder().encode(payload);
        const buf = await global.crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      } catch (_) {}
    }
    return sha256Fallback(payload);
  }

  function getStoredPinHash() {
    try {
      return localStorage.getItem(LS_PIN_HASH_KEY) || DEFAULT_PIN_HASH;
    } catch (_) {
      return DEFAULT_PIN_HASH;
    }
  }

  function savePinHash(hash) {
    try {
      localStorage.setItem(LS_PIN_HASH_KEY, hash);
    } catch (_) {}
  }

  /* ========================================================================
     PERSISTÊNCIA LOCAL (sobrevive a desligamento/fechamento, sem nuvem)
     ======================================================================== */
  function loadOficialConfig() {
    try {
      const raw = localStorage.getItem(LS_OFICIAL_KEY);
      if (raw) {
        return Object.assign({}, defaults.DEFAULT_OFICIAL, JSON.parse(raw));
      }
    } catch (_) {}
    return Object.assign({}, defaults.DEFAULT_OFICIAL);
  }

  function saveOficialConfig(cfg) {
    oficialCfg = Object.assign({}, defaults.DEFAULT_OFICIAL, cfg);
    try {
      localStorage.setItem(LS_OFICIAL_KEY, JSON.stringify(oficialCfg));
    } catch (_) {}
    updateTopbarOficial();
  }

  function createEmptyDraft() {
    return {
      atoCategoria: 'comunicacao',
      subtipoAto: 'Notificação',
      penhoraCat: 'moveis',
      resultado: 'positivo',
      modeloId: 'com_pos_pessoal_pf',
      mandadoId: '',
      natureza: 'PF',
      nome: '',
      endereco: '',
      dataISO: utils.getTodayISO(),
      horaHHMM: utils.getNowTimeHHMM(),
      observacoes: '',
      dynamic: { assinouRecibo: 'sim', objetoModo: 'audiencia' },
      editorHtml: ''
    };
  }

  function loadDraftState() {
    try {
      const raw = localStorage.getItem(LS_DRAFT_KEY);
      if (raw) {
        return Object.assign(createEmptyDraft(), JSON.parse(raw));
      }
    } catch (_) {}
    return createEmptyDraft();
  }

  function saveDraftState() {
    try {
      localStorage.setItem(LS_DRAFT_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function clearDraftState() {
    try {
      localStorage.removeItem(LS_DRAFT_KEY);
    } catch (_) {}
    state = createEmptyDraft();
  }

  /* ========================================================================
     NAVEGAÇÃO ENTRE TELAS (Landing -> Splash -> PIN -> Workbench)
     ======================================================================== */
  const elLanding = document.getElementById('landing-screen');
  const elSplash = document.getElementById('splash-screen');
  const elSplashSvg = document.getElementById('splash-scale-svg');
  const elPinScreen = document.getElementById('pin-screen');
  const elWorkbench = document.getElementById('workbench-screen');

  function showScreen(target) {
    currentScreen = target;
    [elLanding, elSplash, elPinScreen, elWorkbench].forEach((el) => {
      el.classList.remove('screen--active', 'screen--fade-out');
      el.setAttribute('aria-hidden', 'true');
    });

    const map = {
      landing: elLanding,
      splash: elSplash,
      pin: elPinScreen,
      workbench: elWorkbench
    };
    const activeEl = map[target] || elLanding;
    activeEl.classList.add('screen--active');
    activeEl.setAttribute('aria-hidden', 'false');

    if (target === 'pin') {
      resetPinInputs();
      setTimeout(() => {
        if (pinDigits[0]) pinDigits[0].focus();
      }, 60);
    }
  }

  /**
   * Sequência da Splash em 2 Fases:
   * 1) Construção (0ms a 900ms)
   * 2) Pausa breve (900ms a 1200ms)
   * 3) Desconstrução (1200ms a 2000ms) -> Tela de PIN
   */
  function startSystemFlow() {
    if (currentScreen !== 'landing') return;
    showScreen('splash');

    elSplashSvg.classList.remove('is-building', 'is-deconstructing', 'is-fading');
    void elSplashSvg.offsetWidth;

    // Fase 1: Construção (0ms -> 900ms)
    elSplashSvg.classList.add('is-building');

    // Fase 2: Pausa (900ms -> 1200ms) e início da Desconstrução (1200ms -> 2000ms)
    setTimeout(() => {
      elSplashSvg.classList.remove('is-building');
      void elSplashSvg.offsetWidth;
      elSplashSvg.classList.add('is-deconstructing');
    }, 1200);

    // Leve redução de opacidade no fim da desconstrução e entrada no PIN
    setTimeout(() => {
      elSplashSvg.classList.add('is-fading');
      elSplash.classList.add('screen--fade-out');
      setTimeout(() => {
        showScreen('pin');
      }, 280);
    }, 1820);
  }

  /* ========================================================================
     TELA DE PIN (6 DÍGITOS)
     ======================================================================== */
  const elPinInputsWrap = document.getElementById('pin-inputs');
  const pinDigits = Array.from(document.querySelectorAll('.pin-digit'));
  const elPinError = document.getElementById('pin-error');

  function resetPinInputs() {
    pinDigits.forEach((inp) => {
      inp.value = '';
    });
    elPinError.textContent = '';
    elPinInputsWrap.classList.remove('is-shake');
  }

  async function validatePinIfComplete() {
    const code = pinDigits.map((i) => i.value).join('');
    if (code.length < 6) return;

    const hash = await computePinHash(code);
    if (hash === getStoredPinHash()) {
      elPinError.textContent = '';
      showScreen('workbench');
    } else {
      elPinError.textContent = 'Código PIN incorreto. Tente novamente.';
      elPinInputsWrap.classList.remove('is-shake');
      void elPinInputsWrap.offsetWidth;
      elPinInputsWrap.classList.add('is-shake');
      setTimeout(() => {
        pinDigits.forEach((inp) => (inp.value = ''));
        if (pinDigits[0]) pinDigits[0].focus();
      }, 380);
    }
  }

  function bindPinEvents() {
    pinDigits.forEach((inp, idx) => {
      inp.addEventListener('input', (e) => {
        const digit = utils.onlyDigits(e.target.value).slice(-1);
        e.target.value = digit;
        elPinError.textContent = '';
        if (digit && idx < pinDigits.length - 1) {
          pinDigits[idx + 1].focus();
        }
        validatePinIfComplete();
      });

      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !inp.value && idx > 0) {
          pinDigits[idx - 1].focus();
          pinDigits[idx - 1].value = '';
        }
      });

      inp.addEventListener('paste', (e) => {
        e.preventDefault();
        const pasted = utils.onlyDigits((e.clipboardData || window.clipboardData).getData('text')).slice(0, 6);
        if (!pasted) return;
        pasted.split('').forEach((ch, i) => {
          if (pinDigits[i]) pinDigits[i].value = ch;
        });
        const nextIdx = Math.min(pasted.length, pinDigits.length - 1);
        pinDigits[nextIdx].focus();
        validatePinIfComplete();
      });
    });

    document.getElementById('btn-pin-confirm').addEventListener('click', () => {
      const code = pinDigits.map((i) => i.value).join('');
      if (code.length < 6) {
        elPinError.textContent = 'Digite os 6 dígitos do código PIN.';
        return;
      }
      validatePinIfComplete();
    });

    document.getElementById('btn-pin-back').addEventListener('click', () => {
      showScreen('landing');
    });
  }

  /* ========================================================================
     ELEMENTOS DO FORMULÁRIO E TOPBAR
     ======================================================================== */
  const elTopbarName = document.getElementById('topbar-oficial-name');
  const elTopbarRole = document.getElementById('topbar-oficial-role');

  const elAtoBtns = document.querySelectorAll('.choice-btn[data-ato]');
  const elSubtipoComWrap = document.getElementById('subtipo-comunicacao-wrap');
  const elSubtipoBtns = document.querySelectorAll('.segmented-btn[data-subtipo]');
  const elSubtipoPenWrap = document.getElementById('subtipo-penhora-wrap');
  const elPenCatBtns = document.querySelectorAll('.segmented-btn[data-penhora-cat]');
  const elBlockResultado = document.getElementById('block-resultado');
  const elResultadoBtns = document.querySelectorAll('.choice-btn[data-resultado]');
  const elLabelNivel3 = document.getElementById('label-nivel3');
  const elLabelNivel4 = document.getElementById('label-nivel4');

  const elInputMandadoId = document.getElementById('input-mandado-id');
  const elNaturezaBtns = document.querySelectorAll('.segmented-btn[data-natureza]');
  const elLabelNome = document.getElementById('label-nome');
  const elInputNome = document.getElementById('input-nome');
  const elInputEndereco = document.getElementById('input-endereco');
  const elInputData = document.getElementById('input-data');
  const elInputHora = document.getElementById('input-hora');
  const elBtnNow = document.getElementById('btn-set-now');

  const elSelectModelo = document.getElementById('select-modelo');
  const elModeloDesc = document.getElementById('modelo-desc');
  const elDynamicContainer = document.getElementById('dynamic-fields-container');

  const elInputObs = document.getElementById('input-observacoes');
  const elBtnNew = document.getElementById('btn-new-mandado');
  const elBtnGenerate = document.getElementById('btn-generate-doc');

  const elDocBadge = document.getElementById('doc-type-badge');
  const elAuditBanner = document.getElementById('audit-banner');
  const elAuditList = document.getElementById('audit-list');
  const elDocEditor = document.getElementById('docPreview');
  const elToolbarBtns = document.querySelectorAll('#editor-toolbar .toolbar-btn[data-cmd]');
  const elBtnClearEditor = document.getElementById('btn-clear-editor');
  const elBtnCopyPje = document.getElementById('btn-copy-pje');
  const elBtnExportPdf = document.getElementById('btn-export-pdf');
  const elPdfPopover = document.getElementById('pdf-popover');
  const elBtnPdfDownload = document.getElementById('btn-pdf-download');
  const elBtnPdfEmail = document.getElementById('btn-pdf-email');
  const elBtnWordDownload = document.getElementById('btn-word-download');
  const elBtnWordEmail = document.getElementById('btn-word-email');

  // Modal Configurações
  const elModal = document.getElementById('settings-modal');
  const elCfgNome = document.getElementById('cfg-nome');
  const elCfgCargo = document.getElementById('cfg-cargo');
  const elCfgMatricula = document.getElementById('cfg-matricula');
  const elCfgComarca = document.getElementById('cfg-comarca');
  const elCfgJuizo = document.getElementById('cfg-juizo');
  const elCfgNewPin = document.getElementById('cfg-new-pin');
  const elCfgPinFeedback = document.getElementById('cfg-pin-feedback');

  function updateTopbarOficial() {
    if (elTopbarName) elTopbarName.textContent = oficialCfg.nome || 'Raffael Reis';
    if (elTopbarRole) elTopbarRole.textContent = oficialCfg.cargo || 'Oficial de Justiça';
  }

  /* ========================================================================
     FUNIL PROGRESSIVO (4 GRUPOS REAIS)
     ======================================================================== */
  function getFilteredModelos() {
    const all = modelosApi.getAll();
    if (state.atoCategoria === 'devolucao') {
      return all.filter((m) => m.grupo === 'devolucao');
    }
    if (state.atoCategoria === 'penhora') {
      if (state.penhoraCat === 'geral_negativa') {
        return all.filter((m) => m.grupo === 'penhora' && m.subgrupo === 'geral_negativa');
      }
      if (state.penhoraCat === 'moveis') {
        return all.filter((m) => m.grupo === 'penhora' && m.subgrupo === 'moveis');
      }
      return all.filter(
        (m) => m.grupo === 'penhora' && m.subgrupo === state.penhoraCat && m.resultado === state.resultado
      );
    }
    return all.filter((m) => m.grupo === state.atoCategoria && m.resultado === state.resultado);
  }

  function applyFunnelUI() {
    if (!['comunicacao', 'penhora', 'diligencia', 'devolucao'].includes(state.atoCategoria)) {
      state.atoCategoria = 'comunicacao';
    }
    if (!['moveis', 'imoveis', 'creditos', 'geral_negativa'].includes(state.penhoraCat)) {
      state.penhoraCat = 'moveis';
    }

    elAtoBtns.forEach((btn) => {
      const active = btn.dataset.ato === state.atoCategoria;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    elSubtipoComWrap.classList.toggle('is-hidden', state.atoCategoria !== 'comunicacao');
    elSubtipoBtns.forEach((btn) => {
      const active = btn.dataset.subtipo === state.subtipoAto;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    elSubtipoPenWrap.classList.toggle('is-hidden', state.atoCategoria !== 'penhora');
    elPenCatBtns.forEach((btn) => {
      const active = btn.dataset.penhoraCat === state.penhoraCat;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    // Oculta bloco Resultado em Devolução/Adm., Penhora Geral (Negativa) e Móveis/Veículo (sempre positivo)
    const hideResultado =
      state.atoCategoria === 'devolucao' ||
      (state.atoCategoria === 'penhora' &&
        (state.penhoraCat === 'geral_negativa' || state.penhoraCat === 'moveis'));
    elBlockResultado.classList.toggle('is-hidden', hideResultado);

    elResultadoBtns.forEach((btn) => {
      const active = btn.dataset.resultado === state.resultado;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (state.atoCategoria === 'devolucao') {
      elLabelNivel3.textContent = '2. Motivo Administrativo';
    } else if (state.atoCategoria === 'penhora' && state.penhoraCat === 'geral_negativa') {
      elLabelNivel3.textContent = '2. Motivo da Negativa';
    } else if (state.atoCategoria === 'penhora' && state.penhoraCat === 'moveis') {
      elLabelNivel3.textContent = '2. Modalidade de Cumprimento';
    } else {
      elLabelNivel3.textContent =
        state.resultado === 'negativo' ? '3. Motivo da Negativa' : '3. Modalidade de Cumprimento';
    }

    if (elLabelNivel4) {
      elLabelNivel4.textContent = hideResultado
        ? '3. Identificação do Mandado'
        : '4. Identificação do Mandado';
    }

    populateFilteredModelos();
  }

  function populateFilteredModelos() {
    const list = getFilteredModelos();
    elSelectModelo.innerHTML = '';
    list.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label;
      elSelectModelo.appendChild(opt);
    });

    const exists = list.some((m) => m.id === state.modeloId);
    if (!exists && list.length) {
      state.modeloId = list[0].id;
    }
    elSelectModelo.value = state.modeloId || '';
    renderDynamicFields();
  }

  /* ========================================================================
     CAMPOS DINÂMICOS CONDICIONAIS (DADOS COMPLEMENTARES)
     ======================================================================== */
  function renderDynamicFields() {
    const modelo = modelosApi.getById(state.modeloId);
    elModeloDesc.textContent = modelo ? modelo.descricao : '';
    elDocBadge.textContent = 'CERTIDÃO';

    const fields = (modelo && modelo.fields) || [];
    elDynamicContainer.innerHTML = '';
    if (!fields.length) return;

    const dyn = state.dynamic || {};
    const sections = [];

    // Objeto do Ato (Comunicação Positiva)
    if (fields.includes('objeto_ato')) {
      if (state.subtipoAto === 'Notificação') {
        const modo = dyn.objetoModo || 'audiencia';
        sections.push(`
          <div class="field-group">
            <span class="field-label">Objeto da Notificação</span>
            <div class="segmented">
              <button type="button" class="segmented-btn ${modo === 'audiencia' ? 'is-active' : ''}" data-obj-modo="audiencia">Audiência</button>
              <button type="button" class="segmented-btn ${modo === 'inteiro_teor' ? 'is-active' : ''}" data-obj-modo="inteiro_teor">Inteiro Teor</button>
            </div>
          </div>
          ${
            modo === 'audiencia'
              ? `<div class="field-group">
                   <label for="dyn-data-audiencia" class="field-label">Data da Audiência</label>
                   <input id="dyn-data-audiencia" type="date" class="input" value="${utils.escapeHtml(dyn.dataAudiencia || '')}" />
                 </div>`
              : `<div class="field-group">
                   <label for="dyn-obj-comp" class="field-label">Complemento <span class="badge-opt">Opcional</span></label>
                   <input id="dyn-obj-comp" type="text" class="input" placeholder="Ex.: sentença, despacho" value="${utils.escapeHtml(dyn.objetoComplemento || '')}" />
                 </div>`
          }`);
      } else {
        sections.push(`
          <div class="field-group">
            <label for="dyn-obj-comp" class="field-label">Complemento do Objeto <span class="badge-opt">Opcional</span></label>
            <input id="dyn-obj-comp" type="text" class="input" placeholder="Ex.: sentença, decisão" value="${utils.escapeHtml(dyn.objetoComplemento || '')}" />
          </div>`);
      }
    }

    // Botão rápido Assinou recibo?
    if (fields.includes('assinou_recibo')) {
      const assinou = dyn.assinouRecibo === 'nao' ? 'nao' : 'sim';
      sections.push(`
        <div class="field-group">
          <span class="field-label">Assinou recibo?</span>
          <div class="segmented">
            <button type="button" class="segmented-btn ${assinou === 'sim' ? 'is-active' : ''}" data-recibo="sim">Sim</button>
            <button type="button" class="segmented-btn ${assinou === 'nao' ? 'is-active' : ''}" data-recibo="nao">Não</button>
          </div>
        </div>`);
    }

    if (fields.includes('terceiro')) {
      const options = (defaults.VINCULOS_TERCEIRO || []).map(
        (v) => `<option value="${v}" ${dyn.terceiroVinculo === v ? 'selected' : ''}>${v}</option>`
      ).join('');
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-terc-nome" class="field-label">Nome do Terceiro</label>
            <input id="dyn-terc-nome" type="text" class="input" placeholder="Ex.: Maria Silva" value="${utils.escapeHtml(dyn.terceiroNome || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-terc-vinculo" class="field-label">Vínculo</label>
            <select id="dyn-terc-vinculo" class="select">${options}</select>
          </div>
        </div>`);
    }

    if (fields.includes('empregado')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-emp-nome" class="field-label">Nome do Empregado</label>
            <input id="dyn-emp-nome" type="text" class="input" placeholder="Ex.: Carlos Souza" value="${utils.escapeHtml(dyn.empregadoNome || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-emp-cargo" class="field-label">Cargo / Função <span class="badge-opt">Opcional</span></label>
            <input id="dyn-emp-cargo" type="text" class="input" placeholder="Ex.: gerente" value="${utils.escapeHtml(dyn.empregadoCargo || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('whatsapp_com')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-whatsapp" class="field-label">Telefone / WhatsApp</label>
            <input id="dyn-whatsapp" type="text" class="input" placeholder="(96) 99999-0000" value="${utils.escapeHtml(dyn.whatsappNumero || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-whats-inter" class="field-label">Interlocutor <span class="badge-opt">Opcional</span></label>
            <input id="dyn-whats-inter" type="text" class="input" placeholder="Nome de quem respondeu" value="${utils.escapeHtml(dyn.whatsappInterlocutor || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('email_dest')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-email-dest" class="field-label">E-mail de Destino</label>
          <input id="dyn-email-dest" type="email" class="input" placeholder="destinatario@email.com" value="${utils.escapeHtml(dyn.emailDestino || '')}" />
        </div>`);
    }

    if (fields.includes('numeracao_nao_localizada')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-num-nao-loc" class="field-label">Numeração / Lote não localizado</label>
          <input id="dyn-num-nao-loc" type="text" class="input" placeholder="Ex.: 1234 ou Lote 05" value="${utils.escapeHtml(dyn.numeracaoNaoLocalizada || '')}" />
        </div>`);
    }

    if (fields.includes('nao_reside_info')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-inf-nome" class="field-label">Informante <span class="badge-opt">Opcional</span></label>
            <input id="dyn-inf-nome" type="text" class="input" placeholder="Nome" value="${utils.escapeHtml(dyn.informanteNome || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-inf-vinc" class="field-label">Vínculo <span class="badge-opt">Opcional</span></label>
            <input id="dyn-inf-vinc" type="text" class="input" placeholder="Ex.: vizinho, atual morador" value="${utils.escapeHtml(dyn.informanteVinculo || '')}" />
          </div>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-cid-mud" class="field-label">Cidade de Destino <span class="badge-opt">Opcional</span></label>
            <input id="dyn-cid-mud" type="text" class="input" placeholder="Ex.: Belém/PA" value="${utils.escapeHtml(dyn.cidadeMudanca || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-tempo-mud" class="field-label">Tempo da Mudança <span class="badge-opt">Opcional</span></label>
            <input id="dyn-tempo-mud" type="text" class="input" placeholder="Ex.: cerca de 6 meses" value="${utils.escapeHtml(dyn.tempoMudanca || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('pj_nao_funciona_info')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-tempo-enc" class="field-label">Tempo de Encerramento <span class="badge-opt">Opcional</span></label>
            <input id="dyn-tempo-enc" type="text" class="input" placeholder="Ex.: 1 ano" value="${utils.escapeHtml(dyn.tempoEncerramento || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-rep-legal" class="field-label">Representante Legal <span class="badge-opt">Opcional</span></label>
            <input id="dyn-rep-legal" type="text" class="input" placeholder="Nome" value="${utils.escapeHtml(dyn.representanteLegal || '')}" />
          </div>
        </div>
        <div class="field-group">
          <label for="dyn-emp-atual" class="field-label">Empresa Atual no Local <span class="badge-opt">Opcional</span></label>
          <input id="dyn-emp-atual" type="text" class="input" placeholder="Nome da empresa atual" value="${utils.escapeHtml(dyn.empresaAtual || '')}" />
        </div>`);
    }

    if (fields.includes('datas_tentativas')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-datas-tent" class="field-label">Datas / Horários das Tentativas</label>
          <input id="dyn-datas-tent" type="text" class="input" placeholder="Ex.: 10 e 11/11/2026" value="${utils.escapeHtml(dyn.datasTentativas || '')}" />
        </div>`);
    }

    if (fields.includes('telefones_titulares')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-tels-tit" class="field-label">Telefones e Titulares</label>
          <input id="dyn-tels-tit" type="text" class="input" placeholder="Ex.: (96) 99999-0000 - Fulano" value="${utils.escapeHtml(dyn.telefonesTitulares || '')}" />
        </div>`);
    }

    if (fields.includes('pen_movel') || fields.includes('pen_veiculo')) {
      const isVeic = fields.includes('pen_veiculo');
      const ext = dyn.valorBem ? utils.valorMonetarioPorExtenso(dyn.valorBem) : '';
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-atendente" class="field-label">Atendente / Cargo</label>
            <input id="dyn-atendente" type="text" class="input" placeholder="Ex.: João Silva, gerente" value="${utils.escapeHtml(dyn.atendente || '')}" />
          </div>
          ${
            !isVeic
              ? `<div class="field-group">
                   <label for="dyn-adv-ind" class="field-label">Advogado + OAB <span class="badge-opt">Opcional</span></label>
                   <input id="dyn-adv-ind" type="text" class="input" placeholder="Nome (OAB/AP 0000)" value="${utils.escapeHtml(dyn.advogadoInd || '')}" />
                 </div>`
              : ''
          }
        </div>
        <div class="field-group">
          <label for="dyn-desc-bem" class="field-label">${isVeic ? 'Descrição Completa do Veículo' : 'Descrição Detalhada do Bem'}</label>
          <textarea id="dyn-desc-bem" class="textarea textarea-sm" rows="3" placeholder="${isVeic ? 'Marca, modelo, ano fab./mod., Renavam, chassi, cor, placa, categoria, DUT, km, estado...' : 'Descreva marca, modelo, série, estado de conservação...'}">${utils.escapeHtml(isVeic ? (dyn.descricaoVeiculo || '') : (dyn.descricaoBem || ''))}</textarea>
        </div>
        <div class="field-group">
          <label for="dyn-valor-bem" class="field-label">Valor de Avaliação (R$)</label>
          <input id="dyn-valor-bem" type="text" class="input" placeholder="0,00" value="${utils.escapeHtml(dyn.valorBem || '')}" />
          <div id="dyn-valor-extenso" class="extenso-preview">${ext ? `Por extenso: ${ext}` : ''}</div>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-dep-nome" class="field-label">Depositário Fiel</label>
            <input id="dyn-dep-nome" type="text" class="input" placeholder="Nome completo" value="${utils.escapeHtml(dyn.depositarioNome || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-dep-cpf" class="field-label">CPF do Depositário</label>
            <input id="dyn-dep-cpf" type="text" class="input" placeholder="000.000.000-00" maxlength="14" value="${utils.escapeHtml(dyn.depositarioCpf || '')}" />
          </div>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-dep-rg" class="field-label">RG do Depositário</label>
            <input id="dyn-dep-rg" type="text" class="input" placeholder="RG" value="${utils.escapeHtml(dyn.depositarioRg || '')}" />
          </div>
          ${
            !isVeic
              ? `<div class="field-group">
                   <label for="dyn-dep-cargo" class="field-label">Cargo <span class="badge-opt">Opcional</span></label>
                   <input id="dyn-dep-cargo" type="text" class="input" placeholder="Cargo/vínculo" value="${utils.escapeHtml(dyn.depositarioCargo || '')}" />
                 </div>`
              : ''
          }
        </div>`);
    }

    if (fields.includes('pen_imovel_cartorio')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-cartorio-im" class="field-label">Cartório de Registro de Imóveis</label>
          <input id="dyn-cartorio-im" type="text" class="input" placeholder="Ex.: 1º Ofício de Registro de Imóveis" value="${utils.escapeHtml(dyn.cartorioImoveis || '')}" />
        </div>`);
    }

    if (fields.includes('pen_arrombamento')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-datas-ant" class="field-label">Datas Anteriores Fechadas</label>
            <input id="dyn-datas-ant" type="text" class="input" placeholder="Ex.: 01 e 02/12/2026" value="${utils.escapeHtml(dyn.datasAnteriores || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-of-acomp" class="field-label">Oficial Acompanhante</label>
            <input id="dyn-of-acomp" type="text" class="input" placeholder="Nome do(a) Oficial(a)" value="${utils.escapeHtml(dyn.oficialAcompanhante || '')}" />
          </div>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-adv-exeq" class="field-label">Advogados Exequente + OAB</label>
            <input id="dyn-adv-exeq" type="text" class="input" placeholder="Nome (OAB/AP 0000)" value="${utils.escapeHtml(dyn.advogadosExequente || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-test-viz" class="field-label">Testemunha Vizinha</label>
            <input id="dyn-test-viz" type="text" class="input" placeholder="Nome completo" value="${utils.escapeHtml(dyn.testemunhaVizinha || '')}" />
          </div>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-tel-exec" class="field-label">Telefone Ciência Executado</label>
            <input id="dyn-tel-exec" type="text" class="input" placeholder="(96) 99999-0000" value="${utils.escapeHtml(dyn.telCienciaExecutado || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-qtd-fotos" class="field-label">Quantidade de Fotos</label>
            <input id="dyn-qtd-fotos" type="number" min="1" class="input" placeholder="Ex.: 10" value="${utils.escapeHtml(dyn.qtdFotos || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('pen_imovel_neg_iptu')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-datas-ant" class="field-label">Datas Fechadas Anteriores</label>
            <input id="dyn-datas-ant" type="text" class="input" placeholder="Ex.: 01 e 02/12/2026" value="${utils.escapeHtml(dyn.datasAnteriores || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-data-mor" class="field-label">Data Encontro c/ Morador</label>
            <input id="dyn-data-mor" type="date" class="input" value="${utils.escapeHtml(dyn.dataEncontroMorador || '')}" />
          </div>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-cart-cert" class="field-label">Cartório da Certidão</label>
            <input id="dyn-cart-cert" type="text" class="input" placeholder="Ex.: 1º Ofício de Imóveis" value="${utils.escapeHtml(dyn.cartorioCertidao || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-prop-reg" class="field-label">Proprietário Registral</label>
            <input id="dyn-prop-reg" type="text" class="input" placeholder="Nome na certidão" value="${utils.escapeHtml(dyn.proprietarioRegistral || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('pen_creditos_pos')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-rep-org" class="field-label">Representante do Órgão/Terceiro</label>
            <input id="dyn-rep-org" type="text" class="input" placeholder="Nome" value="${utils.escapeHtml(dyn.repOrgao || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-rep-cargo" class="field-label">Cargo</label>
            <input id="dyn-rep-cargo" type="text" class="input" placeholder="Cargo/função" value="${utils.escapeHtml(dyn.repCargo || '')}" />
          </div>
        </div>
        <div class="field-group">
          <label for="dyn-obj-ret" class="field-label">Objeto da Retenção</label>
          <input id="dyn-obj-ret" type="text" class="input" placeholder="Ex.: créditos de contrato nº ..." value="${utils.escapeHtml(dyn.objetoRetencao || '')}" />
        </div>`);
    }

    if (fields.includes('pen_salario_pos')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-rep-org" class="field-label">Representante</label>
            <input id="dyn-rep-org" type="text" class="input" placeholder="Nome" value="${utils.escapeHtml(dyn.repOrgao || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-rep-cargo" class="field-label">Cargo</label>
            <input id="dyn-rep-cargo" type="text" class="input" placeholder="Cargo" value="${utils.escapeHtml(dyn.repCargo || '')}" />
          </div>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-rep-cpf" class="field-label">CPF <span class="badge-opt">Opcional</span></label>
            <input id="dyn-rep-cpf" type="text" class="input" placeholder="000.000.000-00" maxlength="14" value="${utils.escapeHtml(dyn.repCpf || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-obj-ord" class="field-label">Objeto da Ordem</label>
            <input id="dyn-obj-ord" type="text" class="input" placeholder="Ex.: comprovação dos depósitos" value="${utils.escapeHtml(dyn.objetoOrdem || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('pen_salario_neg')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-rep-org" class="field-label">Representante</label>
            <input id="dyn-rep-org" type="text" class="input" placeholder="Nome" value="${utils.escapeHtml(dyn.repOrgao || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-rep-cargo" class="field-label">Cargo</label>
            <input id="dyn-rep-cargo" type="text" class="input" placeholder="Cargo" value="${utils.escapeHtml(dyn.repCargo || '')}" />
          </div>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-exec-desl" class="field-label">Nome do Executado</label>
            <input id="dyn-exec-desl" type="text" class="input" placeholder="Nome do executado" value="${utils.escapeHtml(dyn.execDesligadoNome || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-exec-cpf" class="field-label">CPF do Executado</label>
            <input id="dyn-exec-cpf" type="text" class="input" placeholder="000.000.000-00" maxlength="14" value="${utils.escapeHtml(dyn.execDesligadoCpf || '')}" />
          </div>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-perc-ord" class="field-label">Percentual (%)</label>
            <input id="dyn-perc-ord" type="text" class="input" placeholder="Ex.: 30" value="${utils.escapeHtml(dyn.percentualOrdem || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-data-desl" class="field-label">Ano / Data do Desligamento</label>
            <input id="dyn-data-desl" type="text" class="input" placeholder="Ex.: 2025 ou 10.03.2025" value="${utils.escapeHtml(dyn.dataDesligamento || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('informante_simples')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-inf-nome" class="field-label">Informante</label>
            <input id="dyn-inf-nome" type="text" class="input" placeholder="Nome" value="${utils.escapeHtml(dyn.informanteNome || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-inf-vinc" class="field-label">Vínculo</label>
            <input id="dyn-inf-vinc" type="text" class="input" placeholder="Ex.: atual morador" value="${utils.escapeHtml(dyn.informanteVinculo || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('outra_empresa_cnpj')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-emp-razao" class="field-label">Razão Social da Empresa Atual</label>
            <input id="dyn-emp-razao" type="text" class="input" placeholder="Razão social" value="${utils.escapeHtml(dyn.empresaAtualRazao || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-emp-cnpj" class="field-label">CNPJ da Empresa Atual</label>
            <input id="dyn-emp-cnpj" type="text" class="input" placeholder="00.000.000/0000-00" maxlength="18" value="${utils.escapeHtml(dyn.empresaAtualCnpj || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('obs_bens_interior')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-obs-int" class="field-label">Bens Visíveis no Interior <span class="badge-opt">Opcional</span></label>
          <input id="dyn-obs-int" type="text" class="input" placeholder="Ex.: prateleiras vazias visíveis pela vitrine" value="${utils.escapeHtml(dyn.obsBensInterior || '')}" />
        </div>`);
    }

    if (fields.includes('empresas_perimetro')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-emp-per" class="field-label">Empresas que Atuam no Perímetro</label>
          <input id="dyn-emp-per" type="text" class="input" placeholder="Ex.: Loja X e Mercado Y" value="${utils.escapeHtml(dyn.empresasPerimetro || '')}" />
        </div>`);
    }

    if (fields.includes('pen_art836')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-bens-enc" class="field-label">Atividade / Bens Encontrados</label>
          <input id="dyn-bens-enc" type="text" class="input" placeholder="Ex.: cadeiras plásticas e balcão usado" value="${utils.escapeHtml(dyn.bensEncontrados || '')}" />
        </div>
        <div class="field-group">
          <label for="dyn-val-exec" class="field-label">Valor da Execução (R$)</label>
          <input id="dyn-val-exec" type="text" class="input" placeholder="0,00" value="${utils.escapeHtml(dyn.valorExecucao || '')}" />
        </div>`);
    }

    if (fields.includes('valor_execucao')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-val-exec" class="field-label">Valor da Execução (R$)</label>
          <input id="dyn-val-exec" type="text" class="input" placeholder="0,00" value="${utils.escapeHtml(dyn.valorExecucao || '')}" />
        </div>`);
    }

    if (fields.includes('pen_end_nao_encontrado')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-num-nao-loc" class="field-label">Numeração Não Encontrada</label>
            <input id="dyn-num-nao-loc" type="text" class="input" placeholder="Ex.: 450" value="${utils.escapeHtml(dyn.numeracaoNaoLocalizada || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-nome-fant" class="field-label">Nome Fantasia</label>
            <input id="dyn-nome-fant" type="text" class="input" placeholder="Nome fantasia" value="${utils.escapeHtml(dyn.nomeFantasia || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('id_acordo')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-id-acordo" class="field-label">ID da Proposta de Acordo</label>
          <input id="dyn-id-acordo" type="text" class="input" placeholder="Ex.: 9f8e7d6" value="${utils.escapeHtml(dyn.idAcordo || '')}" />
        </div>`);
    }

    if (fields.includes('dilig_pos')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-orgao-loc" class="field-label">Órgão / Local</label>
            <input id="dyn-orgao-loc" type="text" class="input" placeholder="Ex.: Secretaria de Fazenda" value="${utils.escapeHtml(dyn.orgaoLocal || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-inter-cargo" class="field-label">Interlocutor + Cargo</label>
            <input id="dyn-inter-cargo" type="text" class="input" placeholder="Ex.: Ana Paula, chefe de setor" value="${utils.escapeHtml(dyn.interlocutorCargo || '')}" />
          </div>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-email-vara" class="field-label">E-mail da Vara de Destino</label>
            <input id="dyn-email-vara" type="email" class="input" placeholder="vara@tribunal.jus.br" value="${utils.escapeHtml(dyn.emailVara || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-hora-conf" class="field-label">Hora da Confirmação</label>
            <input id="dyn-hora-conf" type="time" class="input" value="${utils.escapeHtml(dyn.horaConfirmacao || state.horaHHMM || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('dilig_neg')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-mor-inter" class="field-label">Interlocutor / Morador</label>
            <input id="dyn-mor-inter" type="text" class="input" placeholder="Nome completo" value="${utils.escapeHtml(dyn.moradorInterlocutor || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-hora-fim" class="field-label">Hora de Encerramento</label>
            <input id="dyn-hora-fim" type="time" class="input" value="${utils.escapeHtml(dyn.horaEncerramento || state.horaHHMM || '')}" />
          </div>
        </div>
        <div class="field-group">
          <label for="dyn-decl-exata" class="field-label">Declaração Exata (entre aspas)</label>
          <textarea id="dyn-decl-exata" class="textarea textarea-sm" rows="3" placeholder="Transcreva ipsis litteris a declaração...">${utils.escapeHtml(dyn.declaracaoExata || '')}</textarea>
        </div>`);
    }

    if (fields.includes('dev_zona')) {
      sections.push(`
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-zona-terr" class="field-label">Zona Territorial</label>
            <input id="dyn-zona-terr" type="text" class="input" placeholder="Ex.: Zona Norte / Zona 03" value="${utils.escapeHtml(dyn.zonaTerritorial || '')}" />
          </div>
          <div class="field-group">
            <label for="dyn-comarca-zona" class="field-label">Comarca <span class="badge-opt">Opcional</span></label>
            <input id="dyn-comarca-zona" type="text" class="input" placeholder="Ex.: Macapá/AP" value="${utils.escapeHtml(dyn.comarcaZona || '')}" />
          </div>
        </div>`);
    }

    elDynamicContainer.innerHTML = `
      <div class="dynamic-section">
        <h4 class="dynamic-section-title">Dados Complementares</h4>
        ${sections.join('')}
      </div>`;

    // Bind de botões segmentados dinâmicos
    elDynamicContainer.querySelectorAll('[data-obj-modo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.dynamic.objetoModo = btn.dataset.objModo;
        saveDraftState();
        renderDynamicFields();
      });
    });

    elDynamicContainer.querySelectorAll('[data-recibo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.dynamic.assinouRecibo = btn.dataset.recibo;
        saveDraftState();
        renderDynamicFields();
      });
    });

    // Binds de inputs dinâmicos
    bindDynamicInput('dyn-data-audiencia', 'dataAudiencia');
    bindDynamicInput('dyn-obj-comp', 'objetoComplemento');
    if (fields.includes('terceiro')) {
      if (!state.dynamic.terceiroVinculo && defaults.VINCULOS_TERCEIRO.length) {
        state.dynamic.terceiroVinculo = defaults.VINCULOS_TERCEIRO[0];
      }
      bindDynamicInput('dyn-terc-nome', 'terceiroNome');
      bindDynamicInput('dyn-terc-vinculo', 'terceiroVinculo');
    }
    bindDynamicInput('dyn-emp-nome', 'empregadoNome');
    bindDynamicInput('dyn-emp-cargo', 'empregadoCargo');
    bindDynamicInput('dyn-whatsapp', 'whatsappNumero');
    bindDynamicInput('dyn-whats-inter', 'whatsappInterlocutor');
    bindDynamicInput('dyn-email-dest', 'emailDestino');
    bindDynamicInput('dyn-num-nao-loc', 'numeracaoNaoLocalizada');
    bindDynamicInput('dyn-inf-nome', 'informanteNome');
    bindDynamicInput('dyn-inf-vinc', 'informanteVinculo');
    bindDynamicInput('dyn-cid-mud', 'cidadeMudanca');
    bindDynamicInput('dyn-tempo-mud', 'tempoMudanca');
    bindDynamicInput('dyn-tempo-enc', 'tempoEncerramento');
    bindDynamicInput('dyn-rep-legal', 'representanteLegal');
    bindDynamicInput('dyn-emp-atual', 'empresaAtual');
    bindDynamicInput('dyn-datas-tent', 'datasTentativas');
    bindDynamicInput('dyn-tels-tit', 'telefonesTitulares');
    bindDynamicInput('dyn-atendente', 'atendente');
    bindDynamicInput('dyn-adv-ind', 'advogadoInd');
    bindDynamicInput('dyn-desc-bem', fields.includes('pen_veiculo') ? 'descricaoVeiculo' : 'descricaoBem');
    bindDynamicInput('dyn-dep-nome', 'depositarioNome');
    bindDynamicInput('dyn-dep-rg', 'depositarioRg');
    bindDynamicInput('dyn-dep-cargo', 'depositarioCargo');
    bindDynamicInput('dyn-cartorio-im', 'cartorioImoveis');
    bindDynamicInput('dyn-datas-ant', 'datasAnteriores');
    bindDynamicInput('dyn-of-acomp', 'oficialAcompanhante');
    bindDynamicInput('dyn-adv-exeq', 'advogadosExequente');
    bindDynamicInput('dyn-test-viz', 'testemunhaVizinha');
    bindDynamicInput('dyn-tel-exec', 'telCienciaExecutado');
    bindDynamicInput('dyn-qtd-fotos', 'qtdFotos');
    bindDynamicInput('dyn-data-mor', 'dataEncontroMorador');
    bindDynamicInput('dyn-cart-cert', 'cartorioCertidao');
    bindDynamicInput('dyn-prop-reg', 'proprietarioRegistral');
    bindDynamicInput('dyn-rep-org', 'repOrgao');
    bindDynamicInput('dyn-rep-cargo', 'repCargo');
    bindDynamicInput('dyn-obj-ret', 'objetoRetencao');
    bindDynamicInput('dyn-obj-ord', 'objetoOrdem');
    bindDynamicInput('dyn-exec-desl', 'execDesligadoNome');
    bindDynamicInput('dyn-perc-ord', 'percentualOrdem');
    bindDynamicInput('dyn-data-desl', 'dataDesligamento');
    bindDynamicInput('dyn-emp-razao', 'empresaAtualRazao');
    bindDynamicInput('dyn-obs-int', 'obsBensInterior');
    bindDynamicInput('dyn-emp-per', 'empresasPerimetro');
    bindDynamicInput('dyn-bens-enc', 'bensEncontrados');
    bindDynamicInput('dyn-nome-fant', 'nomeFantasia');
    bindDynamicInput('dyn-id-acordo', 'idAcordo');
    bindDynamicInput('dyn-orgao-loc', 'orgaoLocal');
    bindDynamicInput('dyn-inter-cargo', 'interlocutorCargo');
    bindDynamicInput('dyn-email-vara', 'emailVara');
    bindDynamicInput('dyn-hora-conf', 'horaConfirmacao');
    bindDynamicInput('dyn-mor-inter', 'moradorInterlocutor');
    bindDynamicInput('dyn-hora-fim', 'horaEncerramento');
    bindDynamicInput('dyn-decl-exata', 'declaracaoExata');
    bindDynamicInput('dyn-zona-terr', 'zonaTerritorial');
    bindDynamicInput('dyn-comarca-zona', 'comarcaZona');

    // Máscaras especiais em campos dinâmicos
    bindMaskedDynamic('dyn-valor-bem', 'valorBem', utils.maskCurrencyBRL, (val) => {
      const elExt = document.getElementById('dyn-valor-extenso');
      if (elExt) {
        const txt = utils.valorMonetarioPorExtenso(val);
        elExt.textContent = txt ? `Por extenso: ${txt}` : '';
      }
    });
    bindMaskedDynamic('dyn-val-exec', 'valorExecucao', utils.maskCurrencyBRL);
    bindMaskedDynamic('dyn-dep-cpf', 'depositarioCpf', utils.maskCPF);
    bindMaskedDynamic('dyn-rep-cpf', 'repCpf', utils.maskCPF);
    bindMaskedDynamic('dyn-exec-cpf', 'execDesligadoCpf', utils.maskCPF);
    bindMaskedDynamic('dyn-emp-cnpj', 'empresaAtualCnpj', utils.maskCNPJ);
  }

  function bindMaskedDynamic(elId, key, maskFn, onAfter) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.addEventListener('input', (e) => {
      const masked = maskFn(e.target.value);
      e.target.value = masked;
      state.dynamic[key] = masked;
      if (onAfter) onAfter(masked);
      saveDraftState();
    });
  }

  function bindDynamicInput(elId, key) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.addEventListener('input', (e) => {
      state.dynamic[key] = e.target.value;
      saveDraftState();
    });
    el.addEventListener('change', (e) => {
      state.dynamic[key] = e.target.value;
      saveDraftState();
    });
  }

  /* ========================================================================
     SINCRONIZAÇÃO DE FORMULÁRIO <-> ESTADO
     ======================================================================== */
  function applyNaturezaUI() {
    const isPJ = state.natureza === 'PJ';
    elNaturezaBtns.forEach((btn) => {
      const active = btn.dataset.natureza === state.natureza;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    elLabelNome.textContent = isPJ ? 'Razão Social / Nome da Empresa' : 'Nome do Destinatário';
    elInputNome.placeholder = isPJ ? 'Ex.: Empresa Modelo Ltda' : 'Ex.: João Carlos da Silva';
  }

  function hydrateFormFromState() {
    elInputMandadoId.value = state.mandadoId || '';
    elInputNome.value = state.nome || '';
    elInputEndereco.value = state.endereco || '';
    elInputData.value = state.dataISO || utils.getTodayISO();
    elInputHora.value = state.horaHHMM || utils.getNowTimeHHMM();
    elInputObs.value = state.observacoes || '';
    if (state.editorHtml) {
      elDocEditor.innerHTML = state.editorHtml;
    }

    applyNaturezaUI();
    applyFunnelUI();
  }

  /* ========================================================================
     GERAÇÃO E AUDITORIA DO DOCUMENTO
     ======================================================================== */
  function generateAndRenderDocument() {
    const res = engine.buildDocument(state, oficialCfg);
    elDocBadge.textContent = res.docKind === 'AUTO' ? 'AUTO' : 'CERTIDÃO';
    elDocEditor.innerHTML = res.html;
    state.editorHtml = res.html;
    saveDraftState();

    if (res.alerts && res.alerts.length > 0) {
      elAuditList.innerHTML = res.alerts.map((a) => `<li>${utils.escapeHtml(a)}</li>`).join('');
      elAuditBanner.classList.remove('is-hidden');
    } else {
      elAuditList.innerHTML = '';
      elAuditBanner.classList.add('is-hidden');
    }
  }

  /* ========================================================================
     CÓPIA DUPLA PARA O PJE (text/html com <strong> + text/plain)
     ======================================================================== */
  function detectBlockAlign(el, defaultAlign) {
    if (el && el.nodeType === 1) {
      const attrAlign = (el.getAttribute && el.getAttribute('align')) || '';
      const inlineAlign = (el.style && el.style.textAlign) || '';
      const computed = inlineAlign || attrAlign || (global.getComputedStyle ? global.getComputedStyle(el).textAlign : '');
      const a = String(computed || '').toLowerCase();
      if (a === 'center') return 'center';
      if (a === 'right' || a === 'end') return 'right';
      if (a === 'justify') return 'justify';
      if (a === 'left' || a === 'start') return 'left';
    }
    return defaultAlign || 'justify';
  }

  function serializeInlineForWordHtml(node) {
    if (node.nodeType === 3) {
      return utils.escapeHtml((node.nodeValue || '').replace(/\.{2,}/g, '.'));
    }
    if (node.nodeType !== 1) return '';
    const tag = node.tagName.toUpperCase();
    if (tag === 'BR') return '<br>';

    let inner = '';
    node.childNodes.forEach((child) => {
      inner += serializeInlineForWordHtml(child);
    });

    const style = node.style || {};
    const textDec = String(style.textDecoration || style.textDecorationLine || '').toLowerCase();
    const isUnderline = tag === 'U' || textDec.includes('underline');
    const isBold = tag === 'B' || tag === 'STRONG' || String(style.fontWeight || '') === 'bold' || Number(style.fontWeight) >= 600;
    const isItalic = tag === 'I' || tag === 'EM' || String(style.fontStyle || '').toLowerCase() === 'italic';

    let out = inner;
    if (isUnderline) out = `<u style="text-decoration: underline;">${out}</u>`;
    if (isItalic) out = `<em>${out}</em>`;
    if (isBold) out = `<strong>${out}</strong>`;
    return out;
  }

  function buildWordCompatibleHtml(rootEl) {
    const children = Array.from(rootEl.childNodes);
    const hasBlock = children.some((n) => n.nodeType === 1 && (n.tagName === 'P' || n.tagName === 'DIV'));
    const parts = [];

    if (hasBlock) {
      children.forEach((node) => {
        if (node.nodeType === 1 && (node.tagName === 'P' || node.tagName === 'DIV')) {
          const isTitle = node.classList && node.classList.contains('doc-title');
          const isSig = node.classList && node.classList.contains('doc-signature');
          const align = detectBlockAlign(node, isTitle || isSig ? 'center' : 'justify');
          const inner = serializeInlineForWordHtml(node).trim();
          if (!inner) return;
          const fontSize = isTitle ? '13pt' : '12pt';
          const weight = isTitle ? ' font-weight: bold;' : '';
          parts.push(
            `<p align="${align}" style="font-family: 'Times New Roman', serif; font-size: ${fontSize}; line-height: 1.5; color: #000000; text-align: ${align}; margin: 0 0 12pt 0;${weight}">${inner}</p>`
          );
        } else if (node.nodeType === 3 && (node.nodeValue || '').trim()) {
          const txt = utils.escapeHtml(node.nodeValue.trim().replace(/\.{2,}/g, '.'));
          parts.push(
            `<p align="justify" style="font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; color: #000000; text-align: justify; margin: 0 0 12pt 0;">${txt}</p>`
          );
        }
      });
    } else {
      const plain = (rootEl.innerText || '').trim().replace(/\.{2,}/g, '.');
      plain.split(/\n+/).map((p) => p.trim()).filter(Boolean).forEach((p, idx) => {
        const isTitle = idx === 0 && p === p.toUpperCase() && p.length <= 60;
        const align = isTitle ? 'center' : 'justify';
        const fontSize = isTitle ? '13pt' : '12pt';
        const weight = isTitle ? ' font-weight: bold;' : '';
        parts.push(
          `<p align="${align}" style="font-family: 'Times New Roman', serif; font-size: ${fontSize}; line-height: 1.5; color: #000000; text-align: ${align}; margin: 0 0 12pt 0;${weight}">${utils.escapeHtml(p)}</p>`
        );
      });
    }

    return parts.join('\n');
  }

  async function copyForPJe() {
    const plainContent = (elDocEditor.innerText || '').trim().replace(/\.{2,}/g, '.');
    if (!plainContent) return;

    const wordHtml = buildWordCompatibleHtml(elDocEditor);

    try {
      if (navigator.clipboard && window.ClipboardItem) {
        const item = new ClipboardItem({
          'text/html': new Blob([wordHtml], { type: 'text/html' }),
          'text/plain': new Blob([plainContent], { type: 'text/plain' })
        });
        await navigator.clipboard.write([item]);
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(plainContent);
      } else {
        fallbackCopy(plainContent);
      }
      flashCopySuccess();
    } catch (_) {
      fallbackCopy(plainContent);
      flashCopySuccess();
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  function flashCopySuccess() {
    const orig = elBtnCopyPje.textContent;
    elBtnCopyPje.textContent = 'Copiado para o PJe!';
    elBtnCopyPje.classList.add('is-copied');
    setTimeout(() => {
      elBtnCopyPje.textContent = orig;
      elBtnCopyPje.classList.remove('is-copied');
    }, 2200);
  }

  /* ========================================================================
     EXPORTAR PDF (jsPDF A4 vetorial — Baixar ou Enviar por E-mail)
     ======================================================================== */
  function closePdfPopover() {
    if (!elPdfPopover) return;
    elPdfPopover.classList.add('is-hidden');
    if (elBtnExportPdf) elBtnExportPdf.setAttribute('aria-expanded', 'false');
  }

  function gerarDocumentoPDF() {
    const plainText = (elDocEditor.innerText || '').trim().replace(/\.{2,}/g, '.');
    if (!plainText) {
      alert('Gere ou escreva o documento antes de exportar o PDF.');
      return null;
    }

    const jspdfLib = global.jspdf && global.jspdf.jsPDF;
    if (!jspdfLib) {
      alert('Biblioteca jsPDF não carregada. Verifique sua conexão e tente novamente.');
      return null;
    }

    const doc = new jspdfLib({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const pageW = 210;
    const pageH = 297;
    const margin = 25;
    const maxW = pageW - margin * 2;
    const lineHeight = 6.35; // ~1.5x para 12pt

    function getFontStyle(bold, italic) {
      if (bold && italic) return 'bolditalic';
      if (bold) return 'bold';
      if (italic) return 'italic';
      return 'normal';
    }

    function collectRuns(node, style, runs) {
      if (node.nodeType === 3) {
        const text = (node.nodeValue || '').replace(/\.{2,}/g, '.');
        if (text) {
          runs.push({ text, bold: style.bold, italic: style.italic, underline: style.underline });
        }
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = node.tagName.toUpperCase();
      if (tag === 'BR') {
        runs.push({ text: '\n', bold: style.bold, italic: style.italic, underline: style.underline });
        return;
      }
      const nextStyle = {
        bold: style.bold || tag === 'B' || tag === 'STRONG',
        italic: style.italic || tag === 'I' || tag === 'EM',
        underline: style.underline || tag === 'U'
      };
      node.childNodes.forEach((child) => collectRuns(child, nextStyle, runs));
    }

    function detectAlign(el, isTitle) {
      if (el && el.nodeType === 1) {
        const inlineAlign = (el.style && el.style.textAlign) || '';
        const computed = inlineAlign || (global.getComputedStyle ? global.getComputedStyle(el).textAlign : '');
        const a = String(computed || '').toLowerCase();
        if (a === 'center') return 'center';
        if (a === 'right' || a === 'end') return 'right';
        if (a === 'justify') return 'justify';
        if (a === 'left' || a === 'start') return 'left';
      }
      return isTitle ? 'center' : 'justify';
    }

    // Extrair blocos (tags <p> / <div> ou fallback por texto)
    const blocks = [];
    const childNodes = Array.from(elDocEditor.childNodes);
    const hasBlock = childNodes.some((n) => n.nodeType === 1 && (n.tagName === 'P' || n.tagName === 'DIV'));

    if (hasBlock) {
      childNodes.forEach((node, idx) => {
        if (node.nodeType === 1 && (node.tagName === 'P' || node.tagName === 'DIV')) {
          const isTitle = (node.classList && node.classList.contains('doc-title')) ||
            (idx === 0 && (node.innerText || '').trim() === (node.innerText || '').trim().toUpperCase() && (node.innerText || '').trim().length <= 60);
          const runs = [];
          collectRuns(node, { bold: isTitle, italic: false, underline: false }, runs);
          if (runs.some((r) => r.text.trim())) {
            blocks.push({ runs, align: detectAlign(node, isTitle), fontSize: isTitle ? 13 : 12, spaceAfter: isTitle ? 4 : 3.5 });
          }
        } else if (node.nodeType === 3 && (node.nodeValue || '').trim()) {
          blocks.push({
            runs: [{ text: node.nodeValue.trim().replace(/\.{2,}/g, '.'), bold: false, italic: false, underline: false }],
            align: 'justify',
            fontSize: 12,
            spaceAfter: 3.5
          });
        }
      });
    } else {
      plainText.split(/\n+/).map((p) => p.trim()).filter(Boolean).forEach((p, idx) => {
        const isTitle = idx === 0 && p === p.toUpperCase() && p.length <= 60;
        blocks.push({
          runs: [{ text: p, bold: isTitle, italic: false, underline: false }],
          align: isTitle ? 'center' : 'justify',
          fontSize: isTitle ? 13 : 12,
          spaceAfter: isTitle ? 4 : 3.5
        });
      });
    }

    let y = margin;

    blocks.forEach((block) => {
      doc.setFontSize(block.fontSize);

      // Tokenizar runs em palavras/espaços preservando estilo
      const tokens = [];
      block.runs.forEach((r) => {
        if (r.text === '\n') {
          tokens.push({ isBreak: true });
          return;
        }
        const parts = r.text.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          tokens.push({
            text: part,
            isSpace: /^\s+$/.test(part),
            bold: r.bold,
            italic: r.italic,
            underline: r.underline
          });
        });
      });

      // Quebrar em linhas respeitando maxW
      const lines = [];
      let currentLine = [];
      let currentWidth = 0;

      tokens.forEach((tok) => {
        if (tok.isBreak) {
          lines.push({ tokens: currentLine, width: currentWidth, hardBreak: true });
          currentLine = [];
          currentWidth = 0;
          return;
        }
        if (tok.isSpace && currentLine.length === 0) return;

        doc.setFont('times', getFontStyle(tok.bold, tok.italic));
        const w = doc.getTextWidth(tok.text);

        if (currentLine.length > 0 && !tok.isSpace && currentWidth + w > maxW) {
          // Remove espaço à direita da linha atual
          while (currentLine.length && currentLine[currentLine.length - 1].isSpace) {
            const popped = currentLine.pop();
            currentWidth -= popped.width;
          }
          lines.push({ tokens: currentLine, width: currentWidth, hardBreak: false });
          currentLine = [];
          currentWidth = 0;
        }

        currentLine.push(Object.assign({}, tok, { width: w }));
        currentWidth += w;
      });

      if (currentLine.length > 0) {
        while (currentLine.length && currentLine[currentLine.length - 1].isSpace) {
          const popped = currentLine.pop();
          currentWidth -= popped.width;
        }
        if (currentLine.length > 0) {
          lines.push({ tokens: currentLine, width: currentWidth, hardBreak: true });
        }
      }

      // Renderizar cada linha com alinhamento e sublinhado
      lines.forEach((lineObj, lineIdx) => {
        if (y + lineHeight > pageH - margin) {
          doc.addPage();
          y = margin;
        }

        const isLastLine = lineIdx === lines.length - 1 || lineObj.hardBreak;
        let x = margin;
        let extraSpace = 0;

        if (block.align === 'center') {
          x = margin + Math.max(0, (maxW - lineObj.width) / 2);
        } else if (block.align === 'right') {
          x = margin + Math.max(0, maxW - lineObj.width);
        } else if (block.align === 'justify' && !isLastLine) {
          const spaceCount = lineObj.tokens.filter((t) => t.isSpace).length;
          if (spaceCount > 0 && lineObj.width < maxW) {
            extraSpace = (maxW - lineObj.width) / spaceCount;
          }
        }

        lineObj.tokens.forEach((t) => {
          doc.setFont('times', getFontStyle(t.bold, t.italic));
          if (!t.isSpace) {
            doc.text(t.text, x, y);
            if (t.underline) {
              doc.setLineWidth(0.2);
              doc.line(x, y + 0.8, x + t.width, y + 0.8);
            }
          }
          x += t.width + (t.isSpace ? extraSpace : 0);
        });

        y += lineHeight;
      });

      y += block.spaceAfter;
    });

    const rawId = (state.mandadoId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = rawId ? `Certidao_Mandado_${rawId}.pdf` : 'Certidao_Mandado.pdf';

    return { doc, fileName, plainText, rawId };
  }

  function handleDownloadPDF() {
    closePdfPopover();
    const res = gerarDocumentoPDF();
    if (!res) return;
    res.doc.save(res.fileName);
  }

  async function handleSendPdfByEmail() {
    closePdfPopover();
    const res = gerarDocumentoPDF();
    if (!res) return;

    const subject = res.rawId
      ? `Certidão - Mandado ${res.rawId}`
      : 'Certidão - Mandado';

    try {
      const pdfBlob = res.doc.output('blob');
      const file = new File([pdfBlob], res.fileName, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: subject,
          text: res.plainText,
          files: [file]
        });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }

    // Fallback para computador: baixa o PDF e abre Gmail Web com assunto e texto preenchidos
    res.doc.save(res.fileName);
    const gmailUrl =
      'https://mail.google.com/mail/?view=cm&fs=1' +
      '&su=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(res.plainText);
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
  }

  /* ========================================================================
     EXPORTAR WORD (.doc em formato RTF nativo — abre sem avisos no MS Word)
     ======================================================================== */
  function escapeRtfText(str) {
    let out = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const code = str.charCodeAt(i);
      if (ch === '\\' || ch === '{' || ch === '}') {
        out += '\\' + ch;
      } else if (code === 10) {
        out += '\\line ';
      } else if (code > 127) {
        out += '\\u' + code + '?';
      } else {
        out += ch;
      }
    }
    return out;
  }

  function nodeToRtf(node) {
    if (node.nodeType === 3) {
      return escapeRtfText(node.nodeValue || '');
    }
    if (node.nodeType !== 1) return '';
    const tag = node.tagName.toUpperCase();
    if (tag === 'BR') return '\\line ';
    let inner = '';
    node.childNodes.forEach((child) => {
      inner += nodeToRtf(child);
    });

    const style = node.style || {};
    const textDec = String(style.textDecoration || style.textDecorationLine || '').toLowerCase();
    const isUnderline = tag === 'U' || textDec.includes('underline');
    const isBold = tag === 'STRONG' || tag === 'B' || String(style.fontWeight || '') === 'bold' || Number(style.fontWeight) >= 600;
    const isItalic = tag === 'EM' || tag === 'I' || String(style.fontStyle || '').toLowerCase() === 'italic';

    let out = inner;
    if (isUnderline) out = `{\\ul ${out}}`;
    if (isItalic) out = `{\\i ${out}}`;
    if (isBold) out = `{\\b ${out}}`;
    return out;
  }

  function alignToRtfCmd(align) {
    if (align === 'center') return '\\qc';
    if (align === 'right') return '\\qr';
    if (align === 'left') return '\\ql';
    return '\\qj';
  }

  function gerarDocumentoWord() {
    const plainText = (elDocEditor.innerText || '').trim().replace(/\.{2,}/g, '.');
    if (!plainText) {
      alert('Gere ou escreva o documento antes de exportar o Word.');
      return null;
    }

    const rtfParagraphs = [];
    const children = Array.from(elDocEditor.childNodes);
    const hasBlockElements = children.some(
      (n) => n.nodeType === 1 && (n.tagName === 'P' || n.tagName === 'DIV')
    );

    if (hasBlockElements) {
      children.forEach((node) => {
        if (node.nodeType === 1 && (node.tagName === 'P' || node.tagName === 'DIV')) {
          const content = nodeToRtf(node).trim().replace(/\.{2,}/g, '.');
          if (!content) return;
          const isTitle = node.classList && node.classList.contains('doc-title');
          const isSig = node.classList && node.classList.contains('doc-signature');
          const align = detectBlockAlign(node, isTitle || isSig ? 'center' : 'justify');
          const rtfAlign = alignToRtfCmd(align);
          if (isTitle) {
            rtfParagraphs.push(`\\pard${rtfAlign}\\sa240\\sl360\\slmult1{\\b\\fs26 ${content}}\\par`);
          } else if (isSig) {
            rtfParagraphs.push(`\\pard${rtfAlign}\\sb240\\sa120\\sl360\\slmult1\\fs24 ${content}\\par`);
          } else {
            rtfParagraphs.push(`\\pard${rtfAlign}\\sa180\\sl360\\slmult1\\fs24 ${content}\\par`);
          }
        }
      });
    } else {
      plainText
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean)
        .forEach((p, idx) => {
          const esc = escapeRtfText(p);
          if (idx === 0 && p === p.toUpperCase() && p.length <= 60) {
            rtfParagraphs.push(`\\pard\\qc\\sa240\\sl360\\slmult1{\\b\\fs26 ${esc}}\\par`);
          } else {
            rtfParagraphs.push(`\\pard\\qj\\sa180\\sl360\\slmult1\\fs24 ${esc}\\par`);
          }
        });
    }

    // A4 (11906 x 16838 twips), margens 2.5cm (1417 twips), Times New Roman
    const rtfDoc =
      '{\\rtf1\\ansi\\ansicpg1252\\deff0\\nouicompat\n' +
      '{\\fonttbl{\\f0\\froman\\fcharset0 Times New Roman;}}\n' +
      '\\paperw11906\\paperh16838\\margl1417\\margr1417\\margt1417\\margb1417\n' +
      '\\viewkind1\\uc1\\f0\\fs24\n' +
      rtfParagraphs.join('\n') +
      '\n}';

    const wordBlob = new Blob([rtfDoc], { type: 'application/rtf' });
    const rawId = (state.mandadoId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = rawId ? `Certidao_Mandado_${rawId}.doc` : 'Certidao_Mandado.doc';

    return { wordBlob, fileName, plainText, rawId };
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleDownloadWord() {
    closePdfPopover();
    const res = gerarDocumentoWord();
    if (!res) return;
    downloadBlob(res.wordBlob, res.fileName);
  }

  async function handleSendWordByEmail() {
    closePdfPopover();
    const res = gerarDocumentoWord();
    if (!res) return;

    const subject = res.rawId
      ? `Certidão - Mandado ${res.rawId}`
      : 'Certidão - Mandado';

    try {
      const file = new File([res.wordBlob], res.fileName, { type: 'application/msword' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: subject,
          text: res.plainText,
          files: [file]
        });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }

    // Fallback para computador: baixa o Word e abre Gmail Web com assunto e texto preenchidos
    downloadBlob(res.wordBlob, res.fileName);
    const gmailUrl =
      'https://mail.google.com/mail/?view=cm&fs=1' +
      '&su=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(res.plainText);
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
  }

  /* ========================================================================
     EVENTOS
     ======================================================================== */
  function bindEvents() {
    bindPinEvents();

    // Alternador de Tema Claro / Escuro (salva preferência manual)
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyThemeMode(currentTheme === 'dark' ? 'light' : 'dark', true);
      });
    });

    // Etapa 1: Botão Acessar + tecla Enter
    document.getElementById('btn-start-system').addEventListener('click', startSystemFlow);
    document.addEventListener('keydown', (e) => {
      if (currentScreen === 'landing' && e.key === 'Enter') {
        e.preventDefault();
        startSystemFlow();
      }
      if (e.key === 'Escape') {
        if (!elModal.classList.contains('is-hidden')) {
          closeSettingsModal();
        }
        closePdfPopover();
      }
    });

    // Voltar ao Início
    document.getElementById('btn-back-home').addEventListener('click', () => {
      showScreen('landing');
    });

    // Funil Nível 1: Tipo de Ato
    elAtoBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.atoCategoria = btn.dataset.ato;
        applyFunnelUI();
        saveDraftState();
      });
    });

    // Subtipo de Comunicação (Notificação / Intimação / Citação)
    elSubtipoBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.subtipoAto = btn.dataset.subtipo;
        applyFunnelUI();
        saveDraftState();
      });
    });

    // Subcategoria de Penhora
    elPenCatBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.penhoraCat = btn.dataset.penhoraCat;
        applyFunnelUI();
        saveDraftState();
      });
    });

    // Funil Nível 2: Resultado (Positivo / Negativo)
    elResultadoBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.resultado = btn.dataset.resultado;
        applyFunnelUI();
        saveDraftState();
      });
    });

    // Natureza PF / PJ
    elNaturezaBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.natureza = btn.dataset.natureza;
        applyNaturezaUI();
        saveDraftState();
      });
    });

    // Inputs Passo 1
    elInputMandadoId.addEventListener('input', (e) => {
      state.mandadoId = e.target.value;
      saveDraftState();
    });

    elInputNome.addEventListener('input', (e) => {
      state.nome = e.target.value;
      saveDraftState();
    });

    elInputEndereco.addEventListener('input', (e) => {
      state.endereco = e.target.value;
      saveDraftState();
    });

    elInputData.addEventListener('change', (e) => {
      state.dataISO = e.target.value;
      saveDraftState();
    });

    elInputHora.addEventListener('change', (e) => {
      state.horaHHMM = e.target.value;
      saveDraftState();
    });

    elBtnNow.addEventListener('click', () => {
      state.dataISO = utils.getTodayISO();
      state.horaHHMM = utils.getNowTimeHHMM();
      elInputData.value = state.dataISO;
      elInputHora.value = state.horaHHMM;
      saveDraftState();
    });

    // Passo 2
    elSelectModelo.addEventListener('change', (e) => {
      state.modeloId = e.target.value;
      saveDraftState();
      renderDynamicFields();
    });

    // Passo 3
    elInputObs.addEventListener('input', (e) => {
      state.observacoes = e.target.value;
      saveDraftState();
    });

    // Salva edições manuais no editor localmente contra desligamento
    elDocEditor.addEventListener('input', () => {
      state.editorHtml = elDocEditor.innerHTML;
      saveDraftState();
    });

    // Barra de ferramentas do editor (B, I, U + alinhamentos)
    function updateToolbarActiveStates() {
      if (!elToolbarBtns.length) return;
      const sel = window.getSelection();
      const insideEditor = sel && sel.anchorNode && elDocEditor.contains(sel.anchorNode);
      elToolbarBtns.forEach((btn) => {
        const cmd = btn.dataset.cmd;
        let active = false;
        if (insideEditor) {
          try {
            active = document.queryCommandState(cmd);
          } catch (_) {}
        }
        btn.classList.toggle('is-active', Boolean(active));
      });
    }

    elToolbarBtns.forEach((btn) => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        const cmd = btn.dataset.cmd;
        elDocEditor.focus();
        try {
          document.execCommand(cmd, false, null);
        } catch (_) {}
        state.editorHtml = elDocEditor.innerHTML;
        saveDraftState();
        updateToolbarActiveStates();
      });
    });

    elDocEditor.addEventListener('keyup', updateToolbarActiveStates);
    elDocEditor.addEventListener('mouseup', updateToolbarActiveStates);
    document.addEventListener('selectionchange', updateToolbarActiveStates);

    // Ações do rodapé do formulário
    elBtnGenerate.addEventListener('click', () => {
      generateAndRenderDocument();
    });

    elBtnNew.addEventListener('click', () => {
      clearDraftState();
      hydrateFormFromState();
      elDocEditor.innerHTML = '';
      elAuditBanner.classList.add('is-hidden');
    });

    // Preview ações
    elBtnClearEditor.addEventListener('click', () => {
      elDocEditor.innerHTML = '';
      state.editorHtml = '';
      saveDraftState();
      elAuditBanner.classList.add('is-hidden');
    });

    elBtnCopyPje.addEventListener('click', copyForPJe);

    // Exportar PDF (Popover + ações)
    if (elBtnExportPdf && elPdfPopover) {
      elBtnExportPdf.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = !elPdfPopover.classList.contains('is-hidden');
        if (isOpen) {
          closePdfPopover();
        } else {
          elPdfPopover.classList.remove('is-hidden');
          elBtnExportPdf.setAttribute('aria-expanded', 'true');
        }
      });

      document.addEventListener('click', (e) => {
        if (!elPdfPopover.classList.contains('is-hidden') && !elPdfPopover.contains(e.target) && e.target !== elBtnExportPdf) {
          closePdfPopover();
        }
      });
    }

    if (elBtnPdfDownload) {
      elBtnPdfDownload.addEventListener('click', handleDownloadPDF);
    }

    if (elBtnPdfEmail) {
      elBtnPdfEmail.addEventListener('click', handleSendPdfByEmail);
    }

    if (elBtnWordDownload) {
      elBtnWordDownload.addEventListener('click', handleDownloadWord);
    }

    if (elBtnWordEmail) {
      elBtnWordEmail.addEventListener('click', handleSendWordByEmail);
    }

    // Modal Configurações
    document.getElementById('btn-open-settings').addEventListener('click', openSettingsModal);
    document.getElementById('btn-close-settings').addEventListener('click', closeSettingsModal);
    document.getElementById('btn-cancel-settings').addEventListener('click', closeSettingsModal);
    elModal.addEventListener('click', (e) => {
      if (e.target === elModal) closeSettingsModal();
    });

    elCfgNewPin.addEventListener('input', (e) => {
      e.target.value = utils.onlyDigits(e.target.value).slice(0, 6);
      elCfgPinFeedback.textContent = '';
    });

    document.getElementById('btn-save-settings').addEventListener('click', async () => {
      const newPin = utils.onlyDigits(elCfgNewPin.value);
      if (newPin.length > 0 && newPin.length !== 6) {
        elCfgPinFeedback.textContent = 'O novo PIN deve ter exatamente 6 dígitos numéricos.';
        return;
      }
      if (newPin.length === 6) {
        const newHash = await computePinHash(newPin);
        savePinHash(newHash);
      }

      saveOficialConfig({
        nome: elCfgNome.value.trim() || defaults.DEFAULT_OFICIAL.nome,
        cargo: elCfgCargo.value.trim() || defaults.DEFAULT_OFICIAL.cargo,
        matricula: elCfgMatricula.value.trim(),
        comarca: elCfgComarca.value.trim() || defaults.DEFAULT_OFICIAL.comarca,
        juizo: elCfgJuizo.value.trim()
      });
      closeSettingsModal();
    });

    document.getElementById('btn-clear-session').addEventListener('click', () => {
      clearDraftState();
      hydrateFormFromState();
      elDocEditor.innerHTML = '';
      elAuditBanner.classList.add('is-hidden');
      closeSettingsModal();
    });
  }

  function openSettingsModal() {
    elCfgNome.value = oficialCfg.nome || '';
    elCfgCargo.value = oficialCfg.cargo || '';
    elCfgMatricula.value = oficialCfg.matricula || '';
    elCfgComarca.value = oficialCfg.comarca || '';
    elCfgJuizo.value = oficialCfg.juizo || '';
    elCfgNewPin.value = '';
    elCfgPinFeedback.textContent = '';
    elModal.classList.remove('is-hidden');
  }

  function closeSettingsModal() {
    elModal.classList.add('is-hidden');
  }

  /* ========================================================================
     INICIALIZAÇÃO
     ======================================================================== */
  function init() {
    applyThemeMode(currentTheme, false);
    watchSystemThemeChanges();
    updateTopbarOficial();
    hydrateFormFromState();
    bindEvents();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
