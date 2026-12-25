(function () {
'use strict';

/* ---------- 数据 ---------- */
const PH = window.PHON48 || {};
const DICT = window.DICT || {};
const ROOTS = window.ROOTS || { p: [], s: [], r: [] };
const HOMO = window.HOMO || {};
const AUDIO = (window.AUDIO instanceof Set) ? window.AUDIO : new Set(window.AUDIO_LIST || []);
const BASEWORDS = (function () {
  const raw = window.BASEWORDS || {};
  if (Array.isArray(raw)) {
    return raw.map(function (x) {
      return (typeof x === 'string') ? { w: x, c: '', i: '' } : { w: x.w || '', c: x.c || '', i: x.i || '' };
    }).filter(function (x) { return x.w; });
  }
  return Object.keys(raw).map(function (k) {
    const v = raw[k];
    if (typeof v === 'string') return { w: k, c: v, i: '' };
    return { w: k, c: (v && v.c) || '', i: (v && v.i) || '' };
  }).filter(function (x) { return x.w; });
})();
const RENAI = window.RENAI || [];
const GROUPS = window.GROUPS || [];
const TIPS48 = window.TIPS48 || {};
/* 「同音不同组」：一个音标下有哪些拼法。
   由 GROUPS（拼法 → sets[].ph + items）反向聚合而来，不依赖外部数据文件。
   例：/ɔː/ 下有 oo、ough、ar、or、au、al 六种拼法。 */
const SOUNDS = (function () {
  const bySym = {};
  GROUPS.forEach(function (g) {
    (g.sets || []).forEach(function (set) {
      const sym = Array.isArray(set.ph) ? set.ph[0] : set.ph;
      if (!sym || !(set.items || []).length) return;
      const key = String(sym);
      const box = bySym[key] = bySym[key] || {};
      const gname = g.g || set.label || '';
      box[gname] = (box[gname] || []).concat(set.items || []);
    });
  });
  const list = Object.keys(bySym).map(function (sym) {
    const box = bySym[sym];
    const sets = Object.keys(box).map(function (gname) {
      return { g: gname, label: gname, items: box[gname] };
    });
    const names = sets.map(function (s) { return s.g; });
    let note = '';
    if (sets.length >= 2) {
      note = '读音 /' + sym + '/ 的拼法不止一种：' + names.join('、') +
        '。同一个音，拼写各不一样，看清字母再读。';
    }
    return { sym: sym, label: sym, note: note, sets: sets };
  });
  /* 拼法多的排前面，同数量按音标出现顺序；只有一个拼法的音不列（本页讲的是「一个音几种拼法」） */
  const multi = list.filter(function (x) { return x.sets.length >= 2; });
  multi.forEach(function (x, i) { x._i = i; });
  multi.sort(function (a, b) { return (b.sets.length - a.sets.length) || (a._i - b._i); });
  multi.forEach(function (x) { delete x._i; });
  return multi;
})();
const GRPSND = window.GRPSND || {};
const SYLBANK = window.SYLBANK || {};
const V_CMP = {
  'iː': 'ɪ', 'ɪ': 'iː', 'i': 'iː', 'ɛ': 'æ', 'æ': 'ɛ', 'ʌ': 'ɑː', 'ɑː': 'ɔː', 'ɔː': 'ɑː',
  'uː': 'ʊ', 'ʊ': 'uː', 'ə': 'ɝ', 'ɝ': 'ɚ', 'ɚ': 'ɝ', 'eɪ': 'ɛ', 'aɪ': 'eɪ', 'oʊ': 'ɔː',
  'aʊ': 'oʊ', 'ɔɪ': 'aɪ'
};
const SVG_ADD = '<svg viewBox="0 0 20 20" aria-hidden="true">' +
  '<rect class="s1" x="3.4" y="3.2" width="8.4" height="13.4" rx="1.5"/>' +
  '<path class="s1" d="M6.1 3.2v13.4"/>' +
  '<path class="s2" d="M16.4 5.4v5.4M13.7 8.1h5.4"/></svg>';
const SVG_ADDED = '<svg viewBox="0 0 20 20" aria-hidden="true">' +
  '<rect class="s1" x="3.4" y="3.2" width="8.4" height="13.4" rx="1.5"/>' +
  '<path class="s1" d="M6.1 3.2v13.4"/>' +
  '<path class="s2" d="M13.7 8.3l2 2.1 3.2-3.6"/></svg>';
function addIc(w, extra) {
  return '<button class="addic' + (inLib(w) ? ' on' : '') + '" data-addlib="' + esc(w) + '"' +
    ' title="' + (inLib(w) ? '已在词库' : '加入词库') + esc(w) + '"' + (extra || '') + '>' +
    (inLib(w) ? SVG_ADDED : SVG_ADD) + '</button>';
}
const RENAI_MAP = {};
RENAI.forEach(function (x) { RENAI_MAP[String(x.w).toLowerCase()] = x; });
const BASE_MAP = {};
BASEWORDS.forEach(function (x) { BASE_MAP[x.w.toLowerCase()] = x.c; });

const PH_KEYS = Object.keys(PH);
const SYM_ALL = PH_KEYS.filter(function (k) { return k !== '/' && k.length > 0; })
  .sort(function (a, b) { return b.length - a.length; });
const TYPE_CN = { v: '元音', c: '辅音', s: '重音' };
const G_CN = { hei: '必学', bai: '拓展', star: '已学' };

const $ = function (id) { return document.getElementById(id); };
const esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
};
let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove('on'); }, 1600);
}

/* ---------- 音标切分 ---------- */
function cleanIpa(ipa) {
  return String(ipa || '').replace(/^\/+|\/+$/g, '').replace(/\[|\]/g, '').trim();
}
function tokenize(ipa) {
  const s = cleanIpa(ipa);
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s.charAt(i);
    if (ch === 'ˈ' || ch === 'ˌ') { out.push({ t: 'st', s: ch }); i++; continue; }
    if (/\s/.test(ch)) { i++; continue; }
    let hit = '';
    for (let k = 0; k < SYM_ALL.length; k++) {
      const sym = SYM_ALL[k];
      if (s.substr(i, sym.length) === sym) { hit = sym; break; }
    }
    if (hit) { out.push({ t: 'ph', s: hit }); i += hit.length; }
    else { i++; }
  }
  return out;
}
function toksText(list) { return list.map(function (x) { return x.s; }).join(''); }
function phonemesOf(ipa) {
  return tokenize(ipa).filter(function (x) { return x.t === 'ph'; }).map(function (x) { return x.s; });
}
function isVowel(sym) { return PH[sym] && PH[sym].t === 'v'; }

function splitSyl(ipa) {
  const tk = tokenize(ipa);
  const vpos = [];
  tk.forEach(function (x, i) { if (x.t === 'ph' && isVowel(x.s)) vpos.push(i); });
  if (!vpos.length) {
    return tk.length ? [{ tok: tk, txt: toksText(tk), w: 1, st: false }] : [];
  }
  const starts = [];
  for (let k = 0; k < vpos.length; k++) {
    if (k === 0) { starts.push(0); continue; }
    const pv = vpos[k - 1], v = vpos[k];
    const between = [];
    for (let j = pv + 1; j < v; j++) if (tk[j].t === 'ph') between.push(j);
    let st;
    if (between.length === 0) st = v;
    else if (between.length === 1) st = between[0];
    else st = between[0] + 1;
    /* 把紧贴的次重音符号带进来 */
    if (st - 1 >= 0 && tk[st - 1].t === 'st') st = st - 1;
    starts.push(st);
  }
  const res = [];
  for (let k = 0; k < starts.length; k++) {
    const a = starts[k];
    const b = (k + 1 < starts.length) ? starts[k + 1] : tk.length;
    const tok = tk.slice(a, b);
    let w = 0, st = false;
    tok.forEach(function (x) {
      if (x.t === 'st') { st = true; w += 0.45; }
      else { w += isVowel(x.s) ? 2.6 : 1; }
    });
    res.push({ tok: tok, txt: toksText(tok), w: w, st: st });
  }
  /* 词尾成音节辅音：末尾「辅音 + l / n」单独成一段
     beautiful /ˈbjuːtɪfl/ → ˈbjuː | tɪ | fl；station /ˈsteɪʃn/ → steɪ | ʃn
     单音节词 film /fɪlm/、girl /gɝl/、full /fʊl/ 前面不是「辅音+l/n」组合，不触发 */
  if (res.length) {
    const last = res[res.length - 1];
    const body = last.tok;
    if (body.length >= 3) {
      const n1 = body[body.length - 1], n2 = body[body.length - 2];
      const solo = n1.t === 'ph' && (n1.s === 'l' || n1.s === 'n') &&
        n2.t === 'ph' && !isVowel(n2.s) && n2.s !== 'l' && n2.s !== 'n' && n2.s !== 'r';
      const head = body.slice(0, body.length - 2);
      const headHasVowel = head.some(function (x) { return x.t === 'ph' && isVowel(x.s); });
      if (solo && headHasVowel) {
        const pack = function (tok) {
          let w2 = 0, st2 = false;
          tok.forEach(function (x) {
            if (x.t === 'st') { st2 = true; w2 += 0.45; }
            else { w2 += isVowel(x.s) ? 2.6 : 1; }
          });
          return { tok: tok, txt: toksText(tok), w: w2, st: st2 };
        };
        res[res.length - 1] = pack(head);
        res.push(pack(body.slice(body.length - 2)));
      }
    }
  }
  return res;
}

