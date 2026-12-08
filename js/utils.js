/**
 * utils.js
 * Máscaras, formatações jurídicas oficiais, valores por extenso,
 * inferência de gênero/artigo, extrator do PJe e conversor de negrito.
 */
(function (global) {
  'use strict';

  const MESES = [
    'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
  ];

  /* ========================================================================
     1. MÁSCARAS (CPF, CNPJ, CNJ, MOEDA)
     ======================================================================== */
  function onlyDigits(str) {
    return String(str || '').replace(/\D/g, '');
  }

  function maskCPF(value) {
    const d = onlyDigits(value).slice(0, 11);
    return d
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
  }

  function maskCNPJ(value) {
    const d = onlyDigits(value).slice(0, 14);
    return d
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }

  function maskDocumento(value, natureza) {
    return natureza === 'PJ' ? maskCNPJ(value) : maskCPF(value);
  }

  function maskCNJ(value) {
    const d = onlyDigits(value).slice(0, 20);
    let out = d;
    if (d.length > 7) out = d.slice(0, 7) + '-' + d.slice(7);
    if (d.length > 9) out = out.slice(0, 10) + '.' + d.slice(9);
    if (d.length > 13) out = out.slice(0, 15) + '.' + d.slice(13);
    if (d.length > 14) out = out.slice(0, 17) + '.' + d.slice(14);
    if (d.length > 16) out = out.slice(0, 20) + '.' + d.slice(16);
    return out;
  }

  function maskCurrencyBRL(value) {
    const digits = onlyDigits(value);
    if (!digits) return '';
    const num = parseInt(digits, 10) / 100;
    return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function parseCurrencyBRL(str) {
    if (typeof str === 'number') return str;
    const cleaned = String(str || '').replace(/[R$\s.]/g, '').replace(',', '.');
    const num = parseFloat(cleaned);
    return Number.isFinite(num) ? num : 0;
  }

  /* ========================================================================
     2. DATA E HORA OFICIAIS
     ======================================================================== */
  function parseISODate(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
    const [y, m, d] = dateStr.split('-').map(Number);
    return { year: y, month: m, day: d };
  }

  function formatDateExtenso(dateStr) {
    const p = parseISODate(dateStr);
    if (!p) return '[DATA]';
    const dia = String(p.day).padStart(2, '0');
    const mes = MESES[p.month - 1] || '[MÊS]';
    return `${dia} de ${mes} de ${p.year}`;
  }

  function formatDateNumerica(dateStr) {
    const p = parseISODate(dateStr);
    if (!p) return '[DATA]';
    return `${String(p.day).padStart(2, '0')}/${String(p.month).padStart(2, '0')}/${p.year}`;
  }

  function formatDatePontos(dateStr) {
    const p = parseISODate(dateStr);
    if (!p) return '[DD/MM/AAAA]';
    return `${String(p.day).padStart(2, '0')}/${String(p.month).padStart(2, '0')}/${p.year}`;
  }

  function getDatePartsExtenso(dateStr) {
    const p = parseISODate(dateStr);
    if (!p) {
      return { dia: '[DIA]', mes: '[MÊS]', ano: '[ANO]' };
    }
    return {
      dia: String(p.day).padStart(2, '0'),
      mes: MESES[p.month - 1] || '[MÊS]',
      ano: String(p.year)
    };
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getNowTimeHHMM() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }

  /**
   * Formata hora no padrão oficial: 14h ou 14h30
   */
  function formatHoraOficial(timeStr) {
    if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) return '[HHh]';
    const [hStr, mStr] = timeStr.split(':');
    const hh = String(parseInt(hStr, 10)).padStart(2, '0');
    const mm = parseInt(mStr, 10);
    if (mm === 0) {
      return `${hh}h`;
    }
    return `${hh}h${String(mm).padStart(2, '0')}`;
  }

  function formatAsHora(timeStr) {
    return `às\u00A0${formatHoraOficial(timeStr)}`;
  }

  function formatDateTimeInline(dateStr, timeStr) {
    const d = formatDateNumerica(dateStr);
    const h = formatHoraOficial(timeStr);
    return `${d}, às\u00A0${h}`;
  }

  /* ========================================================================
     3. VALORES MONETÁRIOS POR EXTENSO (REAIS)
     ======================================================================== */
  const UNIDADES = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
  const DEZ_A_DEZENOVE = ['dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

  function centenaPorExtenso(n) {
    if (n === 0) return '';
    if (n === 100) return 'cem';
    const c = Math.floor(n / 100);
    const resto = n % 100;
    const d = Math.floor(resto / 10);
    const u = resto % 10;
    const parts = [];
    if (c > 0) parts.push(CENTENAS[c]);
    if (resto >= 10 && resto <= 19) {
      parts.push(DEZ_A_DEZENOVE[resto - 10]);
    } else {
      if (d >= 2) parts.push(DEZENAS[d]);
      if (u > 0) parts.push(UNIDADES[u]);
    }
    return parts.join(' e ');
  }

  function inteiroPorExtenso(n) {
    if (n === 0) return 'zero';
    const escalas = [
      { sing: '', plur: '' },
      { sing: 'mil', plur: 'mil' },
      { sing: 'milhão', plur: 'milhões' },
      { sing: 'bilhão', plur: 'bilhões' }
    ];
    const grupos = [];
    let temp = n;
    while (temp > 0) {
      grupos.push(temp % 1000);
      temp = Math.floor(temp / 1000);
    }

    const partes = [];
    for (let i = grupos.length - 1; i >= 0; i--) {
      const g = grupos[i];
      if (g === 0) continue;
      let texto = '';
      if (i === 1 && g === 1) {
        texto = 'mil';
      } else {
        texto = centenaPorExtenso(g);
        if (i > 0) {
          texto += ' ' + (g === 1 ? escalas[i].sing : escalas[i].plur);
        }
      }
      partes.push({ valor: g, escala: i, texto });
    }

    if (partes.length === 1) return partes[0].texto;
    let res = '';
    for (let i = 0; i < partes.length; i++) {
      const curr = partes[i];
      if (i === 0) {
        res = curr.texto;
      } else if (i === partes.length - 1 && (curr.valor < 100 || curr.valor % 100 === 0)) {
        res += ' e ' + curr.texto;
      } else {
        res += ', ' + curr.texto;
      }
    }
    return res;
  }

  function valorMonetarioPorExtenso(valor) {
    const num = parseCurrencyBRL(valor);
    if (!num || num <= 0) return '';
    const inteiro = Math.floor(num);
    const centavos = Math.round((num - inteiro) * 100);

    const partes = [];
    if (inteiro > 0) {
      const extInt = inteiroPorExtenso(inteiro);
      const de = inteiro >= 1000000 && inteiro % 1000000 === 0 ? ' de' : '';
      partes.push(`${extInt}${de} ${inteiro === 1 ? 'real' : 'reais'}`);
    }
    if (centavos > 0) {
      const extCent = inteiroPorExtenso(centavos);
      partes.push(`${extCent} ${centavos === 1 ? 'centavo' : 'centavos'}`);
    }
    return partes.join(' e ');
  }

  /* ========================================================================
     4. INFERÊNCIA DE GÊNERO / ARTIGO (PF e PJ)
     ======================================================================== */
  function inferirGeneroArtigo(nome, natureza) {
    if (natureza === 'PJ') {
      return {
        artigo: 'a',
        destinatario: 'a destinatária',
        executado: 'a executada',
        doExecutado: 'da executada',
        aoExecutado: 'à executada',
        pronome: 'a mesma'
      };
    }

    const primeiro = String(nome || '').trim().split(/\s+/)[0] || '';
    const lower = primeiro.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    const excecoesMasc = new Set([
      'luca', 'lucas', 'josue', 'elias', 'matias', 'isaias', 'jeremias',
      'nicola', 'nikita', 'costa', 'silva', 'pereira', 'batista'
    ]);
    const excecoesFem = new Set([
      'alice', 'beatriz', 'raquel', 'ester', 'ruth', 'rute', 'ines',
      'iris', 'isis', 'lilian', 'vivian', 'miriam', 'carmen', 'suelen',
      'karen', 'ellen', 'helen', 'ingrid', 'astrid', 'elis', 'thais',
      'lais', 'liz'
    ]);

    let isFem = false;
    if (excecoesFem.has(lower)) {
      isFem = true;
    } else if (excecoesMasc.has(lower)) {
      isFem = false;
    } else if (lower.endsWith('a')) {
      isFem = true;
    }

    return isFem
      ? { artigo: 'a', destinatario: 'a destinatária', executado: 'a executada', doExecutado: 'da executada', aoExecutado: 'à executada', pronome: 'ela' }
      : { artigo: 'o', destinatario: 'o destinatário', executado: 'o executado', doExecutado: 'do executado', aoExecutado: 'ao executado', pronome: 'ele' };
  }

  /* ========================================================================
     5. EXTRATOR CIRÚRGICO DE TEXTO COLADO DO PJE
     ======================================================================== */
  function extractFromPJe(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return {};

    const result = {};

    // 1) Número do processo CNJ
    const cnjMatch = text.match(/\b\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}\b/);
    if (cnjMatch) {
      result.processo = cnjMatch[0];
    }

    // 2) CNPJ ou CPF
    const cnpjMatch = text.match(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/);
    const cpfMatch = text.match(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/);
    if (cnpjMatch) {
      result.documento = cnpjMatch[0];
      result.natureza = 'PJ';
    } else if (cpfMatch) {
      result.documento = cpfMatch[0];
      result.natureza = 'PF';
    }

    // 3) Nome / Razão Social
    const nomeRegexes = [
      /(?:DESTINAT[ÁA]RIO|CITANDO|INTIMANDO|REQUERIDO|EXECUTADO|RÉU|REU|PARTE)\s*[:\-]\s*([^\n\r,;]+)/i,
      /(?:NOME|RAZ[ÃA]O SOCIAL)\s*[:\-]\s*([^\n\r,;]+)/i
    ];
    for (const rx of nomeRegexes) {
      const m = text.match(rx);
      if (m && m[1]) {
        const clean = m[1].replace(/\b(?:CPF|CNPJ)\b.*$/i, '').trim();
        if (clean.length >= 3) {
          result.nome = clean;
          break;
        }
      }
    }

    // 4) Endereço
    const endRegexes = [
      /(?:ENDERE[ÇC]O|LOCAL DA DILIG[ÊE]NCIA|RESID[ÊE]NCIA|LOGRADOURO)\s*[:\-]\s*([^\n\r]+)/i,
      /\b((?:RUA|AV\.?|AVENIDA|TRAV\.?|TRAVESSA|ALAMEDA|ROD\.?|RODOVIA|ESTRADA|PASSAGEM|CONJUNTO|QUADRA)\s+[^\n\r]+)/i
    ];
    for (const rx of endRegexes) {
      const m = text.match(rx);
      if (m && m[1]) {
        result.endereco = m[1].trim().replace(/[.;]+$/, '');
        break;
      }
    }

    // Inferência PJ por sufixo empresarial se não houve CNPJ
    if (!result.natureza && result.nome) {
      if (/\b(LTDA|EIRELI|S\/A|S\.A\.|ME|EPP|SS|COM[ÉE]RCIO|SERVI[ÇC]OS|IND[ÚU]STRIA)\b/i.test(result.nome)) {
        result.natureza = 'PJ';
      }
    }

    return result;
  }

  /* ========================================================================
     6. CONVERSOR **negrito** -> <strong> + ESCAPE HTML
     ======================================================================== */
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function markdownBoldToHtml(text) {
    return escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  function stripMarkdownBold(text) {
    return String(text || '').replace(/\*\*(.+?)\*\*/g, '$1');
  }

  function trimTrailingDots(str) {
    return String(str || '').trim().replace(/\.+$/, '');
  }

  global.OficialUtils = {
    onlyDigits,
    maskCPF,
    maskCNPJ,
    maskDocumento,
    maskCNJ,
    maskCurrencyBRL,
    parseCurrencyBRL,
    formatDateExtenso,
    formatDateNumerica,
    formatDatePontos,
    getDatePartsExtenso,
    getTodayISO,
    getNowTimeHHMM,
    formatHoraOficial,
    formatAsHora,
    formatDateTimeInline,
    valorMonetarioPorExtenso,
    inferirGeneroArtigo,
    extractFromPJe,
    escapeHtml,
    markdownBoldToHtml,
    stripMarkdownBold,
    trimTrailingDots
  };
})(window);
