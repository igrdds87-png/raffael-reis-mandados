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
      atoCategoria: 'notificacao',
      subtipoAto: 'Notificação',
      resultado: 'positivo',
      modeloId: 'notif_pos_pf_pessoal',
      mandadoId: '',
      natureza: 'PF',
      nome: '',
      endereco: '',
      dataISO: utils.getTodayISO(),
      horaHHMM: utils.getNowTimeHHMM(),
      observacoes: '',
      dynamic: {},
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
  const elSubtipoWrap = document.getElementById('subtipo-ato-wrap');
  const elSubtipoBtns = document.querySelectorAll('.segmented-btn[data-subtipo]');
  const elResultadoBtns = document.querySelectorAll('.choice-btn[data-resultado]');
  const elLabelNivel3 = document.getElementById('label-nivel3');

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
  const elDocEditor = document.getElementById('doc-editor');
  const elBtnClearEditor = document.getElementById('btn-clear-editor');
  const elBtnCopyPje = document.getElementById('btn-copy-pje');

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
     FUNIL PROGRESSIVO (NÍVEIS 1, 2 E 3)
     ======================================================================== */
  function getTargetCategoria() {
    if (state.atoCategoria === 'penhora') {
      return state.resultado === 'negativo' ? 'penhora_negativa' : 'penhora_positiva';
    }
    return state.resultado === 'negativo' ? 'notificacao_negativa' : 'notificacao_positiva';
  }

  function applyFunnelUI() {
    elAtoBtns.forEach((btn) => {
      const active = btn.dataset.ato === state.atoCategoria;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    elSubtipoWrap.classList.toggle('is-hidden', state.atoCategoria !== 'notificacao');
    elSubtipoBtns.forEach((btn) => {
      const active = btn.dataset.subtipo === state.subtipoAto;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    elResultadoBtns.forEach((btn) => {
      const active = btn.dataset.resultado === state.resultado;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    elLabelNivel3.textContent =
      state.resultado === 'negativo' ? '3. Motivo da Negativa' : '3. Modalidade de Cumprimento';

    populateFilteredModelos();
  }

  function populateFilteredModelos() {
    const targetCat = getTargetCategoria();
    const list = modelosApi.getAll().filter((m) => m.categoria === targetCat);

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
     CAMPOS DINÂMICOS CONDICIONAIS (PASSO 2 — NOTIFICAÇÃO)
     ======================================================================== */
  function renderDynamicFields() {
    const modelo = modelosApi.getById(state.modeloId);
    elModeloDesc.textContent = modelo ? modelo.descricao : '';
    elDocBadge.textContent = modelo && modelo.docKind === 'AUTO' ? 'AUTO' : 'CERTIDÃO';

    const fields = (modelo && modelo.fields) || [];
    elDynamicContainer.innerHTML = '';
    if (!fields.length) return;

    const dyn = state.dynamic || {};
    const sections = [];

    if (fields.includes('audiencia_opt')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-data-audiencia" class="field-label">Data da Audiência <span class="badge-opt">Opcional</span></label>
          <input id="dyn-data-audiencia" type="date" class="input" value="${utils.escapeHtml(dyn.dataAudiencia || '')}" />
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
            <input id="dyn-emp-cargo" type="text" class="input" placeholder="Ex.: gerente / recepcionista" value="${utils.escapeHtml(dyn.empregadoCargo || '')}" />
          </div>
        </div>`);
    }

    if (fields.includes('whatsapp')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-whatsapp" class="field-label">Número de WhatsApp</label>
          <input id="dyn-whatsapp" type="text" class="input" placeholder="(96) 99999-0000" value="${utils.escapeHtml(dyn.whatsappNumero || '')}" />
        </div>`);
    }

    if (fields.includes('num_visitas')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-num-visitas" class="field-label">Número de Visitas</label>
          <input id="dyn-num-visitas" type="number" min="1" max="20" class="input" placeholder="Ex.: 2 ou 3" value="${utils.escapeHtml(dyn.numVisitas || '')}" />
        </div>`);
    }

    if (fields.includes('empresa_atual')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-empresa-atual" class="field-label">Nome da Empresa Atual <span class="badge-opt">Opcional</span></label>
          <input id="dyn-empresa-atual" type="text" class="input" placeholder="Nome da pessoa jurídica que funciona no local" value="${utils.escapeHtml(dyn.empresaAtual || '')}" />
        </div>`);
    }

    if (fields.includes('morador_atual')) {
      sections.push(`
        <div class="field-group">
          <label for="dyn-morador-atual" class="field-label">Nome do Atual Morador <span class="badge-opt">Opcional</span></label>
          <input id="dyn-morador-atual" type="text" class="input" placeholder="Nome de quem atendeu no imóvel" value="${utils.escapeHtml(dyn.moradorAtual || '')}" />
        </div>`);
    }

    if (fields.includes('penhora')) {
      const ext = dyn.valorBem ? utils.valorMonetarioPorExtenso(dyn.valorBem) : '';
      sections.push(`
        <div class="field-group">
          <label for="dyn-desc-bem" class="field-label">Descrição dos Bens</label>
          <textarea id="dyn-desc-bem" class="textarea textarea-sm" rows="3" placeholder="Descreva detalhadamente o(s) bem(ns)...">${utils.escapeHtml(dyn.descricaoBem || '')}</textarea>
        </div>
        <div class="field-row">
          <div class="field-group">
            <label for="dyn-valor-bem" class="field-label">Valor Estimado (R$)</label>
            <input id="dyn-valor-bem" type="text" class="input" placeholder="0,00" value="${utils.escapeHtml(dyn.valorBem || '')}" />
            <div id="dyn-valor-extenso" class="extenso-preview">${ext ? `Por extenso: ${ext}` : ''}</div>
          </div>
          <div class="field-group">
            <label for="dyn-dep-nome" class="field-label">Depositário Fiel</label>
            <input id="dyn-dep-nome" type="text" class="input" placeholder="Nome completo" value="${utils.escapeHtml(dyn.depositarioNome || '')}" />
          </div>
        </div>`);
    }

    elDynamicContainer.innerHTML = `
      <div class="dynamic-section">
        <h4 class="dynamic-section-title">Dados Complementares</h4>
        ${sections.join('')}
      </div>`;

    if (fields.includes('audiencia_opt')) bindDynamicInput('dyn-data-audiencia', 'dataAudiencia');
    if (fields.includes('terceiro')) {
      if (!state.dynamic.terceiroVinculo && defaults.VINCULOS_TERCEIRO.length) {
        state.dynamic.terceiroVinculo = defaults.VINCULOS_TERCEIRO[0];
      }
      bindDynamicInput('dyn-terc-nome', 'terceiroNome');
      bindDynamicInput('dyn-terc-vinculo', 'terceiroVinculo');
    }
    if (fields.includes('empregado')) {
      bindDynamicInput('dyn-emp-nome', 'empregadoNome');
      bindDynamicInput('dyn-emp-cargo', 'empregadoCargo');
    }
    if (fields.includes('whatsapp')) bindDynamicInput('dyn-whatsapp', 'whatsappNumero');
    if (fields.includes('num_visitas')) bindDynamicInput('dyn-num-visitas', 'numVisitas');
    if (fields.includes('empresa_atual')) bindDynamicInput('dyn-empresa-atual', 'empresaAtual');
    if (fields.includes('morador_atual')) bindDynamicInput('dyn-morador-atual', 'moradorAtual');
    if (fields.includes('penhora')) {
      bindDynamicInput('dyn-desc-bem', 'descricaoBem');
      bindDynamicInput('dyn-dep-nome', 'depositarioNome');
      const elVal = document.getElementById('dyn-valor-bem');
      const elExt = document.getElementById('dyn-valor-extenso');
      elVal.addEventListener('input', (e) => {
        const masked = utils.maskCurrencyBRL(e.target.value);
        e.target.value = masked;
        state.dynamic.valorBem = masked;
        const txt = utils.valorMonetarioPorExtenso(masked);
        elExt.textContent = txt ? `Por extenso: ${txt}` : '';
        saveDraftState();
      });
    }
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
  async function copyForPJe() {
    const htmlContent = elDocEditor.innerHTML.trim();
    const plainContent = (elDocEditor.innerText || '').trim();
    if (!plainContent) return;

    const wrappedHtml = `<div style="font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; color: #000000;">${htmlContent}</div>`;

    try {
      if (navigator.clipboard && window.ClipboardItem) {
        const item = new ClipboardItem({
          'text/html': new Blob([wrappedHtml], { type: 'text/html' }),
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
      if (e.key === 'Escape' && !elModal.classList.contains('is-hidden')) {
        closeSettingsModal();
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

    // Subtipo do Ato (Notificação / Intimação / Citação)
    elSubtipoBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.subtipoAto = btn.dataset.subtipo;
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