/* ---------- 查词 ---------- */
function cleanWord(s) {
  return String(s || '').replace(/[^A-Za-z'\-]/g, '').replace(/^['\-]+|['\-]+$/g, '').trim();
}
function bankOf(ch) {
  if (!ch) return null;
  return window['IPA_' + ch.toUpperCase()] || null;
}
function normIpa(v) {
  if (Array.isArray(v)) v = v[0];
  if (!v) return '';
  v = String(v).trim();
  if (!v) return '';
  if (v.charAt(0) !== '/') v = '/' + v.replace(/^\/+|\/+$/g, '') + '/';
  return v;
}
function findIpa(w) {
  const k = w.toLowerCase();
  const list = [k, k.replace(/'/g, '')];
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    const b = bankOf(t.charAt(0));
    if (b && Object.prototype.hasOwnProperty.call(b, t)) return normIpa(b[t]);
  }
  return '';
}
const BANK_STATE = {};
function bankLoaded(ch) { return !!window['IPA_' + String(ch).toUpperCase()]; }
function loadBank(ch, cb) {
  const k = String(ch || '').toLowerCase();
  if (!/^[a-z]$/.test(k)) { cb(); return; }
  if (bankLoaded(k)) { cb(); return; }
  if (BANK_STATE[k]) { BANK_STATE[k].push(cb); return; }
  BANK_STATE[k] = [cb];
  const sc = document.createElement('script');
  sc.src = 'data/ipa/' + k + '.js';
  const done = function () {
    const list = BANK_STATE[k] || [];
    BANK_STATE[k] = null;
    list.forEach(function (f) { try { f(); } catch (e) { } });
  };
  sc.onload = done;
  sc.onerror = done;
  document.head.appendChild(sc);
}
function ensureIpa(words, cb) {
  const need = {};
  words.forEach(function (w) { const c = String(w).charAt(0).toLowerCase(); if (/^[a-z]$/.test(c)) need[c] = 1; });
  const ks = Object.keys(need);
  let left = ks.length;
  if (!left) { cb(); return; }
  ks.forEach(function (k) { loadBank(k, function () { left--; if (left <= 0) cb(); }); });
}

const INFLECT = [
  [/ies$/, 'y'], [/ied$/, 'y'], [/ying$/, 'ie'], [/ing$/, ''], [/ing$/, 'e'],
  [/ed$/, ''], [/ed$/, 'e'], [/es$/, ''], [/s$/, ''], [/er$/, ''], [/er$/, 'e'],
  [/est$/, ''], [/ly$/, ''], [/ily$/, 'y']
];
function baseOf(w) {
  for (let i = 0; i < INFLECT.length; i++) {
    if (INFLECT[i][0].test(w)) {
      const b = w.replace(INFLECT[i][0], INFLECT[i][1]);
      if (b.length >= 2 && b !== w) return b;
    }
  }
  return '';
}
function lookup(word) {
  const w0 = cleanWord(word);
  if (!w0) return null;
  const k = w0.toLowerCase();
  let ipa = findIpa(w0);
  let cn = '', g = '', page = '', rootWord = '';
  const r = RENAI_MAP[k];
  if (r) { cn = r.c || ''; g = r.g || ''; page = r.p || ''; }
  if (!ipa || !cn) {
    const b = baseOf(k);
    if (b) {
      const rb = RENAI_MAP[b];
      if (!ipa) ipa = findIpa(b);
      if (!cn && rb) { cn = rb.c || ''; g = g || rb.g || ''; page = page || rb.p || ''; rootWord = b; }
      else if (!cn && DICT[b]) { cn = DICT[b]; rootWord = b; }
      if (rootWord) ipa = ipa || findIpa(b);
    }
  }
  if (!cn) cn = DICT[k] || '';
  if (!cn) cn = BASE_MAP[k] || '';
  if (!cn && rootWord) cn = DICT[rootWord] || BASE_MAP[rootWord] || '';
  return {
    w: w0, ipa: ipa, cn: cn, g: g, page: page, rootWord: rootWord,
    from: r ? 'renai' : (DICT[k] ? 'dict' : (BASE_MAP[k] ? 'base' : '')),
    syl: splitSyl(ipa), ph: phonemesOf(ipa)
  };
}

/* ---------- 音频 ---------- */
function safeName(w) {
  return String(w || '').toLowerCase().replace(/[^a-z0-9\-]/g, '');
}
function audioPath(w) { return 'audio/w/' + safeName(w) + '.mp3'; }
function hasAudio(w) {
  const a = safeName(w);
  if (!a) return false;
  if (AUDIO.has(a)) return true;
  const b = String(w || '').toLowerCase().replace(/'/g, '');
  return AUDIO.has(b);
}
function playAudio(src, onFail) {
  const a = $('player');
  a.pause();
  a.src = src;
  let done = false;
  a.onerror = function () { if (!done) { done = true; onFail && onFail(); } };
  a.onended = function () { done = true; };
  const p = a.play();
  if (p && p.catch) p.catch(function () { if (!done) { done = true; onFail && onFail(); } });
}
function speak(text, lang, rate, pitch) {
  if (!text || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = lang || 'en-US';
    u.rate = rate || 1;
    if (pitch) u.pitch = pitch;
    window.speechSynthesis.speak(u);
  } catch (e) { /* 忽略 */ }
}
function say(word) {
  const w = cleanWord(word);
  if (!w) return;
  if (hasAudio(w)) { playAudio(audioPath(w), function () { speak(w, 'en-US', 0.86); }); }
  else speak(w, 'en-US', 0.86);
}
function saySlow(word) {
  const w = cleanWord(word);
  if (!w) return;
  if (hasAudio(w)) {
    const a = $('player');
    a.pause();
    a.src = audioPath(w);
    a.playbackRate = 0.6;
    const p = a.play();
    if (p && p.catch) p.catch(function () { speak(w, 'en-US', 0.55); });
  } else speak(w, 'en-US', 0.55);
}
let clipTimer = null, clipSeq = 0;
function playClip(src, r0, r1, onFail) {
  const a = $('player');
  const seq = ++clipSeq;
  clearTimeout(clipTimer);
  a.onended = null;
  a.ontimeupdate = null;
  try { a.pause(); } catch (e) {}
  a.playbackRate = 1;
  a.onerror = null;
  let fired = false;
  const stop = function () { try { a.pause(); } catch (e) {} a.ontimeupdate = null; };
  const start = function () {
    if (fired || seq !== clipSeq) return;
    fired = true;
    clearTimeout(clipTimer);
    const dur = a.duration;
    if (!dur || isNaN(dur) || !isFinite(dur)) { if (onFail) onFail(); return; }
    const t0 = Math.max(0, r0 * dur);
    const t1 = Math.min(dur, r1 * dur);
    try { a.currentTime = t0; } catch (e) {}
    const go = function () {
      if (seq !== clipSeq) return;
      a.ontimeupdate = function () {
        if (a.currentTime >= t1 - 0.005) { stop(); a.ontimeupdate = null; }
      };
      const pr = a.play();
      if (pr && pr.catch) pr.catch(function () { if (onFail) onFail(); });
      clipTimer = setTimeout(stop, Math.max(400, (t1 - t0) * 1000 + 300));
    };
    if (Math.abs(a.currentTime - t0) < 0.02) go();
    else { a.onseeked = function () { a.onseeked = null; go(); }; }
  };
  a.src = src;
  try { a.load(); } catch (e) {}
  if (a.readyState >= 1) start();
  else { a.onloadedmetadata = start; a.oncanplay = start; }
  setTimeout(function () { if (!fired && seq === clipSeq) start(); }, 600);
}
/* audio/syl 目录当前为空：把 SEG_ON 置 true 并放好分音节音频即可启用 */
const SEG_ON = false;
function sylPath(w, i) { return 'audio/syl/' + safeName(w) + '_' + i + '.mp3'; }
const SYL_OK = {};
function playSylFile(w, i, onFail) {
  if (!SEG_ON) { onFail && onFail(); return; }
  const key = safeName(w) + '_' + i;
  if (SYL_OK[key] === false) { onFail && onFail(); return; }
  const a = $('player');
  const seq = ++clipSeq;
  clearTimeout(clipTimer);
  a.ontimeupdate = null;
  try { a.pause(); } catch (e) {}
  a.playbackRate = 1;
  a.src = sylPath(w, i);
  let done = false;
  a.onerror = function () { SYL_OK[key] = false; if (!done) { done = true; onFail && onFail(); } };
  const p = a.play();
  if (p && p.catch) p.catch(function () { SYL_OK[key] = false; if (!done) { done = true; onFail && onFail(); } });
  a.onplaying = function () { done = true; SYL_OK[key] = true; a.onplaying = null; };
}
function saySeg(r, idx) {
  const syls = r.syl && r.syl.length ? r.syl : splitSyl(r.ipa);
  if (!syls.length) { say(r.w); return; }
  if (syls.length <= 1) { say(r.w); return; }
  const fallback = function () {
    if (!hasAudio(r.w)) { saySylIpa(r, idx); return; }
    const total = syls.reduce(function (a, s) { return a + s.w; }, 0) || 1;
    let before = 0;
    for (let i = 0; i < idx; i++) before += syls[i].w;
    const r0 = before / total;
    const r1 = (before + syls[idx].w) / total;
    playClip(audioPath(r.w), r0, r1, function () { saySylIpa(r, idx); });
  };
  playSylFile(r.w, idx, fallback);
}
function saySylIpa(r, idx) {
  const syls = r.syl && r.syl.length ? r.syl : splitSyl(r.ipa);
  const s = syls[idx];
  if (!s) return;
  const txt = String(s.txt || '').replace(/[ˈˌː]/g, '');
  speak(txt || r.w, 'en-US', 0.85);
}

function ipaLine(el, ipa, onSym) {
  const tk = tokenize(ipa);
  if (!tk.length) { el.innerHTML = '<span style="color:#c0c0c6">音标暂缺</span>'; return; }
  let html = '';
  tk.forEach(function (x) {
    if (x.t === 'st') html += '<span class="ph st">' + esc(x.s) + '</span>';
    else html += '<span class="ph" data-sym="' + esc(x.s) + '">' + esc(x.s) + '</span>';
  });
  el.innerHTML = html;
  if (onSym) {
    el.querySelectorAll('.ph[data-sym]').forEach(function (n) {
      n.onclick = function () { onSym(n.getAttribute('data-sym')); };
    });
  }
}

/* ---------- 词库 ---------- */
const LIB_KEY = 'ipa_trainer_lib_v2';
let LIB = {};
function libLoad() {
  try { LIB = JSON.parse(localStorage.getItem(LIB_KEY) || '{}') || {}; }
  catch (e) { LIB = {}; }
}
function libSave() {
  try { localStorage.setItem(LIB_KEY, JSON.stringify(LIB)); } catch (e) { toast('浏览器存储已满'); }
}
function inLib(w) { return !!LIB[String(w).toLowerCase()]; }
function addLib(w, quiet) {
  const r = (typeof w === 'object') ? w : lookup(w);
  if (!r || !r.w) return false;
  const k = r.w.toLowerCase();
  if (LIB[k]) { if (!quiet) toast(r.w + ' 已在词库'); return false; }
  LIB[k] = { w: r.w, ipa: r.ipa, cn: r.cn, g: r.g, ts: Date.now() };
  libSave();
  if (!quiet) toast('已加入词库：' + r.w);
  paintAddBtns();
  if (state.view === 'book') renderBook();
  refreshLibHint();
  return true;
}
function delLib(w) {
  delete LIB[String(w).toLowerCase()];
  libSave();
  paintAddBtns();
  renderBook();
  refreshLibHint();
}
function libCount() { return Object.keys(LIB).length; }
function paintAddBtns() {
  document.querySelectorAll('[data-addlib]').forEach(function (n) {
    const k = n.getAttribute('data-addlib').toLowerCase();
    const on = inLib(k);
    n.innerHTML = on ? SVG_ADDED : SVG_ADD;
    n.classList.add('addic');
    n.classList.toggle('on', on);
    n.setAttribute('title', (on ? '已在词库' : '加入词库') + n.getAttribute('data-addlib'));
  });
}

/* ---------- 查词记录：音素表与复习都从这儿来 ---------- */
const LOG_KEY = 'ipa_trainer_log_v1';
const LOG_MAX = 300;
let LOG = [];
function logLoad() {
  let raw = [];
  try { raw = JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch (e) { raw = []; }
  LOG = Array.isArray(raw) ? raw.filter(function (x) {
    return x && x.w && x.ph && x.ph.length;
  }) : [];
}
function logSave() {
  try { localStorage.setItem(LOG_KEY, JSON.stringify(LOG)); } catch (e) { toast('浏览器存储已满'); }
}
function logAdd(r) {
  if (!r || !r.w || !(r.ph || []).length) return;
  const k = String(r.w).toLowerCase();
  LOG = LOG.filter(function (x) { return String(x.w).toLowerCase() !== k; });
  LOG.push({ w: r.w, ipa: r.ipa, cn: r.cn, ph: r.ph.slice(), ts: Date.now() });
  if (LOG.length > LOG_MAX) LOG = LOG.slice(LOG.length - LOG_MAX);
  logSave();
  renderLogHint();
}
function logClear() {
  LOG = [];
  logSave();
  renderLogHint();
}
function logPhonStats() {
  const box = {};
  LOG.forEach(function (it) {
    const seen = {};
    (it.ph || []).forEach(function (s) {
      if (!PH[s] || s === '/' || seen[s]) return;
      seen[s] = 1;
      box[s] = box[s] || { n: 0, words: [] };
      box[s].n++;
      if (box[s].words.indexOf(it.w) < 0) box[s].words.push(it.w);
    });
  });
  return box;
}
function renderLogHint() {
  const h = $('logHint');
  if (!h) return;
  h.textContent = '查词记录 ' + LOG.length + ' 个（音素表只按你查过的词生成，最多存 ' + LOG_MAX + ' 个）';
}

/* ---------- 音素复习排期 ---------- */
const REV_KEY = 'ipa_trainer_rev_v1';
const REV_DAY = 24 * 3600 * 1000;
const REV_STEP = [1, 3, 7, 15];
let REV = {};
function revLoad() {
  try { REV = JSON.parse(localStorage.getItem(REV_KEY) || '{}') || {}; } catch (e) { REV = {}; }
}
function revSave() {
  try { localStorage.setItem(REV_KEY, JSON.stringify(REV)); } catch (e) { /* 忽略 */ }
}
function revTouch(sym, ok) {
  if (!sym || sym === '/' || !PH[sym] || PH[sym].t === 's') return;
  const now = Date.now();
  const it = REV[sym] || { ok: 0, bad: 0, hit: 0, stage: 0, due: 0, last: 0 };
  it.last = now;
  if (ok) {
    it.ok = (it.ok || 0) + 1;
    it.hit = (it.hit || 0) + 1;
    it.stage = Math.min((it.stage || 0) + 1, REV_STEP.length);
    it.due = now + REV_STEP[it.stage - 1] * REV_DAY;
  } else {
    it.bad = (it.bad || 0) + 1;
    it.hit = 0;
    it.stage = 0;
    it.due = now + REV_DAY;
  }
  REV[sym] = it;
  revSave();
  renderRev();
}
function revKnown() {
  return Object.keys(REV).filter(function (s) { return PH[s] && REV[s]; });
}
function revDue() {
  const now = Date.now();
  return revKnown().filter(function (s) { return !REV[s].due || REV[s].due <= now; });
}
function revWeak() {
  return revKnown().filter(function (s) { return (REV[s].bad || 0) > 0 && (REV[s].hit || 0) < 3; });
}
function fmtWhen(t) {
  const d = Math.ceil((t - Date.now()) / REV_DAY);
  if (d <= 0) return '今天';
  return d === 1 ? '明天' : d + ' 天后';
}
function renderRev() {
  const h = $('revHint'), b = $('btnRev');
  if (!h) return;
  const known = revKnown(), due = revDue();
  if (!known.length) {
    h.innerHTML = '今天没有要复习的音素。先练几轮，错过的音会自动排进来。';
    if (b) b.disabled = true;
    return;
  }
  if (!due.length) {
    const next = known.map(function (s) { return REV[s].due || 0; })
      .filter(function (t) { return t > Date.now(); })
      .sort(function (x, y) { return x - y; })[0];
    h.innerHTML = '今天没有到期的。已排期 ' + known.length + ' 个音素' +
      (next ? '，最近一次在' + fmtWhen(next) + '。' : '。');
    if (b) b.disabled = true;
    return;
  }
  h.innerHTML = '<b style="color:#c0392b">今天该复习 ' + due.length + ' 项</b>：' +
    due.slice(0, 8).map(function (s) { return '/' + esc(s) + '/'; }).join(' ') +
    (due.length > 8 ? ' 等' : '');
  if (b) b.disabled = false;
}

/* ---------- 状态 ---------- */
const state = {
  view: 'word', cur: null, batch: [], batchFilter: '', ph: '', phF: 'all', pool: 'base',
  quiz: null, grpMode: 'same', grpKey: 0, shadow: null, rec: null, chunks: [],
  tqCtx: {}
};

/* ---------- 渲染：单词卡 ---------- */
function renderWord(r) {
  state.cur = r;
  $('welcome').classList.add('hide');
  $('batchCard').classList.add('hide');
  $('wcard').classList.remove('hide');

  $('wWord').textContent = r.w;
  ipaLine($('wIpa'), r.ipa, openPhon);

  let cnHtml = '';
  if (r.cn) {
    const m = String(r.cn).match(/^([a-z]+\.)\s*(.*)$/i);
    cnHtml = m ? '<span class="pos">' + esc(m[1]) + '</span>' + esc(m[2]) : esc(r.cn);
  } else {
    cnHtml = '<span style="color:#b0b0b6">中文释义暂缺</span>';
  }
  $('wCn').innerHTML = cnHtml;

  let tags = '';
  if (r.g) tags += '<span class="tg ' + r.g + '">仁爱' + (G_CN[r.g] || '') + (r.page ? ' P' + esc(r.page) : '') + '</span>';
  if (r.rootWord) tags += '<span class="tg bai">原型 ' + esc(r.rootWord) + '</span>';
  const on = inLib(r.w);
  tags += addIc(r.w);
  $('wTag').innerHTML = tags;
  paintAddBtns();
  const addBtn = $('wTag').querySelector('[data-addlib]');
  if (addBtn) addBtn.onclick = function () { addLib(r); };

  const srcs = [];
  srcs.push(r.ipa ? '音标：本机 CMU 词典' : '音标：未收录');
  srcs.push(hasAudio(r.w) ? '音频：本机 Neural 录音' : '音频：系统语音合成');
  if (r.g) srcs.push('词表：仁爱九上' + (G_CN[r.g] || ''));
  srcs.push('音素 ' + r.ph.length + ' 个 / 音节 ' + r.syl.length + ' 个');
  $('wSrc').textContent = srcs.join(' · ');

  $('btnStar').classList.toggle('on', on);

  renderSyl(r);
  renderChips(r);
}
function renderSyl(r) {
  const box = $('wSyl');
  closeSylBub();
  const syls = r.syl && r.syl.length ? r.syl : splitSyl(r.ipa);
  if (!syls.length) { box.innerHTML = '<div class="hint">这个词没有可切分的音节</div>'; return; }
  box.innerHTML = syls.map(function (s, i) {
    return '<div class="syl" data-i="' + i + '">' +
      '<span class="s-ipa">' + esc(s.txt) + '</span>' +
      '<span class="s-i">' + (i + 1) + '</span></div>';
  }).join('');
  box.querySelectorAll('.syl').forEach(function (el) {
    el.onclick = function () {
      const idx = Number(el.getAttribute('data-i'));
      const same = state.sylHit === idx;
      box.querySelectorAll('.syl').forEach(function (x) { x.classList.remove('hit'); });
      if (same) { state.sylHit = -1; closeSylBub(); return; }
      el.classList.add('hit');
      state.sylHit = idx;
      saySeg(r, idx);
      showSylBub(r, idx);
    };
  });
}

/* ---------- 音节二级气泡：同元音的词 + 最容易混的音 ---------- */
const SYL_V_FALLBACK = { 'i': 'ɪ' };
function sylCoreVowel(txt) {
  const ph = phonemesOf('/' + String(txt || '').replace(/[ˈˌ]/g, '') + '/');
  for (let i = 0; i < ph.length; i++) { if (isVowel(ph[i])) return ph[i]; }
  return '';
}
function sylPick(v, n, ban) {
  const key = SYLBANK[v] ? v : (SYL_V_FALLBACK[v] || '');
  const src = key ? (SYLBANK[key] || []) : [];
  const pool = src.slice();
  const used = {};
  ban.forEach(function (x) { used[x] = 1; });
  const out = [];
  let guard = 0;
  while (pool.length && out.length < n && guard < 800) {
    guard++;
    const it = String(pool.splice(Math.floor(Math.random() * pool.length), 1)[0] || '');
    const w = it.split('|')[0];
    const c = it.split('|')[1] || '';
    const lw = w.toLowerCase();
    if (!w || used[lw]) continue;
    used[lw] = 1;
    out.push({ w: w, c: c });
  }
  return out;
}
function sbRow(x) {
  let ipa = findIpa(x.w);
  if (ipa && ipa.charAt(0) !== '/') ipa = '/' + ipa.replace(/^\/+|\/+$/g, '') + '/';
  return '<div class="sb-row">' +
    '<button class="sb-w" data-bw="' + esc(x.w) + '">' + esc(x.w) + '</button>' +
    (ipa ? '<span class="sb-i">' + esc(ipa) + '</span>' : '<span class="sb-i">' + esc(x.c || '') + '</span>') +
    '<button class="mini" data-bsay="' + esc(x.w) + '">🔊</button>' +
    addIc(x.w) + '</div>';
}
function closeSylBub() {
  const b = $('sylBubBox');
  if (b) b.innerHTML = '';
}
function showSylBub(r, idx, tried) {
  const box = $('sylBubBox');
  if (!box) return;
  const syls = r.syl && r.syl.length ? r.syl : splitSyl(r.ipa);
  const cur = syls[idx];
  if (!cur) { closeSylBub(); return; }
  const v = sylCoreVowel(cur.txt);
  if (!v) { closeSylBub(); toast('这一段只有辅音，没有元音可点读'); return; }
  const ban = [String(r.w).toLowerCase()];
  const main = sylPick(v, 3, ban);
  main.forEach(function (x) { ban.push(x.w.toLowerCase()); });
  const cv = V_CMP[v] || '';
  const cmp = cv ? sylPick(cv, 2, ban) : [];
  if (!main.length && !cmp.length) { closeSylBub(); return; }

  let h = '<div class="sylbub"><div class="sb-h"><b>/' + esc(v) + '/</b>' +
    '<span>元音同是这个音的词' + (main.length ? '（' + main.length + ' 个）' : '') + '</span>' +
    '<button class="sb-x" id="sbClose" title="收起">×</button></div>' +
    '<div class="sb-rows">' + main.map(sbRow).join('') + '</div>';
  if (cmp.length) {
    h += '<div class="sb-h sb-h2"><b>/' + esc(cv) + '/</b><span>最容易混，点读音对一下</span></div>' +
      '<div class="sb-rows">' + cmp.map(sbRow).join('') + '</div>';
  }
  h += '</div>';
  box.innerHTML = h;
  paintAddBtns();

  const cb = $('sbClose');
  if (cb) cb.onclick = function () {
    const now = $('wSyl');
    if (now) now.querySelectorAll('.syl').forEach(function (x) { x.classList.remove('hit'); });
    state.sylHit = -1;
    closeSylBub();
  };
  box.querySelectorAll('[data-bsay]').forEach(function (n) {
    n.onclick = function (e) { e.stopPropagation(); say(n.getAttribute('data-bsay')); };
  });
  box.querySelectorAll('[data-bw]').forEach(function (n) {
    n.onclick = function () { goWord(n.getAttribute('data-bw')); };
  });
  box.querySelectorAll('[data-addlib]').forEach(function (n) {
    n.onclick = function (e) {
      e.stopPropagation();
      addLib(n.getAttribute('data-addlib'));
      paintAddBtns();
    };
  });

  if (!tried) {
    const need = main.concat(cmp).map(function (x) { return x.w; })
      .filter(function (w) { return !findIpa(w); });
    if (need.length) {
      ensureIpa(need, function () { showSylBub(r, idx, true); });
    }
  }
}
function renderChips(r) {
  const box = $('wChips');
  if (!r.ph.length) { box.innerHTML = '<div class="hint">音标暂缺，无法拆音素</div>'; return; }
  box.innerHTML = r.ph.map(function (sym) {
    const p = PH[sym] || {};
    return '<div class="chip ph-chip ' + (p.t || '') + '" data-sym="' + esc(sym) + '">' +
      '<span class="c-sym">' + esc(sym) + '</span>' +
      '<span class="c-d">' + esc((p.d || '').slice(0, 16)) + '</span>' +
      '<button class="c-ico" data-go="' + esc(sym) + '" title="去音素表找这个音">↗</button></div>';
  }).join('');
  box.querySelectorAll('.chip').forEach(function (el) {
    el.onclick = function () { openPhon(el.getAttribute('data-sym')); };
  });
  box.querySelectorAll('[data-go]').forEach(function (n) {
    n.onclick = function (e) {
      e.stopPropagation();
      gotoPhonRow(n.getAttribute('data-go'));
    };
  });
}

/* 跳到音素表，把那一行滚到眼前并亮一下 */
function gotoPhonRow(sym) {
  if (!sym || !PH[sym]) { toast('音素表里没有这个音'); return; }
  state.ph = sym;
  state.phF = 'all';
  const tb = document.querySelector('#tabs button[data-view="phon"]');
  if (tb && !tb.classList.contains('on')) tb.click();
  else {
    document.querySelectorAll('#phFilters button').forEach(function (x) {
      x.classList.toggle('on', x.getAttribute('data-f') === 'all');
    });
    renderGrid('all');
  }
  const row = document.querySelector('#phonGrid .phrow[data-sym="' + sym + '"]');
  if (!row) return;
  row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  row.classList.remove('hit');
  void row.offsetWidth;
  row.classList.add('hit');
  clearTimeout(window._phHitT);
  window._phHitT = setTimeout(function () { row.classList.remove('hit'); }, 2600);
}

/* ---------- 分析入口 ---------- */
function parseBatch(text) {
  const raw = String(text || '').split(/[\s,，、；\n\r\t\/\|]+/);
  const seen = {}, out = [];
  raw.forEach(function (x) {
    const w = cleanWord(x);
    if (!w || w.length > 30) return;
    const k = w.toLowerCase();
    if (seen[k]) return;
    seen[k] = 1;
    out.push(w);
  });
  return out.slice(0, 200);
}
function goWord(w) {
  ensureIpa([w], function () {
    const r = lookup(w);
    if (!r || !r.w) { toast('没识别出单词'); return; }
    /* 从训练页/词库页点词时先切回单词视图，否则渲染在隐藏页里看不到 */
    const vb = document.querySelector('#tabs button[data-view="word"]');
    if (vb && !vb.classList.contains('on')) vb.click();
    renderWord(r);
    logAdd(r);
    const top = document.querySelector('.top');
    if (top) top.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
function doAnalyze() {
  const words = parseBatch($('inp').value);
  if (!words.length) { toast('先输入单词'); return; }
  ensureIpa(words, function () {
    if (words.length === 1) { goWord(words[0]); return; }
    renderBatch(words);
  });
}
function renderBatch(words) {
  state.batch = words.map(function (w) { return lookup(w); }).filter(Boolean);
  state.batchFilter = '';
  $('wcard').classList.add('hide');
  $('welcome').classList.add('hide');
  $('batchCard').classList.remove('hide');
  paintBatch();
}
function paintBatch() {
  const all = state.batch;
  let list = all;
  if (state.batchFilter === 'nocn') list = all.filter(function (r) { return !r.cn; });
  if (state.batchFilter === 'noaudio') list = all.filter(function (r) { return !hasAudio(r.w); });
  const nf = all.filter(function (r) { return !r.ipa; }).length;
  $('bCount').textContent = '共 ' + all.length + ' 个' + (nf ? '，' + nf + ' 个无音标' : '') +
    (list.length !== all.length ? '（当前显示 ' + list.length + ' 个）' : '');
  if (!list.length) { $('bList').innerHTML = '<div class="empty">这一屏没有符合的</div>'; return; }
  $('bList').innerHTML = list.map(function (r, i) {
    const on = inLib(r.w);
    return '<div class="brow' + (r.ipa ? '' : ' nf') + '">' +
      '<button class="bp" data-play="' + esc(r.w) + '">🔊</button>' +
      '<span class="bw" data-w="' + esc(r.w) + '">' + esc(r.w) + '</span>' +
      '<span class="bi">' + esc(r.ipa || '无音标') + '</span>' +
      '<span class="bc">' + esc(r.cn || '—') + '</span>' +
      '<span class="bx">' +
      (r.g ? '<span class="tg ' + r.g + '">' + (G_CN[r.g] || '') + '</span>' : '') +
      addIc(r.w) +
      '</span></div>';
  }).join('');
  $('bList').querySelectorAll('[data-play]').forEach(function (n) {
    n.onclick = function () { say(n.getAttribute('data-play')); };
  });
  $('bList').querySelectorAll('.bw').forEach(function (n) {
    n.onclick = function () { goWord(n.getAttribute('data-w')); };
  });
  $('bList').querySelectorAll('[data-addlib]').forEach(function (n) {
    n.onclick = function () {
      const w = n.getAttribute('data-addlib');
      addLib(w, true);
      toast('已加入词库：' + w);
    };
  });
  paintAddBtns();
}

/* ---------- 音素表（生成式：只显示查过的词里出现过的音素） ---------- */
function renderGrid(f) {
  const box = $('phonGrid');
  const note = $('phonNote');
  if (!box) return;
  const fl = f || state.phF || 'all';
  state.phF = fl;
  const stats = logPhonStats();
  const list = PH_KEYS.filter(function (s) {
    if (s === '/' || !PH[s]) return false;
    if (!fl || fl === 'all') return true;
    return PH[s].t === fl;
  });
  const cnt = function (t) {
    return PH_KEYS.filter(function (s) { return PH[s] && PH[s].t === t; }).length;
  };
  const hitN = PH_KEYS.filter(function (s) { return PH[s] && stats[s]; }).length;
  if (note) {
    note.textContent = '共 ' + PH_KEYS.length + ' 个音素（元音 ' + cnt('v') + ' · 辅音 ' + cnt('c') +
      ' · 重音 ' + cnt('s') + '）· 你碰过 ' + hitN + ' 个 · 查词记录 ' + LOG.length + ' 个词';
  }
  box.classList.remove('grid');
  box.classList.remove('spec');
  box.classList.add('phlist');
  if (!list.length) { box.innerHTML = '<div class="empty">这一类里没有音素。</div>'; return; }
  box.innerHTML = list.map(function (s) {
    const p = PH[s], t = p.t || '', st = stats[s];
    const n = st ? st.n : 0;
    const ws = (st && st.words.length)
      ? st.words.slice(0, 4).join(' · ') + (st.words.length > 4 ? ' …' : '')
      : (p.d || '');
    return '<div class="phrow ' + t + '" data-sym="' + esc(s) + '">' +
      '<span class="psym">' + esc(s) + '</span>' +
      '<span class="pty">' + esc(TYPE_CN[t] || '音素') + '</span>' +
      '<span class="pfrom' + (n ? '' : ' zero') + '">' + (n ? '来自 ' + n + ' 个词' : '还没查过这个音') + '</span>' +
      '<span class="pws">' + esc(ws) + '</span>' +
      '<span class="pgo">›</span>' +
      '</div>';
  }).join('');
  box.querySelectorAll('.phrow').forEach(function (n) {
    n.onclick = function () { openPhon(n.getAttribute('data-sym')); };
  });
}
const ZH_VOICE = 'zh-CN-XiaoxiaoNeural';
function zhSysVoice() {
  try {
    const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    let v = vs.filter(function (x) { return /xiaoxiao/i.test(x.name) && /^zh/i.test(x.lang); })[0];
    if (!v) v = vs.filter(function (x) { return /^zh/i.test(x.lang); })[0];
    return v || null;
  } catch (e) { return null; }
}
function phonAudio(sym) {
  const p = PH[sym] || {};
  if (p.pa) return p.pa;
  const i = PH_KEYS.indexOf(sym);
  return i >= 0 ? 'audio/phon/p' + String(i).padStart(2, '0') + '.mp3' : '';
}
function openPhon(sym) {
  const p = PH[sym];
  if (!p) return;
  state.ph = sym;
  $('mSym').textContent = sym;
  $('mType').textContent = TYPE_CN[p.t] || '音素';
  const same = (p.same || []).map(function (x) { return (typeof x === 'string') ? { w: x, ipa: '', cn: '' } : x; });
  const cmp = (p.cmp || []).map(function (x) { return (typeof x === 'string') ? { w: x } : x; });

  let html = '';
  html += '<div class="rec-row" style="margin:0 0 12px">' +
    '<button class="rec-btn" id="mpSay">🔊 听讲解</button>' +
    (p.demo ? '<button class="rec-btn" id="mpDemo">🔊 示范：' + esc(p.demo) + '</button>' : '') +
    '</div>';
  html += '<div class="note" style="margin-bottom:14px">' + esc(p.d || '') + '</div>';

  if (cmp.length) {
    html += '<div class="sec-t">最该分清的对比</div>';
    html += cmp.map(function (c) {
      return '<div class="homo-row"><span class="hw">' + esc(c.w) + '</span>' +
        '<span class="hi">' + esc(c.ipa || '') + '</span>' +
        '<span class="hc">' + esc(c.cn || '') + '</span>' +
        '<button class="mini" data-play="' + esc(c.w) + '">🔊</button>' +
        addIc(c.w) + '</div>';
    }).join('');
  }

  const mine = (logPhonStats()[sym] || {}).words || [];
  if (mine.length) {
    html += '<div class="sec-t" style="margin-top:14px">你查过的词里带 ' + esc(sym) + ' 的' +
      '<span class="tagtip">（' + mine.length + ' 个 · 点词就分析它）</span></div>' +
      '<div class="chips">' + mine.slice(0, 12).map(function (w) {
        return '<div class="chip" data-w="' + esc(w) + '">' +
          '<span class="c-sym" style="font-size:14px">' + esc(w) + '</span>' +
          '<div style="display:flex;gap:4px;margin-top:4px;justify-content:center">' +
          '<button class="mini" data-play="' + esc(w) + '" style="width:26px;height:22px;font-size:10px">🔊</button>' +
          addIc(w) +
          '</div></div>';
      }).join('') + '</div>';
    if (p.t !== 's') {
      html += '<div style="margin-top:10px"><button class="btn" id="mpDrill">🎯 只练这一个音 · 9 题</button></div>';
    }
  }

  html += '<div class="sec-t" style="margin-top:14px">读音里都有 ' + esc(sym) + ' 的词' +
    '<span class="tagtip">（点词就分析它）</span></div>';
  if (same.length) {
    html += '<div class="chips">' + same.map(function (c) {
      return '<div class="chip" data-w="' + esc(c.w) + '">' +
        '<span class="c-sym" style="font-size:14px">' + esc(c.w) + '</span>' +
        '<span class="c-d">' + esc(c.cn || c.ipa || '') + '</span>' +
        '<div style="display:flex;gap:4px;margin-top:4px;justify-content:center">' +
        '<button class="mini" data-play="' + esc(c.w) + '" style="width:26px;height:22px;font-size:10px">🔊</button>' +
        addIc(c.w) +
        '</div></div>';
    }).join('') + '</div>';
  } else {
    html += '<div class="empty">这个词是重音符号，没有同类词；重音不单独成音，落在哪个音节就重读哪个音节。</div>';
  }

  if (p.rule) {
    html += '<div class="sec-t" style="margin-top:14px">拼读规律' +
      '<button class="mini" id="mpRule" style="margin-left:6px">🔊</button></div>' +
      '<div class="note">' + esc(p.rule) + '</div>';
    html += '<div class="note" style="color:#a0a0a6;margin-top:6px">' +
      '看字母猜音标的时候，先看这个组合在哪一组里，再去同类词里找一个你认识的词对一对。</div>';
  }

  $('mBody').innerHTML = html;
  $('modal').classList.add('on');

  const playGuide = function () {
    const src = phonAudio(sym);
    if (src) playAudio(src, function () { speak((p.d || '') + '。' + (p.rule || ''), ZH_VOICE, 1.0); });
    else speak((p.d || '') + '。' + (p.rule || ''), ZH_VOICE, 1.0);
  };
  const b1 = $('mpSay'); if (b1) b1.onclick = playGuide;
  const b2 = $('mpDemo'); if (b2) b2.onclick = function () { say(p.demo); };
  const b3 = $('mpRule'); if (b3) b3.onclick = function () { speak(p.rule, ZH_VOICE, 1.0); };
  const b4 = $('mpDrill');
  if (b4) b4.onclick = function () { closeModal(); drillPhon(sym); };

  paintAddBtns();
  $('mBody').querySelectorAll('[data-play]').forEach(function (n) {
    n.onclick = function (e) { e.stopPropagation(); say(n.getAttribute('data-play')); };
  });
  $('mBody').querySelectorAll('[data-addlib]').forEach(function (n) {
    n.onclick = function (e) { e.stopPropagation(); addLib(n.getAttribute('data-addlib')); };
  });
  $('mBody').querySelectorAll('[data-w]').forEach(function (n) {
    n.onclick = function () { closeModal(); goWord(n.getAttribute('data-w')); };
  });
}
function closeModal() { $('modal').classList.remove('on'); }

function goView(v) {
  if (v === 'book') v = 'train';
  state.view = v;
  document.querySelectorAll('#tabs button').forEach(function (x) {
    x.classList.toggle('on', x.getAttribute('data-view') === v);
  });
  document.querySelectorAll('.view').forEach(function (x) { x.classList.remove('on'); });
  const box = $('v-' + v);
  if (box) box.classList.add('on');
  state.view = v;
  if (v === 'train') {
    renderBook();
    refreshLibHint();
    renderRev();
    renderLogHint();
  }
  if (v === 'phon') renderGrid(state.phF || 'all');
}

function renderBook() {
  const arr = Object.keys(LIB).map(function (k) { return LIB[k]; })
    .sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); });
  const box = $('bkList');
  if (!box) return;
  const cnt = $('bkCount');
  if (cnt) cnt.textContent = '共 ' + arr.length + ' 个（保存在本机浏览器）';
  if (!arr.length) {
    box.innerHTML = '<div class="empty"><span class="big">📚</span>词库是空的。上面直接打一个词进来，或在「单词分析」里点单词旁的加号。</div>';
    return;
  }
  box.innerHTML = arr.map(function (it) {
    return '<div class="bk-item">' +
      '<button class="mini" data-play="' + esc(it.w) + '">🔊</button>' +
      '<span class="bw" data-w="' + esc(it.w) + '">' + esc(it.w) + '</span>' +
      '<span class="bi">' + esc(it.ipa || '') + '</span>' +
      '<span class="bc">' + esc(it.cn || '') + '</span>' +
      '<span class="bx">' +
      (it.g ? '<span class="tg ' + it.g + '">' + (G_CN[it.g] || '') + '</span>' : '') +
      '<button class="mini" data-del="' + esc(it.w) + '">×</button></span></div>';
  }).join('');
  box.querySelectorAll('[data-play]').forEach(function (n) {
    n.onclick = function () { say(n.getAttribute('data-play')); };
  });
  box.querySelectorAll('.bw').forEach(function (n) {
    n.onclick = function () { goWord(n.getAttribute('data-w')); };
  });
  box.querySelectorAll('[data-del]').forEach(function (n) {
    n.onclick = function () { delLib(n.getAttribute('data-del')); };
  });
  box.querySelectorAll('[data-addlib]').forEach(function (n) {
    n.onclick = function () {
      const w = n.getAttribute('data-addlib');
      if (inLib(w)) { delLib(w); }
      else { addLib(w, true); toast('已加入词库：' + w); }
      renderBook();
    };
  });
}

const STATION_WORDS = (window.STATION && window.STATION.words) || [];
const FX_EMOJI = {
  'iː': ['🐝', '蜜蜂嗡嗡，嘴角咧开'], 'ɪ': ['🐤', '小鸡短叫，又短又轻'], 'i': ['🐥', '一碰就走，「衣」不收尾'],
  'ɛ': ['🐘', '大象张嘴，口型略开'], 'æ': ['🐑', '绵羊咩咩，嘴张最大'], 'ɑː': ['🦒', '长颈鹿啊——，嘴张最大'],
  'ɔː': ['🐴', '马长嘶，嘴收圆'], 'ʌ': ['🦆', '鸭子嘎一声，短促'], 'ə': ['🐭', '老鼠轻声，最轻最短'],
  'ɝ': ['🐦', '鸟长鸣，卷着舌头拖住'], 'ɚ': ['🐿️', '松鼠卷一下就跑，轻而短'],
  'uː': ['🦉', '猫头鹰咕——，嘴收圆'], 'ʊ': ['🐻', '熊短促一声，短而松'],
  'aɪ': ['👁️', '眼睛一睁，啊到衣'], 'eɪ': ['🦅', '鹰叫，诶到衣'], 'ɔɪ': ['🐍', '蛇，哦到衣'],
  'aʊ': ['🐄', '牛哞，啊到乌'], 'oʊ': ['🐌', '蜗牛，哦到乌'],
  'p': ['💨', '一口气喷出，纸片飞'], 'b': ['🫧', '气泡啵一口'], 't': ['🔨', '小锤轻敲'],
  'd': ['🥁', '鼓点咚咚'], 'k': ['🔫', '弹一下，喉咙送气'], 'g': ['🪇', '闷响一声'],
  'f': ['🐟', '鱼吐气，咬唇'], 'v': ['🐝', '蜜蜂抖，嘴唇震'], 'θ': ['🦷', '牙齿轻咬舌尖'],
  'ð': ['🪶', '羽毛震，舌尖顶上'], 's': ['🐍', '蛇嘶——细而长'], 'z': ['🦓', '斑马嗡，蜂鸣'],
  'ʃ': ['🤫', '嘘——安静'], 'ʒ': ['🐝', '蜜蜂嗡，短而柔'], 'h': ['🌬️', '哈一口气'],
  'tʃ': ['🚂', '火车起步，吃'], 'dʒ': ['🧃', '吸管吸到底'], 'm': ['🐒', '猴子闭嘴哼'],
  'n': ['🐦', '小鸟哼，舌尖顶上'], 'ŋ': ['🦆', '鸭子后鼻音'], 'l': ['🦁', '狮子舌头顶上'],
  'r': ['🐰', '兔舌卷起'], 'j': ['🐤', '小鸡，衣一声'], 'w': ['🐺', '狼，呜一声'],
  'ˈ': ['💥', '重音炸一下'], 'ˌ': ['💧', '次重音，弱一声']
};
function tqFx(sym) {
  const st = $('fxStage'); if (!st || !sym) return;
  st.innerHTML = '';
  st.classList.add('on');
  const t = (PH[sym] || {}).t || '';
  const emo = FX_EMOJI[sym] || (t === 'v' ? ['🐤', '圆一点再出声'] : ['💥', '爆一声']);
  const e = document.createElement('div');
  e.className = 'fx-emoji'; e.textContent = emo[0];
  st.appendChild(e);
  if (/ː/.test(sym)) {
    for (let i = 0; i < 3; i++) {
      const a = document.createElement('div');
      a.className = 'fx-arrow'; a.textContent = '→';
      a.style.animationDelay = (i * 0.13) + 's';
      st.appendChild(a);
    }
  }
  if (/^(p|b|t|d|k|g)$/.test(sym)) {
    const b = document.createElement('div'); b.className = 'fx-boom'; st.appendChild(b);
  }
  if (/^(f|v|s|z|ʃ|ʒ|θ|ð|h)$/.test(sym)) {
    for (let i = 0; i < 4; i++) {
      const w = document.createElement('div');
      w.className = 'fx-wave'; w.textContent = '〜';
      w.style.animationDelay = (i * 0.09) + 's';
      st.appendChild(w);
    }
  }
  const tag = document.createElement('div');
  tag.className = 'fx-tag';
  tag.textContent = '/' + sym + '/ ' + emo[1];
  st.appendChild(tag);
  clearTimeout(tqFx._t);
  tqFx._t = setTimeout(function () { st.classList.remove('on'); st.innerHTML = ''; }, 1750);
}

/* ---------- 词库是唯一出题来源 ---------- */
function libWords() {
  return Object.keys(LIB).map(function (k) { return LIB[k]; })
    .sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); })
    .map(function (it) { return it.w; });
}
function libRecords() {
  return libWords().map(function (w) { return lookup(w); })
    .filter(function (r) { return r && r.ipa && (r.ph || []).length; });
}
function libStat() {
  const ws = libWords();
  const rs = libRecords();
  return {
    total: ws.length,
    usable: rs.length,
    grp: ws.filter(function (w) { return !!findGrpSet(w); }).length,
    audio: ws.filter(function (w) { return hasAudio(w); }).length
  };
}
function refreshLibHint() {
  const st = libStat();
  const ph = $('poolHint');
  if (ph) ph.textContent = '当前可练 ' + st.total + ' 个词';
  const eh = $('libEmptyHint');
  if (eh) eh.classList.toggle('hide', st.total > 0);
  return st;
}
function libGate(mode) {
  const st = refreshLibHint();
  if (!st.total) { toast('你的词库还空着，先在「训练库 → 我的词库」里加几个词'); return false; }
  if (mode === 'pPos' || mode === 'pHas') {
    if (st.audio < 3) {
      toast('这个训练要听声音：词库里带录音的词不够 3 个（现在 ' + st.audio + ' 个）');
      return false;
    }
  }
  if (mode === 'pPick' && st.total < 4) {
    toast('音素归队要选 4 个词才凑得出选项，词库现在 ' + st.total + ' 个');
    return false;
  }
  if (mode === 'pWeak' && !revDue().length && !revWeak().length) {
    toast('今天没有到期的音素。先练几轮，答错的音会自动排进来');
    return false;
  }
  if (mode === 'grp') {
    if (!st.grp) { toast('你的词库里没有能练字母组合的词'); return false; }
    if (st.grp < 3) toast('你的词库里只有 ' + st.grp + ' 个词能练字母组合');
  }
  if (mode === 'shadow' && !st.audio) {
    toast('你的词库里还没有带录音的词');
  }
  return true;
}
function poolList(mode) {
  if (mode === 'cur') return state.cur ? [state.cur.w] : [];
  return libWords();
}
function randOf(arr, n) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a.slice(0, n);
}
function multiSyl(ipa) { return splitSyl(ipa).filter(function (s) { return s.st; }); }

function startQuiz(mode) {
  const pool = poolList(state.pool);
  if (pool.length < 3) { toast('这个范围词太少，换个范围'); return; }
  state.quiz = { mode: mode, i: 0, score: 0, total: 10, pool: pool, q: null };
  $('trainHome').classList.add('hide');
  $('grpBox').classList.add('hide');
  $('shadowBox').classList.add('hide');
  $('quizBox').classList.remove('hide');
  nextQuiz();
}
function nextQuiz() {
  const q = state.quiz;
  if (!q) return;
  if (q.i >= q.total) { endQuiz(); return; }
  q.i++;
  const w = randOf(q.pool, 1)[0];
  const r = lookup(w);
  if (!r || !r.ph.length) { q.i--; return nextQuiz(); }

  let stem = '', opts = [], ansIdx = 0;

  if (q.mode === 'listen') {
    const phs = r.ph.filter(function (s) { return PH[s]; });
    const correct = randOf(phs, 1)[0];
    if (!correct) { q.i--; return nextQuiz(); }
    const others = SYM_ALL.filter(function (s) { return s !== correct && PH[s] && PH[s].t === (PH[correct] || {}).t; });
    const wrong = randOf(others, 3);
    const all = randOf([correct].concat(wrong), 4);
    ansIdx = all.indexOf(correct);
    stem = '<div style="color:#6e6e73;font-size:13px;margin-bottom:8px">听发音，选出含有的音</div>' +
      '<button class="btn" id="qPlay" style="margin-bottom:10px">🔊 播放 ' + esc(r.w) + '</button>' +
      '<div class="big" style="font-size:20px">' + esc(r.ipa) + '</div>';
    opts = all.map(function (s) { return s; });
  } else if (q.mode === 'stress') {
    const syls = splitSyl(r.ipa);
    if (syls.length < 2) { q.i--; return nextQuiz(); }
    const idx = syls.findIndex(function (s) { return s.tok.some(function (t) { return t.s === 'ˈ'; }); });
    if (idx < 0) { q.i--; return nextQuiz(); }
    ansIdx = idx;
    stem = '<div style="color:#6e6e73;font-size:13px;margin-bottom:8px">重音落在第几个音节</div>' +
      '<div class="big">' + esc(r.w) + '</div>' +
      '<button class="btn ghost" id="qPlay" style="margin-top:8px">🔊 听一遍</button>' +
      '<div class="note" style="margin-top:8px">' + syls.map(function (s, i) { return '第' + (i + 1) + '段 ' + s.txt; }).join(' / ') + '</div>';
    opts = syls.map(function (s, i) { return '第' + (i + 1) + ' 音节'; });
  }

  q.q = { r: r, ans: ansIdx, opts: opts, mode: q.mode, done: false };
  $('qCount').textContent = '第 ' + q.i + ' / ' + q.total + ' 题';
  $('qScore').textContent = '正确 ' + q.score;
  $('qProg').style.width = ((q.i - 1) / q.total * 100) + '%';
  $('qStem').innerHTML = stem;
  $('qFeed').innerHTML = '';
  $('qNext').disabled = true;
  const optBox = $('qOpts');
  optBox.className = 'opts';
  optBox.innerHTML = opts.map(function (o, i) {
    return '<div class="opt" data-i="' + i + '">' + esc(o) + '</div>';
  }).join('');
  optBox.querySelectorAll('.opt').forEach(function (n) {
    n.onclick = function () { answerQuiz(Number(n.getAttribute('data-i'))); };
  });
  const pb = $('qPlay');
  if (pb) pb.onclick = function () { say(r.w); };
  if (q.mode === 'listen') setTimeout(function () { say(r.w); }, 260);
}
function answerQuiz(i) {
  const q = state.quiz;
  if (!q || !q.q || q.q.done) return;
  q.q.done = true;
  const ok = i === q.q.ans;
  if (ok) q.score++;
  const box = $('qOpts');
  box.querySelectorAll('.opt').forEach(function (n, k) {
    n.setAttribute('disabled', '1');
    if (k === q.q.ans) n.classList.add('ok');
    else if (k === i) n.classList.add('bad');
  });
  const r = q.q.r;
  $('qScore').textContent = '正确 ' + q.score;
  const rightTxt = q.q.opts ? q.q.opts[q.q.ans] : '';
  $('qFeed').innerHTML = (ok ? '<span class="yes">对了</span>' : '<span class="no">不对，答案：' + esc(rightTxt) + '</span>') +
    ' ' + esc(r.w) + ' ' + esc(r.ipa) + ' — ' + esc(r.cn || '') +
    '。每段：' + (r.syl || []).map(function (s) { return esc(s.txt); }).join(' · ');
  $('qNext').disabled = false;
  const fb = $('qFeed').querySelector('.yes,.no');
  $('qFeed').insertAdjacentHTML('afterbegin', '<span style="color:#a0a0a6"></span>');
  say(r.w);
}
function endQuiz() {
  const q = state.quiz;
  $('qStem').innerHTML = '<div class="big">' + q.score + ' / ' + q.total + '</div><div class="note" style="margin-top:6px">' +
    (q.score >= q.total * 0.8 ? '这一组很稳，换个范围继续。' : '错的词建议加进词库再练一轮。') + '</div>';
  $('qOpts').innerHTML = '';
  $('qFeed').innerHTML = '';
  $('qCount').textContent = '已完成';
  $('qProg').style.width = '100%';
  $('qNext').disabled = true;
  $('qNext').textContent = '再来一组';
  $('qNext').onclick = function () { startQuiz(state.quiz ? state.quiz.mode : 'listen'); };
}

/* ---------- 字母组合 ---------- */
function renderGroups() {
  const mode = state.grpMode;
  const data = mode === 'same' ? GROUPS : SOUNDS;
  if (!data.length) { $('grpBody').innerHTML = '<div class="empty">数据未加载</div>'; return; }
  if (state.grpKey >= data.length) state.grpKey = 0;
  $('grpList').innerHTML = data.map(function (x, i) {
    const label = mode === 'same' ? x.g : x.sym;
    return '<div class="chip2' + (i === state.grpKey ? ' on' : '') + '" data-gk="' + i + '"><b>' + esc(label) + '</b></div>';
  }).join('');
  $('grpList').querySelectorAll('[data-gk]').forEach(function (n) {
    n.onclick = function () { state.grpKey = Number(n.getAttribute('data-gk')); renderGroups(); };
  });

  const cur = data[state.grpKey];
  let html = '';
  if (cur.note) html += '<div class="note" style="margin-bottom:10px">' + esc(cur.note) + '</div>';
  if (cur.note) html += '<div style="margin-bottom:10px"><button class="btn ghost" id="grpSayNote">🔊 听这段规律</button></div>';

  (cur.sets || []).forEach(function (set) {
    let head = '';
    if (mode === 'same') {
      const syms = setPh(set).join('');
      head = '<b>/' + esc(syms || (set.label || '')) + '/</b>';
    } else {
      head = '拼法 <b>' + esc(set.g || set.label || '') + '</b>';
    }
    html += '<div class="gset"><div class="gh">' + head + '</div>' + (set.items || []).map(function (it) {
      return '<span class="gword" data-w="' + esc(it.w) + '">' +
        '<span class="gw">' + esc(it.w) + '</span>' +
        '<span class="gi">' + esc(it.i || '') + '</span>' +
        '<span class="gc">' + esc(it.c || '') + '</span>' +
        '<button class="mini" data-play="' + esc(it.w) + '" style="width:22px;height:22px;font-size:10px">🔊</button></span>';
    }).join('') + '</div>';
  });
  $('grpBody').innerHTML = html;
  const nb = $('grpSayNote');
  if (nb) nb.onclick = function () {
    const src = 'audio/note/' + mode + '_' + state.grpKey + '.mp3';
    playAudio(src, function () { speak(cur.note || '', 'zh-CN', 1.0); });
  };
  $('grpBody').querySelectorAll('[data-play]').forEach(function (n) {
    n.onclick = function (e) { e.stopPropagation(); say(n.getAttribute('data-play')); };
  });
  $('grpBody').querySelectorAll('[data-w]').forEach(function (n) {
    n.onclick = function () {
      const w = n.getAttribute('data-w');
      closeGroups();
      goWord(w);
    };
  });
}
function openGroups() {
  $('trainHome').classList.add('hide');
  $('quizBox').classList.add('hide');
  $('shadowBox').classList.add('hide');
  $('grpBox').classList.remove('hide');
  renderGroups();
}
function closeGroups() {
  $('grpBox').classList.add('hide');
  $('trainHome').classList.remove('hide');
}

/* ---------- 跟读 ---------- */
function startShadow(w) {
  let word = w;
  if (!word) {
    if (!libGate('shadow')) return;
    const pool = libRecords().filter(function (r) { return hasAudio(r.w); })
      .map(function (r) { return r.w; });
    if (!pool.length) { toast('你的词库里还没有带录音的词'); return; }
    word = randOf(pool, 1)[0];
  }
  const r = lookup(word);
  if (!r || !hasAudio(r.w)) { toast('这个范围没录音，换一个'); return; }
  state.shadow = r;
  $('trainHome').classList.add('hide');
  $('quizBox').classList.add('hide');
  $('grpBox').classList.add('hide');
  $('shadowBox').classList.remove('hide');
  $('shWord').textContent = r.w;
  ipaLine($('shIpa'), r.ipa, openPhon);
  $('shHint').textContent = '先听标准音，再录一遍自己的，回放对比。';
  const ab = $('shBack');
  ab.disabled = true;
  ab.style.opacity = '.45';
}
function exitShadow() {
  $('shadowBox').classList.add('hide');
  $('trainHome').classList.remove('hide');
  if (state.rec && state.rec.state === 'recording') { try { state.rec.stop(); } catch (e) {} }
}

/* ---------- 事件绑定 ---------- */
function bind() {
  /* 顶栏 */
  $('tabs').onclick = function (e) {
    const b = e.target.closest('button[data-view]');
    if (!b) return;
    goView(b.getAttribute('data-view'));
  };

  /* 搜索 */
  $('btnGo').onclick = doAnalyze;
  $('inp').addEventListener('keydown', function (e) { if (e.key === 'Enter') doAnalyze(); });

  /* 批量工具 */
  $('bAddAll').onclick = function () {
    let n = 0;
    state.batch.forEach(function (r) { if (addLib(r, true)) n++; });
    paintBatch();
    toast('加入 ' + n + ' 个，词库共 ' + libCount() + ' 个');
  };
  $('bNoCn').onclick = function () { state.batchFilter = 'nocn'; paintBatch(); };
  $('bNoAudio').onclick = function () { state.batchFilter = 'noaudio'; paintBatch(); };
  $('bAll').onclick = function () { state.batchFilter = ''; paintBatch(); };
  $('bClear').onclick = function () {
    state.batch = [];
    $('batchCard').classList.add('hide');
    $('welcome').classList.remove('hide');
    $('inp').value = '';
  };

  /* 单词按钮 */
  $('btnSay').onclick = function () { if (state.cur) say(state.cur.w); };
  $('btnSlow').onclick = function () { if (state.cur) saySlow(state.cur.w); };
  $('btnLoop').onclick = function () {
    if (!state.cur) return;
    const w = state.cur.w;
    say(w);
    setTimeout(function () { say(w); }, 1100);
    setTimeout(function () { say(w); }, 2200);
  };
  $('btnStar').onclick = function () {
    if (!state.cur) return;
    if (inLib(state.cur.w)) { toast('已在词库'); return; }
    addLib(state.cur);
    renderWord(state.cur);
  };

  ['foldChips'].forEach(function (id) {
    const el = $(id);
    if (!el) return;
    const h = el.querySelector('.fold-h');
    if (!h) return;
    h.onclick = function () { el.classList.toggle('on'); };
  });
  /* 音素筛选 */
  $('phFilters').onclick = function (e) {
    const b = e.target.closest('button[data-f]');
    if (!b) return;
    document.querySelectorAll('#phFilters button').forEach(function (x) { x.classList.toggle('on', x === b); });
    state.phF = b.getAttribute('data-f');
    renderGrid(state.phF);
  };

  /* 弹窗 */
  $('mClose').onclick = closeModal;
  $('modal').onclick = function (e) { if (e.target === $('modal')) closeModal(); };

  /* 训练入口 */
  $('trainHome').addEventListener('click', function (e) {
    const c = e.target.closest('.tcard');
    if (!c) return;
    tqOpen(c.getAttribute('data-mode'));
  });
  $('qQuit').onclick = function () {
    $('quizBox').classList.add('hide');
    $('grpBox').classList.add('hide');
    $('shadowBox').classList.add('hide');
    $('trainHome').classList.remove('hide');
    state.quiz = null;
    state.tq = null;
    $('qBody').innerHTML = '';
    $('qNext').textContent = '下一题';
    $('qNext').onclick = tqNext;
  };
  $('qNext').onclick = tqNext;
  const goBook = $('btnGoBook');
  if (goBook) goBook.onclick = function () { goView('book'); };

  /* 字母组合 */
  $('grpModes').onclick = function (e) {
    const c = e.target.closest('[data-gm]');
    if (!c) return;
    document.querySelectorAll('#grpModes .chip2').forEach(function (x) { x.classList.toggle('on', x === c); });
    state.grpMode = c.getAttribute('data-gm');
    state.grpKey = 0;
    renderGroups();
  };
  $('grpQuit').onclick = closeGroups;
  const gr = $('btnGrpRef');
  if (gr) gr.onclick = openGroups;

  /* 训练库：加词 / 清空查词记录 / 复习 */
  const bkInp = $('bkInp'), bkAdd = $('bkAdd');
  const doAddWords = function () {
    if (!bkInp) return;
    const list = String(bkInp.value || '').split(/[\s,，、;；]+/).map(cleanWord).filter(Boolean);
    if (!list.length) return;
    bkInp.value = '';
    ensureIpa(list, function () {
      let n = 0;
      list.forEach(function (w) {
        if (inLib(w)) return;
        const r = lookup(w);
        addLib(r && r.ipa ? r : w, true);
        n++;
      });
      renderBook();
      refreshLibHint();
      toast(n ? '已加入 ' + n + ' 个词' : '这些词已经在词库里了');
    });
  };
  if (bkAdd) bkAdd.onclick = doAddWords;
  if (bkInp) bkInp.onkeydown = function (e) { if (e.key === 'Enter') doAddWords(); };
  const bcl = $('btnClearLog');
  if (bcl) bcl.onclick = function () {
    if (!LOG.length) { toast('查词记录本来就是空的'); return; }
    const n = LOG.length;
    logClear();
    renderGrid(state.phF || 'all');
    toast('已清空 ' + n + ' 条查词记录');
  };
  const brev = $('btnRev');
  if (brev) brev.onclick = function () {
    state.tqCtx = {};
    state.tqSeeds = null;
    tqOpen('pWeak');
  };
  const bgw = $('btnGoWord');
  if (bgw) bgw.onclick = function () { goView('word'); };

  /* 跟读 */
  $('shPlay').onclick = function () { if (state.shadow) say(state.shadow.w); };
  $('shNew').onclick = function () { startShadow(''); };
  $('shExit').onclick = exitShadow;
  $('shRec').onclick = toggleRec;
  $('shBack').onclick = function () {
    if (!state.audioUrl) return;
    const a = $('player');
    a.pause();
    a.src = state.audioUrl;
    a.playbackRate = 1;
    const p = a.play();
    if (p && p.catch) p.catch(function () { toast('录音播放失败'); });
  };
}

const TQ_TOTAL = 9;
const TQ_KIND = ['a', 'b', 'c'];
const TQ_NAME = {
  listen: '听音辨音素', grp: '常见字母组合', stress: '重音定位', shadow: '跟读对比',
  pHas: '音素易主', pPos: '音素找位', pPick: '音素归队', pWeak: '弱点再考'
};

function symPoolOf(t) {
  return PH_KEYS.filter(function (s) { return s !== '/' && PH[s] && (PH[s].t === t); });
}
function noMark(s) { return String(s || '').replace(/[ˈˌ]/g, ''); }

function findGrpSet(word) {
  const lw = String(word || '').toLowerCase();
  for (let i = 0; i < GROUPS.length; i++) {
    const g = GROUPS[i];
    const sets = g.sets || [];
    for (let j = 0; j < sets.length; j++) {
      const items = sets[j].items || [];
      for (let k = 0; k < items.length; k++) {
        if (String(items[k].w || '').toLowerCase() === lw) return { g: g, set: sets[j], idx: j, item: items[k] };
      }
    }
  }
  return null;
}
function hitIpa(hit, r) {
  const i = hit && hit.item && hit.item.i ? String(hit.item.i) : '';
  if (i) return i.charAt(0) === '/' ? i : '/' + i + '/';
  const v = r && r.ipa ? String(r.ipa) : '';
  if (!v) return '';
  return v.charAt(0) === '/' ? v : '/' + v + '/';
}
function setPh(set) {
  if (set && set.ph) return phonemesOf('/' + String(set.ph) + '/');
  return phonemesOf(set && set.items && set.items[0] ? (set.items[0].i || '') : '');
}

function qA1(r) {
  const phs = r.ph.filter(function (s) { return PH[s] && PH[s].t !== 's'; });
  if (!phs.length) return null;
  const correct = randOf(phs, 1)[0];
  const same = symPoolOf((PH[correct] || {}).t).filter(function (s) { return s !== correct; });
  const wrong = randOf(same, 3);
  if (wrong.length < 3) return null;
  const all = randOf([correct].concat(wrong), 4);
  return {
    rc: r, sym: correct, type: 'opt', ans: all.indexOf(correct),
    stem: '<div class="note" style="margin-bottom:8px">听发音，这个词里有哪个音素？</div>' +
      '<button class="btn" id="qPlay">🔊 播放 ' + esc(r.w) + '</button>',
    opts: all.map(function (s) { return '/' + s + '/'; }), play: function () { say(r.w); }
  };
}
function qA2(r) {
  const tk = tokenize(r.ipa).filter(function (x) { return x.t === 'ph'; });
  const counts = {};
  tk.forEach(function (x) { counts[x.s] = (counts[x.s] || 0) + 1; });
  const cands = Object.keys(counts).filter(function (s) { return PH[s] && PH[s].t !== 's'; });
  if (!cands.length) return null;
  const target = randOf(cands, 1)[0];
  const need = counts[target];
  const cells = tk.map(function (x, i) {
    return '<span class="tp" data-k="' + i + '" data-s="' + esc(x.s) + '">' + esc(x.s) + '</span>';
  }).join('');
  return {
    rc: r, sym: target, type: 'tap', target: target, need: need,
    stem: '<div class="note">点出音标里全部的 <b>/' + esc(target) + '/</b>（共 ' + need + ' 处）</div>' +
      '<div class="note" style="color:#8e8e93">' + esc(r.w) + ' ' + esc(r.ipa) + '</div>',
    body: '<div class="ipa-tap" id="qTap">' + cells + '</div>'
  };
}
function qA3(r) {
  const counts = {};
  r.ph.forEach(function (s) { if (PH[s] && PH[s].t !== 's') counts[s] = (counts[s] || 0) + 1; });
  const cands = Object.keys(counts).filter(function (s) { return counts[s] <= 3; });
  if (!cands.length) return null;
  const target = randOf(cands, 1)[0];
  const n = counts[target];
  return {
    rc: r, sym: target, type: 'opt', ans: n - 1,
    stem: '<div class="note">' + esc(r.w) + ' <b>' + esc(r.ipa) + '</b> 里，/' + esc(target) + '/ 出现了几次？</div>' +
      '<button class="btn ghost" id="qPlay">🔊 听一遍</button>',
    opts: ['1 次', '2 次', '3 次'], play: function () { say(r.w); }
  };
}

/* ---- B 组：常见字母组合 ---- */
function qB1(r) {
  const hit = findGrpSet(r.w);
  if (!hit) return null;
  const sets = hit.g.sets || [];
  if (sets.length < 2) return null;
  const correct = setPh(hit.set).join('');
  if (!correct) return null;
  const others = [];
  sets.forEach(function (s, i) {
    if (i === hit.idx) return;
    const p = setPh(s).join('');
    if (p && p !== correct && others.indexOf(p) < 0) others.push(p);
  });
  if (!others.length) return null;
  const uniq = [correct].concat(randOf(others, Math.min(3, others.length)));
  if (uniq.length < 2) return null;
  const all = randOf(uniq, uniq.length);
  return {
    rc: r, sym: setPh(hit.set)[0] || '', type: 'opt', ans: all.indexOf(correct),
    stem: '<div class="note">' + esc(r.w) + ' <b>' + esc(hitIpa(hit, r)) + '</b></div>' +
      '<div style="margin-top:6px">这里 <b>' + esc(hit.g.g) + '</b> 读哪个音？</div>',
    opts: all.map(function (x) { return '/' + x + '/'; }), play: function () { say(r.w); }
  };
}
function qB2(r) {
  const hit = findGrpSet(r.w);
  if (!hit) return null;
  const key = String(hit.g.g);
  const ph = setPh(hit.set).join('');
  if (!ph) return null;
  const others = GROUPS.filter(function (x) {
    const g = String(x.g);
    if (g === key || Math.abs(g.length - key.length) > 1) return false;
    return !(x.sets || []).some(function (s) { return setPh(s).join('') === ph; });
  }).map(function (x) { return String(x.g); });
  const wrong = randOf(others, 3);
  if (wrong.length < 3) return null;
  const all = randOf([key].concat(wrong), 4);
  return {
    rc: r, sym: setPh(hit.set)[0] || '', type: 'opt', ans: all.indexOf(key),
    stem: '<div class="note">' + esc(r.w) + ' <b>' + esc(hitIpa(hit, r)) + '</b></div>' +
      '<div style="margin-top:6px">读 <b>/' + esc(ph) + '/</b> 的是哪个字母组合？</div>',
    opts: all, play: function () { say(r.w); }
  };
}
function qB3(r) {
  const hit = findGrpSet(r.w);
  if (!hit) return null;
  const key = String(hit.g.g);
  const ph = setPh(hit.set).join('');
  const scope = libWords().filter(function (w) {
    return String(w).toLowerCase() !== String(r.w).toLowerCase();
  });
  const corrects = scope.filter(function (w) {
    const h = findGrpSet(w);
    return h && String(h.g.g) === key && setPh(h.set).join('') === ph;
  });
  if (!corrects.length) return null;
  const correct = corrects[0];
  const wrongPool = scope.filter(function (w) { return corrects.indexOf(w) < 0; });
  const wrong = randOf(wrongPool, 3);
  if (wrong.length < 3) return null;
  const all = randOf([correct].concat(wrong), 4);
  return {
    rc: r, sym: setPh(hit.set)[0] || '', type: 'opt', ans: all.indexOf(correct),
    stem: '<div class="note">' + esc(r.w) + ' → <b>' + esc(key) + '</b> 读 <b>/' + esc(ph) + '/</b>。</div>' +
      '<div style="margin-top:6px">下面哪个词的 <b>' + esc(key) + '</b> 也读这个音？</div>',
    opts: all
  };
}

/* ---- C 组：重音定位 ---- */
function stressIdx(r) {
  const syls = splitSyl(r.ipa);
  if (syls.length < 2) return -1;
  for (let i = 0; i < syls.length; i++) {
    if ((syls[i].tok || []).some(function (t) { return t.s === 'ˈ'; })) return i;
  }
  return -1;
}
function qC1(r) {
  const syls = splitSyl(r.ipa);
  const idx = stressIdx(r);
  if (idx < 0) return null;
  return {
    rc: r, sym: 'ˈ', type: 'opt', ans: idx,
    stem: '<div class="note">' + esc(r.w) + ' <b>' + esc(r.ipa) + '</b></div>' +
      '<div style="margin-top:6px">主重音落在第几段？</div>',
    opts: syls.map(function (s, i) { return '第' + (i + 1) + ' 段 · ' + noMark(s.txt); }),
    play: function () { say(r.w); }
  };
}
function qC2(r) {
  const syls = splitSyl(r.ipa);
  const idx = stressIdx(r);
  if (idx < 0) return null;
  const cells = syls.map(function (s, i) {
    return '<span class="sp" data-k="' + i + '">' + esc(noMark(s.txt)) + '</span>';
  }).join('');
  return {
    rc: r, sym: 'ˈ', type: 'tap', ans: idx,
    stem: '<div class="note">' + esc(r.w) + '</div><div style="margin-top:6px">点出重读的那一段。</div>',
    body: '<div class="syl-tap" id="qTap">' + cells + '</div>' +
      '<button class="btn ghost" id="qPlay" style="margin-top:4px">🔊 听整词</button>',
    play: function () { say(r.w); }
  };
}
function qC3(r) {
  const syls = splitSyl(r.ipa);
  const idx = stressIdx(r);
  if (idx < 0) return null;
  return {
    rc: r, sym: 'ˈ', type: 'opt', ans: idx, autoPlay: true,
    stem: '<div class="note">先不看音标，闭眼听，判断重音在第几段。</div>' +
      '<button class="btn" id="qPlay">🔊 播放 ' + esc(r.w) + '</button>',
    opts: syls.map(function (s, i) { return '第' + (i + 1) + ' 段'; }),
    play: function () { say(r.w); }
  };
}

/* ---- P 组：音素专项（四个新玩法，与一词之差不同） ---- */
function pLibRecords() {
  return libWords().map(function (w) { return lookup(w); })
    .filter(function (r) { return r && r.ipa && (r.ph || []).length; });
}
/* 词库 + 查词记录，去重后的记录池：音素专项既认收藏的词，也认查过的词 */
function pAllRecords() {
  const seen = {}, out = [];
  const ws = libWords().concat(LOG.map(function (x) { return x.w; }));
  ws.forEach(function (w) {
    const k = String(w || '').toLowerCase();
    if (!k || seen[k]) return;
    const r = lookup(w);
    if (!r || !r.ipa || !(r.ph || []).length) return;
    seen[k] = 1;
    out.push(r);
  });
  return out;
}
function libPhonSet() {
  const box = {};
  pAllRecords().forEach(function (r) {
    (r.ph || []).forEach(function (s) {
      if (PH[s] && s !== '/' && PH[s].t !== 's') box[s] = 1;
    });
  });
  return Object.keys(box);
}
function phItem(sym) {
  const src = phonAudio(sym);
  return function () {
    if (src) playAudio(src, function () { speak(sym, 'en-US', 0.9); });
    else speak(sym, 'en-US', 0.9);
  };
}
/* P1 音素易主：听一个词，只判断一个音在不在 */
function qP1(r) {
  if (!hasAudio(r.w)) return null;
  const phs = (r.ph || []).filter(function (s) { return PH[s] && PH[s].t !== 's'; });
  if (!phs.length) return null;
  const ctx = (state.tq && state.tq.ctx) || {};
  let sym = '', yes = false;
  if (ctx.fixSym && PH[ctx.fixSym] && PH[ctx.fixSym].t !== 's') {
    sym = ctx.fixSym;
    yes = phs.indexOf(sym) >= 0;
  } else {
    const have = phs[Math.floor(Math.random() * phs.length)];
    const all = PH_KEYS.filter(function (s) {
      return PH[s] && s !== '/' && PH[s].t === (PH[have] || {}).t;
    });
    const miss = all.filter(function (s) { return phs.indexOf(s) < 0; });
    const askHave = Math.random() < 0.5 || !miss.length;
    sym = askHave ? have : miss[Math.floor(Math.random() * miss.length)];
    yes = askHave;
  }
  if (!sym) return null;
  return {
    rc: r, sym: sym, recSym: sym, type: 'opt', ans: yes ? 0 : 1, autoPlay: true,
    stem: '<div class="note">听这个词，判断里面有没有 /' + esc(sym) + '/。</div>' +
      '<button class="btn" id="qPlay">🔊 播放 ' + esc(r.w) + '</button>',
    opts: ['有 /' + sym + '/', '没有 /' + sym + '/'],
    play: function () { say(r.w); }
  };
}
/* P2 音素找位：听一个词，点目标音在第几段 */
function qP2(r) {
  if (!hasAudio(r.w)) return null;
  const syls = splitSyl(r.ipa);
  if (syls.length < 2) return null;
  const vs = (r.ph || []).filter(function (s) { return PH[s] && PH[s].t === 'v'; });
  if (!vs.length) return null;
  const sym = vs[Math.floor(Math.random() * vs.length)];
  const pos = [];
  syls.forEach(function (s, i) {
    if ((s.tok || []).some(function (t) { return t.s === sym; })) pos.push(i);
  });
  if (pos.length !== 1) return null;
  return {
    rc: r, sym: sym, recSym: sym, type: 'opt', ans: pos[0], autoPlay: true,
    stem: '<div class="note">听这个词，/' + esc(sym) + '/ 在第几段？</div>' +
      '<button class="btn" id="qPlay">🔊 播放 ' + esc(r.w) + '</button>' +
      '<div class="note" style="margin-top:6px">' + esc(r.ipa) + '</div>',
    opts: syls.map(function (s, i) { return '第 ' + (i + 1) + ' 段'; }),
    play: function () { say(r.w); }
  };
}
/* P3 音素归队：给一个音，从词里挑出含它的那个 */
function qP3(r) {
  const pool = pAllRecords();
  const ctx = (state.tq && state.tq.ctx) || {};
  if (ctx.fixSym && PH[ctx.fixSym]) return pPickQ(pool, ctx.fixSym);
  if (pool.length < 4) return null;
  const ps = libPhonSet();
  if (!ps.length) return null;
  const sym = ps[Math.floor(Math.random() * ps.length)];
  return pPickQ(pool, sym);
}
function pPickQ(pool, sym) {
  const yes = pool.filter(function (x) { return (x.ph || []).indexOf(sym) >= 0; });
  const no = pool.filter(function (x) { return (x.ph || []).indexOf(sym) < 0; });
  if (!yes.length || no.length < 3) return null;
  const right = yes[Math.floor(Math.random() * yes.length)];
  const opts = randOf([right].concat(randOf(no, 3)), 4);
  const ans = opts.findIndex(function (x) { return x.w === right.w; });
  if (ans < 0) return null;
  return {
    rc: right, sym: sym, recSym: sym, type: 'opt', ans: ans,
    stem: '<div class="note">下面哪个词里读得到 /' + esc(sym) + '/？</div>' +
      '<button class="btn ghost" id="qPlay">🔊 听这个音</button>',
    opts: opts.map(function (x) { return x.w; }),
    play: phItem(sym)
  };
}
/* P4 弱点再考：只考错过、还没连对 3 次的音 */
function qP4(r) {
  const weak = revDue().length ? revDue() : revWeak();
  if (!weak.length) return null;
  const sym = weak[Math.floor(Math.random() * weak.length)];
  const pool = pAllRecords();
  const yes = pool.filter(function (x) { return (x.ph || []).indexOf(sym) >= 0; });
  const no = pool.filter(function (x) { return (x.ph || []).indexOf(sym) < 0; });
  const yesAudio = yes.filter(function (x) { return hasAudio(x.w); });
  if (yesAudio.length && no.length) {
    const askHave = Math.random() < 0.62;
    const pick = askHave ? yesAudio[Math.floor(Math.random() * yesAudio.length)]
      : no[Math.floor(Math.random() * no.length)];
    return {
      rc: pick, sym: sym, recSym: sym, type: 'opt', ans: askHave ? 0 : 1, autoPlay: true,
      stem: '<div class="note">上次错的音 /' + esc(sym) + '/。听词，判断有没有。</div>' +
        '<button class="btn" id="qPlay">🔊 播放 ' + esc(pick.w) + '</button>',
      opts: ['有 /' + sym + '/', '没有 /' + sym + '/'],
      play: function () { say(pick.w); }
    };
  }
  return pPickQ(pool, sym);
}
function drillPhon(sym) {
  if (!PH[sym] || PH[sym].t === 's') { toast('重音不单独出题，去「重音定位」练'); return; }
  const all = pAllRecords();
  const withSym = all.filter(function (r) { return (r.ph || []).indexOf(sym) >= 0; });
  const audioOnes = withSym.filter(function (r) { return hasAudio(r.w); });
  const noSym = all.filter(function (r) { return (r.ph || []).indexOf(sym) < 0; });
  state.tqCtx = { fixSym: sym };
  if (audioOnes.length >= 2) {
    state.tqSeeds = audioOnes.slice(0, 7);
    tqBegin('pHas');
    return;
  }
  if (withSym.length >= 1 && noSym.length >= 3) {
    state.tqSeeds = withSym.slice(0, 7);
    tqBegin('pPick');
    return;
  }
  toast('带 /' + sym + '/ 的词只有 ' + withSym.length + ' 个，还不够出题。去「单词分析」多查几个含这个音的词');
}

/* ---- D 组：跟读对比 ---- */
function qD(r, sub) {
  const syls = splitSyl(r.ipa);
  let stem = '', body = '';
  if (sub === 'word') {
    stem = '<div class="note">整词跟读：先听标准音，再录一遍自己的。</div>' +
      '<div class="big" style="font-size:25px">' + esc(r.w) + '</div>' +
      '<div class="note">' + esc(r.ipa) + ' — ' + esc(r.cn || '') + '</div>';
  } else if (sub === 'syl') {
    stem = '<div class="note">音节跟读：点每段单独听，再整词录一遍。</div>' +
      '<div class="big" style="font-size:25px">' + esc(r.w) + '</div>' +
      '<div class="note">' + esc(r.ipa) + '</div>';
    body = '<div class="syl-tap" id="qTap">' + syls.map(function (s, i) {
      return '<span class="sp" data-k="' + i + '">' + esc(noMark(s.txt)) + '</span>';
    }).join('') + '</div>';
  } else {
    stem = '<div class="note">拆音素慢读：一个一个音慢慢读，再连成整词录一遍。</div>' +
      '<div class="big" style="font-size:25px">' + esc(r.w) + '</div>' +
      '<div class="note">' + esc(r.ipa) + '</div>';
    body = '<div class="ipa-tap" id="qTap">' + r.ph.map(function (s) {
      return '<span class="tp" data-s="' + esc(s) + '">' + esc(s) + '</span>';
    }).join('') + '</div>';
  }
  body += '<div class="rec-row">' +
    '<button class="rec-btn" id="tqSay">🔊 标准音</button>' +
    '<button class="rec-btn" id="tqRec">开始录音</button>' +
    '<button class="rec-btn" id="tqBack" disabled style="opacity:.45">🔊 听我的</button>' +
    '</div><div class="hint" id="tqRecHint"></div>';
  return { rc: r, sym: r.ph[0] || '', type: 'say', sub: sub, stem: stem, body: body };
}

/* ---- 出题 / 渲染 / 判定 ---- */
function tqSeedRecord() {
  const seeds = state.tqSeeds || [];
  const lastW = (state.tq && state.tq.lastW) || null;
  if (seeds.length) {
    if (seeds.length === 1) return seeds[0];
    let pick = seeds[Math.floor(Math.random() * seeds.length)];
    for (let g = 0; g < 10 && lastW && pick.w === lastW; g++) {
      pick = seeds[Math.floor(Math.random() * seeds.length)];
    }
    if (lastW && pick.w === lastW) {
      const alt = seeds.filter(function (s) { return s.w !== lastW; })[0];
      if (alt) pick = alt;
    }
    if (state.tq) state.tq.lastW = pick.w;
    return pick;
  }
  if (state.tqAlt) return state.tqAlt;
  if (state.cur && state.cur.ipa && (state.cur.ph || []).length) return state.cur;
  return null;
}
function tqOpen(mode) {
  if (!libGate(mode)) return;
  state.tqAlt = null;
  state.tqCtx = {};
  if (mode === 'grp') {
    const cands = libWords().filter(function (w) { return !!findGrpSet(w); });
    if (!cands.length) { toast('你的词库里没有能练字母组合的词'); return; }
    ensureIpa(cands, function () {
      const grp = cands.map(function (w) { return lookup(w); })
        .filter(function (r) { return r && r.ipa && (r.ph || []).length; });
      if (!grp.length) { toast('这些词的音标还没就绪，再点一次组合训练'); return; }
      state.tqSeeds = grp.slice(0, 7);
      tqBegin(mode);
    });
    return;
  }
  const pool = poolList('lib');
  const wider = (mode === 'stress');
  const picks = randOf(pool, wider ? 60 : 24);
  const seeds = [];
  const addSeed = function (r) {
    if (r && r.w && !seeds.some(function (s) { return s.w === r.w; })) seeds.push(r);
  };
  ensureIpa(picks, function () {
    picks.forEach(function (w) {
      const r = lookup(w);
      if (r && r.ipa && (r.ph || []).length) addSeed(r);
    });
    if (!seeds.length) { toast('你的词库里这几个词缺音标，先去单词库看一眼'); return; }
    state.tqSeeds = seeds.slice(0, wider ? 12 : 7);
    tqBegin(mode);
  });
}
function tqBegin(mode) {
  goView('train');
  state.tq = {
    mode: mode, i: 0, score: 0, doneCount: 0, total: TQ_TOTAL, q: null,
    ctx: state.tqCtx || {}
  };
  $('trainHome').classList.add('hide');
  $('grpBox').classList.add('hide');
  $('shadowBox').classList.add('hide');
  $('quizBox').classList.remove('hide');
  tqNext();
}
function tqBuild(mode, kind, r) {
  if (mode === 'listen') return kind === 'a' ? qA1(r) : kind === 'b' ? qA2(r) : qA3(r);
  if (mode === 'grp') return kind === 'a' ? qB1(r) : kind === 'b' ? qB2(r) : qB3(r);
  if (mode === 'stress') return kind === 'a' ? qC1(r) : kind === 'b' ? qC2(r) : qC3(r);
  if (mode === 'pHas') return qP1(r);
  if (mode === 'pPos') return qP2(r);
  if (mode === 'pPick') return qP3(r);
  if (mode === 'pWeak') return qP4(r);
  return qD(r, kind === 'a' ? 'word' : kind === 'b' ? 'syl' : 'phon');
}
const TQ_HINT = {
  listen: '听音辨音素：词库里至少要有 3 个带音标的词',
  grp: '常见字母组合：词库里要有没有对应组合的词',
  stress: '重音定位：词库里至少要有 3 个多音节词',
  shadow: '跟读对比：词库里至少要有一个带录音的词',
  pHas: '音素易主：词库里至少要有 3 个带录音的词',
  pPos: '音素找位：词库里至少要有 3 个带录音、两个音节以上的词',
  pPick: '音素归队：词库里至少要有 4 个词才凑得出选项',
  pWeak: '弱点再考：至少要有一个到期或错过的音'
};
function tqAbort(msg) {
  $('quizBox').classList.add('hide');
  $('grpBox').classList.add('hide');
  $('shadowBox').classList.add('hide');
  $('trainHome').classList.remove('hide');
  state.quiz = null;
  state.tq = null;
  state.tqSeeds = null;
  state.tqCtx = {};
  $('qStem').innerHTML = '';
  $('qBody').innerHTML = '';
  $('qOpts').innerHTML = '';
  $('qFeed').innerHTML = '';
  $('qNext').textContent = '下一题';
  $('qNext').disabled = true;
  $('qNext').onclick = tqNext;
  refreshLibHint();
  if (msg) toast(msg);
}
function tqNext() {
  const t = state.tq;
  if (!t) return;
  if (t.i >= t.total) { tqEnd(); return; }
  let q = null, r = null;
  for (let tries = 0; tries < 12 && !q; tries++) {
    r = tqSeedRecord();
    if (!r) break;
    for (let s = 0; s < 3 && !q; s++) {
      const k = TQ_KIND[(t.i + s) % 3];
      q = tqBuild(t.mode, k, r);
      if (q) q.kind = k;
    }
  }
  if (!q) {
    if (t.i === 0) {
      tqAbort((TQ_HINT[t.mode] || '这一组凑不出题') + '，先往词库里多加几个词再来');
      return;
    }
    tqEnd();
    return;
  }
  t.i++;
  t.q = q;
  tqRender(q);
}
function tqScoreText(t) {
  if (t.mode === 'shadow') return '已完成 ' + t.doneCount + ' / ' + t.total;
  return '正确 ' + t.score + (t.doneCount ? ' · 跟读 ' + t.doneCount + '/3' : '');
}
function tqRender(q) {
  const t = state.tq;
  $('qCount').textContent = '第 ' + t.i + ' / ' + t.total + ' 题 · ' + (TQ_NAME[t.mode] || '');
  $('qScore').textContent = tqScoreText(t);
  $('qProg').style.width = ((t.i - 1) / t.total * 100) + '%';
  $('qStem').innerHTML = q.stem || '';
  $('qBody').innerHTML = q.body || '';
  $('qFeed').innerHTML = '';
  $('qNext').disabled = (q.type === 'say') ? false : true;
  $('qNext').textContent = (t.i >= t.total) ? '看结果' : '下一题';
  const box = $('qOpts');
  if (q.opts && q.opts.length) {
    box.className = 'opts';
    box.innerHTML = q.opts.map(function (o, i) {
      return '<div class="opt" data-i="' + i + '">' + esc(o) + '</div>';
    }).join('');
    box.querySelectorAll('.opt').forEach(function (n) {
      n.onclick = function () { tqAnswer(Number(n.getAttribute('data-i'))); };
    });
  } else {
    box.className = 'opts';
    box.innerHTML = '';
  }
  const pb = $('qPlay');
  if (pb && q.play) pb.onclick = q.play;
  if (q.type === 'tap') tqBindTap(q);
  if (q.type === 'say') tqBindSay(q);
  if (q.autoPlay && q.play) setTimeout(function () { q.play(); }, 240);
}
function tqAnswer(i) {
  const t = state.tq;
  if (!t || !t.q || t.q.done) return;
  const ok = i === t.q.ans;
  $('qOpts').querySelectorAll('.opt').forEach(function (n, k) {
    n.setAttribute('disabled', '1');
    if (k === t.q.ans) n.classList.add('ok');
    else if (k === i) n.classList.add('bad');
  });
  tqJudge(ok, '答案 ' + esc(String((t.q.opts || [])[t.q.ans] || '')) + ' · ' + esc(t.q.rc.w) + ' ' + esc(t.q.rc.ipa));
}
function tqJudge(ok, fb) {
  const t = state.tq;
  if (!t || !t.q || t.q.done) return;
  t.q.done = true;
  if (ok) t.score++;
  revTouch(t.q.recSym || t.q.sym, ok);
  $('qScore').textContent = tqScoreText(t);
  $('qFeed').innerHTML = (ok ? '<span class="yes">对了</span>' : '<span class="no">不对。</span>') + ' ' + (fb || '');
  $('qNext').disabled = false;
  tqFx(t.q.sym);
}
function tqDone(fb) {
  const t = state.tq;
  if (!t || !t.q || t.q.done) return;
  t.q.done = true;
  t.doneCount++;
  $('qScore').textContent = tqScoreText(t);
  $('qFeed').innerHTML = '<span class="yes">完成。</span> ' + (fb || '');
  $('qNext').disabled = false;
  tqFx(t.q.sym);
}
function tqBindTap(q) {
  const box = $('qTap');
  if (!box) return;
  let hits = 0;
  box.querySelectorAll('.tp,.sp').forEach(function (n) {
    n.onclick = function () {
      const t = state.tq;
      if (!t || !t.q || t.q.done) return;
      if (q.need) {
        if (n.getAttribute('data-s') === q.target) {
          if (n.classList.contains('hit')) return;
          n.classList.add('hit');
          hits++;
          if (hits >= q.need) tqJudge(true, '正好 ' + q.need + ' 处 · ' + esc(q.rc.w) + ' ' + esc(q.rc.ipa));
          else $('qFeed').innerHTML = '对，还有 ' + (q.need - hits) + ' 处没点到。';
        } else {
          n.classList.add('miss');
          tqJudge(false, '这一格是 /' + esc(n.getAttribute('data-s')) + '/，不是 /' + esc(q.target) + '/。');
        }
      } else {
        const k = Number(n.getAttribute('data-k'));
        box.querySelectorAll('.sp').forEach(function (m, mk) {
          if (mk === q.ans) m.classList.add('ok');
          else if (mk === k) m.classList.add('bad');
        });
        tqJudge(k === q.ans, '重音在第 ' + (q.ans + 1) + ' 段。');
      }
    };
  });
}
function tqBindSay(q) {
  const r = q.rc;
  const sb = $('tqSay');
  if (sb) sb.onclick = function () { say(r.w); };
  const rb = $('tqRec');
  if (rb) rb.onclick = function () { tqToggleRec(r); };
  const bb = $('tqBack');
  if (bb) bb.onclick = function () {
    if (!state.audioUrl) return;
    const a = $('player');
    a.pause();
    a.src = state.audioUrl;
    a.playbackRate = 1;
    const p = a.play();
    if (p && p.catch) p.catch(function () { toast('录音播放失败'); });
  };
  const tap = $('qTap');
  if (tap) tap.querySelectorAll('[data-k],[data-s]').forEach(function (n) {
    n.onclick = function () {
      if (q.sub === 'syl') {
        const k = Number(n.getAttribute('data-k'));
        saySeg(r, k);
      } else {
        const s = n.getAttribute('data-s');
        const src = phonAudio(s);
        if (src) playAudio(src, function () { speak(s, 'en-US', 0.9); });
        else speak(s, 'en-US', 0.9);
      }
    };
  });
}
function tqToggleRec(r) {
  const btn = $('tqRec');
  if (!btn) return;
  if (state.rec && state.rec.state === 'recording') { state.rec.stop(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    if ($('tqRecHint')) $('tqRecHint').textContent = '这个浏览器不支持录音，换 Edge 或 Chrome。';
    return;
  }
  navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
    state.chunks = [];
    const rec = new MediaRecorder(stream);
    state.rec = rec;
    rec.ondataavailable = function (e) { if (e.data && e.data.size) state.chunks.push(e.data); };
    rec.onstop = function () {
      stream.getTracks().forEach(function (t) { t.stop(); });
      const blob = new Blob(state.chunks, { type: 'audio/webm' });
      if (state.audioUrl) URL.revokeObjectURL(state.audioUrl);
      state.audioUrl = URL.createObjectURL(blob);
      const b2 = $('tqRec');
      if (b2) { b2.classList.remove('rec'); b2.textContent = '重新录音'; }
      const bb = $('tqBack');
      if (bb) { bb.disabled = false; bb.style.opacity = '1'; }
      if ($('tqRecHint')) $('tqRecHint').textContent = '录好了，点「听我的」对比。';
      tqDone('跟读 ' + r.w + ' ' + r.ipa);
    };
    rec.start();
    btn.classList.add('rec');
    btn.textContent = '停止录音';
    if ($('tqRecHint')) $('tqRecHint').textContent = '正在录，读完点一下停止。';
  }).catch(function () {
    if ($('tqRecHint')) $('tqRecHint').textContent = '麦克风没打开，允许后再试。';
  });
}
function tqEnd() {
  const t = state.tq;
  if (!t) return;
  const isShadow = t.mode === 'shadow';
  const last = (t.q && t.q.rc) ? (t.q.rc.w + ' ' + t.q.rc.ipa) : '';
  $('qStem').innerHTML = isShadow
    ? '<div class="big">' + t.doneCount + ' / ' + t.total + ' 项完成</div>' +
      '<div class="note" style="margin-top:6px">' + (t.doneCount ? '整词、音节、拆音素三种跟读都走了一遍。' : '这次没录音，只把三种跟读各走了一遍。下次点「开始录音」跟读才会记进度。') + '</div>' +
      '<div class="note" style="margin-top:4px">最后一项：' + esc(last) + '</div>'
    : '<div class="big">' + t.score + ' / ' + t.total + '</div>' +
      '<div class="note" style="margin-top:6px">' + (t.i < t.total ? '这组能出的题用完了，先练到这里。' : t.score >= t.total * 0.8 ? '错的基本没有，换个词继续拆。' : '错的音建议回音素表点开听一遍。') + '</div>' +
      '<div class="note" style="margin-top:4px">上次的词：' + esc(last) + '</div>';
  $('qBody').innerHTML = '';
  $('qOpts').innerHTML = '';
  $('qFeed').innerHTML = '';
  $('qCount').textContent = '已完成';
  $('qProg').style.width = '100%';
  $('qNext').disabled = true;
  $('qNext').textContent = '再来一组';
  $('qNext').onclick = function () { tqBegin(t.mode); };
}

