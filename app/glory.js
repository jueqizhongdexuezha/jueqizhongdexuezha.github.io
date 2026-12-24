/* app/glory.js —— 20261224 光辉岁月
   · 20261224 主站移植：从中考版原样搬来，只把 S.en / ZK_CN 取词改成主站口径；
     独立键 sq_glbook_v1 / sq_glstat_v1，主程序旧键一个不碰。
   四个标签的第四个：把「单词复习 / 句子本 / 学情报告」并成一层，再挂上里程碑与每轮一句话。
   原则：只读主程序的存档（window.__ZW），自己只用两个键：
     sq_glbook_v1  句子本（造对的 / 造错的）
     sq_glstat_v1  总账（首次日期、每日练习量、里程碑、战报、待决草稿）
   不改 sq_* 任何旧键，不碰点读页与真题闯关数据。 */
(function () {
  "use strict";

  var KB = "sq_glbook_v1", KS = "sq_glstat_v1";
  var R_MAX = 400, W_MAX = 200, ROUND_MAX = 30;

  var $ = function (id) { return document.getElementById(id); };
  function zw() { return window.__ZW || null; }
  function mainSt() { var z = zw(); return (z && z.st) || {}; }
  function cnOf(id) { var C = window.ZK_CN || {}; return C[id] || ""; }
  /* 主站版适配：主站句子没有 en 字段，英文要从词块 ans 拼；中文在 S.cn 上，没有 ZK_CN 这张表 */
  function senEn(S) {
    if (!S) return "";
    if (S.en) return String(S.en);
    var a = S.ans || [], o = [], i;
    for (i = 0; i < a.length; i++) o.push(a[i] && a[i].w ? a[i].w : "");
    return o.join(" ").replace(/\s+/g, " ").trim();
  }
  function senCn(S) { return (S && S.cn) ? String(S.cn) : ""; }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function ymd(ts) { var d = new Date(ts); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hhmm(ts) { var d = new Date(ts); return pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function dayDiff(a, b) {
    if (!a || !b) return 0;
    var x = a.split("-"), y = b.split("-");
    return Math.round((new Date(+y[0], +y[1] - 1, +y[2]) - new Date(+x[0], +x[1] - 1, +x[2])) / 86400000);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function load(k, def) { try { var v = localStorage.getItem(k); if (v) return JSON.parse(v); } catch (e) {} return def; }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ================= 数据 ================= */
  var book = null, stat = null;

  function bookGet() {
    if (book) return book;
    book = load(KB, null) || {};
    if (!book.r || !book.r.length && !book.rN) book.r = book.r || [];
    book.r = book.r || []; book.w = book.w || [];
    if (typeof book.rN !== "number") book.rN = book.r.length;
    if (typeof book.wN !== "number") book.wN = book.w.length;
    return book;
  }
  function bookSave() { save(KB, book); }

  function statGet() {
    if (stat) return stat;
    stat = load(KS, null) || {};
    stat.first = stat.first || today();
    stat.day = stat.day || {};          /* yyyy-mm-dd -> 当天练了几句 */
    stat.ms = stat.ms || {};            /* 已达成的里程碑 */
    stat.rounds = stat.rounds || [];    /* 已存的战报，最新在前 */
    if (typeof stat.comboBest !== "number") stat.comboBest = 0;
    if (typeof stat.streakBest !== "number") stat.streakBest = 0;
    if (typeof stat.fixBest !== "number") stat.fixBest = 0;
    if (typeof stat.bestRound !== "number") stat.bestRound = 0;
    if (typeof stat.bestRoundN !== "number") stat.bestRoundN = 0;
    if (!stat.lastCls) stat.lastCls = "";
    if (typeof stat.fixRun !== "number") stat.fixRun = 0;
    if (!stat.round) stat.round = { win: 0, cls: {}, n: 0 };   /* 正在进行的一轮 */
    if (typeof stat.curCombo !== "number") stat.curCombo = 0;
    return stat;
  }
  function statSave() { save(KS, stat); }

  function bump(ts) {
    var d = ymd(ts || Date.now());
    stat.day[d] = (stat.day[d] || 0) + 1;
    /* 连续练习天数：今天头一回就算一次；昨天练过就接上，断了从 1 重起 */
    if (stat.lastDay !== d) {
      var gap = stat.lastDay ? dayDiff(stat.lastDay, d) : 0;
      stat.curStreak = (stat.lastDay && gap === 1) ? (stat.curStreak | 0) + 1 : 1;
      stat.lastDay = d;
      if (stat.curStreak > (stat.streakBest | 0)) stat.streakBest = stat.curStreak;
    }
  }

  /* ================= 错因四类 ================= */
  var PREP = ("in on at of to for with by from about into onto over under after before during "
    + "across through among between without like as since until than off up down out around against toward towards because").split(" ");
  var STOP = ("the a an his her my your our their its it he she they we i you and or but this that these those there here very also then when what").split(" ");
  var BE = "be is am are was were been being".split(" ");
  var AUX = ("do does did don doesn didn have has had will would can could shall should may might must "
    + "isn aren wasn weren isn't aren't wasn't weren't don't doesn't didn't").split(" ");
  function inSet(set, w) {
    w = String(w || "").toLowerCase().replace(/[^a-z']/g, "");
    if (!w) return false;
    for (var i = 0; i < set.length; i++) if (set[i] === w) return true;
    return false;
  }
  function stem(w) {
    w = String(w || "").toLowerCase().replace(/[^a-z]/g, "");
    return w.replace(/(ing|ed|es|s)$/, "");
  }
  /* 归到四类：时态 / 被动系表 / 介词搭配 / 短语语序 */
  function clsOf(S, pairs) {
    var i, p, want, got, allWant = [], sawBe = 0, sawPrep = 0, sawStem = 0, sawAux = 0;
    for (i = 0; i < pairs.length; i++) {
      p = pairs[i]; want = p.want; got = p.got;
      if (inSet(PREP, want) || inSet(PREP, got)) sawPrep++;
      if (inSet(BE, want) || inSet(BE, got)) sawBe++;
      if (inSet(AUX, want) || inSet(AUX, got)) sawAux++;
      if (want && got && stem(want) && stem(want) === stem(got)) sawStem++;
    }
    if (sawPrep) return "prep";
    if (sawBe) {
      /* 该填 be 却没填（或填错）→ 被动/系表；be 与 be 互相错位 → 时态 */
      var bePairs = 0, beMis = 0;
      for (i = 0; i < pairs.length; i++) {
        if (inSet(BE, pairs[i].want)) {
          bePairs++;
          if (!pairs[i].got || !inSet(BE, pairs[i].got)) beMis++;
        }
      }
      if (bePairs && beMis) return "becop";
      return "tense";
    }
    if (sawStem || sawAux) return "tense";
    /* 兜底：看这份句库自带的主维度标注（L5 语态 / L2 时态），再不行按短语语序 */
    var tags = (S && S.tags) || [], hasL5 = 0, hasL2 = 0;
    for (i = 0; i < tags.length; i++) {
      if (String(tags[i]).indexOf("L5") === 0) hasL5 = 1;
      if (String(tags[i]).indexOf("L2") === 0) hasL2 = 1;
    }
    if (hasL5) return "becop";
    if (hasL2) return "tense";
    /* 错位多且没有维度标注，按短语语序算 */
    if (pairs.length >= 3) return "phrase";
    return "phrase";
  }
  var CLS = {
    tense: "时态",
    becop: "被动系表",
    prep: "介词搭配",
    phrase: "短语语序"
  };
  var CLS_ORDER = ["tense", "becop", "prep", "phrase"];

  /* ================= 引用（主程序调用） ================= */
  function onWin(S) {
    if (!S || !S.id) return;
    statGet(); bookGet();
    var t = Date.now();
    var rec = { id: S.id, en: senEn(S), cn: senCn(S), kp: S.kp || "", sk: skOf(S), ts: t };
    /* 同一句以前错过 → 从错的挪到对的 */
    var k, hit = -1;
    for (k = 0; k < book.w.length; k++) if (book.w[k].id === S.id) { hit = k; break; }
    if (hit >= 0) book.w.splice(hit, 1);
    var dup = -1;
    for (k = 0; k < book.r.length; k++) if (book.r[k].id === S.id) { dup = k; break; }
    if (dup >= 0) book.r.splice(dup, 1);
    book.r.unshift(rec);
    if (book.r.length > R_MAX) book.r.length = R_MAX;
    book.rN++;
    bookSave();

    /* 连对 / 补漏 */
    stat.curCombo++;
    if (stat.curCombo > stat.comboBest) stat.comboBest = stat.curCombo;
    if (stat.lastCls) {
      stat.fixRun++;
      if (stat.fixRun > stat.fixBest) stat.fixBest = stat.fixRun;
    }
    stat.round.win++;
    bump(t);
    statSave();
    msSweep();
  }
  /* 批二③：真题闯关作文篇「照着写一句」写对了，直接记进句迹
     和 onWin 口径一致：一条一句、重复不叠加，counts 只加 rN */
  function addOut(en, cn, from) {
    en = String(en || '').replace(/\s+/g, ' ').trim();
    if (!en) return false;
    statGet(); bookGet();
    var t = Date.now(), k, dup = -1;
    var low = en.toLowerCase();
    for (k = 0; k < book.r.length; k++) {
      if (String(book.r[k].en || '').toLowerCase() === low) { dup = k; break; }
    }
    if (dup >= 0) return false;   /* 同一句只记一条，重复写不再加 */
    var sk = "";
    try {
      var words = en.split(' ');
      sk = skOf({ ans: words.map(function (w) { return { w: w }; }) });
    } catch (e) { sk = ""; }
    book.r.unshift({ id: 'out-' + t.toString(36), en: en, cn: cn || '', kp: '作文',
      sk: sk, ts: t, out: 1, from: from || '' });
    if (book.r.length > R_MAX) book.r.length = R_MAX;
    book.rN++;
    bookSave();
    stat.curCombo++;
    if (stat.curCombo > stat.comboBest) stat.comboBest = stat.curCombo;
    stat.round.win++;
    bump(t);
    statSave();
    msSweep();
    return true;
  }
  function onLose(S, pairs) {
    if (!S || !S.id) return;
    statGet(); bookGet();
    var t = Date.now(), cls = clsOf(S, pairs || []);
    var rec = { id: S.id, en: senEn(S), cn: senCn(S), kp: S.kp || "", cls: cls,
      idx: (pairs && pairs[0] && typeof pairs[0].i === "number") ? pairs[0].i : -1,
      ws: badWordsOf(pairs || []), ts: t };
    var hit = -1, k;
    for (k = 0; k < book.w.length; k++) if (book.w[k].id === S.id) { hit = k; break; }
    if (hit >= 0) {
      /* 同一句反复错，只留一条，次数记在 n 上，归因以第一次为准 */
      book.w[hit].n = (book.w[hit].n || 1) + 1;
      book.w[hit].ts = t;
    } else {
      rec.n = 1;
      book.w.unshift(rec);
      if (book.w.length > W_MAX) book.w.length = W_MAX;
      book.wN++;
    }
    bookSave();

    stat.curCombo = 0;
    if (stat.lastCls !== cls) { stat.fixRun = 0; stat.lastCls = cls; }
    stat.round.cls[cls] = (stat.round.cls[cls] || 0) + 1;
    stat.round.n++;
    bump(t);
    statSave();
    msSweep();
  }
  function onRoundEnd(ok, okFirst, n) {
    statGet();
    n = n || 10;
    /* 页面判题的 gstat.ok 是权威数；没传时才退回自己记的数 */
    var win = (ok === 0 || ok) ? (ok | 0) : (stat.round.win | 0), cls = stat.round.cls || {};
    var rate = n ? Math.round(win / n * 100) : 0;
    var last = stat.rounds.length ? stat.rounds[0] : null;
    var one;
    if (!last && !stat.pend) {
      one = "这轮 <b>" + n + "</b> 句，对 <b>" + win + "</b> 句。第一份战报，从这儿起算。";
    } else {
      var base = last ? last.ok : (stat.pend ? stat.pend.ok : win);
      var d = win - base;
      if (d > 0) one = "这轮 <b>" + n + "</b> 句，对 <b>" + win + "</b> 句，比上回多 <b>" + d + "</b> 句。";
      else if (d === 0) one = "这轮 <b>" + n + "</b> 句，对 <b>" + win + "</b> 句，跟上回齐平。";
      else one = "这轮 <b>" + n + "</b> 句，对 <b>" + win + "</b> 句，比上回少 <b>" + (-d) + "</b> 句，慢一点也算走。";
    }
    stat.pend = {
      ts: Date.now(), n: n, ok: win, okFirst: okFirst | 0, rate: rate,
      cls: { tense: cls.tense | 0, becop: cls.becop | 0, prep: cls.prep | 0, phrase: cls.phrase | 0 },
      one: one
    };
    stat.round = { win: 0, cls: {}, n: 0 };
    statSave();
  }

  /* ================= 里程碑 ================= */
  var MS = [
    { k: "ten", ch: "连", n: "十连", t: "一次连对 10 句", v: function (d) { return d.comboBest; } },
    { k: "word", ch: "百", n: "百词", t: "焐热满 100 词", v: function (d) { return d.words; } },
    { k: "week", ch: "七", n: "一周不断", t: "连着练 7 天", v: function (d) { return d.streakBest; } },
    { k: "moon", ch: "月", n: "满月", t: "来过 30 天", v: function (d) { return d.days; } },
    { k: "fix", ch: "补", n: "补漏人", t: "同一类错因连对 5 题", v: function (d) { return d.fixBest; } },
    { k: "fin", ch: "收", n: "收尾", t: "一轮走完正确率过 85%", v: function (d) { return d.bestRound; } }
  ];
  function MS_GOAL(k) { return { ten: 10, word: 100, week: 7, moon: 30, fix: 5, fin: 85 }[k] || 1; }
  function msCtx() {
    var s = mainSt();
    statGet();
    var words = 0, h = s.hit || {}, k;
    for (k in h) if (h.hasOwnProperty(k) && h[k] > 0) words++;
    var best = stat.bestRound;
    return {
      comboBest: stat.comboBest,
      words: words,
      streakBest: Math.max(stat.streakBest | 0, stat.curStreak | 0, s.streak | 0),
      days: dayDiff(stat.first, today()) + 1,
      fixBest: stat.fixBest,
      bestRound: best
    };
  }
  function msSweep() {
    statGet();
    var d = msCtx(), i, m, v, g, changed = 0;
    for (i = 0; i < MS.length; i++) {
      m = MS[i];
      if (stat.ms[m.k]) continue;
      v = m.v(d); g = MS_GOAL(m.k);
      if (v >= g) { stat.ms[m.k] = today(); m.just = 1; changed = 1; }
    }
    if (changed) statSave();
  }
  function msSvg(m, on) {
    var c = on ? "#96782f" : "#c7b8a1";
    var c2 = on ? "#9d7f3c" : "#d6c8b2";
    return '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">'
      + '<circle cx="17" cy="17" r="14.2" fill="' + (on ? "#ece2cd" : "#f2ebdd") + '" stroke="' + c + '" stroke-width="1.2"/>'
      + '<circle cx="17" cy="17" r="11" fill="none" stroke="' + c2 + '" stroke-width=".7"/>'
      + '<text x="17" y="21.6" text-anchor="middle" font-size="12" font-family="inherit" fill="' + c + '">' + m.ch + "</text>"
      + "</svg>";
  }

  /* ================= 一级页 ================= */
  var IC = {
    fire: '<svg class="ic" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#96784a" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">'
      + '<path d="M20.5 8.5c3.8 5.8 7.6 8.2 7.6 13.6a7.6 7.6 0 0 1-15.2 0c0-3.4 1.6-5.6 3.4-7.6"/>'
      + '<path d="M20.2 21c1.9 2.6 3.7 3.7 3.7 5.7a3.8 3.8 0 0 1-7.6 0c0-1.9 1.9-2.9 3.9-5.7"/>'
      + '<path d="M13.5 35h13"/></svg>',
    trace: '<svg class="ic" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#96784a" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">'
      + '<path d="M6 27.5c5-1.2 6.6-10.5 11.4-10.5 4.4 0 4.4 7.4 8.6 7.4 3.4 0 4.6-4 7.5-9.4"/>'
      + '<circle cx="6" cy="27.5" r="1.9" fill="#f2ebdd"/><circle cx="17.4" cy="17" r="1.9" fill="#f2ebdd"/>'
      + '<circle cx="26" cy="24.4" r="1.9" fill="#f2ebdd"/><circle cx="33.5" cy="15" r="1.9" fill="#f2ebdd"/></svg>',
    seal: '<svg class="ic" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#96784a" stroke-width="1.3" stroke-linecap="round">'
      + '<circle cx="20" cy="20" r="13"/>'
      + '<path d="M14 13.5v13M20 13.5v13M26 13.5v13" stroke-width="1.1"/>'
      + '<path d="M12 27.5h16"/></svg>'
  };

  function renderHome() {
    statGet(); bookGet();
    var s = mainSt(), d = msCtx();
    var days = d.days, words = d.words, sent = book.rN | 0;
    var stre = Math.max(stat.streakBest | 0, stat.curStreak | 0, s.streak | 0);
    var h = [];
    h.push('<div class="glAcct">');
    h.push('<div class="cell"><div class="n">' + days + '<i>天</i></div><div class="k">来了这么久</div></div>');
    h.push('<div class="cell"><div class="n">' + words + '<i>词</i></div><div class="k">焐热的词</div></div>');
    h.push('<div class="cell"><div class="n">' + sent + '<i>句</i></div><div class="k">写对的句子</div></div>');
    h.push('<div class="cell"><div class="n">' + stre + '<i>天</i></div><div class="k">最长连练</div></div>');
    h.push("</div>");

    var pend = stat.pend;
    var owe = (book.w.length | 0);
    if (owe) h.push('<button class="glHint" data-act="open" data-v="report">还有 <b>' + owe + '</b> 处没摸透，点开看是哪些 ›</button>');
    h.push('<div class="glCards">');
    var dueN = 0;
    try { if (window.__SRS) dueN = window.__SRS.dueCount() | 0; } catch (e) {}
    h.push(card("word", IC.fire, "词火",
      "单词复习 · 把词一点点焐热" + (dueN ? " · 今天该复习 " + dueN + " 个" : ""),
      dueN ? String(dueN) : ""));
    h.push(card("sentence", IC.trace, "句迹", "句子本 · 你写对的每一句都留了痕", owe ? "欠" + owe : ""));
    h.push(card("report", IC.seal, "战报", "学情报告 · 每一轮都算数", pend ? "待记" : ""));
    h.push("</div>");

    /* 30 天小柱图 */
    var max = 1, i, dk, vals = [];
    for (i = 29; i >= 0; i--) {
      var dt = new Date(); dt.setDate(dt.getDate() - i);
      dk = dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate());
      var v = stat.day[dk] | 0;
      vals.push(v); if (v > max) max = v;
    }
    h.push('<div class="glBarsWrap"><div class="glBarsHead"><b>最近 30 天</b><span>每天练几句，柱子就有多高</span></div><div class="glBars">');
    for (i = 0; i < vals.length; i++) {
      var hh = vals[i] ? Math.max(3, Math.round(vals[i] / max * 26)) : 2;
      h.push('<i class="' + (i === vals.length - 1 && vals[i] ? "on" : "") + '" style="height:' + hh + 'px"></i>');
    }
    h.push("</div></div>");

    /* 里程碑 */
    var got = 0, mh = [];
    for (i = 0; i < MS.length; i++) {
      var on = !!stat.ms[MS[i].k];
      if (on) got++;
      mh.push('<div class="m' + (on ? " on" : "") + '" title="' + esc(MS[i].t) + '">' + msSvg(MS[i], on)
        + '<div class="mn">' + MS[i].n + "</div></div>");
    }
    h.push('<div class="glMsWrap"><div class="glMsHead">里程碑<span>已亮 ' + got + " / " + MS.length + "</span></div><div class=\"glMs\">" + mh.join("") + "</div></div>");

    $("gloryHome").innerHTML = h.join("");
  }
  function card(k, ic, t1, t2, dot) {
    return '<button class="glCard" data-act="open" data-v="' + k + '">' + ic
      + '<span class="tx"><span class="t1">' + t1 + '</span><span class="t2">' + t2 + "</span></span>"
      + (dot ? '<span class="dot">' + dot + "</span>" : "")
      + '<span class="go">›</span></button>';
  }

  /* ================= 二级页 ================= */
  function showHome() {
    state.l2 = "";
    $("gloryHome").style.display = "";
    $("gloryL2").style.display = "none";
    $("reviewPage").style.display = "none";
    $("glBody").style.display = "";
    renderHome();
    askPending();
  }
  function openL2(k) {
    state.l2 = k;
    if (k !== "word") $("gloryL2").className = "";
    $("gloryHome").style.display = "none";
    $("gloryL2").style.display = "flex";
    if (k === "word") {
      $("gloryL2").className = "nobg";
      $("glBody").style.display = "none";
      $("reviewPage").style.display = "flex";
      $("glL2Title").innerHTML = "词火<span>单词复习 · 把词一点点焐热</span>";
      try { var z = zw(); if (z && z.rvEnter) z.rvEnter(); } catch (e) {}
      hideAsk();
    } else {
      $("reviewPage").style.display = "none";
      $("glBody").style.display = "";
      $("glL2Title").innerHTML = k === "sentence"
        ? "句迹<span>句子本 · 你写对的每一句都留了痕</span>"
        : "战报<span>学情报告 · 每一轮都算数</span>";
      hideAsk();
      if (k === "sentence") { state.seg = state.seg || "r"; state.pick = {}; renderSentence(); }
      else { renderReport(); }
    }
    window.scrollTo(0, 0);
  }
  function openWord() { openL2("word"); }

  /* ---- 句迹 ---- */
  function renderSentence() {
    bookGet();
    var seg = state.seg === "w" ? "w" : "r";
    state.pick = state.pick || {};
    var list = seg === "r" ? book.r : book.w;
    var h = [];
    h.push('<div class="glSeg">');
    h.push('<button data-act="seg" data-v="r" class="' + (seg === "r" ? "on" : "") + '">造对的 <b>' + (book.rN | 0) + "</b></button>");
    h.push('<button data-act="seg" data-v="w" class="' + (seg === "w" ? "on" : "") + '">造错的 <b>' + (book.wN | 0) + "</b></button>");
    h.push("</div>");

    /* 造错的：按四类错因分组，点一类只看一类 */
    if (seg === "w" && book.w.length) {
      var fc = { all: book.w.length }, fi;
      for (fi = 0; fi < book.w.length; fi++) {
        var c0 = book.w[fi].cls || "phrase";
        fc[c0] = (fc[c0] || 0) + 1;
      }
      var cur = state.cls || "all";
      h.push('<div class="glOps" style="margin-bottom:6px">');
      h.push('<button data-act="cls" data-v="all" class="' + (cur === "all" ? "on" : "") + '">全部 ' + fc.all + "</button>");
      for (fi = 0; fi < CLS_ORDER.length; fi++) {
        var ck = CLS_ORDER[fi];
        if (!fc[ck]) continue;
        h.push('<button data-act="cls" data-v="' + ck + '" class="' + (cur === ck ? "on" : "") + '">' + CLS[ck] + " " + fc[ck] + "</button>");
      }
      h.push("</div>");
    }

    var nSel = 0, k;
    for (k in state.pick) if (state.pick.hasOwnProperty(k) && state.pick[k]) nSel++;
    h.push('<div class="glOps">');
    if (seg === "r") {
      h.push('<button data-act="sum"' + (list.length ? "" : " disabled") + ">总结成功经验</button>");
      h.push('<button data-act="quiz" data-v="5"' + (list.length ? "" : " disabled") + ">随机抽考 5 句</button>");
      h.push('<button data-act="quiz" data-v="10"' + (list.length ? "" : " disabled") + ">随机抽考 10 句</button>");
    } else {
      h.push('<button data-act="requeue"' + (nSel ? "" : " disabled") + ">选中的回炉（" + nSel + "）</button>");
      h.push('<button data-act="quiz" data-v="5"' + (list.length ? "" : " disabled") + ">随机抽考 5 句</button>");
    }
    h.push('<button data-act="del"' + (nSel ? "" : " disabled") + (state.delArm ? ' style="border-color:#c98f6a;color:#a26236"' : "") + ">"
      + (state.delArm ? "再点一次就删（" + nSel + "）" : "删掉不看的（" + nSel + "）") + "</button>");
    h.push("</div>");

    h.push('<div id="glSum"></div>');
    var view = list;
    if (seg === "w" && state.cls && state.cls !== "all") {
      view = list.filter(function (x) { return (x.cls || "phrase") === state.cls; });
    }
    if (!view.length) {
      h.push('<div class="glEmpty">' + (seg === "r"
        ? "还没有写对的句子。<br>去「造句」写对一句，这儿就留一条痕。"
        : "还没有写错的句子。<br>错了不怕，错了才轮到这儿。") + "</div>");
    } else {
      h.push('<div class="glList">');
      for (k = 0; k < view.length; k++) {
        var it = view[k], on = !!state.pick[it.id];
        h.push('<div class="glItem">');
        h.push('<input class="ck" type="checkbox" data-act="pick" data-v="' + esc(it.id) + '"' + (on ? " checked" : "") + ">");
        h.push('<div class="bd"><div class="en">' + esc(it.en) + "</div>");
        if (it.cn) h.push('<div class="cn">' + esc(it.cn) + "</div>");
        h.push('<div class="mt">' + hhmm(it.ts) + (it.n > 1 ? " · 错过 " + it.n + " 次" : "")
          + (it.idx >= 0 && seg === "w" ? " · 错在第 " + (it.idx + 1) + " 格" : "") + "</div></div>");
        if (seg === "w") h.push('<span class="cls">' + (CLS[it.cls] || "其他") + "</span>");
        h.push("</div>");
      }
      h.push("</div>");
    }
    $("glBody").innerHTML = h.join("");
  }
  function resetDelArm() {
    if (state.delArm) { state.delArm = false; }
  }
  function doSeg(v) { state.seg = v === "w" ? "w" : "r"; state.cls = "all"; state.pick = {}; state.delArm = false; renderSentence(); }
  function pickOf() {
    var out = [], k;
    for (k in state.pick) if (state.pick.hasOwnProperty(k) && state.pick[k]) out.push(k);
    return out;
  }
  function togglePick(id) {
    if (!id) return;
    state.pick[id] = !state.pick[id];
    state.delArm = false;
    renderSentence();
  }
  function doDel() {
    var ids = pickOf();
    if (!ids.length) return;
    if (!state.delArm) { state.delArm = true; renderSentence(); return; }
    var seg = state.seg === "w" ? "w" : "r", arr = seg === "r" ? book.r : book.w, keep = [], i;
    for (i = 0; i < arr.length; i++) if (ids.indexOf(arr[i].id) < 0) keep.push(arr[i]);
    if (seg === "r") book.r = keep; else book.w = keep;
    bookSave();
    state.pick = {}; state.delArm = false;
    renderSentence();
  }
  /* 总结成功经验：按这份句库自带的主维度归堆，算出「连着写对几句」 */
  var KD = { L1: "句式", L2: "时态", L3: "词法", L4: "从句", L5: "语态" };
  function doSum() {
    bookGet();
    var arr = book.r, ids = pickOf();
    var use = ids.length ? arr.filter(function (x) { return ids.indexOf(x.id) >= 0; }) : arr;
    if (!use.length) return;
    var g = {}, demo = {}, i, kd, rec;
    for (i = 0; i < use.length; i++) {
      rec = use[i];
      kd = rec.sk;
      if (!kd) {
        var full = (zw() && zw().sentenceById) ? zw().sentenceById(rec.id) : null;
        kd = full ? skOf(full) : "";
      }
      if (!kd) {
        var k0 = String(rec.kp || "").split("-")[0];
        kd = (k0 === "passive" || k0 === "be") ? "pas" : (k0 === "clause" ? "cl" : (k0 === "prep" ? "prep" : "sv"));
      }
      g[kd] = (g[kd] || 0) + 1;
      if (!demo[kd]) demo[kd] = rec.en || "";
    }
    var keys = [], k;
    for (k in g) if (g.hasOwnProperty(k)) keys.push(k);
    keys.sort(function (a, b) { return g[b] - g[a]; });
    var rows = [], best = keys[0], bestN = best ? g[best] : 0;
    for (i = 0; i < keys.length; i++) {
      k = keys[i];
      rows.push('<div class="kv">' + skName(k) + "，已经写对 <b>" + g[k] + "</b> 句。"
        + (demo[k] ? '<div class="dm">' + esc(demo[k]) + "</div>" : "") + "</div>");
    }
    var box = $("glSum");
    if (!box) return;
    box.innerHTML = '<div class="glRep" style="border-color:#d4c19f;background:#efe5d2">'
      + '<div class="hd"><span>总结成功经验</span><span>共 ' + use.length + " 句</span></div>"
      + rows.join("")
      + '<div class="kv" style="margin-top:6px">最稳的是 <b>' + skName(best) + "</b>，一口气攒了 " + bestN + " 句。这一块可以放心了。</div>"
      + "</div>";
    window.scrollTo(0, 0);
  }
  function rand(n) {
    var a = [], i, j, t;
    for (i = 0; i < n; i++) a.push(i);
    for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function doQuiz(n) {
    bookGet();
    var arr = state.seg === "w" ? book.w : book.r;
    if (!arr.length) return;
    var idx = rand(arr.length), ids = [], i;
    for (i = 0; i < Math.min(n, arr.length); i++) ids.push(arr[idx[i]].id);
    doRequeue(ids);
  }
  function doRequeue(ids) {
    if (!ids || !ids.length) return;
    var z = zw();
    hideAsk();
    if (z && z.requeue) {
      var got = z.requeue(ids);
      if (!got) { alert("这几句在真题句库里找不到了，可能已被清掉。"); }
    }
  }

  /* ---- 战报 ---- */
  function renderReport() {
    statGet(); bookGet();
    var h = [], pend = stat.pend;
    var oneTxt = pend ? pend.one : (stat.rounds.length ? stat.rounds[0].one : "");
    h.push('<div class="glRepOne">' + (oneTxt || "还没走完一整轮。写完一组，这儿会有一句话等着你。") + "</div>");

    var r = pend || (stat.rounds.length ? stat.rounds[0] : null);
    if (r) {
      h.push('<div class="glRep"><div class="hd"><span>' + (pend ? "这一轮（还没记）" : "最近一轮") + "</span><span>" + hhmm(r.ts) + "</span></div>");
      h.push('<div class="row">');
      h.push('<div class="c"><b>' + (r.n | 0) + "</b><span>题</span></div>");
      h.push('<div class="c"><b>' + (r.ok | 0) + "</b><span>对</span></div>");
      h.push('<div class="c"><b>' + (r.okFirst | 0) + "</b><span>一次过</span></div>");
      h.push('<div class="c"><b>' + (r.rate | 0) + "%</b><span>正确率</span></div>");
      h.push("</div>");
      var cls = r.cls || {}, k, bad = [], worst = "", worstN = 0;
      for (k in cls) if (cls.hasOwnProperty(k) && cls[k]) {
        bad.push(CLS[k] + " " + cls[k]);
        if (cls[k] > worstN) { worstN = cls[k]; worst = k; }
      }
      h.push('<div class="kv">' + (bad.length ? "错在：" + bad.join(" · ") : "这一轮一个错都没有。") + "</div>");
      if (worst) h.push('<div class="kv">最该补的是 <b>' + CLS[worst] + "</b>，" + worstN + " 处。");
      h.push("</div>");
    }

    /* 还得再摸一遍 */
    var weak = weakWords(6), wrongs = book.w.slice(0, 6);
    h.push('<div class="glSub">还得再摸一遍<span>点词进词火，点句回炉</span></div>');
    if (!weak.length && !wrongs.length) h.push('<div class="glEmpty" style="padding:14px">还没有欠账。错了才会有。</div>');
    else {
      if (weak.length) {
        h.push('<div class="glChips">');
        for (var i = 0; i < weak.length; i++) h.push('<button data-act="focus" data-v="' + esc(weak[i]) + '">' + esc(weak[i]) + "</button>");
        h.push("</div>");
      }
      if (wrongs.length) {
        h.push('<div class="glChips" style="margin-top:6px">');
        for (var j = 0; j < wrongs.length; j++) h.push('<button data-act="requeue1" data-v="' + esc(wrongs[j].id) + '">'
          + esc(String(wrongs[j].en).slice(0, 18)) + (String(wrongs[j].en).length > 18 ? "…" : "") + "</button>");
        h.push("</div>");
      } else h.push('<div class="kv" style="color:#a19076">错的句子都清算完了。</div>');
    }

    /* 里程碑条件 */
    h.push('<div class="glSub">里程碑<span>灰的是还没到</span></div>');
    h.push('<div class="glRep"><div class="glMs" style="grid-template-columns:repeat(6,1fr)">');
    for (var m = 0; m < MS.length; m++) {
      var on = !!stat.ms[MS[m].k];
      h.push('<div class="m' + (on ? " on" : "") + '">' + msSvg(MS[m], on) + '<div class="mn">' + MS[m].n + "</div></div>");
    }
    h.push("</div><div class=\"kv\" style=\"margin-top:7px\">");
    for (var q = 0; q < MS.length; q++) h.push(MS[q].n + "：" + MS[q].t + (stat.ms[MS[q].k] ? "（已达成）" : "") + "<br>");
    h.push("</div></div>");

    /* 历史 */
    if (stat.rounds.length > 1) {
      h.push('<div class="glSub">往前的每一轮<span>最多留 30 份</span></div>');
      for (var t = 1; t < stat.rounds.length && t <= 10; t++) {
        var x = stat.rounds[t];
        h.push('<div class="glRep" style="padding:8px 10px"><div class="hd" style="margin-bottom:2px"><span>' + hhmm(x.ts) + "</span><span>"
          + (x.ok | 0) + "/" + (x.n | 0) + " · " + (x.rate | 0) + "%</span></div></div>");
      }
    }
    $("glBody").innerHTML = h.join("");
  }
  /* 只收真正错在位置上的词，一个错句最多留 4 个，别把整句都当薄弱词 */
  /* ================= 句子骨架（写对之后归到哪一类句子上） ================= */
  var SK = {
    pas: "被动句（be + 过去分词）",
    cl: "带从句的句子",
    inf: "带 to do 的句子",
    prep: "带介词短语的句子",
    sp: "主系表",
    sv: "主谓（宾）短句"
  };
  var CONJ = ("that which who whom whose when while because although though if after before since as where how what "
    + "unless until whether").split(" ");
  /* be 后面接这些词时不是被动，是"状态/表语" */
  var NOT_PP = ("away back out in up down over here there ready able afraid sure sorry glad ill well busy free late "
    + "early good bad tired happy sad angry right wrong on off about like").split(" ");
  var PP_IRR = ("done made seen taken given known shown found built kept sent told brought thought caught taught "
    + "left lost held written spoken broken chosen driven eaten fallen forgotten gotten hidden hit hurt put read "
    + "run said sat sold spent stood understood won worn born").split(" ");

  function skOf(S) {
    var a = (S && S.ans) || [], w = [], i, lw, b = -1;
    for (i = 0; i < a.length; i++) w.push(String(a[i] && a[i].w || "").replace(/[^A-Za-z']/g, "").toLowerCase());
    if (!w.length) return "sv";
    for (i = 0; i < w.length; i++) if (inSet(BE, w[i])) { b = i; break; }

    /* 被动：be 后紧跟过去分词形态，且不是 away/ready 这类表语 */
    if (b >= 0 && b + 1 < w.length) {
      var nx = w[b + 1];
      if (!inSet(NOT_PP, nx) && inSet(PREP, nx) === false) {
        if (inSet(PP_IRR, nx) || (/(ed|wn|en|own)$/.test(nx) && nx.length > 3)) return "pas";
      }
    }
    /* 从句：引导词在句中（不是句首），前面不是介词，后面还成句 */
    for (i = 1; i < w.length - 1; i++) {
      lw = w[i];
      if (!inSet(CONJ, lw)) continue;
      if (inSet(PREP, w[i - 1])) continue;
      if (w[i - 1] === "to") continue;
      return "cl";
    }
    /* to do */
    for (i = 0; i < w.length - 1; i++) if (w[i] === "to") return "inf";
    /* 介词短语 */
    for (i = 0; i < w.length; i++) if (inSet(PREP, w[i])) return "prep";
    if (b >= 0) return "sp";
    return "sv";
  }
  function skName(k) { return SK[k] || SK.sv; }

  function badWordsOf(pairs) {
    var out = [], seen = {}, i, w;
    for (i = 0; i < pairs.length && out.length < 4; i++) {
      w = String((pairs[i] && pairs[i].want) || "").replace(/[^A-Za-z']/g, "").toLowerCase();
      if (!w || w.length < 3 || seen[w]) continue;
      if (inSet(PREP, w) || inSet(BE, w) || inSet(AUX, w) || inSet(STOP, w)) continue;
      seen[w] = 1; out.push(w);
    }
    return out;
  }
  function weakWords(n) {
    var cnt = {}, w, i, out = [];
    var arr = bookGet().w;
    for (i = 0; i < arr.length; i++) {
      var ws = arr[i].ws, j;
      if (ws && ws.length) {
        for (j = 0; j < ws.length; j++) {
          w = String(ws[j] || "").replace(/[^A-Za-z']/g, "").toLowerCase();
          if (!w || w.length < 3) continue;
          if (inSet(PREP, w) || inSet(BE, w) || inSet(AUX, w) || inSet(STOP, w)) continue;
          cnt[w] = (cnt[w] || 0) + 1;
        }
        continue;
      }
      /* 老记录没存错位词，退回这句里最像实词的 3 个 */
      var rec = (zw() && zw().sentenceById) ? zw().sentenceById(arr[i].id) : null;
      if (!rec || !rec.ans) continue;
      for (j = 0; j < rec.ans.length; j++) {
        w = String(rec.ans[j].w || "").replace(/[^A-Za-z']/g, "").toLowerCase();
        if (!w || w.length < 4) continue;
        if (inSet(PREP, w) || inSet(BE, w) || inSet(AUX, w) || inSet(STOP, w)) continue;
        cnt[w] = (cnt[w] || 0) + 1;
      }
    }
    var keys = [];
    for (w in cnt) if (cnt.hasOwnProperty(w)) keys.push(w);
    keys.sort(function (a, b) { return cnt[b] - cnt[a]; });
    for (i = 0; i < keys.length && out.length < n; i++) out.push(keys[i]);
    return out;
  }

  /* ---- 存不存 ---- */
  function askPending() {
    statGet();
    var old = $("glAsk"); if (old) old.parentNode.removeChild(old);
    if (!stat.pend) return;
    var d = document.createElement("div");
    d.id = "glAsk"; d.className = "glAsk";
    d.innerHTML = '<div class="q">上次那轮还没记：<b>' + (stat.pend.n | 0) + " 句，对 " + (stat.pend.ok | 0) + " 句</b>。存进战报吗？</div>"
      + '<div class="btns"><button class="main" data-act="save">存</button><button data-act="drop">不留</button></div>';
    document.body.appendChild(d);
  }
  function hideAsk() { var a = $("glAsk"); if (a) a.parentNode.removeChild(a); }
  function doSave() {
    statGet();
    if (stat.pend) {
      stat.rounds.unshift(stat.pend);
      if (stat.rounds.length > ROUND_MAX) stat.rounds.length = ROUND_MAX;
      if ((stat.pend.rate | 0) > stat.bestRound && (stat.pend.n | 0) >= 10) {
        stat.bestRound = stat.pend.rate | 0; stat.bestRoundN = stat.pend.n | 0;
      }
      stat.pend = null;
      statSave(); msSweep();
    }
    hideAsk();
    if (state.l2 === "report") renderReport(); else renderHome();
  }
  function doDrop() {
    statGet();
    stat.pend = null; statSave(); hideAsk();
    if (state.l2 === "report") renderReport(); else renderHome();
  }

  /* ================= 入口 ================= */
  var askShown = false;
  function enter() {
    statGet(); bookGet();
    showHome();
    /* 「上次那轮存不存」一页只问一次，不来回切标签反复弹 */
    if (!askShown) { askShown = true; try { askPending(); } catch (e) {} }
  }

  function doAct(act, v) {
    if (act === "open") {
      if (v === "word") openL2("word");
      else if (v === "sentence") openL2("sentence");
      else openL2("report");
    }
    else if (act === "back") { showHome(); }
    else if (act === "seg") doSeg(v);
    else if (act === "pick") togglePick(v);
    else if (act === "cls") { state.cls = v === "all" ? "all" : v; state.delArm = false; renderSentence(); }
    else if (act === "del") doDel();
    else if (act === "sum") doSum();
    else if (act === "quiz") doQuiz(parseInt(v, 10) || 5);
    else if (act === "requeue") doRequeue(pickOf());
    else if (act === "requeue1") doRequeue([v]);
    else if (act === "focus") { var z = zw(); if (z && z.wordFocus) z.wordFocus(v); }
    else if (act === "save") doSave();
    else if (act === "drop") doDrop();
  }

  function bind() {
    document.addEventListener("click", function (e) {
      var t = e.target;
      while (t && t !== document.body) {
        if (t.getAttribute && t.getAttribute("data-act")) {
          var gp = $("gloryPage");
          if ((gp && gp.contains(t)) || (t.closest && t.closest("#glAsk"))) {
            var act = t.getAttribute("data-act");
            if (act === "pick") { /* 勾选由 change 事件处理，这里只更新内部状态 */ }
            doAct(act, t.getAttribute("data-v") || "");
            e.preventDefault();
            return;
          }
        }
        t = t.parentNode;
      }
    }, false);
    /* 勾选框用 change，避免 click 与 checkbox 默认行为打架 */
    document.addEventListener("change", function (e) {
      var t = e.target;
      if (t && t.getAttribute && t.getAttribute("data-act") === "pick") {
        var gp = $("gloryPage");
        if (gp && gp.contains(t)) { togglePick(t.getAttribute("data-v") || ""); }
      }
    }, false);
  }

  window.GLORY = {
    enter: enter,
    openWord: openWord,
    onWin: onWin,
    onLose: onLose,
    onRoundEnd: onRoundEnd,
    addOut: addOut,
    reload: function () { book = null; stat = null; if (state.l2) { if (state.l2 === "word") {} else if (state.l2 === "sentence") renderSentence(); else renderReport(); } else renderHome(); },
    _dbg: function () { return { book: bookGet(), stat: statGet(), state: state }; }
  };

  var state = { l2: "", seg: "r", cls: "all", pick: {}, delArm: false };
  function init() {
    state = { l2: "", seg: "r", cls: "all", pick: {}, delArm: false };
    bookGet(); statGet(); msSweep();
    try { $("glBack").onclick = function () { showHome(); }; } catch (e) {}
    bind();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, false);
  } else { init(); }
})();
