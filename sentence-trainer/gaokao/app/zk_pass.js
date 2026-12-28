/* app/zk_pass.js —— 20261223 真题闯关（补给站新增顶级标签）
   数据：data/zk_zk_pass.js（window.ZK_PASS）
   玩法：题型 → 篇目 → 题面 → 三关（①顺序排原句 ②换语法点 ③换句式）
   口径：第2/3关只从真题 / 新编原文取句，不现场造句子，每题标出处。
   词：词块长按 0.6 秒收进词库（写主程序同一个 localStorage key：sq_todo） */
(function () {
  'use strict';
  var P = window.ZK_PASS;
  if (!P || !P.pass) return;

  var PASS = P.pass, ORDER = P.order || [], TYPES = P.types || [], PATS = P.patterns || [];
  /* 冷门专业名词：命中就不出题（与词库删词口径一致） */
  var COLD = ['hummingbird', 'chimpanzee', 'mangrove', 'microplastic', 'polyester', 'armadillo',
    'paleontologist', 'silkworm', 'chinatown', 'wall street', 'central park', 'manhattan',
    'broadway', 'brooklyn', 'bollywood', 'hollywood', 'copacabana'];

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* 源 docx 把撇号存成私用区码位 U+1001B3，全角句点 U+FF0E 一并还原 */
  function clean(s) {
    return String(s == null ? '' : s).replace(/\u{1001B3}/gu, "'").replace(/\uFF0E/g, '.');
  }
  function norm(s) {
    return clean(s).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
  }
  /* 词库页删掉的词（主程序 sq_del 隐藏表）也同步不进闯关，两边口径一致 */
  var DELRE = null;
  function delRe() {
    if (DELRE !== null) return DELRE;
    var arr = [];
    try {
      var o = JSON.parse(localStorage.getItem('sq_del') || '{}') || {};
      for (var k in o) {
        if (!o[k] || !k) continue;
        arr.push(String(k).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      }
    } catch (e) { }
    DELRE = arr.length ? new RegExp('\\b(?:' + arr.join('|') + ')\\b') : false;
    return DELRE;
  }
  function coldHit(s) {
    var t = String(s || '').toLowerCase();
    if (!t) return false;
    for (var i = 0; i < COLD.length; i++) if (t.indexOf(COLD[i]) >= 0) return true;
    var r = delRe();
    return r ? r.test(t) : false;
  }
  /* 词库删词变了就丢缓存重算 */
  function resetCache() { XPOOL = null; DELRE = null; }

  /* ============ 分块：单词切，常见两词短语并成一块，避免长句摆到手酸 ============ */
  var PHR = ['a lot of', 'lots of', 'look forward to', 'look after', 'look for', 'take care of',
    'because of', 'instead of', 'in front of', 'as soon as', 'as well as', 'such as',
    'be good at', 'is good at', 'are good at', 'was good at', 'were good at', 'a kind of',
    'all kinds of', 'make friends with', 'take part in', 'get up', 'want to', 'have to',
    'has to', 'had to', 'going to', 'be able to', 'would like to', 'listen to', 'talk to',
    'thank you', 'each other', 'one of', 'some of', 'most of', 'in the', 'on the', 'at the',
    'of the', 'to the', 'for the', 'with the', 'in a', 'at a', 'on a', 'is a', 'are a',
    'there is', 'there are', 'there was', 'there were'];
  function chunksOf(en) {
    var t = clean(en).trim().replace(/\s+/g, ' ');
    var low = ' ' + t.toLowerCase() + ' ';
    var out = [], i = 0;
    while (i < t.length) {
      /* 跳过空格 */
      while (i < t.length && t[i] === ' ') i++;
      if (i >= t.length) break;
      var hit = null;
      for (var k = 0; k < PHR.length; k++) {
        var ph = PHR[k];
        if (low.substr(i + 1, ph.length + 2) === ' ' + ph + ' ') { hit = ph; break; }
      }
      var seg;
      if (hit) {
        seg = t.substr(i, hit.length);
        i += hit.length;
        /* 短语后面紧跟的单词并进来（"in the morning" 这类） */
      } else {
        var j = t.indexOf(' ', i);
        if (j < 0) j = t.length;
        seg = t.substr(i, j - i);
        i = j;
      }
      out.push(seg);
    }
    return out.length ? out : [t];
  }

  /* ============ 句式判定（第2/3关换题用） ============ */
  function formOf(en) {
    var t = norm(en);
    if (/^there\s+(is|are|was|were)\b/.test(t)) return 'THERE';
    if (/^(what|where|when|who|whom|whose|why|how|which)\b/.test(t)) return 'WQ';
    if (/^(is|are|am|was|were|do|does|did|can|could|will|would|shall|should|have|has|had|may|might|must)\b/.test(t)) return 'YN';
    if (/^(don't|do not|please|let's|let us|never|be)\b/.test(t)) return 'IMP';
    if (/\b(not|n't)\b/.test(t)) return 'NEG';
    return 'DECL';
  }
  function predOf(en) {
    var t = norm(en);
    if (/\b(is|am|are|was|were)\b/.test(t)) return 'BE';
    if (/\b(can|could|will|would|shall|should|may|might|must|have to|has to|had to)\b/.test(t)) return 'MOD';
    if (/\b(do|does|did)\b/.test(t)) return 'DO';
    return 'V';
  }
  var FORM_CN = { WQ: '特殊疑问句', YN: '一般疑问句', THERE: 'There be 句型', IMP: '祈使句', NEG: '否定句', DECL: '陈述句' };

  /* ============ 换题池：真题 / 新编原文，不造句子 ============ */
  var XPOOL = null;
  function xpool() {
    if (XPOOL) return XPOOL;
    var out = [], seen = {};
    ORDER.forEach(function (pid) {
      var p = PASS[pid];
      if (!p) return;
      (p.lines || []).forEach(function (ln) {
        if (!ln || !ln[0]) return;
        var k = norm(ln[0]);
        if (seen[k] || coldHit(ln[0])) return;
        seen[k] = 1;
        out.push({ en: clean(ln[0]), zh: ln[1] || '', src: p.src + ' · ' + (p.title || p.tag || '') });
      });
      (p.dia || []).forEach(function (d) {
        if (!d || !d[1]) return;
        var k2 = norm(d[1]);
        if (seen[k2] || coldHit(d[1])) return;
        seen[k2] = 1;
        out.push({ en: clean(d[1]), zh: d[2] || '', src: p.src + ' · ' + (p.title || p.tag || '') });
      });
    });
    /* 再补上真题句库，换题选择更多；只收有中文译文、不含冷门词的 */
    try {
      var all = window.ZK_SENT_ALL || [], cn = window.ZK_CN || {};
      for (var i = 0; i < all.length; i++) {
        var r = all[i];
        if (!r || !r.en) continue;
        var z = cn[r.id] || r.cn;
        if (!z) continue;
        var k3 = norm(r.en);
        if (seen[k3] || coldHit(r.en)) continue;
        seen[k3] = 1;
        out.push({ en: clean(r.en), zh: z, src: r.src || '真题' });
      }
    } catch (e) { }
    out.forEach(function (x) { x.form = formOf(x.en); x.pred = predOf(x.en); });
    XPOOL = out;
    return XPOOL;
  }

  /* ============ 状态 ============ */
  var S = {
    view: 'types',      /* types / list / paper / gate / letter / part / quiz */
    type: null,         /* 题型 key */
    pid: null,          /* 篇目 id */
    gate: 1,            /* 1 / 2 / 3 */
    idx: 0,             /* 第几句 */
    letter: null,       /* 阅读篇内当前 A/B/C/D */
    partIdx: 0          /* 阅读篇内第几段 */
  };
  var G = null;         /* 当前这一句的排序状态 */

  function prog() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem('zkpass_prog') || '{}') || {}; } catch (e) { o = {}; }
    return o;
  }
  function progSet(pid, n) {
    var o = prog();
    if (!o[pid] || o[pid] < n) { o[pid] = n; try { localStorage.setItem('zkpass_prog', JSON.stringify(o)); } catch (e) { } }
  }

  /* 一篇里能拿来排序的句子 */
  function sentsOf(p) {
    var out = [];
    (p.lines || []).forEach(function (ln) {
      if (ln && ln[0] && !coldHit(ln[0])) out.push({ en: clean(ln[0]), zh: ln[1] || '', who: '' });
    });
    (p.dia || []).forEach(function (d) {
      if (d && d[1] && !coldHit(d[1])) out.push({ en: clean(d[1]), zh: d[2] || '', who: d[0] || '' });
    });
    return out;
  }
  function localPool(p) {
    var out = [];
    sentsOf(p).forEach(function (x) {
      out.push({ en: x.en, zh: x.zh, who: x.who, src: p.src + ' · ' + (p.title || p.tag || ''), form: formOf(x.en), pred: predOf(x.en) });
    });
    return out.length >= 3 ? out : xpool();
  }

  function pidsOfType(key) {
    return ORDER.filter(function (pid) { return PASS[pid] && PASS[pid].type === key; });
  }
  function typeNameOf(key) {
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i].key === key) return TYPES[i].name;
    return key;
  }

  /* ============ 样式（只插一次） ============ */
  function ensureCss() {
    if ($('zpCss')) return;
    var st = document.createElement('style');
    st.id = 'zpCss';
    st.textContent = [
      '.zpwk{font-size:12px;color:#b09a84;line-height:1.5;margin:2px 0 8px;}',
      '.zpTk{font:inherit;font-size:14px;padding:7px 10px;border-radius:10px;border:1.5px solid #e7d8c2;background:#fff;color:#5f4b39;cursor:pointer;line-height:1.2;}',
      '.zpTk:active{transform:scale(.97);}',
      '.zpTk.got{background:#fdf1dd;border-color:#d99b56;color:#a85f22;}',
      '.zpTk.ok{border-color:#8dbf6a;background:#f2f9ea;color:#4c7a2c;}',
      '.zpTk.no{border-color:#e08a7a;background:#fdf0ee;color:#a33a26;}',
      '.zpRow{display:flex;flex-wrap:wrap;gap:6px;}',
      '.zpAns{min-height:56px;border:1.5px dashed #e3cfae;border-radius:12px;padding:8px;background:#fffdf9;margin-bottom:10px;}',
      '.zpZh{font-size:15px;color:#6b5643;line-height:1.75;padding:10px 12px;background:#fffaf2;border:1px solid #f0e3cf;border-radius:12px;margin:6px 0 10px;}',
      '.zpZh .who{color:#b5713a;font-weight:700;margin-right:4px;}',
      '.zpBar{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;}',
      '.zpBtn{font:inherit;font-size:14px;padding:9px 14px;border-radius:10px;border:1.5px solid #e7d8c2;background:#fff;color:#6b5643;cursor:pointer;}',
      '.zpBtn.main{background:#c98a4b;border-color:#c98a4b;color:#fff;font-weight:700;}',
      '.zpBtn:disabled{opacity:.45;cursor:default;}',
      '.zpFb{margin-top:10px;font-size:13.5px;line-height:1.7;}',
      '.zpFb .ok{color:#4c7a2c;font-weight:700;}',
      '.zpFb .no{color:#a33a26;font-weight:700;}',
      '.zpFb .std{display:block;margin-top:4px;color:#6b5643;background:#f7f2ea;border-radius:10px;padding:8px 10px;}',
      '.zpStems{font-size:13.5px;line-height:1.8;color:#5f4b39;background:#fffdf9;border:1px solid #f0e3cf;border-radius:12px;padding:10px 12px;white-space:pre-wrap;}',
      '.zpMeta{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px;}',
      '.zpTag{font-size:11.5px;padding:2px 8px;border-radius:8px;background:#eef4e6;color:#4c7a2c;border:1px solid #d6e5c6;}',
      '.zpTag.new{background:#fdf0e2;color:#a85f22;border-color:#f0d7b0;}',
      '.zpGate{display:flex;gap:6px;margin:2px 0 10px;flex-wrap:wrap;}',
      '.zpGate .g{font:inherit;font-size:12.5px;padding:6px 10px;border-radius:9px;border:1.5px solid #e7d8c2;background:#fff;color:#8a7663;cursor:pointer;}',
      '.zpGate .g.on{background:#fff3e2;border-color:#d99b56;color:#a85f22;font-weight:700;}',
      '.zpItem{display:flex;align-items:center;gap:8px;padding:9px 11px;border:1.5px solid #ecdfcc;border-radius:12px;background:#fff;margin-bottom:7px;cursor:pointer;}',
      '.zpItem .tt{flex:1;font-size:14px;color:#6b5643;font-weight:600;}',
      '.zpItem .ss{font-size:11.5px;color:#b09a84;font-weight:400;display:block;margin-top:2px;}',
      '.zpItem .go{font-size:12px;color:#b5713a;}',
      '.zpToast{position:fixed;left:50%;transform:translateX(-50%);bottom:88px;z-index:300;background:#5f4b39;color:#fff;font-size:13px;padding:9px 15px;border-radius:20px;box-shadow:0 4px 16px rgba(0,0,0,.18);}',
      '.zpW{margin-top:12px;padding:10px 12px;background:#f0e6d3;border:1px solid #ddd0b4;border-radius:12px;}',
      '.zpWT{font-size:13.5px;font-weight:600;color:#5d4a37;}',
      '.zpWT span{font-weight:400;font-size:11.5px;color:#8a7663;margin-left:6px;}',
      '.zpWZh{font-size:13px;color:#6b5643;line-height:1.7;margin:7px 0 8px;padding:8px 10px;background:#faf1de;border:1px dashed #e0cda9;border-radius:10px;}',
      '.zpWShow{font-size:13px;color:#3f342a;line-height:1.7;margin-top:8px;padding:8px 10px;background:#f6ece0;border:1px solid #ddd0b4;border-radius:10px;}',
      '.zpWLine{min-height:46px;padding:7px;background:#f6ece0;border:1.5px dashed #e3cfae;border-radius:11px;display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;}',
      '.zpWPool{display:flex;flex-wrap:wrap;gap:6px;min-height:34px;}',
      '.zpWPh{font-size:12px;color:#b09a84;line-height:1.6;}',
      '.zpWBar{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;}',
      '.zpLWrap{display:flex;flex-direction:column;gap:8px;margin:8px 0 12px;}',
      '.zpLTag{display:flex;align-items:center;gap:10px;width:100%;text-align:left;font:inherit;padding:12px 14px;border-radius:14px;border:2px solid #e2503f;background:#fff;color:#5f4b39;cursor:pointer;}',
      '.zpLTag:active{transform:scale(.99);}',
      '.zpLTag .lk{font-size:20px;font-weight:800;color:#c0392b;min-width:22px;line-height:1;}',
      '.zpLTag .lt{flex:1;font-size:14.5px;font-weight:600;color:#6b5643;line-height:1.45;}',
      '.zpLTag .ls{font-size:11.5px;color:#b09a84;white-space:nowrap;}',
      '.zpRead{background:#fffdf9;border:1px solid #f0e3cf;border-radius:12px;padding:8px 12px;}',
      '.zpSent{padding:6px 0;border-bottom:1px dashed #f2e6d6;}',
      '.zpSent:last-child{border-bottom:0;}',
      '.zpSent .en{font-size:14.5px;color:#3f342a;line-height:1.7;}',
      '.zpSent .zh{font-size:13px;color:#8a7663;line-height:1.6;margin-top:2px;}',
      '.zpQ{background:#fffdf9;border:1px solid #f0e3cf;border-radius:12px;padding:10px 12px;margin-bottom:8px;}',
      '.zpQ .qh{font-size:14px;color:#3f342a;line-height:1.6;}',
      '.zpQ .qh .no{display:inline-block;min-width:22px;font-weight:800;color:#b5713a;margin-right:4px;}',
      '.zpQ .ops{margin-top:6px;}',
      '.zpQ .op{font-size:13.5px;color:#5f4b39;line-height:1.65;}',
      '.zpQ .op b{color:#b09a84;margin-right:3px;}',
      '.zpQ .op.right{color:#4c7a2c;font-weight:700;}',
      '.zpQ .ans{margin-top:7px;font-size:12.5px;color:#4c7a2c;background:#f2f9ea;border:1px solid #d6e5c6;border-radius:8px;padding:4px 8px;display:inline-block;}',
      '.zpTk.pin{background:#f3ece1;border-color:#d8c6ab;color:#8a7663;cursor:default;}',
      '.zpSlot{display:inline-block;min-width:34px;text-align:center;font-size:14px;color:#cfbda6;line-height:1.2;padding:7px 6px;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  var toastT = null;
  function toast(txt) {
    var old = $('zpToast');
    if (old) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.id = 'zpToast'; d.className = 'zpToast'; d.textContent = txt;
    document.body.appendChild(d);
    clearTimeout(toastT);
    toastT = setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1800);
  }

  /* ============ 长按收词 ============ */
  function collect(word) {
    var w = String(word || '').toLowerCase().replace(/[^a-z'\-]/g, '');
    if (!w) return;
    var o = {};
    try { o = JSON.parse(localStorage.getItem('sq_todo') || '{}') || {}; } catch (e) { o = {}; }
    if (o[w]) { toast('「' + w + '」已经在词库里了'); return; }
    o[w] = 1;
    try { localStorage.setItem('sq_todo', JSON.stringify(o)); } catch (e) { }
    toast('已收进词库：' + w + '（刷新后词库页可见）');
  }
  function bindHold(btn, word) {
    var t = null;
    function start(e) {
      clearTimeout(t);
      t = setTimeout(function () { t = null; btn.dataset.held = '1'; collect(word); }, 620);
    }
    function cancel() { if (t) { clearTimeout(t); t = null; } }
    btn.addEventListener('mousedown', start);
    btn.addEventListener('mouseup', cancel);
    btn.addEventListener('mouseleave', cancel);
    btn.addEventListener('touchstart', start, { passive: true });
    btn.addEventListener('touchend', cancel);
    btn.addEventListener('touchmove', cancel);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* ============ 打开 / 关闭 ============ */
  function openZK() {
    ensureCss();
    var m = $('zkPassMask');
    if (!m) return;
    m.classList.add('on');
    paint();
  }
  function closeZK() {
    var m = $('zkPassMask');
    if (m) m.classList.remove('on');
  }

  /* ============ 渲染 ============ */
  function paint() {
    var body = $('zkPassBody'), ttl = $('zkPassTitle'), tp = $('zkPassTip');
    if (!body) return;
    body.innerHTML = '';
    if (S.view === 'types') return paintTypes(body, ttl, tp);
    if (S.view === 'list') return paintList(body, ttl, tp);
    if (S.view === 'paper') return paintPaper(body, ttl, tp);
    if (S.view === 'letter') return paintLetter(body, ttl, tp);
    if (S.view === 'part') return paintPart(body, ttl, tp);
    if (S.view === 'quiz') return paintQuiz(body, ttl, tp);
    if (S.view === 'gate') return paintGate(body, ttl, tp);
  }

  function paintTypes(body, ttl, tp) {
    if (ttl) ttl.textContent = '📝 真题闯关';
    var totSent = 0, totPass = 0;
    TYPES.forEach(function (t) {
      pidsOfType(t.key).forEach(function (pid) {
        totPass++; totSent += sentsOf(PASS[pid]).length;
      });
    });
    if (tp) tp.innerHTML = '2022—2026 近五年新高考Ⅰ卷 5 套原卷，按题型分六类：听力原文 / 阅读 / 七选五 / 完形 / 语法填空 / 写作。'
      + '点进一篇直接开始闯关。共 <b>' + totPass + '</b> 篇、<b>' + totSent + '</b> 句。';

    var wrap = document.createElement('div');
    var pg = prog();
    TYPES.forEach(function (t) {
      var pids = pidsOfType(t.key);
      if (!pids.length) return;
      var sent = 0, done = 0;
      pids.forEach(function (pid) {
        var n = sentsOf(PASS[pid]).length;
        sent += n;
        done += Math.min(n, pg[pid] || 0);
      });
      var pct = sent ? Math.round(done / sent * 100) : 0;
      var card = document.createElement('div');
      card.className = 'zpItem';
      card.innerHTML = '<div class="tt">' + esc(t.name)
        + '<span class="ss">' + pids.length + ' 篇 · ' + sent + ' 句 · 已过 ' + done + ' 句</span></div>'
        + '<div class="go">进 ›</div>';
      card.style.flexDirection = 'column';
      card.style.alignItems = 'stretch';
      card.onclick = function () { S.view = 'list'; S.type = t.key; paint(); };
      wrap.appendChild(card);
    });
    body.appendChild(wrap);
    var wk = document.createElement('div');
    wk.className = 'zpwk';
    wk.innerHTML = '排序时把词块点进上面那一行；点上面已放的词块能退回。词块长按 0.6 秒收进词库。';
    body.appendChild(wk);
  }

  function paintList(body, ttl, tp) {
    var name = typeNameOf(S.type);
    if (ttl) ttl.textContent = '📝 真题闯关 · ' + name;
    var pids = pidsOfType(S.type);
    if (tp) tp.innerHTML = '按年份排（2022 → 2026），点一篇直接开始闯关。';
    var pg = prog();
    pids.forEach(function (pid) {
      var p = PASS[pid];
      var ss = sentsOf(p);
      var done = Math.min(ss.length, pg[pid] || 0);
      var isNew = String(p.tag || '').indexOf('新编') === 0;
      var item = document.createElement('div');
      item.className = 'zpItem';
      item.innerHTML = '<div class="tt">' + esc((p.src && String(p.title || '').indexOf(p.src) !== 0) ? (p.src + ' · ' + p.title) : p.title)
        + '<span class="ss">' + esc(p.src) + ' · ' + ss.length + ' 句 · 已过 ' + done + ' 句</span></div>'
        + '<div class="go">' + (isNew ? '新编' : '原卷') + ' ›</div>';
      item.onclick = function () { S.view = 'paper'; S.pid = pid; paint(); };
      body.appendChild(item);
    });
    var back = document.createElement('button');
    back.className = 'zpBtn';
    back.style.marginTop = '8px';
    back.textContent = '‹ 所有题型';
    back.onclick = function () { S.view = 'types'; S.type = null; paint(); };
    body.appendChild(back);
  }

  /* ===== 作文篇：照着写一句（20261224 批二③）
     取本篇范文逐句 lines[i]：先只给中文，按顺序把英文摆出来；逐词严格判对；
     对了直接进「光辉岁月 → 句迹」造对的里；判对口径与造句页一致，不放宽。 ===== */
  var WD = { on: false, k: 0, pick: [], pool: [], en: '', zh: '', pid: '', show: false };

  function wdShuf() {
    var i, j, t;
    for (i = WD.pool.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = WD.pool[i]; WD.pool[i] = WD.pool[j]; WD.pool[j] = t;
    }
  }
  function wdInit(p) {
    var L = (p && p.lines) || [];
    if (!L.length) { WD.en = ''; WD.zh = ''; WD.pick = []; WD.pool = []; return; }
    if (WD.k < 0 || WD.k >= L.length) WD.k = 0;
    WD.en = clean(L[WD.k][0] || '').replace(/\s+/g, ' ').trim();
    WD.zh = clean(L[WD.k][1] || '').replace(/\s+/g, ' ').trim();
    WD.pid = (p && p.pid) || S.pid || '';
    WD.pick = [];
    WD.pool = chunksOf(WD.en);
    wdShuf();
  }
  function wdPaint() {
    var line = $('zpWLine'), pool = $('zpWPool');
    if (!line || !pool) return;
    line.innerHTML = WD.pick.length
      ? WD.pick.map(function (w, i) {
        return '<button class="zpTk got" data-wd="p" data-i="' + i + '">' + esc(w) + '</button>';
      }).join('')
      : '<span class="zpWPh">点下面的词块，按顺序摆进来</span>';
    pool.innerHTML = WD.pool.length
      ? WD.pool.map(function (w, i) {
        return '<button class="zpTk" data-wd="o" data-i="' + i + '">' + esc(w) + '</button>';
      }).join('')
      : '<span class="zpWPh">词块都用完了</span>';
  }
  function wdCheck(p) {
    var fb = $('zpWFb');
    if (!fb) return;
    if (!WD.pick.length) { fb.innerHTML = '<span class="no">还没摆呢。</span>'; return; }
    var got = WD.pick.join(' ').replace(/\s+/g, ' ').trim();
    var want = WD.en;
    if (got === want) {
      var added = false;
      try { added = !!(window.GLORY && window.GLORY.addOut && window.GLORY.addOut(want, WD.zh, WD.pid)); }
      catch (e) { added = false; }
      fb.innerHTML = '<span class="ok">这一句对，逐词都到位。</span>'
        + (added ? '<span class="std">已记进「光辉岁月 → 句迹」里，回那边能看到。</span>'
          : '<span class="std">这一句以前写过，句迹里已有，不重复记。</span>');
      return;
    }
    var A = got.split(' '), B = want.split(' '), k = -1, i;
    for (i = 0; i < Math.max(A.length, B.length); i++) {
      if (A[i] !== B[i]) { k = i; break; }
    }
    var msg;
    if (A.length !== B.length) msg = '词数不对：现在是 ' + A.length + ' 个，这一句是 ' + B.length + ' 个。';
    else if (k >= 0) msg = '第 ' + (k + 1) + ' 个词不对：你放的是「' + esc(A[k] || '空') + '」，这一句是「' + esc(B[k]) + '」。';
    else msg = '再看一遍。';
    fb.innerHTML = '<span class="no">' + msg + '</span><span class="std">标准写法：' + esc(want) + '</span>';
  }
  function wdBar(p, host) {
    /* 作文篇：范文逐句下面挂一步「照着写一句」，收起时不留痕 */
    var bar = document.createElement('div');
    bar.className = 'zpBar';
    var btn = document.createElement('button');
    btn.className = 'zpBtn';
    btn.id = 'zpWOpen';
    btn.textContent = WD.on ? '收起照着写 ‹' : '照着写一句 ›';
    bar.appendChild(btn);
    var hold = document.createElement('div');
    hold.id = 'zpWBox';
    bar.appendChild(hold);
    btn.onclick = function () {
      if (WD.on) { WD.on = false; hold.innerHTML = ''; btn.textContent = '照着写一句 ›'; return; }
      WD.on = true; WD.k = 0; WD.show = false;
      wdInit(p); paintWrite(p, hold); btn.textContent = '收起照着写 ‹';
    };
    return { bar: bar, hold: hold, btn: btn };
  }
  function paintWrite(p, host) {
    if (!WD.en) wdInit(p);
    host.innerHTML = '';
    var L = (p && p.lines) || [];
    var box = document.createElement('div');
    box.className = 'zpW';
    var h = [];
    h.push('<div class="zpWT">照着写一句<span>第 ' + (WD.k + 1) + ' / ' + L.length +
      ' 句 · 逐词严格判对，对了自动进句迹</span></div>');
    h.push('<div class="zpWZh">' + (WD.zh ? esc(WD.zh) : '这一句没配中文，点下面「看英文原文」对着写。') + '</div>');
    h.push('<div class="zpWLine" id="zpWLine"></div>');
    h.push('<div class="zpWPool" id="zpWPool"></div>');
    h.push('<div class="zpWBar">'
      + '<button class="zpBtn main" id="zpWCheck">看对不对</button>'
      + '<button class="zpBtn" id="zpWPeek">' + (WD.show ? '藏起原文' : '看英文原文') + '</button>'
      + '<button class="zpBtn" id="zpWNext">换一句</button>'
      + '<button class="zpBtn" id="zpWClr">重来</button></div>');
    if (WD.show) h.push('<div class="zpWShow">' + esc(WD.en) + '</div>');
    h.push('<div class="zpFb" id="zpWFb"></div>');
    box.innerHTML = h.join('');
    host.appendChild(box);
    wdPaint();
    box.addEventListener('click', function (ev) {
      var el = ev.target;
      if (!el || !el.getAttribute) return;
      var kind = el.getAttribute('data-wd');
      if (!kind) return;
      var idx = el.getAttribute('data-i') | 0, w;
      if (kind === 'o') { w = WD.pool.splice(idx, 1)[0]; WD.pick.push(w); }
      else { w = WD.pick.splice(idx, 1)[0]; WD.pool.push(w); }
      wdPaint();
    }, false);
    $('zpWCheck').onclick = function () { wdCheck(p); };
    $('zpWClr').onclick = function () {
      WD.pick = []; WD.pool = chunksOf(WD.en); wdShuf(); wdPaint();
      if ($('zpWFb')) $('zpWFb').innerHTML = '';
    };
    $('zpWNext').onclick = function () { WD.k++; wdInit(p); paintWrite(p, host); };
    $('zpWPeek').onclick = function () { WD.show = !WD.show; paintWrite(p, host); };
  }

  function paintPaper(body, ttl, tp) {
    var p = PASS[S.pid];
    if (!p) { S.view = 'types'; return paint(); }
    var ss = sentsOf(p);
    var isNew = String(p.tag || '').indexOf('新编') === 0;
    var rd = readOf(p);
    if (ttl) ttl.textContent = '📝 ' + (p.src && String(p.title || '').indexOf(p.src) !== 0 ? p.src + ' · ' + p.title : p.title);
    if (tp) tp.innerHTML = rd
      ? '上面 A / B / C / D 四篇点进去：先进段，再看题。想练排序就点下面「开始闯关」。'
      : '点下面「开始闯关」，直接进三关。';

    var meta = document.createElement('div');
    meta.className = 'zpMeta';
    meta.innerHTML = '<span class="zpTag' + (isNew ? ' new' : '') + '">' + esc(p.tag || '真题') + '</span>'
      + '<span class="zpTag">' + esc(p.src) + '</span>'
      + '<span class="zpTag">' + ss.length + ' 句可排序</span>';
    body.appendChild(meta);
    /* 20261228 老板点单：阅读层给 A / B / C / D 四个长标签 */
    if (rd) {
      var lw = document.createElement('div');
      lw.className = 'zpLWrap';
      rd.letters.forEach(function (L) {
        var b = document.createElement('button');
        b.className = 'zpLTag';
        var nos = (L.quiz || []).map(function (q) { return q.no; });
        var rng = nos.length ? (nos[0] + '—' + nos[nos.length - 1] + ' 题') : '无题';
        b.innerHTML = '<span class="lk">' + esc(L.k) + '</span>'
          + '<span class="lt">' + esc(letterName(L)) + '</span>'
          + '<span class="ls">' + (L.parts || []).length + ' 段 · ' + rng + '</span>';
        b.onclick = function () { S.view = 'letter'; S.letter = L.k; S.partIdx = 0; paint(); };
        lw.appendChild(b);
      });
      body.appendChild(lw);
    }
    /* 20261228 老板点单「只要开始闯关就可以了，不需要出全文」：
       这一层不再摆题面全文 / 词框 / 对话正文 / 参考答案 / 说明，只留入口。 */
    /* 批二③：作文篇（有范文逐句的）保留「照着写一句」入口 */
    if (String(p.type || '') === 'writing' && (p.lines || []).length) {
      var wd = wdBar(p, body);
      body.appendChild(wd.bar);
    }

    var bar = document.createElement('div');
    bar.className = 'zpBar';
    if (ss.length) {
      var go = document.createElement('button');
      go.className = 'zpBtn main';
      go.textContent = '开始闯关 ›';
      go.onclick = function () { S.view = 'gate'; S.gate = 1; S.idx = 0; newQ(); };
      bar.appendChild(go);
    } else {
      var no = document.createElement('div');
      no.className = 'zpwk';
      no.innerHTML = '这一篇还没配逐句对照，暂时进不了三关。';
      body.appendChild(no);
    }
    var back = document.createElement('button');
    back.className = 'zpBtn';
    back.textContent = '‹ 回篇目';
    back.onclick = function () { S.view = 'list'; paint(); };
    bar.appendChild(back);
    body.appendChild(bar);
  }

  /* ---------- 阅读：A/B/C/D → 四部分 → 段原文 / 题目 ---------- */
  function readOf(p) {
    var r = p && p.read;
    if (!r || !r.letters || !r.letters.length) return null;
    for (var i = 0; i < r.letters.length; i++) {
      if (!r.letters[i] || !(r.letters[i].parts || []).length) return null;
    }
    return r;
  }
  function letterName(L) {
    var t = String(L.title || '').replace(/^\s*[A-D][.、:：\s]+/, '').replace(/\s+/g, ' ').trim();
    if (!t || t.length <= 2) return '阅读 ' + L.k + ' 篇';
    return t.length > 34 ? t.slice(0, 34) + '…' : t;
  }
  function curLetter() {
    var p = PASS[S.pid], rd = readOf(p);
    if (!rd) return null;
    for (var i = 0; i < rd.letters.length; i++) if (rd.letters[i].k === S.letter) return rd.letters[i];
    return null;
  }

  function paintLetter(body, ttl, tp) {
    var p = PASS[S.pid];
    var L = curLetter();
    if (!p || !L) { S.view = 'paper'; return paint(); }
    if (ttl) ttl.textContent = '📝 ' + (p.src ? p.src + ' · ' : '') + '阅读 ' + L.k + ' 篇';
    var qt = (L.quiz || []).length;
    if (tp) tp.innerHTML = '这一篇分 ' + (L.parts || []).length + ' 段，再加问题部分，共 ' + ((L.parts || []).length + 1) + ' 个部分。点开看原文或题目。';

    (L.parts || []).forEach(function (pt, i) {
      var it = document.createElement('div');
      it.className = 'zpItem';
      it.innerHTML = '<div class="tt">' + esc(pt.name || ('第' + (i + 1) + '段'))
        + '<span class="ss">' + (pt.sents || []).length + ' 句</span></div>'
        + '<div class="go">看原文 ›</div>';
      it.onclick = function () { S.view = 'part'; S.partIdx = i; paint(); };
      body.appendChild(it);
    });

    var qi = document.createElement('div');
    qi.className = 'zpItem';
    qi.innerHTML = '<div class="tt">问题部分<span class="ss">' + qt + ' 题</span></div>'
      + '<div class="go">看题目 ›</div>';
    qi.onclick = function () { S.view = 'quiz'; paint(); };
    body.appendChild(qi);

    var bar = document.createElement('div');
    bar.className = 'zpBar';
    var back = document.createElement('button');
    back.className = 'zpBtn';
    back.textContent = '‹ 回 A / B / C / D';
    back.onclick = function () { S.view = 'paper'; paint(); };
    bar.appendChild(back);
    body.appendChild(bar);
  }

  function paintPart(body, ttl, tp) {
    var p = PASS[S.pid];
    var L = curLetter();
    if (!p || !L) { S.view = 'paper'; return paint(); }
    var pt = (L.parts || [])[S.partIdx];
    if (!pt) { S.view = 'letter'; return paint(); }
    if (ttl) ttl.textContent = '📝 阅读 ' + L.k + ' 篇 · ' + (pt.name || ('第' + (S.partIdx + 1) + '段'));
    if (tp) tp.innerHTML = '一句一行，英文下面配中文。';

    var box = document.createElement('div');
    box.className = 'zpRead';
    (pt.sents || []).forEach(function (x) {
      var d = document.createElement('div');
      d.className = 'zpSent';
      d.innerHTML = '<div class="en">' + esc(x.en) + '</div>'
        + (x.zh ? '<div class="zh">' + esc(x.zh) + '</div>' : '');
      box.appendChild(d);
    });
    body.appendChild(box);

    var bar = document.createElement('div');
    bar.className = 'zpBar';
    var back = document.createElement('button');
    back.className = 'zpBtn';
    back.textContent = '‹ 回四部分';
    back.onclick = function () { S.view = 'letter'; paint(); };
    bar.appendChild(back);
    body.appendChild(bar);
  }

  function paintQuiz(body, ttl, tp) {
    var p = PASS[S.pid];
    var L = curLetter();
    if (!p || !L) { S.view = 'paper'; return paint(); }
    if (ttl) ttl.textContent = '📝 阅读 ' + L.k + ' 篇 · 问题部分';
    if (tp) tp.innerHTML = '题号、题干、四个选项和答案都在这里。';

    (L.quiz || []).forEach(function (q) {
      var c = document.createElement('div');
      c.className = 'zpQ';
      var ops = (q.opts || []).map(function (o) {
        return '<div class="op' + (o.k === q.ans ? ' right' : '') + '"><b>' + esc(o.k) + '</b>' + esc(o.t) + '</div>';
      }).join('');
      c.innerHTML = '<div class="qh"><span class="no">' + esc(String(q.no)) + '</span>' + esc(q.stem) + '</div>'
        + '<div class="ops">' + ops + '</div>'
        + '<div class="ans">答案：' + esc(q.ans || '') + '</div>';
      body.appendChild(c);
    });

    var bar = document.createElement('div');
    bar.className = 'zpBar';
    var back = document.createElement('button');
    back.className = 'zpBtn';
    back.textContent = '‹ 回四部分';
    back.onclick = function () { S.view = 'letter'; paint(); };
    bar.appendChild(back);
    body.appendChild(bar);
  }

  /* ---------- 长句搭架子：超 10 个词先钉 3~7 个骨架位 ---------- */
  var PINKEY = /\b(that|which|who|whom|whose|when|where|because|if|while|although|though|before|after|since|so|but|and|or|than|as|to|of|in|on|at|for|with|from|by)\b/i;
  function pinPlan(en, parts) {
    var wc = clean(en).split(/\s+/).filter(function (x) { return !!x; }).length;
    if (wc <= 10 || parts.length < 4) return [];
    var n = wc <= 14 ? 3 : (wc <= 19 ? 5 : 7);
    n = Math.min(n, parts.length - 2);
    if (n < 2) return [];
    var last = parts.length - 1;
    var pins = [0, last];
    var mid = [], i;
    for (i = 1; i < last; i++) mid.push(i);
    /* 结构位优先：含从句引导 / 介词的块排前面 */
    mid.sort(function (a, b) {
      var ka = PINKEY.test(parts[a]) ? 0 : 1, kb = PINKEY.test(parts[b]) ? 0 : 1;
      return ka - kb || a - b;
    });
    var need = n - pins.length;
    var step = Math.max(1, Math.floor(mid.length / Math.max(1, need)));
    var j;
    for (j = 0; j < mid.length && pins.length < n; j += step) pins.push(mid[j]);
    for (j = 0; j < mid.length && pins.length < n; j++) if (pins.indexOf(mid[j]) < 0) pins.push(mid[j]);
    pins = pins.filter(function (v, k, arr) { return arr.indexOf(v) === k; });
    pins.sort(function (a, b) { return a - b; });
    return pins;
  }

  /* ---------- 出题 ---------- */
  function curSent() {
    var p = PASS[S.pid];
    if (!p) return null;
    var ss = sentsOf(p);
    if (!ss.length) return null;
    if (S.gate === 1) return ss[S.idx % ss.length];
    /* 第 2 关：同句式 + 同谓语类型换一题；第 3 关：同句式 + 换谓语类型（真换句式，不和第2关撞同一句）。
       都从真题/新编原文里挑，标出处 */
    var base = ss[S.idx % ss.length];
    var pool = localPool(p);
    var bf = formOf(base.en), bp = predOf(base.en);
    var want = [];
    for (var i = 0; i < pool.length; i++) {
      var x = pool[i];
      if (norm(x.en) === norm(base.en)) continue;
      if (x.form !== bf) continue;
      if (S.gate === 2 && x.pred !== bp) continue;
      if (S.gate === 3 && x.pred === bp) continue;
      want.push(x);
    }
    if (!want.length && S.gate === 3) {
      /* 同句式里换不出别的谓语类型时，退回同句式任意一句，保证第3关总有题 */
      for (var j0 = 0; j0 < pool.length; j0++) {
        var y0 = pool[j0];
        if (norm(y0.en) === norm(base.en)) continue;
        if (y0.form !== bf) continue;
        want.push(y0);
      }
    }
    if (!want.length) {
      for (var j = 0; j < pool.length; j++) {
        if (norm(pool[j].en) !== norm(base.en)) want.push(pool[j]);
      }
    }
    if (!want.length) return base;
    /* 同一篇同一句号，2 关 / 3 关挑过的句子不重复出 */
    var uk = S.pid + '|' + S.idx;
    var ub = S.usedBy || (S.usedBy = {});
    var u = ub[uk] || (ub[uk] = []);
    var cand = want.filter(function (x) { return u.indexOf(norm(x.en)) < 0; });
    if (!cand.length) cand = want;
    var pick = cand[(S.idx * 7 + (S.gate === 2 ? 3 : 11)) % cand.length];
    u.push(norm(pick.en));
    return { en: pick.en, zh: pick.zh, who: '', src: pick.src, form: pick.form };
  }

  function newQ() {
    var s = curSent();
    if (!s) { S.view = 'paper'; return paint(); }
    var parts = chunksOf(s.en);
    var order = parts.map(function (w, i) { return i; });
    /* 打乱：保证不是原顺序 */
    for (var i = order.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = order[i]; order[i] = order[j]; order[j] = t;
    }
    var same = true;
    for (var k = 0; k < order.length; k++) if (order[k] !== k) { same = false; break; }
    if (same && order.length > 1) { order.push(order.shift()); }
    G = { sent: s, parts: parts, order: order, picked: [], judge: null, pins: pinPlan(s.en, parts) };
    paint();
  }

  function paintGate(body, ttl, tp) {
    var p = PASS[S.pid];
    if (!p || !G) { S.view = 'paper'; return paint(); }
    var ss = sentsOf(p);
    if (ttl) ttl.textContent = '📝 ' + (typeNameOf(p.type)) + ' · ' + (S.gate === 1 ? '顺序排原句' : (S.gate === 2 ? '换语法点' : '换句式'));
    if (tp) tp.innerHTML = (S.gate === 1
      ? '看中文，把词块按原句顺序摆好。'
      : (S.gate === 2 ? '同语法点换一题：句式相同、谓语类型也相同，从真题 / 新编原文里挑，标出处。' : '换句式换一题：句式相同，但谓语类型换成另一种（否定、助动词、情态等），标出处。'))
      + ' <b>' + (S.idx % Math.max(1, ss.length) + 1) + ' / ' + ss.length + '</b>'
      + (G && G.pins && G.pins.length ? '<br>这一句超过 10 个词，架子上先钉了 <b>' + G.pins.length + '</b> 个位置，剩下的自己摆。' : '');

    /* 关卡切换 */
    var gs = document.createElement('div');
    gs.className = 'zpGate';
    [1, 2, 3].forEach(function (n) {
      var b = document.createElement('button');
      b.className = 'g' + (S.gate === n ? ' on' : '');
      b.textContent = (n === 1 ? '① 顺序排原句' : (n === 2 ? '② 换语法点' : '③ 换句式'));
      b.onclick = function () { S.gate = n; S.idx = 0; newQ(); };
      gs.appendChild(b);
    });
    body.appendChild(gs);

    /* 出处 */
    var srcLine = document.createElement('div');
    srcLine.className = 'zpwk';
    srcLine.innerHTML = '出处：' + esc(G.sent.src || (p.src + ' · ' + (p.title || p.tag || '')))
      + (G.sent.form ? ('　句式：' + (FORM_CN[G.sent.form] || '')) : '');
    body.appendChild(srcLine);

    /* 中文提示 */
    var zh = document.createElement('div');
    zh.className = 'zpZh';
    zh.innerHTML = (G.sent.who ? '<span class="who">' + esc(G.sent.who) + '</span>' : '') + esc(G.sent.zh || '这一句暂无中文，先照英文原句排。');
    body.appendChild(zh);

    /* 作答行 */
    var ansRow = document.createElement('div');
    ansRow.className = 'zpRow zpAns';
    ansRow.id = 'zpAnsRow';
    body.appendChild(ansRow);

    /* 待选区 */
    var poolRow = document.createElement('div');
    poolRow.className = 'zpRow';
    poolRow.id = 'zpPoolRow';
    body.appendChild(poolRow);

    /* 按钮 */
    var bar = document.createElement('div');
    bar.className = 'zpBar';
    var bUndo = document.createElement('button');
    bUndo.className = 'zpBtn'; bUndo.id = 'zpUndo'; bUndo.textContent = '退一个';
    bUndo.onclick = function () { if (G.judge) return; if (G.picked.length) { G.picked.pop(); drawQ(); } };
    var bCheck = document.createElement('button');
    bCheck.className = 'zpBtn main'; bCheck.id = 'zpCheck'; bCheck.textContent = '看看对不对';
    bCheck.onclick = function () { judgeQ(); };
    var bNext = document.createElement('button');
    bNext.className = 'zpBtn'; bNext.id = 'zpNext'; bNext.textContent = '下一句 ›';
    bNext.onclick = function () {
      S.idx++;
      progSet(S.pid, S.idx);
      newQ();
    };
    bar.appendChild(bUndo); bar.appendChild(bCheck); bar.appendChild(bNext);
    body.appendChild(bar);

    /* 反馈区 */
    var fb = document.createElement('div');
    fb.className = 'zpFb'; fb.id = 'zpFb';
    body.appendChild(fb);

    var back = document.createElement('div');
    back.className = 'zpBar';
    var bBack = document.createElement('button');
    bBack.className = 'zpBtn'; bBack.textContent = '‹ 回题面';
    bBack.onclick = function () { S.view = 'paper'; paint(); };
    back.appendChild(bBack);
    body.appendChild(back);

    drawQ();
  }

  function drawQ() {
    var ansRow = $('zpAnsRow'), poolRow = $('zpPoolRow');
    if (!ansRow || !poolRow || !G) return;
    ansRow.innerHTML = ''; poolRow.innerHTML = '';
    var pins = G.pins || [], i;
    if (!G.picked.length && !pins.length) {
      var ph = document.createElement('span');
      ph.style.cssText = 'font-size:13px;color:#c9b6a0;padding:6px 4px;';
      ph.textContent = '点下面词块，按原句顺序摆进来';
      ansRow.appendChild(ph);
    }
    /* 钉住的位置固定在架子上，其余位置按填的顺序落格 */
    var slot = 0;
    for (i = 0; i < G.parts.length; i++) {
      if (pins.indexOf(i) >= 0) {
        var pb = document.createElement('button');
        pb.className = 'zpTk pin';
        pb.textContent = G.parts[i];
        pb.disabled = true;
        ansRow.appendChild(pb);
      } else if (slot < G.picked.length) {
        (function (at, pi) {
          var b = mkTk(G.parts[pi], 'got');
          b.onclick = function () { if (G.judge || b.dataset.held) { delete b.dataset.held; return; } G.picked.splice(at, 1); drawQ(); };
          ansRow.appendChild(b);
        })(slot, G.picked[slot]);
        slot++;
      } else {
        var sp = document.createElement('span');
        sp.className = 'zpSlot';
        sp.textContent = '＿';
        ansRow.appendChild(sp);
        slot++;
      }
    }
    G.order.forEach(function (pi) {
      if (G.picked.indexOf(pi) >= 0 || pins.indexOf(pi) >= 0) return;
      var b = mkTk(G.parts[pi], '');
      bindHold(b, G.parts[pi]);
      b.onclick = function () {
        if (b.dataset.held) { delete b.dataset.held; return; }
        if (G.judge) return;
        G.picked.push(pi); drawQ();
      };
      poolRow.appendChild(b);
    });
  }

  function mkTk(txt, cls) {
    var b = document.createElement('button');
    b.className = 'zpTk' + (cls ? ' ' + cls : '');
    b.textContent = txt;
    return b;
  }

  function judgeQ() {
    if (!G || G.judge) return;
    var pins = G.pins || [], i;
    var free = 0;
    for (i = 0; i < G.parts.length; i++) if (pins.indexOf(i) < 0) free++;
    var fb = $('zpFb');
    /* 没摆满先不判对错，只提醒还差几个位置 */
    if (G.picked.length < free) {
      if (fb) fb.innerHTML = '<span class="no">× 还差 ' + (free - G.picked.length) + ' 个位置，先摆满再检查。</span>';
      return;
    }
    var mine = [], slot = 0;
    for (i = 0; i < G.parts.length; i++) {
      if (pins.indexOf(i) >= 0) mine.push(G.parts[i]);
      else { mine.push(G.parts[G.picked[slot]]); slot++; }
    }
    var ok = norm(mine.join(' ')) === norm(G.parts.join(' '));
    G.judge = ok ? 1 : 0;
    if (fb) {
      if (ok) {
        fb.innerHTML = '<span class="ok">' + (pins.length ? '✓ 架子搭好了，空也填对了。' : '✓ 摆对了。') + '</span>'
          + '<span class="std">对，这一句成立了。</span>'
          + '<span class="std">' + esc(G.sent.en) + '</span>';
      } else {
        var k = -1;
        for (i = 0; i < G.parts.length; i++) {
          if (norm(mine[i]) !== norm(G.parts[i])) { k = i; break; }
        }
        if (k < 0) k = 0;
        fb.innerHTML = '<span class="no">× 第 ' + (k + 1) + ' 个位置不对：这里要放「' + esc(G.parts[k]) + '」，你放的是「' + esc(mine[k] || '空') + '」。</span>'
          + '<span class="std">原句：' + esc(G.sent.en) + '</span>';
      }
    }
    var ansRow = $('zpAnsRow');
    if (ansRow) ansRow.querySelectorAll('.zpTk').forEach(function (b) { b.classList.remove('got'); b.classList.add(ok ? 'ok' : 'no'); });
    var c = $('zpCheck'); if (c) c.disabled = true;
    if (ok) progSet(S.pid, (S.idx || 0) + 1);
  }

  /* ============ 入口绑定 ============ */
  function bindEntry() {
    var btn = $('btnZKPass');
    if (btn) btn.onclick = function () { resetCache(); S = { view: 'types', type: null, pid: null, gate: 1, idx: 0 }; G = null; openZK(); };
    var x = $('zkPassClose');
    if (x) x.onclick = closeZK;
    var m = $('zkPassMask');
    if (m) m.addEventListener('click', function (e) { if (e.target === m) closeZK(); });
    var cnt = $('numZKPass');
    if (cnt) {
      var n = ORDER.filter(function (pid) { return PASS[pid]; }).length;
      cnt.textContent = String(n);
    }
  }

  /* 暴露给验收脚本（只读） */
  window.__ZKPass = {
    open: openZK,
    close: closeZK,
    get state() { return S; },
    get quest() { return G; },
    types: TYPES,
    pids: ORDER.slice(),
    sentCount: function (pid) { return PASS[pid] ? sentsOf(PASS[pid]).length : 0; },
    readLetters: function (pid) {
      var r = readOf(PASS[pid]);
      return r ? r.letters.map(function (L) {
        return { k: L.k, title: L.title, parts: (L.parts || []).length, sents: (L.parts || []).map(function (x) { return (x.sents || []).length; }), quiz: (L.quiz || []).length };
      }) : [];
    },
    pins: function () { return G && G.pins ? G.pins.slice() : []; },
    pinPlan: pinPlan,
    poolSize: function () { return xpool().length; },
    paint: paint,
    draw: drawQ,
    judge: judgeQ,
    newQ: newQ,
    resetCache: resetCache
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindEntry);
  else bindEntry();
})();