/* 录音 */
function toggleRec() {
  const btn = $('shRec');
  if (state.rec && state.rec.state === 'recording') { state.rec.stop(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    $('shHint').textContent = '这个浏览器不支持录音，换 Edge 或 Chrome 打开。';
    return;
  }
  navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
    state.chunks = [];
    const rec = new MediaRecorder(stream);
    state.rec = rec;
    rec.ondataavailable = function (e) { if (e.data && e.data.size) state.chunks.push(e.data); };
    rec.onstop = function () {
      stream.getTracks().forEach(function (t) { t.stop(); });
      const blob = new Blob(state.chunks, { type: 'audio/webm' });
      if (state.audioUrl) URL.revokeObjectURL(state.audioUrl);
      state.audioUrl = URL.createObjectURL(blob);
      btn.classList.remove('rec');
      btn.textContent = '开始录音';
      const ab = $('shBack');
      ab.disabled = false;
      ab.style.opacity = '1';
      $('shHint').textContent = '录好了，点「听我的」对比。';
      $('player').pause();
      $('player').src = state.audioUrl;
      $('player').play().catch(function () {});
    };
    rec.start();
    btn.classList.add('rec');
    btn.textContent = '停止录音';
    $('shHint').textContent = '正在录，读完点一下停止。';
  }).catch(function () {
    $('shHint').textContent = '麦克风没打开。允许浏览器使用麦克风后再试。';
  });
}

