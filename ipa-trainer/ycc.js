/* ============================================================
   一词之差 —— 主站第 5 标签
   12 关 / 60 组 / 117 词，音频直接读 audio/w/词.mp3（不复制、不转码）
   每对词可记一笔笔记，按「关卡 + 词对」存 localStorage
   整段包在 IIFE 内，不污染 app.js 的作用域
   ============================================================ */
(function () {
  'use strict';

  var DATA = {"levels":[{"id":1,"name":"拉长的 i / 短促的 i","tip":"长一点还是短一点","pairs":[{"a":"eat","b":"it"},{"a":"feet","b":"fit"},{"a":"seat","b":"sit"},{"a":"sheep","b":"ship"},{"a":"leave","b":"live"}]},{"id":2,"name":"大张口 / 小张口","tip":"口张得大还是小","pairs":[{"a":"bad","b":"bed"},{"a":"man","b":"men"},{"a":"had","b":"head"},{"a":"band","b":"bend"},{"a":"than","b":"then"}]},{"id":3,"name":"短 e / 短 i","tip":"两个都短,听中间","pairs":[{"a":"set","b":"sit"},{"a":"left","b":"lift"},{"a":"desk","b":"disk"},{"a":"sense","b":"since"},{"a":"medal","b":"middle"}]},{"id":4,"name":"e 带尾巴 / 干净 e","tip":"前半截不一样","pairs":[{"a":"late","b":"let"},{"a":"pain","b":"pen"},{"a":"wait","b":"wet"},{"a":"sale","b":"sell"},{"a":"taste","b":"test"}]},{"id":5,"name":"e 带尾巴 / 拉长 i","tip":"前半截不一样","pairs":[{"a":"fail","b":"feel"},{"a":"main","b":"mean"},{"a":"same","b":"seem"},{"a":"wake","b":"week"},{"a":"hate","b":"heat"}]},{"id":6,"name":"大张口 a / 中间音","tip":"口张得大还是小","pairs":[{"a":"cap","b":"cup"},{"a":"cat","b":"cut"},{"a":"ran","b":"run"},{"a":"fan","b":"fun"},{"a":"match","b":"much"}]},{"id":7,"name":"欧 / 奥","tip":"收尾不一样","pairs":[{"a":"saw","b":"so"},{"a":"law","b":"low"},{"a":"coast","b":"cost"},{"a":"hall","b":"whole"},{"a":"boat","b":"bought"}]},{"id":8,"name":"s / 咬舌 th","tip":"收尾干不干净","pairs":[{"a":"sin","b":"thin"},{"a":"pass","b":"path"},{"a":"sink","b":"think"},{"a":"sick","b":"thick"},{"a":"sing","b":"thing"}]},{"id":9,"name":"l / r","tip":"开头不一样","pairs":[{"a":"lead","b":"read"},{"a":"lock","b":"rock"},{"a":"long","b":"wrong"},{"a":"light","b":"right"},{"a":"load","b":"road"}]},{"id":10,"name":"ch / sh","tip":"开头不一样","pairs":[{"a":"chip","b":"ship"},{"a":"cash","b":"catch"},{"a":"wash","b":"watch"},{"a":"which","b":"wish"},{"a":"chair","b":"share"}]},{"id":11,"name":"g / k","tip":"开头不一样","pairs":[{"a":"cold","b":"gold"},{"a":"came","b":"game"},{"a":"could","b":"good"},{"a":"class","b":"glass"},{"a":"back","b":"bag"}]},{"id":12,"name":"f / v","tip":"一个轻一个震","pairs":[{"a":"fan","b":"van"},{"a":"few","b":"view"},{"a":"half","b":"have"},{"a":"safe","b":"save"},{"a":"service","b":"surface"}]}],"vol":{"back":1.0,"bad":1.0,"bag":0.871,"band":0.929,"bed":1.0,"bend":0.976,"boat":0.979,"bought":1.0,"came":1.0,"cap":1.0,"cash":1.0,"cat":1.0,"catch":1.0,"chair":0.993,"chip":1.0,"class":0.942,"coast":1.0,"cold":0.956,"cost":1.0,"could":0.957,"cup":1.0,"cut":1.0,"desk":1.0,"disk":1.0,"eat":0.813,"fail":1.0,"fan":1.0,"feel":0.991,"feet":1.0,"few":0.672,"fit":0.912,"fun":0.704,"game":0.922,"glass":1.0,"gold":0.903,"good":0.94,"had":0.996,"half":1.0,"hall":0.897,"hate":0.984,"have":1.0,"head":0.931,"heat":1.0,"it":1.0,"late":1.0,"law":0.744,"lead":1.0,"leave":0.899,"left":0.988,"let":1.0,"lift":0.985,"light":1.0,"live":1.0,"load":0.833,"lock":0.951,"long":1.0,"low":1.0,"main":0.842,"man":0.918,"match":1.0,"mean":1.0,"medal":0.749,"men":0.964,"middle":0.732,"much":0.953,"pain":1.0,"pass":1.0,"path":1.0,"pen":1.0,"ran":1.0,"read":0.831,"right":1.0,"road":0.888,"rock":1.0,"run":0.824,"safe":1.0,"sale":1.0,"same":1.0,"save":0.989,"saw":0.833,"seat":0.97,"seem":0.904,"sell":1.0,"sense":0.964,"service":0.802,"set":0.991,"share":1.0,"sheep":1.0,"ship":1.0,"sick":0.983,"sin":1.0,"since":0.93,"sing":0.908,"sink":0.974,"sit":1.0,"so":0.949,"surface":0.883,"taste":1.0,"test":1.0,"than":0.978,"then":1.0,"thick":0.926,"thin":0.784,"thing":0.987,"think":0.983,"van":1.0,"view":0.896,"wait":0.932,"wake":1.0,"wash":1.0,"watch":0.969,"week":1.0,"wet":1.0,"which":1.0,"whole":0.925,"wish":1.0,"wrong":0.758}};

  var LS_NOTE = 'ycc:notes:v1';
  var LS_BEST = 'ycc:best:v1';
  var AUDIO_DIR = 'audio/w/';
  var WORDS = Object.keys(DATA.vol);

  /* ---------- 存储 ---------- */
  var notes = {};
  var best = {};
  try { notes = JSON.parse(localStorage.getItem(LS_NOTE) || '{}') || {}; } catch (e) { notes = {}; }
  try { best = JSON.parse(localStorage.getItem(LS_BEST) || '{}') || {}; } catch (e) { best = {}; }

  function nk(lvId, a, b) { return lvId + '|' + a + '|' + b; }
  function noteOf(lvId, a, b) { var v = notes[nk(lvId, a, b)]; return typeof v === 'string' ? v : ''; }
  function putNote(k, v) {
    if (!v || !v.trim()) { delete notes[k]; } else { notes[k] = v; }
    try { localStorage.setItem(LS_NOTE, JSON.stringify(notes)); } catch (e) {}
  }
  function putBest(id, sc) {
    if (best[id] == null || sc > best[id]) {
      best[id] = sc;
      try { localStorage.setItem(LS_BEST, JSON.stringify(best)); } catch (e) {}
    }
  }

  /* ---------- 元素 ---------- */
  var elRoot, elHome, elPlay, elRes, elLevels, elBoot, elLvname, elPg, elBar,
      elHint, elCards, elReplay, elNext, elBack, elNoteBtn, elNoteBox, elNoteTa,
      elNoteTip, elNoteClose, elScore, elVerdict, elVtips, elMissed, elHomeBtn, elAgain;
  var mounted = false;
  var started = false;

  /* ---------- 音频 ---------- */
  var audios = {};
  var loadedCnt = 0, ready = false, warmed = false;
  var seqToken = 0;

  function stopAll() {
    seqToken++;
    for (var w in audios) {
      var a = audios[w];
      try { a.pause(); a.currentTime = 0; } catch (e) {}
    }
  }

  function playOne(w) {
    return new Promise(function (resolve) {
      var a = audios[w];
      if (!a) { resolve(); return; }
      try { a.pause(); a.currentTime = 0; } catch (e) {}
      a.volume = (DATA.vol[w] != null ? DATA.vol[w] : 1);
      var done = false;
      function fin() {
        if (done) return; done = true;
        a.removeEventListener('ended', fin);
        clearTimeout(t);
        resolve();
      }
      a.addEventListener('ended', fin);
      var t = setTimeout(fin, 3000);
      var p = a.play();
      if (p && p.catch) p.catch(fin);
    });
  }

  function playSeq(list, gap) {
    var my = ++seqToken;
    return (function step(i) {
      if (my !== seqToken) return Promise.resolve();
      if (i >= list.length) return Promise.resolve();
      return playOne(list[i]).then(function () {
        if (my !== seqToken) return;
        return new Promise(function (r) { setTimeout(r, gap); }).then(function () { return step(i + 1); });
      });
    })(0);
  }

  function warmup() {
    if (warmed) return;
    warmed = true;
    var a = audios[WORDS[0]];
    if (!a) return;
    try {
      a.volume = 0;
      var p = a.play();
      if (p && p.then) {
        p.then(function () {
          setTimeout(function () { try { a.pause(); a.currentTime = 0; a.volume = (DATA.vol[WORDS[0]] != null ? DATA.vol[WORDS[0]] : 1); } catch (e) {} }, 90);
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function tickBoot() {
    loadedCnt++;
    if (elBoot) elBoot.textContent = '装载中 ' + loadedCnt + ' / ' + WORDS.length;
    if (loadedCnt >= WORDS.length) finishBoot();
  }

  function finishBoot() {
    if (ready) return;
    ready = true;
    if (elBoot) {
      elBoot.textContent = '12 关 · 60 组 · ' + WORDS.length + ' 词已就绪';
      elBoot.className = 'y-boot done';
    }
    renderHome();
    setTimeout(warmup, 40);
  }

  function preload() {
    if (elBoot) elBoot.textContent = '装载中 0 / ' + WORDS.length;
    WORDS.forEach(function (w) {
      if (audios[w]) return;
      var a = new Audio(AUDIO_DIR + w + '.mp3');
      a.preload = 'auto';
      (function (au) {
        au.addEventListener('canplaythrough', function once() {
          au.removeEventListener('canplaythrough', once);
          if (au.__ycc) return;
          au.__ycc = 1;
          tickBoot();
        });
        au.addEventListener('error', function () {
          if (au.__ycc) return;
          au.__ycc = 1;
          tickBoot();
        });
        au.load();
      })(a);
      audios[w] = a;
    });
    setTimeout(function () { if (!ready) { loadedCnt = WORDS.length; finishBoot(); } }, 6000);
  }

  /* ---------- 建 DOM ---------- */
  function mount() {
    if (mounted) return;
    mounted = true;
    elRoot = document.getElementById('yccRoot');
    if (!elRoot) return;

    elRoot.innerHTML =
      '<div class="y-home on" id="yHome">'
      +   '<div class="y-hero">'
      +     '<div class="y-h1">一词之差</div>'
      +     '<div class="y-sub">听一个人念一个词，你点出听到的是哪个。<br>点错了，就把这两个词连着放给你听 —— 差在哪儿，自己听出来。<br>每对词下面能「记一笔」，把自己听到的感受写下来，下次还在这儿。</div>'
      +     '<div class="y-boot" id="yBoot">装载中 0 / ' + WORDS.length + '</div>'
      +   '</div>'
      +   '<div class="y-levels" id="yLevels"></div>'
      + '</div>'

      + '<div class="y-play" id="yPlay">'
      +   '<div class="y-top">'
      +     '<button class="y-back" id="yBack">← 返回</button>'
      +     '<div class="y-lvname" id="yLvname"></div>'
      +     '<div class="y-pg" id="yPg"></div>'
      +   '</div>'
      +   '<div class="y-bar"><i id="yBar"></i></div>'
      +   '<div class="y-qarea">'
      +     '<div class="y-hint" id="yHint"></div>'
      +     '<div class="y-cards" id="yCards"></div>'
      +     '<div class="y-notebar"><button class="y-notebtn" id="yNoteBtn">记一笔</button></div>'
      +     '<div class="y-notebox" id="yNoteBox">'
      +       '<textarea id="yNoteTa" rows="3" spellcheck="false" placeholder="听到什么就写什么：更短一点、憋一下再放、尾巴拖长、嘴里有震动…"></textarea>'
      +       '<div class="y-notefoot"><span id="yNoteTip">改完自动存</span><button id="yNoteClose">收起</button></div>'
      +     '</div>'
      +   '</div>'
      +   '<div class="y-ctrl">'
      +     '<button class="y-btn" id="yReplay">再听一次</button>'
      +     '<button class="y-btn pri" id="yNext" style="display:none">下一题</button>'
      +   '</div>'
      + '</div>'

      + '<div class="y-res" id="yRes">'
      +   '<div><span class="y-score" id="yScore">0</span><span class="y-smax"> / 10</span></div>'
      +   '<div class="y-verdict" id="yVerdict"></div>'
      +   '<div class="y-vtips" id="yVtips"></div>'
      +   '<div class="y-missed" id="yMissed" style="display:none"></div>'
      +   '<div class="y-ctrl">'
      +     '<button class="y-btn" id="yHomeBtn">回到关卡</button>'
      +     '<button class="y-btn pri" id="yAgain">再来一轮</button>'
      +   '</div>'
      + '</div>';

    elHome = document.getElementById('yHome');
    elPlay = document.getElementById('yPlay');
    elRes = document.getElementById('yRes');
    elLevels = document.getElementById('yLevels');
    elBoot = document.getElementById('yBoot');
    elLvname = document.getElementById('yLvname');
    elPg = document.getElementById('yPg');
    elBar = document.getElementById('yBar');
    elHint = document.getElementById('yHint');
    elCards = document.getElementById('yCards');
    elReplay = document.getElementById('yReplay');
    elNext = document.getElementById('yNext');
    elBack = document.getElementById('yBack');
    elNoteBtn = document.getElementById('yNoteBtn');
    elNoteBox = document.getElementById('yNoteBox');
    elNoteTa = document.getElementById('yNoteTa');
    elNoteTip = document.getElementById('yNoteTip');
    elNoteClose = document.getElementById('yNoteClose');
    elScore = document.getElementById('yScore');
    elVerdict = document.getElementById('yVerdict');
    elVtips = document.getElementById('yVtips');
    elMissed = document.getElementById('yMissed');
    elHomeBtn = document.getElementById('yHomeBtn');
    elAgain = document.getElementById('yAgain');

    bindEvents();
    renderHome();
  }

  /* ---------- 首页 ---------- */
  function renderHome() {
    if (!elLevels) return;
    var html = '';
    DATA.levels.forEach(function (lv) {
      var sc = best[lv.id];
      var cls = 'none', txt = '—';
      if (sc != null) { cls = sc >= 8 ? 'pass' : 'mid'; txt = sc + '/10'; }
      var nb = 0;
      lv.pairs.forEach(function (p) { if (noteOf(lv.id, p.a, p.b).trim()) nb++; });
      html += '<div class="y-lv' + (ready ? '' : ' lock') + '" data-lv="' + lv.id + '">'
        + '<div class="y-st ' + cls + '">' + txt + '</div>'
        + '<div class="y-no">第 ' + lv.id + ' 关</div>'
        + '<div class="y-nm">' + lv.name + '</div>'
        + '<div class="y-tp">' + lv.tip + '</div>'
        + (nb ? '<div class="y-nb">已记 ' + nb + ' 条</div>' : '')
        + '</div>';
    });
    elLevels.innerHTML = html;
  }

  /* ---------- 关卡 ---------- */
  var cur = null;   // {lv, qs, idx, score, locked, missed, lastWrong, noteKey}

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function startLevel(id) {
    if (!ready) return;
    flushNote();
    var lv = null;
    DATA.levels.forEach(function (x) { if (x.id === id) lv = x; });
    if (!lv) return;

    var qs = [];
    lv.pairs.forEach(function (p, pi) {
      var first = Math.random() < 0.5 ? 'a' : 'b';
      var second = first === 'a' ? 'b' : 'a';
      qs.push({ pi: pi, target: p[first], other: p[second], a: p.a, b: p.b });
      qs.push({ pi: pi, target: p[second], other: p[first], a: p.a, b: p.b });
    });
    shuffle(qs);

    cur = { lv: lv, qs: qs, idx: 0, score: 0, locked: false, missed: [], lastWrong: false, noteKey: '' };
    elHome.classList.remove('on');
    elRes.classList.remove('on');
    elPlay.classList.add('on');
    elLvname.textContent = '第 ' + lv.id + ' 关 · ' + lv.name;
    elReplay.style.display = '';
    elNext.style.display = 'none';
    stopAll();
    showQ();
  }

  function showQ() {
    var q = cur.qs[cur.idx];
    cur.locked = false;
    cur.lastWrong = false;
    elPg.textContent = (cur.idx + 1) + ' / 10';
    elBar.style.width = (cur.idx / 10 * 100) + '%';
    elHint.textContent = '你听到的是哪一个？';
    elHint.style.color = '';
    elNext.style.display = 'none';

    var leftIsA = Math.random() < 0.5;
    var left = leftIsA ? q.a : q.b;
    var right = leftIsA ? q.b : q.a;
    q.left = left; q.right = right;

    elCards.innerHTML = '';
    [left, right].forEach(function (w) {
      var c = document.createElement('div');
      c.className = 'y-card';
      c.dataset.w = w;
      c.textContent = w;
      c.onclick = function () { answer(w, c); };
      elCards.appendChild(c);
    });

    bindNote();

    stopAll();
    setTimeout(function () {
      if (!cur || cur.locked) return;
      playSeq([q.target], 0);
    }, 130);
  }

  function answer(w, el) {
    if (cur.locked) return;
    cur.locked = true;
    var q = cur.qs[cur.idx];
    var cards = [].slice.call(elCards.children);
    cards.forEach(function (c) { c.classList.add('done'); });
    var right = (w === q.target);

    if (right) {
      cur.score++;
      el.classList.add('ok');
      elHint.textContent = '对了';
      elHint.style.color = 'var(--ok)';
      stopAll();
      setTimeout(function () { if (cur && cur.locked) nextQ(); }, 820);
    } else {
      el.classList.add('no');
      cards.forEach(function (c) { if (c.dataset.w === q.target) c.classList.add('reveal'); });
      elHint.textContent = '你听到的是 ' + q.target + ' —— 连着听两遍';
      elHint.style.color = 'var(--bad)';
      var dup = false;
      cur.missed.forEach(function (m) { if (m.pi === q.pi) dup = true; });
      if (!dup) cur.missed.push({ pi: q.pi, a: q.a, b: q.b, target: q.target });
      cur.lastWrong = true;
      elNext.style.display = '';
      playSeq([q.a, q.a, q.b, q.b, q.a, q.b], 430);
    }
  }

  function nextQ() {
    flushNote();
    cur.idx++;
    if (cur.idx >= 10) { finish(); return; }
    showQ();
  }

  function finish() {
    stopAll();
    flushNote();
    var lv = cur.lv, sc = cur.score, missed = cur.missed;
    putBest(lv.id, sc);
    elPlay.classList.remove('on');
    elRes.classList.add('on');

    elScore.textContent = sc;
    var pass = sc >= 8;
    elVerdict.textContent = pass ? '过关' : '还差一点';
    elVerdict.style.color = pass ? 'var(--ok)' : 'var(--warn)';
    elVtips.textContent = pass
      ? '这组的差别你已经吃住了，下一关。'
      : '答对 8 题算过关。听不清就点「再听一次」，别猜。';

    if (missed.length) {
      elMissed.style.display = '';
      elMissed.innerHTML = '<h3>这轮点错的</h3>' + missed.map(function (m) {
        return '<div>' + m.a + ' &nbsp;/&nbsp; ' + m.b + ' &nbsp;—&nbsp; 你漏掉的是 <b>' + m.target + '</b></div>';
      }).join('');
    } else {
      elMissed.style.display = 'none';
    }
    renderHome();
  }

  /* ---------- 笔记 ---------- */
  var saveTimer = null;

  function paintNoteBtn() {
    if (!cur) return;
    var v = elNoteTa.value;
    var has = !!v.trim();
    elNoteBtn.classList.toggle('has', has);
    elNoteBtn.textContent = has ? '已记一笔' : '记一笔';
  }

  function bindNote() {
    flushNote();
    var q = cur.qs[cur.idx];
    cur.noteKey = nk(cur.lv.id, q.a, q.b);
    elNoteTa.value = noteOf(cur.lv.id, q.a, q.b);
    elNoteBox.classList.remove('open');
    elNoteBtn.classList.remove('open');
    elNoteTip.textContent = '改完自动存';
    paintNoteBtn();
  }

  function commitNote(k, v) {
    if (!k) return;
    putNote(k, v);
  }

  function flushNote() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    if (cur && cur.noteKey && elNoteTa) commitNote(cur.noteKey, elNoteTa.value);
  }

  function toggleNote(force) {
    var open = (force != null) ? force : !elNoteBox.classList.contains('open');
    elNoteBox.classList.toggle('open', open);
    elNoteBtn.classList.toggle('open', open);
    if (open) { setTimeout(function () { try { elNoteTa.focus(); } catch (e) {} }, 30); }
  }

  /* ---------- 事件 ---------- */
  function bindEvents() {
    elLevels.addEventListener('click', function (e) {
      var d = e.target.closest('.y-lv');
      if (!d) return;
      if (d.classList.contains('lock')) return;
      startLevel(parseInt(d.dataset.lv, 10));
    });

    elBack.onclick = function () {
      flushNote();
      stopAll();
      cur = null;
      elPlay.classList.remove('on');
      elHome.classList.add('on');
      renderHome();
    };

    elReplay.onclick = function () {
      if (!cur || cur.idx >= 10) return;
      var q = cur.qs[cur.idx];
      stopAll();
      if (cur.lastWrong) playSeq([q.a, q.a, q.b, q.b, q.a, q.b], 430);
      else playSeq([q.target], 0);
    };

    elNext.onclick = function () { if (cur) nextQ(); };

    elHomeBtn.onclick = function () {
      stopAll();
      elRes.classList.remove('on');
      elHome.classList.add('on');
      renderHome();
    };

    elAgain.onclick = function () { if (cur) startLevel(cur.lv.id); };

    elNoteBtn.onclick = function () { toggleNote(); };
    elNoteClose.onclick = function () { toggleNote(false); };

    elNoteTa.addEventListener('input', function () {
      var k = cur && cur.noteKey;
      if (!k) return;
      var v = elNoteTa.value;
      paintNoteBtn();
      elNoteTip.textContent = '正在存…';
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        commitNote(k, v);
        elNoteTip.textContent = v.trim() ? '已存好' : '已清空';
        setTimeout(function () { if (elNoteTip) elNoteTip.textContent = '改完自动存'; }, 1500);
      }, 350);
    });

    // 写笔记时不让空格 / 1 / 2 抢走，避免打字变操作
    ['keydown', 'keyup', 'keypress'].forEach(function (ev) {
      elNoteBox.addEventListener(ev, function (e) { e.stopPropagation(); });
    });

    document.addEventListener('keydown', function (e) {
      if (!elPlay.classList.contains('on') || !cur) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') { e.preventDefault(); elReplay.click(); }
      else if (e.code === 'Enter' && elNext.style.display !== 'none') { e.preventDefault(); nextQ(); }
      else if (e.code === 'Digit1' || e.code === 'Numpad1') { var c1 = elCards.children[0]; if (c1 && !cur.locked) c1.click(); }
      else if (e.code === 'Digit2' || e.code === 'Numpad2') { var c2 = elCards.children[1]; if (c2 && !cur.locked) c2.click(); }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopAll();
    });
  }

  /* 标签监听必须在 mount 之前就绑上（mount 本身由首次进入触发） */
  function bindTabWatch() {
    var tabs = document.getElementById('tabs');
    if (!tabs) return;
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-view]');
      if (!b) return;
      if (b.getAttribute('data-view') === 'ycc') enter();
      else { if (mounted) stopAll(); }
    });
    window.addEventListener('beforeunload', function () { if (mounted) flushNote(); });
  }

  function enter() {
    if (!mounted) mount();
    if (!started) { started = true; preload(); }
  }

  /* ---------- 启动 ---------- */
  function boot() {
    bindTabWatch();
    // 容器在 index.html 里就位；若用户已经停在「一词之差」标签上，直接进
    var v = document.getElementById('v-ycc');
    if (v && v.classList.contains('on')) enter();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__YCC_TEST = {
    data: DATA,
    isReady: function () { return ready; },
    noteOf: noteOf,
    notes: function () { return notes; },
    best: function () { return best; },
    cur: function () { return cur; },
    start: function (id) { enter(); startLevel(id); },
    enter: enter
  };
})();
