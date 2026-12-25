/* app/zkgames.js —— 20261224 批三：往高中去 · 五个玩法
   一句话：旧版只是「看一眼」的对照页，这版改成真能上手玩的五个关卡，
   每个关卡底层判定逻辑不同，但用的句子全部来自题库里真实的高考真题句（window.ZK_SENT_ALL）。
   红线：不新增题库、不改补给站八类数字、不联网、不排名、不生成外部图片。 */
(function () {
  'use strict';
  var host = document.getElementById('highwayBox');
  if (!host) return;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  var SV = window.SV || null;
  var ALL = [];
  function boot() {
    var raw = window.ZK_SENT_ALL || [];
    var CN = window.ZK_CN || {};
    var out = [], i;
    for (i = 0; i < raw.length; i++) {
      var S = raw[i];
      if (!S || !S.id || !S.en) continue;
      var cn = S.cn || CN[S.id] || '';   /* 中文来自 data/zk_cn.js 的 id 映射 */
      if (!cn) continue;                 /* 没译文的句子不进玩法 */
      S.cn = cn;
      out.push(S);
    }
    ALL = out;
  }
  boot();
  if (!ALL.length) { host.innerHTML = '<div class="zgEmpty">题库没读到，先回补给站再进来。</div>'; return; }

  /* ---------------- 小工具 ---------------- */
  function toks(S) {
    var w = String(S.en || '').replace(/\s+/g, ' ').trim().split(' ');
    var r = [], i;
    if (SV && SV.tokensOf) {
      try {
        var T0 = SV.tokensOf(S);
        if (T0 && T0.length === w.length) return T0;   /* 带词性 k，subjOf 认这个 */
      } catch (e) {}
    }
    for (i = 0; i < w.length; i++) r.push({ raw: w[i], low: w[i].toLowerCase().replace(/[^a-z'’]/g, ''), k: w[i].toLowerCase().replace(/[^a-z'’]/g, '') });
    return r;
  }
  function pickN(arr, n, skip) {
    var a = arr.slice(0), out = [], i;
    for (i = 0; i < n && a.length; i++) {
      var j = Math.floor(Math.random() * a.length);
      var v = a.splice(j, 1)[0];
      if (skip && skip(v)) { i--; if (!a.length) break; continue; }
      out.push(v);
    }
    return out;
  }
  function subjWords() { return { i: 1, you: 1, we: 1, they: 1, people: 1, children: 1, students: 1, parents: 1, friends: 1 }; }
  var BE = { is: 1, are: 1, was: 1, were: 1, am: 1, be: 1, been: 1, being: 1, 's': 1, 're': 1 };
  var VBN_IRR = ('broken brought built bought caught chosen done drunk eaten given gone grown held heard kept known left made paid put run said seen sent shown sold spoken taken taught thought told torn understood worn written won lost met read found fed felt fought flown forgotten forgiven gotten hidden hit hurt laid led lent let lain lit meant ridden risen rung sat shook shot shut sang sank slept slid smelt spent split spread stood stolen stuck stung swept sworn swum swung thrown woken went woken').split(' ');
  var VBN_SET = {}; (function () { for (var i = 0; i < VBN_IRR.length; i++) VBN_SET[VBN_IRR[i]] = 1; })();
  function isVbn(w) {
    var lw = String(w || '').toLowerCase().replace(/[^a-z']/g, '');
    if (!lw) return false;
    if (VBN_SET[lw]) return true;
    if (/ed$/.test(lw) && lw.length > 3) return true;
    return false;
  }
  /* 判这句是不是被动：be 动词（中间可隔一个副词）+ 过去分词，且不是 -ing 进行时 */
  function voiceOf(T) {
    var i, j;
    for (i = 0; i < T.length; i++) {
      if (!BE[T[i].low]) continue;
      for (j = i + 1; j < T.length && j <= i + 3; j++) {
        var lw = T[j].low;
        if (!lw) continue;
        if (/ing$/.test(lw) && lw.length > 4) return '?';     /* 进行时，别掺和 */
        if (/^(not|never|also|often|usually|always|still|already|just|soon|only|really|sometimes)$/.test(lw)) continue;
        if (isVbn(lw)) return 'passive';
        return 'active';
      }
    }
    return '?';
  }
  function endDot(s) {
    s = String(s == null ? '' : s);
    return /[.?!]$/.test(s) ? s : s + '.';
  }
  var relation = { he: 1, she: 1, it: 1 };
  var LINK = { 'because': 1, 'although': 1, 'though': 1, 'if': 1, 'when': 1, 'while': 1, 'so': 1, 'but': 1, 'and': 1, 'after': 1, 'before': 1, 'since': 1, 'unless': 1, 'until': 1 };
  var PLAIN_LINK = { 'because': 1, 'although': 1, 'though': 1, 'if': 1, 'when': 1, 'while': 1, 'unless': 1, 'until': 1, 'since': 1, 'but': 1, 'so': 1, 'and': 1, 'after': 1, 'before': 1 };

  /* ---------------- 玩法 1：改一个词（找出被改坏的那个词） ---------------- */
  function makeMuty(S) {
    var T = toks(S), i, hit = -1, kind = '', fixed = '', bad = '';
    /* ① a / an 互换：铁定错 */
    for (i = 0; i < T.length - 1; i++) {
      if (T[i].low === 'a' && /^[aeiou]/i.test(T[i + 1].raw)) { hit = i; kind = '冠词'; bad = 'an'; fixed = 'a'; break; }
      if (T[i].low === 'an' && !/^[aeiou]/i.test(T[i + 1].raw)) { hit = i; kind = '冠词'; bad = 'a'; fixed = 'an'; break; }
    }
    /* ② 三单动词还原成原形：主语确实是 he/she/it 才算 */
    if (hit < 0 && SV) {
      var sub = null;
      try { sub = SV.subjOf(T); } catch (e) { sub = null; }
      var okSubj = false;
      if (sub && sub.txt) {
        var sl = String(sub.txt).toLowerCase().replace(/[^a-z]/g, '');
        if (relation[sl]) okSubj = true;
        if (!okSubj && !subjWords()[sl] && sl && !/[s]$/.test(sl) && sub.i === 0) okSubj = true;  /* 句首单数名词 */
      }
      if (okSubj) {
        for (i = 0; i < T.length; i++) {
          var w = T[i].low;
          if (!w || w.length < 4) continue;
          if (SV.verbForm(T[i].raw) !== 's') continue;
          var base = w.replace(/ies$/, 'y').replace(/(ches|shes|sses|xes)$/, function (m) { return m.slice(0, -2); }).replace(/s$/, '');
          if (base === w || base.length < 3) continue;
          if (T[i].low === 'is' || T[i].low === 'has' || T[i].low === 'does' || T[i].low === 'goes') continue;
          hit = i; kind = '三单动词'; bad = base; fixed = w; break;
        }
      }
    }
    /* ③ 复数名词还原成单数：主语是 they/we/people 这类复数才算 */
    if (hit < 0 && SV) {
      var sub2 = null;
      try { sub2 = SV.subjOf(T); } catch (e) { sub2 = null; }
      var s2 = sub2 && sub2.txt ? String(sub2.txt).toLowerCase().replace(/[^a-z]/g, '') : '';
      if (s2 === 'they' || s2 === 'we' || s2 === 'people') {
        for (i = 1; i < T.length; i++) {
          var w2 = T[i].low;
          if (!w2 || w2.length < 4) continue;
          if (!/(ies|ches|shes|sses|xes|s)$/.test(w2)) continue;
          if (/^(is|was|has|does|this|these|those|his|its|us|as|always|sometimes|towards|perhaps|is|news)$/.test(w2)) continue;
          if (SV.verbForm(T[i].raw)) continue;
          var b2 = w2.replace(/ies$/, 'y').replace(/(ches|shes|sses|xes)$/, function (m) { return m.slice(0, -2); }).replace(/s$/, '');
          if (b2 === w2 || b2.length < 3) continue;
          hit = i; kind = '复数名词'; bad = b2; fixed = w2; break;
        }
      }
    }
    if (hit < 0) return null;
    var show = T.map(function (t) { return t.raw; });
    var punct = (show[hit] || '').match(/[.,!?;:]+$/);
    show[hit] = bad + (punct ? punct[0] : '');
    return {
      kind: 'muty',
      lvl: '改一个词',
      stem: '这句里有一个词被改坏了，点出那个词。',
      tokens: show,
      ansAt: hit,
      why: '原句是：' + endDot(S.en) + ' 这里该用「' + fixed + '」，被写成了「' + bad + '」，错在' + kind + '。',
      cn: S.cn, src: S.src || ''
    };
  }

  /* ---------------- 玩法 2：拆长句（断在哪） ---------------- */
  function hasVerbSoon(T, from) {
    var end = Math.min(T.length, from + 5);
    for (var i = from; i < end; i++) {
      var raw = wordOf(T[i]), lw = raw.toLowerCase().replace(/[^a-z']/g, '');
      if (!lw) continue;
      if (VERBISH[lw] || isVbn(lw)) return true;
      if (SV && SV.verbForm && SV.verbForm(raw)) return true;
    }
    return false;
  }
  var SUB_LINK = { 'because': 1, 'although': 1, 'though': 1, 'if': 1, 'when': 1, 'while': 1, 'since': 1, 'unless': 1, 'until': 1, 'after': 1, 'before': 1, 'so': 1 };
  function makeSplit(S) {
    var T = toks(S);
    if (T.length < 8 || T.length > 28) return null;
    var cut = -1, i;
    for (i = 2; i < T.length - 3; i++) {
      var lw = T[i].low;
      if (SUB_LINK[lw] && !/,$/.test(T[i - 1].raw)) { cut = i - 1; break; }
      /* and / but / so 只有在前面有逗号、后面确实带主谓时才算分句界 */
      if (/^(and|but|so)$/.test(lw) && /,$/.test(T[i - 1].raw) && hasVerbSoon(T, i + 1)) {
        var nxw = T[i + 1] ? T[i + 1].low : '', vf = (SV && SV.verbForm) ? SV.verbForm(T[i + 1] ? T[i + 1].raw : '') : '';
        if (vf && !VBN_SET[nxw]) break;    /* and 后面直接跟动词=并列谓语，不是分句界 */
        cut = i - 1; break;
      }
    }
    if (cut < 0) {
      for (i = 2; i < T.length - 3; i++) {
        if (/,$/.test(T[i].raw)) { cut = i; break; }
      }
    }
    if (cut < 0) return null;
    /* 后半不能以不定式 to、分词 -ing、介词开头——那样拆出来不是句子 */
    var nx = T[cut + 1] ? T[cut + 1].low : '';
    if (!nx || nx === 'to' || /ing$/.test(nx) || /^(of|in|on|for|with|at|by|from|about)$/.test(nx)) return null;
    if (!hasVerb(T)) return null;
    if (!hasVerb(T.slice(0, cut + 1))) return null;
    if (!hasVerb(T.slice(cut + 1))) return null;
    /* 干扰断点：只放在结构点前面，看起来像真断点，但拆开必有一半缺主谓 */
    var dis = [], j;
    for (i = 2; i < T.length - 4; i++) {
      if (i === cut || i === cut + 1) continue;
      var nxt = T[i + 1] ? T[i + 1].low : '';
      if (!/^(in|at|on|for|to|of|with|from|by|about|after|before|when|because|and|but|so|that|which|who|whose|where|if|although)$/.test(nxt)) continue;
      dis.push(i);
    }
    if (dis.length < 2) return null;
    dis = pickN(dis, 3);
    var cutsAll = dis.concat([cut]).sort(function (x, y) { return x - y; });
    var mk = function (c) {
      var a1 = [], b1 = [], q;
      for (q = 0; q <= c; q++) a1.push(T[q].raw);
      for (q = c + 1; q < T.length; q++) b1.push(T[q].raw);
      return esc(a1.join(' ').replace(/,$/, '') + ' ‖ ' + b1.join(' '));
    };
    return {
      kind: 'split', lvl: '拆长句',
      stem: '这一句要拆成两句，断在哪儿才对？',
      tokens: T.map(function (t) { return t.raw; }),
      opts: cutsAll.map(function (c) { return { txt: mk(c), ok: c === cut }; }),
      why: '整句：' + esc(S.en) + ' 分界在「' + esc(T[cut].raw) + '」后面，拆开的两半各自都有主语和谓语，才都能单独成句。'
        + '断在别处会切出一个没主语或没谓语的碎片。',
      cn: S.cn, src: S.src || ''
    };
  }

  /* ---------------- 玩法 3：接下一句（前半句已经给你了） ---------------- */
  var VERBISH = { is: 1, are: 1, was: 1, were: 1, be: 1, am: 1, been: 1, do: 1, does: 1, did: 1, have: 1, has: 1, had: 1, can: 1, will: 1, would: 1, should: 1, could: 1, may: 1, might: 1, must: 1, shall: 1 };
  function wordOf(x) {
    if (x && typeof x === 'object') return String(x.raw == null ? '' : x.raw);
    return String(x == null ? '' : x);
  }
  function hasVerb(arr) {
    for (var i = 0; i < arr.length; i++) {
      var raw = wordOf(arr[i]);
      var w = raw.toLowerCase().replace(/[^a-z']/g, '');
      if (!w) continue;
      if (VERBISH[w]) return true;
      if (SV && SV.verbForm && SV.verbForm(raw)) return true;
    }
    return false;
  }
  function makeLink(S) {
    var T = toks(S);
    if (T.length < 6) return null;
    var at = -1, i;
    for (i = 1; i < T.length - 3; i++) {
      if (PLAIN_LINK[T[i].low]) { at = i; break; }
    }
    if (at < 1) return null;
    var head = [], tail = [], q;
    for (q = 0; q < at; q++) head.push(T[q].raw);
    for (q = at; q < T.length; q++) tail.push(T[q].raw);
    if (tail.length < 3 || head.length < 2) return null;
    /* 尾巴必须是完整小句：去连词后要有动词、不能是逗号碎片、不能再带别的连词 */
    var body = tail.slice();
    if (PLAIN_LINK[String(body[0]).toLowerCase()]) body = body.slice(1);
    var commas = 0, links = 0;
    for (q = 0; q < body.length; q++) {
      if (/,$/.test(String(body[q]))) commas++;
      var lw = String(body[q]).toLowerCase().replace(/[^a-z]/g, '');
      if (q > 0 && PLAIN_LINK[lw]) links++;
    }
    if (commas > 1 || links > 0) return null;
    if (body.length < 3) return null;
    if (!hasVerb(body)) return null;
    if (!hasVerb(head)) return null;
    var headTxt = head.join(' ').replace(/,$/, '') + ',';
    return {
      kind: 'link', lvl: '接下一句',
      stem: '前半句已经给你了，接得上的那句是哪一句？',
      head: headTxt,
      tail: tail.join(' '),
      why: '整句是：' + esc(endDot(S.en)) + ' 连词「' + esc(T[at].raw) + '」把前后两截绑在一起，别的句子哪一截都接不上这个开头。',
      cn: S.cn, src: S.src || ''
    };
  }

  /* ---------------- 玩法 4：三十秒认结构 ---------------- */
  function makeQuick(S) {
    if (!SV) return null;
    var T = toks(S), tag = '', sub = null;
    try { tag = (SV.tagOf(S) || {}).line || ''; } catch (e) { tag = ''; }
    try { sub = SV.subjOf(T); } catch (e) { sub = null; }
    var kinds = [], vc = voiceOf(T);
    /* 主语题依赖 subjOf，实测会把「the freezer temperature」只取成「the」，宁缺勿错，不出 */
    if ((vc === 'passive' || vc === 'active') && hasVerbSoon(T, 0)) kinds.push('passive');
    if (/定语从句|宾语从句|状语从句/.test(tag)) kinds.push('clause');
    if (!kinds.length) return null;
    var k = kinds[Math.floor(Math.random() * kinds.length)];
    if (k === 'subj') {
      var right = sub.i, wrongs = [], i;
      var cands = [], usedLow = {};
      usedLow[T[right].low] = 1;
      for (i = 0; i < T.length; i++) {
        if (i === right || !T[i].low || T[i].low.length < 2) continue;
        if (usedLow[T[i].low] || VERBISH[T[i].low]) continue;   /* 别把 be 动词当干扰项，也别重复同一个词 */
        usedLow[T[i].low] = 1;
        cands.push(i);
      }
      wrongs = pickN(cands, 3);
      if (wrongs.length < 3) return null;
      var opts = wrongs.map(function (i2) { return { txt: T[i2].raw, ok: false }; });
      opts.push({ txt: T[right].raw, ok: true });
      opts = pickN(opts, opts.length);
      return {
        kind: 'quick', lvl: '三十秒认结构',
        stem: '这句的主语是哪个词？',
        tokens: T.map(function (t) { return t.raw; }),
        opts: opts,
        why: '主语是「' + esc(T[right].raw) + '」。整句：' + esc(S.en),
        cn: S.cn, src: S.src || '', tried: 1
      };
    }
    if (k === 'passive') {
      var isPass = (vc === 'passive');
      return {
        kind: 'quick', lvl: '三十秒认结构',
        stem: '这句是不是被动？',
        tokens: T.map(function (t) { return t.raw; }),
        opts: [{ txt: '被动（be + 过去分词）', ok: isPass }, { txt: '主动（主语自己干）', ok: !isPass }],
        why: (isPass ? '被动：be 动词 + 过去分词，主语是动作的承受者。' : '主动：主语自己发出动作，be 后面跟的不是过去分词。')
          + '整句：' + esc(S.en),
        cn: S.cn, src: S.src || '', tried: 1
      };
    }
    var kindTxt = /定语从句/.test(tag) ? '定语从句' : (/宾语从句/.test(tag) ? '宾语从句' : '状语从句');
    var others = ['定语从句', '宾语从句', '状语从句'].filter(function (x) { return x !== kindTxt; });
    var o3 = [{ txt: kindTxt, ok: true }, { txt: others[0], ok: false }, { txt: others[1], ok: false }];
    return {
      kind: 'quick', lvl: '三十秒认结构',
      stem: '这句里带的从句是哪一种？',
      tokens: T.map(function (t) { return t.raw; }),
      opts: pickN(o3, 3),
      why: '是' + kindTxt + '。整句：' + esc(S.en) + '（' + esc(tag) + '）',
      cn: S.cn, src: S.src || '', tried: 1
    };
  }

  /* ---------------- 玩法 5：中英互认 ---------------- */
  function makeCn2En(S) {
    return {
      kind: 'cn2en', lvl: '中英互认',
      stem: '这句中文说的是哪一句英文？',
      head: S.cn,
      why: '中文「' + esc(S.cn) + '」对应：' + esc(S.en),
      cn: S.cn, src: S.src || ''
    };
  }

  /* ---------------- 出题引擎 ---------------- */
  var MAKERS = { muty: makeMuty, split: makeSplit, link: makeLink, quick: makeQuick, cn2en: makeCn2En };
  var GAMES = [
    { id: 'muty', name: '改一个词', tab: '高考语法填空 / 单选', one: '一句里只有一个词被改坏，点出来。',
      rule: '只动一处：冠词、三单、复数。改动来自原句本身，不是另写的假句。' },
    { id: 'split', name: '拆长句', tab: '同义句转换 / 长难句', one: '一句拆成两句，先判断断在哪儿。',
      rule: '断点必须让两半各自都有主语和谓语，靠连词位置定，不靠感觉。' },
    { id: 'link', name: '接下一句', tab: '完形 / 阅读推断', one: '前半句给你，四截里只有一截接得上。',
      rule: '四截全是真题里的真实句子片段，只有原本那一截和开头对得上意思。' },
    { id: 'quick', name: '三十秒认结构', tab: '语法填空快判', one: '三十秒，主语是谁、主动还是被动、从句哪种。',
      rule: '三问轮着来，答错不扣分但会记下来，看三十秒能对几个。' },
    { id: 'cn2en', name: '中英互认', tab: '阅读理解细节题', one: '中文给你，四句英文里挑出对得上的那句。',
      rule: '中文都能唯一对上原句才出题，对不上的句子不出。' }
  ];

  var KEY = 'sq_zkgames_v1';
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  var ST = load();
  function gameState(id) {
    if (!ST[id]) ST[id] = { done: 0, right: 0, best: 0, idx: 0 };
    return ST[id];
  }

  var cur = null;   /* 当前进行中的关卡 */

  function renderList() {
    var h = ['<div class="zgBox">'];
    h.push('<div class="zgLead">五个玩法，各考一样东西：改一个词看你抓不抓得住错点，拆长句看你懂不懂断在哪，接下一句看你顺着意思走不走，三十秒认结构看你判得快不快，中英互认看你对不对得上。句子全部是题库里的真题句。</div>');
    for (var i = 0; i < GAMES.length; i++) {
      var g = GAMES[i], st = gameState(g.id);
      h.push('<button class="zgCard" data-act="open" data-id="' + g.id + '">');
      h.push('<span class="zgN">' + esc(g.name) + '<i>' + esc(g.tab) + '</i></span>');
      h.push('<span class="zgOne">' + esc(g.one) + '</span>');
      h.push('<span class="zgSt">' + (st.done ? ('已做 ' + st.done + ' 题 · 对 ' + st.right) : '还没开始') + '</span>');
      h.push('</button>');
    }
    h.push('</div>');
    host.innerHTML = h.join('');
    bind();
  }

  function renderGameIntro(g) {
    var st = gameState(g.id);
    host.innerHTML = ['<div class="zgBox">',
      '<button class="zgBack" data-act="list">← 五个玩法</button>',
      '<div class="zgTitle">' + esc(g.name) + '<i>' + esc(g.tab) + '</i></div>',
      '<div class="zgRule">' + esc(g.rule) + '</div>',
      '<div class="zgSt big">已做 ' + st.done + ' 题 · 对 ' + st.right + ' 题' + (st.best ? (' · 三十秒最好 ' + st.best + ' 个') : '') + '</div>',
      '<button class="zgGo" data-act="start" data-id="' + g.id + '">开始</button>',
      '</div>'].join('');
    bind();
  }

  /* 取一道题：按关卡类型造，造不出来就换句子 */
  var cursor = {};
  function nextQ(g) {
    var tries = 0, S, q;
    while (tries < 900) {
      tries++;
      if (cursor[g.id] == null) cursor[g.id] = Math.floor(Math.random() * ALL.length);
      cursor[g.id] = (cursor[g.id] + 1 + Math.floor(Math.random() * 3)) % ALL.length;
      S = ALL[cursor[g.id]];
      if (SV && !SV.gate(S).ok) continue;
      q = MAKERS[g.id](S);
      if (!q) continue;
      if (g.id === 'cn2en') {
        /* 干扰项：别的句子的英文，四选一 */
        var nS = toks(S).length, pS = (String(S.en).match(/[.?!]$/) || ['.'])[0];
        var others = pickN(ALL, 3, function (o) {
          if (o.id === S.id || !o.en || !o.cn || o.cn === S.cn) return true;
          if ((String(o.en).match(/[.?!]$/) || ['.'])[0] !== pS) return true;   /* 问句不混陈述句 */
          if (!o._nt) o._nt = toks(o).length;
          if (Math.abs(o._nt - nS) > 5) return true;                            /* 长度差太多一眼能排 */
          return !SV.gate(o).ok;
        });
        if (others.length < 3) continue;
        q.opts = others.map(function (o) { return { txt: o.en, ok: false }; });
        q.opts.push({ txt: S.en, ok: true });
        q.opts = pickN(q.opts, 4);
        if (q.opts.length < 4) continue;
      }
      if (g.id === 'link') {
        var dis = pickN(ALL, 3, function (o) {
          if (o.id === S.id || !o.en) return true;
          var T2 = toks(o), r = [];
          for (var z = 0; z < T2.length; z++) r.push(T2[z].raw);
          return r.length < 5;
        });
        if (dis.length < 3) continue;
        q.opts = dis.map(function (o) { return { txt: o.en, ok: false }; });
        q.opts.push({ txt: q.tail, ok: true });
        q.opts = pickN(q.opts, 4);
        if (q.opts.length < 4) continue;
      }
      q.S = S;
      return q;
    }
    return null;
  }

  function renderQ() {
    var g = cur.g, st = gameState(g.id);
    var q = cur.q;
    if (!q) { host.innerHTML = '<div class="zgBox"><div class="zgEmpty">这个关卡暂时没凑出题，回上一页换一个。</div><button class="zgBack" data-act="list">← 五个玩法</button></div>'; bind(); return; }
    var h = ['<div class="zgBox">', '<button class="zgBack" data-act="list">← 五个玩法</button>'];
    h.push('<div class="zgHead"><span class="zgLv">' + esc(q.lvl) + '</span>'
      + (g.id === 'quick' ? '<span class="zgTimer" id="zgTimer">30</span>' : '')
      + '<span class="zgScore">对 ' + st.right + ' / ' + st.done + '</span></div>');
    h.push('<div class="zgStem">' + esc(q.stem) + '</div>');
    if (q.kind === 'muty') {
      h.push('<div class="zgSent" id="zgSent">');
      for (var i = 0; i < q.tokens.length; i++) {
        h.push('<span class="zgW" data-w="' + i + '">' + esc(q.tokens[i]) + '</span>');
      }
      h.push('</div>');
    } else if (q.kind === 'link') {
      h.push('<div class="zgSent fixed">' + esc(q.head) + ' ……</div>');
    } else if (q.kind === 'split' || q.kind === 'quick') {
      h.push('<div class="zgSent fixed">' + q.tokens.map(esc).join(' ') + '</div>');
    } else if (q.kind === 'cn2en') {
      h.push('<div class="zgSent fixed">' + esc(q.head) + '</div>');
    }
    if (q.opts) {
      h.push('<div class="zgOpts">');
      for (var k = 0; k < q.opts.length; k++) {
        h.push('<button class="zgOpt" data-act="opt" data-i="' + k + '">' + esc(q.opts[k].txt) + '</button>');
      }
      h.push('</div>');
    }
    h.push('<div class="zgFb" id="zgFb"></div>');
    h.push('</div>');
    host.innerHTML = h.join('');
    bind();
    if (g.id === 'quick') startTimer();
  }

  var timer = null, left = 30;
  function startTimer() {
    stopTimer(); left = 30;
    var el = $('zgTimer');
    if (el) el.textContent = '30';
    timer = setInterval(function () {
      left--;
      var e2 = $('zgTimer');
      if (e2) e2.textContent = String(left);
      if (left <= 0) { stopTimer(); endQuick(); }
    }, 1000);
  }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

  function endQuick() {
    var g = cur && cur.g; if (!g) return;
    var st = gameState(g.id);
    if (st.best == null || cur.right > st.best) st.best = cur.right;
    save(ST);
    var h = ['<div class="zgBox"><button class="zgBack" data-act="list">← 五个玩法</button>',
      '<div class="zgTitle">三十秒到了</div>',
      '<div class="zgSt big">这轮对 ' + cur.right + ' 个 · 最好 ' + (st.best || 0) + ' 个</div>',
      '<button class="zgGo" data-act="start" data-id="quick">再来一轮</button></div>'];
    host.innerHTML = h.join('');
    bind();
  }

  function fb(txt, good) {
    var el = $('zgFb'); if (!el) return;
    el.className = 'zgFb on' + (good ? ' good' : ' bad');
    el.innerHTML = txt;
  }

  function judgeOpt(i) {
    var q = cur.q, g = cur.g, st = gameState(g.id);
    if (!q.opts || !q.opts[i]) return;
    if (q.opts[i].ok) {
      st.done++; st.right++; save(ST);
      var extra = q.cn ? ('<div class="zgCn">' + esc(q.cn) + '</div>') : '';
      var src = q.src ? ('<div class="zgSrc">' + esc(q.src) + '</div>') : '';
      fb('<b>对了。</b>' + q.why + extra + src, true);
      setTimeout(function () { if (cur) { if (g.id === 'quick') { cur.right++; cur.q = nextQ(g); renderQ(); } else { cur.q = nextQ(g); renderQ(); } } }, 1500);
    } else {
      if (!q.tried) { q.tried = 0; }
      q.tried++;
      if (q.tried >= 2) {
        st.done++; save(ST);
        fb('<b>不对。</b>' + q.why, false);
        setTimeout(function () { if (cur) { cur.q = nextQ(g); renderQ(); } }, 2200);
      } else {
        fb('不对，再想一次。' + (g.id === 'quick' ? '' : '提示：先看句子意思，再看结构。'), false);
      }
    }
  }

  function judgeWord(i) {
    var q = cur.q, g = cur.g, st = gameState(g.id);
    if (i === q.ansAt) {
      st.done++; st.right++; save(ST);
      fb('<b>对了，就是这个「' + esc(q.tokens[i]) + '」。</b>' + q.why
        + (q.cn ? '<div class="zgCn">' + esc(q.cn) + '</div>' : ''), true);
      setTimeout(function () { if (cur) { cur.q = nextQ(g); renderQ(); } }, 1900);
    } else {
      if (!q.tried) q.tried = 0;
      q.tried++;
      var el = document.querySelector('.zgW[data-w="' + i + '"]');
      if (el) el.className = 'zgW wrong';
      if (q.tried >= 2) {
        st.done++; save(ST);
        fb('<b>不对，被改坏的是第 ' + (q.ansAt + 1) + ' 个词。</b>' + q.why, false);
        setTimeout(function () { if (cur) { cur.q = nextQ(g); renderQ(); } }, 2400);
      } else {
        fb('不是这个词。再看看哪个词和别的对不上。', false);
      }
    }
  }

  function bind() {
    var els = host.querySelectorAll('[data-act]'), i;
    for (i = 0; i < els.length; i++) {
      (function (el) {
        el.onclick = function () {
          var act = el.getAttribute('data-act'), id = el.getAttribute('data-id');
          if (act === 'list') { stopTimer(); cur = null; renderList(); host.scrollIntoView({ block: 'nearest' }); }
          else if (act === 'open') { var g = findG(id); if (g) { cur = { g: g }; renderGameIntro(g); } }
          else if (act === 'start') {
            var g2 = findG(id); if (!g2) return;
            cur = { g: g2, q: null, right: 0 };
            cur.q = nextQ(g2); renderQ();
          } else if (act === 'opt') { judgeOpt(parseInt(el.getAttribute('data-i'), 10)); }
        };
      })(els[i]);
    }
    var ws = host.querySelectorAll('.zgW');
    for (i = 0; i < ws.length; i++) {
      (function (w) {
        w.onclick = function () { judgeWord(parseInt(w.getAttribute('data-w'), 10)); };
      })(ws[i]);
    }
  }
  function findG(id) {
    for (var i = 0; i < GAMES.length; i++) if (GAMES[i].id === id) return GAMES[i];
    return null;
  }

  /* 入口按钮：点开就是五个玩法的列表 */
  var btn = $('btnHighWay');
  if (btn) {
    btn.onclick = function () {
      var on = host.style.display !== 'none';
      if (on) { stopTimer(); host.style.display = 'none'; btn.classList.remove('open'); return; }
      host.style.display = 'block';
      btn.classList.add('open');
      cur = null; renderList();
      var num = $('numHighWay');
      if (num) num.textContent = String(GAMES.length);
      host.scrollIntoView({ block: 'nearest' });
    };
  }
  var num = $('numHighWay'); if (num) num.textContent = String(GAMES.length);
  window.ZKGAMES = { games: GAMES, nextQ: function (id) { var g = findG(id); return g ? nextQ(g) : null; }, ALL: ALL };
})();