/* ---------- 启动 ---------- */
function init() {
  libLoad();
  logLoad();
  revLoad();
  bind();
  renderGrid('all');
  renderRev();
  renderLogHint();

  const quick = ['beautiful', 'water', 'think', 'through', 'enough', 'usually'];
  $('quick').innerHTML = quick.map(function (w) { return '<span data-q="' + w + '">' + w + '</span>'; }).join('');
  $('quick').onclick = function (e) {
    const s = e.target.closest('[data-q]');
    if (!s) return;
    $('inp').value = s.getAttribute('data-q');
    doAnalyze();
  };

  state.pool = 'lib';
  refreshLibHint();

  ensureIpa(['beautiful'], function () {
    const r = lookup('beautiful');
    if (r) renderWord(r);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); }
  });
}

/* 自检钩子：只挂一个只读对象，供本地回归脚本在本页内直调内部函数，不影响界面与数据 */
window.__IPA_TEST = {
  lookup: lookup, qB1: qB1, qB2: qB2, qB3: qB3, qC1: qC1, qC2: qC2, qC3: qC3,
  setPh: setPh, findGrpSet: findGrpSet, phonemesOf: phonemesOf, splitSyl: splitSyl,
  sylPick: sylPick, V_CMP: V_CMP, SYLBANK: SYLBANK, isVowel: isVowel, findIpa: findIpa,
  renderWord: renderWord, goWord: goWord, showSylBub: showSylBub, ensureIpa: ensureIpa,
  GROUPS: GROUPS, TQ_KIND: TQ_KIND, TQ_NAME: TQ_NAME,
  tqSeedRecord: tqSeedRecord, tqBuild: tqBuild, tqRender: tqRender, tqNext: tqNext,
  tqOpen: tqOpen, TQ_TOTAL: TQ_TOTAL, renderGrid: renderGrid,
  PH: PH, PH_KEYS: PH_KEYS,
  drillPhon: drillPhon, qP1: qP1, qP2: qP2, qP3: qP3, qP4: qP4, pLibRecords: pLibRecords,
  logAdd: logAdd, logPhonStats: logPhonStats, revTouch: revTouch, revDue: revDue,
  revWeak: revWeak, getLog: function () { return LOG; }, getRev: function () { return REV; },
  getState: function () { return state; }
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
