
(function () {
  "use strict";
  GRAM.init();

  /* 20261222 高考版真题化：自然出句 / 搭架子的题目池换成高考真题句库（zk_sent_all.js）。
     教材句库 window.SENTENCES 只留给点读页，不再参与组题；真题库缺失时才退回教材句，
     保证页面不会因为少一个文件就空着。 */
  /* 20261222 真题句中文译文单独放 data/zk_cn.js（句子 id -> 中文）。题池只收「有译文」的句子，
     页面因此不会再出现「暂无中文译文」；译文补齐一句，题池就多一句。 */
  var ZK_CN = window.ZK_CN || {};
  function cnOf(s) { return (s && ((s.cn && String(s.cn).trim()) || ZK_CN[s.id])) || ""; }
  /* 20261222：投喂词走 pool- 出的题，cn 以前只认池里的 c 字段（多数为空），中文栏会退成「出处：真题 …」。
     现在按英文原文反查 zk_sent_all 的句 id，再用 ZK_CN[id] 取译文补齐；查不到才留空。 */
  var ZK_CN_EN = null;
  function zkCnByEn(en) {
    if (!ZK_CN_EN) {
      ZK_CN_EN = {};
      try {
        (ZK_POOL_RAW || []).forEach(function (x) { if (x && x.en) ZK_CN_EN[x.en] = x.id; });
      } catch (e) {}
    }
    var id = ZK_CN_EN[en];
    return (id && ZK_CN[id]) ? ZK_CN[id] : "";
  }
  var ZK_POOL_RAW = (window.ZK_SENT_ALL && window.ZK_SENT_ALL.length) ? window.ZK_SENT_ALL : null;
  var ALL = ZK_POOL_RAW ? ZK_POOL_RAW.filter(function (s) { return !!cnOf(s); }) : (window.SENTENCES || []);
  var TREE = window.KP_TREE || [];
  var FEED = window.FEED_WORDS || [];
  var MID = window.MIDDLE_WORDS || [];
  var ZK_NO_CN = true;
  var CORE = (window.CORE_WORDS && window.CORE_WORDS.length) ? window.CORE_WORDS : [];
  if (!CORE.length) {
    (window.CORE_GROUPS || []).forEach(function (g) {
      (g.ws || []).forEach(function (w) { if (CORE.indexOf(w) < 0) CORE.push(w); });
    });
  }
  var CORE_G = window.CORE_GROUPS || [];
  /* 20261217 中松果/大松果「考试作用」六类：只读标签表，不动 middle.js / feed.js */
  var EXAM_SIX = window.EXAM_SIX || { order: [], note: {}, cls: {} };
  var EXAM_ORDER = EXAM_SIX.order || [];
  var EXAM_CLS = EXAM_SIX.cls || {};
  /* v16 阶段1：小松果基础词中文释义（core.js 内置，补给站不再出现空释义横线） */
  var CORE_CN = window.CORE_CN || {};
  /* ===== v45 P1e：功能词中文表 =====
     a / an / the / to 这类词，分册词库里没有词条、CORE_CN 里也没有，词仓那一行就一直是空的。
     这里只写词典上通行的主要义项，不编。用户点「待补」自己填的存 st.wcn，优先于这张表。 */
  var FUNC_CN = {
    a: "一个", an: "一个", the: "这/那（特指）",
    to: "到；向", of: "……的", for: "为了", from: "从", by: "被；由", about: "关于",
    into: "进入", over: "在……上方", under: "在……下面", near: "在……附近", with: "和……一起",
    in: "在……里", on: "在……上", at: "在", up: "向上", down: "向下", out: "出去",
    and: "和", but: "但是", or: "或者", so: "所以", then: "然后", than: "比", if: "如果",
    when: "当……时", while: "当……的时候", because: "因为", after: "在……之后",
    before: "在……之前", until: "直到", as: "作为；当", that: "那个；那",
    is: "是", am: "是", are: "是", was: "是（过去）", were: "是（过去·复数）",
    be: "是", been: "是（过去分词）", do: "做", does: "做（第三人称）", did: "做（过去）",
    not: "不", no: "没有", have: "有", has: "有（第三人称）", had: "有（过去）",
    will: "将要", would: "会", can: "能", could: "能（过去）", may: "可以", might: "也许",
    must: "必须", should: "应该", shall: "将要",
    i: "我", you: "你；你们", he: "他", she: "她", it: "它", we: "我们", they: "他们",
    my: "我的", your: "你的", his: "他的", her: "她的；她", its: "它的",
    our: "我们的", their: "他们的", this: "这个", these: "这些", those: "那些",
    there: "那里；有", here: "这里",
    too: "也；太", very: "很", also: "也", all: "全部", some: "一些", any: "任何",
    many: "许多", much: "很多", more: "更多", most: "最多",
    one: "一个", two: "两个", three: "三个", first: "第一", next: "下一个",
    every: "每个", each: "每个", both: "两者都", other: "其他的", another: "另一个",
    same: "相同的", such: "这样的", what: "什么", which: "哪一个", who: "谁", whose: "谁的",
    where: "哪里", why: "为什么", how: "怎样", please: "请", let: "让"
  };
  /* 一个词的中文只有一个入口：词库词条 → 用户自填 → CORE_CN → 分册词 → 功能词表。都没有就空着，不编 */
  function wcnOf(w) {
    var k = String(w == null ? "" : w).toLowerCase();
    var info = WORD_SET[k] || {};
    var mine = (st && st.wcn) ? st.wcn[k] : "";
    return info.cn || mine || CORE_CN[k] || ((BOOK_SET[k] || {}).cn || "") || FUNC_CN[k] || "";
  }
  function wcnSet(w, v) {
    if (!st.wcn) st.wcn = {};
    st.wcn[String(w).toLowerCase()] = String(v || "");
    persist();
  }
  /* A线：仁爱特供词（按五册分册） */
  var BOOK = window.BOOK_WORDS || [];
  var BOOK_META = window.BOOK_META || {};
  var BOOK_MULTI = window.BOOK_MULTI || [];
  var BOOK_SET = {};
  BOOK.forEach(function (x) { BOOK_SET[x.w] = x; BOOK_SET[String(x.w).toLowerCase()] = x; });
  /* 跨册重复词：五册库里没有的，补一条只在角标上用的合成记录 */
  BOOK_MULTI.forEach(function (m) {
    var k = String(m.w).toLowerCase();
    var tag = (m.bks || []).join("/");
    if (tag && !BOOK_META[tag]) {
      BOOK_META[tag] = (m.bks || []).map(function (b) { return BOOK_META[b] || b; }).join(" / ");
    }
    var syn = { w: m.w, bk: tag, u: 0, p: m.p || "其他", cn: m.cn || "", s: "五册重复" };
    var old = BOOK_SET[k];
    if (old && old.cn) { syn.cn = old.cn; }
    if (old && old.p && !syn.p) { syn.p = old.p; }
    BOOK_SET[m.w] = syn; BOOK_SET[k] = syn;
  });
  var BK_ORDER = ["7A", "7B", "8A", "8B", "9A"];
  var BOOK_WORDS_L = BOOK.map(function (x) { return x.w; });
  /* v16 阶段2：变形词（bigger/begun/cooking…）不再单独占位，统一挂到原形下 */
  var MORPH = window.MORPH || {};
  var FORMS = window.FORMS || {};
  var BOOK_STEM = BOOK.filter(function (x) { return !MORPH[String(x.w).toLowerCase()]; });
  var BOOK_STEM_SET = {};
  BOOK_STEM.forEach(function (x) { BOOK_STEM_SET[String(x.w).toLowerCase()] = 1; });
  function stemsOf(arr) { return arr.filter(function (x) { return !MORPH[String(x.w).toLowerCase()]; }); }
  function morphOf(w) { return MORPH[String(w).toLowerCase()] || null; }
  /* ===========================================================
     v36 图三修复：变形全覆盖
     以前 formsOf 只认 data/morph_map.js 里那 438 个原形，
     中松果仓 / 大松果仓里大量词（children、discuss…）根本没条目，
     卡上就没有「变形」可点；喂过的词（done）更是被整块砍掉。
     现在改成三级：
       ① 已存的形态表照搬；
       ② 本身就是变形词（children）→ 先把「原形」摆出来，再带出原形的全套；
       ③ 其余按词性补齐缺的类目：名词复数 / 动词三单·过去式·过去分词·现在分词 /
          形容词·副词比较级·最高级（不规则表优先，规则拼写兜底）。
  =========================================================== */
  var IRREG_V = {}, IRREG_N = {}, IRREG_C = {};
  (function () {
    ("be|was|been arise|arose|arisen awake|awoke|awoken bear|bore|born beat|beat|beaten become|became|become "
      + "begin|began|begun bend|bent|bent bet|bet|bet bind|bound|bound bite|bit|bitten bleed|bled|bled blow|blew|blown "
      + "break|broke|broken breed|bred|bred bring|brought|brought broadcast|broadcast|broadcast build|built|built "
      + "burn|burnt|burnt burst|burst|burst buy|bought|bought catch|caught|caught choose|chose|chosen come|came|come "
      + "cost|cost|cost creep|crept|crept cut|cut|cut deal|dealt|dealt dig|dug|dug do|did|done draw|drew|drawn "
      + "dream|dreamt|dreamt drink|drank|drunk drive|drove|driven eat|ate|eaten fall|fell|fallen feed|fed|fed "
      + "feel|felt|felt fight|fought|fought find|found|found fly|flew|flown forbid|forbade|forbidden forget|forgot|forgotten "
      + "forgive|forgave|forgiven freeze|froze|frozen get|got|got give|gave|given go|went|gone grow|grew|grown "
      + "hang|hung|hung have|had|had hear|heard|heard hide|hid|hidden hit|hit|hit hold|held|held hurt|hurt|hurt "
      + "keep|kept|kept kneel|knelt|knelt know|knew|known lay|laid|laid lead|led|led leave|left|left "
      + "lend|lent|lent let|let|let lie|lay|lain light|lit|lit lose|lost|lost make|made|made "
      + "mean|meant|meant meet|met|met mistake|mistook|mistaken overhear|overheard|overheard pay|paid|paid "
      + "put|put|put quit|quit|quit read|read|read ride|rode|ridden ring|rang|rung rise|rose|risen run|ran|run "
      + "say|said|said see|saw|seen seek|sought|sought sell|sold|sold send|sent|sent set|set|set sew|sewed|sewn "
      + "shake|shook|shaken shine|shone|shone shoot|shot|shot show|showed|shown shut|shut|shut sing|sang|sung "
      + "sink|sank|sunk sit|sat|sat sleep|slept|slept slide|slid|slid smell|smelt|smelt speak|spoke|spoken "
      + "speed|sped|sped spell|spelt|spelt spend|spent|spent spill|spilt|spilt spin|spun|spun spit|spat|spat "
      + "split|split|split spread|spread|spread spring|sprang|sprung stand|stood|stood steal|stole|stolen "
      + "stick|stuck|stuck sting|stung|stung strike|struck|struck sweep|swept|swept swim|swam|swum swing|swung|swung "
      + "take|took|taken teach|taught|taught tear|tore|torn tell|told|told think|thought|thought throw|threw|thrown "
      + "understand|understood|understood wake|woke|woken wear|wore|worn weave|wove|woven weep|wept|wept "
      + "win|won|won wind|wound|wound write|wrote|written")
      .split(" ").forEach(function (t) {
        var a = t.split("|");
        if (a.length >= 3 && a[0]) IRREG_V[a[0]] = { ed: a[1], pp: a[2] };
      });
    ("man|men woman|women child|children person|people foot|feet tooth|teeth goose|geese mouse|mice "
      + "sheep|sheep fish|fish deer|deer series|series species|species chinese|chinese japanese|japanese "
      + "knife|knives wife|wives life|lives leaf|leaves half|halves wolf|wolves shelf|shelves thief|thieves "
      + "loaf|loaves potato|potatoes tomato|tomatoes hero|heroes echo|echoes photo|photos piano|pianos radio|radios zoo|zoos")
      .split(" ").forEach(function (t) { var a = t.split("|"); if (a.length === 2 && a[0]) IRREG_N[a[0]] = a[1]; });
    ("good|better|best bad|worse|worst ill|worse|worst many|more|most much|more|most little|less|least "
      + "far|farther|farthest old|elder|eldest well|better|best")
      .split(" ").forEach(function (t) { var a = t.split("|"); if (a.length === 3 && a[0]) IRREG_C[a[0]] = [a[1], a[2]]; });
  })();
  /* 不可数名词别造复数 */
  var UNCOUNT = (function () {
    var o = {};
    ("wildlife water milk bread rice news music homework information money fun weather food tea coffee juice paper work air snow rain "
      + "sand oil soup meat fruit advice furniture baggage luggage progress knowledge health english chinese japanese "
      + "leisure equipment pollution rubbish garbage trash traffic transport housework education research safety scenery "
      + "clothing jewellery jewelry luck patience silence damage happiness sadness kindness darkness warmth wealth truth "
      + "youth courage freedom electricity energy")
      .split(" ").forEach(function (k) { o[k] = 1; });
    return o;
  })();
  /* 20261219 P1：专名永远不加 -s、不造三单、不造比较级。
     China → Chinas、America → Americas 这类错形一律不出，只摆一行说明。
     两道防线：① 内置专名表；② 词库里存的就是大写开头（China / Tom / Beijing）也算专名。 */
  var PROPER = (function () {
    var o = {};
    ("china america england britain british english chinese japanese american french german canadian australian "
      + "russian indian korean japan korea india france germany canada australia russia brazil egypt italy spain greece "
      + "mexico africa europe asia oceania london paris tokyo sydney moscow beijing shanghai tianjin chongqing "
      + "guangzhou shenzhen hangzhou nanjing wuhan chengdu xian hongkong taiwan macao "
      + "monday tuesday wednesday thursday friday saturday sunday "
      + "january february march april june july august september october november december "
      + "christmas easter halloween thanksgiving "
      /* 20261219 P1b：常见英文人名，别再造 toms / jacks 这种 */
      + "tom jack mary lily john mike lucy peter amy bob alice david kate sam ben anna emma jim tim helen nick "
      + "bill george henry jane jenny linda mark paul sarah tommy tony william")
      .split(" ").forEach(function (x) { if (x) o[x] = 1; });
    return o;
  })();
  function isProperW(orig, k) {
    var kk = String(k || "").toLowerCase();
    if (PROPER[kk]) return true;
    var s = String(orig == null ? "" : orig).trim();
    if (/^[A-Z]/.test(s)) return true;
    return false;
  }
  var VOWELS = "aeiou";
  function vIs(c) { return VOWELS.indexOf(c) >= 0; }
  /* 20261223 ABC·A：辅元辅双写只在单音节词上成立。
     other / proper / wonder 这类两三个音节的词以前也被判成 cvc，
     于是造出 otherrer / wonderred 这种一眼假的拼接痕迹。 */
  function sylOne(k) {
    var n = 0, prev = 0, i, ch, v;
    for (i = 0; i < k.length; i++) {
      ch = k.charAt(i);
      v = vIs(ch) || (ch === "y" && i > 0);
      if (v && !prev) n++;
      prev = v ? 1 : 0;
    }
    return n === 1;
  }
  /* 少数多音节词尾重读，仍要双写：prefer → preferred、occur → occurred */
  var DBL_EXTRA = { prefer: 1, occur: 1, refer: 1, admit: 1, control: 1, regret: 1, permit: 1, forbid: 1, upset: 1 };
  function cvcEnd(k) {
    if (k.length < 3) return false;
    var a = k.charAt(k.length - 3), b = k.charAt(k.length - 2), c = k.charAt(k.length - 1);
    if (vIs(a) || !vIs(b) || vIs(c) || "wxy".indexOf(c) >= 0) return false;
    return sylOne(k) || DBL_EXTRA[k] === 1;
  }
  function formPlural(k) {
    if (PROPER[k]) return "";            /* 20261219 P1：专名没有复数 */
    if (IRREG_N[k]) return IRREG_N[k];
    if (/(s|x|z|ch|sh)$/.test(k)) return k + "es";
    if (/[^aeiou]y$/.test(k)) return k.slice(0, -1) + "ies";
    if (VES[k]) return k.replace(/fe?$/, "ves");
    /* 20261223 ABC·A2：-o 结尾不是一律加 es。kilo / euro / hello 这类外来词直接加 s，
       以前会拼出 kiloes / euroes / helloes 这种英语里不存在的写法。 */
    if (/o$/.test(k) && !/[aeiou]o$/.test(k) && !O_KEEP[k]) return k + "es";
    return k + "s";
  }
  /* 20261223 ABC·F：-f/-fe 变 -ves 只在真有这个复数的词上成立。
     以前按 /fe$/、/(el|il|ar|ea|oo|ou)f$/ 无条件转，拼出了 girafves、rooves、deaves、
     wildlives、saves（safe）这类英语里不存在的写法。 */
  var VES = { knife: 1, wife: 1, life: 1, leaf: 1, half: 1, wolf: 1, shelf: 1, thief: 1, loaf: 1,
    self: 1, scarf: 1, calf: 1, elf: 1, sheaf: 1, wharf: 1, housewife: 1, bookshelf: 1, midwife: 1 };
  var O_KEEP = { kilo: 1, euro: 1, hello: 1, photo: 1, piano: 1, radio: 1, studio: 1, video: 1, zoo: 1, memo: 1, logo: 1, auto: 1, kilo: 1 };
  function formS3(k) {
    if (PROPER[k]) return "";            /* 20261219 P1：专名不造三单 */
    if (k === "have") return "has";
    if (k === "be") return "is";
    if (k === "do") return "does";
    if (k === "go") return "goes";
    if (/(s|x|z|ch|sh|o)$/.test(k)) return k + "es";
    if (/[^aeiou]y$/.test(k)) return k.slice(0, -1) + "ies";
    return k + "s";
  }
  function formEd(k) {
    var r = IRREG_V[k];
    if (r) return [r.ed, r.pp];
    var base;
    if (/e$/.test(k)) base = k + "d";
    else if (/[^aeiou]y$/.test(k)) base = k.slice(0, -1) + "ied";
    else if (cvcEnd(k) && k.length <= 6) base = k + k.charAt(k.length - 1) + "ed";
    else base = k + "ed";
    return [base, base];
  }
  function formIng(k) {
    if (/ie$/.test(k)) return k.slice(0, -2) + "ying";
    if (/[^e]e$/.test(k)) return k.slice(0, -1) + "ing";
    if (cvcEnd(k) && k.length <= 6) return k + k.charAt(k.length - 1) + "ing";
    return k + "ing";
  }
  var ED_SHORT = { red: 1, bed: 1, fed: 1, wed: 1 };
  var LY_ADJ = {};
  ("ugly lovely friendly lively silly lonely likely early costly holy curly elderly "
    + "orderly timely homely deadly kindly daily weekly monthly yearly")
    .split(" ").forEach(function (x) { if (x) LY_ADJ[x] = 1; });
  function formCmp(k) {
    if (PROPER[k]) return ["", ""];      /* 20261219 P1：专名没有比较级 */
    if (IRREG_C[k]) return IRREG_C[k];
    /* 20261223 ABC·A2：以前把 -ly / -ed 一律当长词，red（含 ed）就变成 more red、
       ugly（含 ly）变成 more ugly。改成按长度加反向名单判断。 */
    var long = k.length > 6
      || /(ous|ful|ive|able|ible|less|ish)$/.test(k)
      || (/ly$/.test(k) && k.length > 3 && !LY_ADJ[k])
      || (/ing$/.test(k) && k.length >= 5)
      || (/ed$/.test(k) && !ED_SHORT[k])
      || k.indexOf(" ") >= 0;
    if (long) return ["more " + k, "most " + k];
    if (/[^aeiou]y$/.test(k)) return [k.slice(0, -1) + "ier", k.slice(0, -1) + "iest"];
    if (/e$/.test(k)) return [k + "r", k + "st"];
    if (cvcEnd(k)) return [k + k.charAt(k.length - 1) + "er", k + k.charAt(k.length - 1) + "est"];
    return [k + "er", k + "est"];
  }
  function guessPos(k) {
    if (/(tion|sion|ment|ness|ity|ship|ance|ence|ism|ist|dom|hood|age|our|ure)$/.test(k)) return "名词";
    if (/(ize|ise|ify|ate|en)$/.test(k)) return "动词";
    if (/(ous|ful|ive|able|ible|al|ic|less|ish|ary|ent|ant)$/.test(k)) return "形容词";
    if (/ly$/.test(k)) return "副词";
    /* 20261223 ABC·A：猜不出来就不造。
       以前兜底按名词硬造复数，seldom → seldom s、inner → inners 这类就是这么来的。 */
    return "";
  }
  var AUTO_F = {};
  /* v36b：词表已有的形态优先，缺哪类才按规则补，避免「be」被规则推出 bing 这种重复错形 */
  var CAT_OF = { "复数": "pl", "三单": "s3", "过去式": "past", "过去分词": "pp", "现在分词": "ing", "比较级": "cmp", "最高级": "sup" };
  function catsIn(lb) {
    var out = [];
    String(lb).split("/").forEach(function (x) { var c = CAT_OF[x.trim()]; if (c) out.push(c); });
    return out;
  }
  var POS_CN = { "名": "名词", "动": "动词", "形容": "形容词", "副": "副词", "代": "代词", "介": "介词", "连": "连词", "限": "限定词", "数": "数词", "情": "情态动词" };
  function posCn(raw) {
    var t = String(raw || "");
    for (var q in POS_CN) { if (t.indexOf(q) >= 0) return POS_CN[q]; }
    return "这类词";
  }
  /* 20261223 ABC·A：词性不再只认第一个 —— "n./v." 以前判成纯名词（stop 一条三单都没有），
     "adj./v." 判成纯形容词（give 被造出 more give）。这里一次取全。 */
  var POS_EXACT = {
    n: "名词", v: "动词", adj: "形容词", adv: "副词", pron: "代词", prep: "介词",
    conj: "连词", det: "限定词", art: "冠词", num: "数词", modal: "情态动词",
    interj: "感叹词", int: "感叹词", aux: "助动词", abbr: "缩写"
  };
  function posAll(raw) {
    var t = String(raw == null ? "" : raw).trim().toLowerCase(), seg, out = [];
    if (!t) return out;
    function push(v) { if (v && out.indexOf(v) < 0) out.push(v); }
    seg = t.split(/[\/,;\u00b7\u3001\s|]+/);
    seg.forEach(function (s0) {
      var s = s0.replace(/[.\u3002]+/g, ""), i, k2;
      if (!s) return;
      if (POS_EXACT[s]) { push(POS_EXACT[s]); return; }
      if (/^v(t|i)?$/.test(s)) { push("动词"); return; }
      for (i = 0; i < POS_ABBR.length; i++) {
        k2 = POS_ABBR[i][0].replace(/[.]+$/, "");
        if (s === k2) { push(POS_ABBR[i][1]); return; }
      }
      var cn = posCn(s);
      if (cn !== "这类词") push(cn);
    });
    if (!out.length) { var c2 = posCn(t); if (c2 !== "这类词") push(c2); }
    return out;
  }
  /* 20261223 ABC·A：形态闸门 —— 拼出来不像英文的词一律不收 */
  /* 20261223 ABC·G：词库里有些词性标得不对（story 标成 adj.、movement 标成 adj.、
     communication 标成能当动词），于是点「常见变形」会看到 storyer、storyest、moves 这种
     英语里根本不存在的写法。这里按词形后缀把词性收窄；另外几条按词硬覆盖。
     原则：宁可少给一类，也不给假形。 */
  var POS_FIX = { story: "n.", talent: "n.", talented: "adj.", living: "n.", being: "n.",
    feeling: "n.", meeting: "n.", meaning: "n.", building: "n.", writing: "n.", reading: "n." };
  var N_SUF = /(tion|sion|ment|ness|ity|ance|ence|ship|hood|ism|dom|ure|graphy|ology)$/;
  /* -al / -ory / -ary / -ive / -ent 这些后缀名词形容词都常见（hospital、story、medal、
     drive、talent），拿来猜词性会把名词判成形容词，反而造出 more hospital、storier。
     所以只留真正专指形容词的几个，并且要求它原来没被标成名词。 */
  var ADJ_SUF = /(ful|ous|less|able|ible|ical|ic)$/;
  function narrowShape(k, list) {
    if (k.length < 5) return "";
    if (N_SUF.test(k) && (list.indexOf("动词") >= 0 || list.indexOf("形容词") >= 0)) return "名词";
    if (ADJ_SUF.test(k) && list.indexOf("动词") >= 0 && list.indexOf("名词") < 0) return "形容词";
    return "";
  }

  function formReal(v) {
    var s = String(v == null ? "" : v).trim();
    if (!s) return false;
    if (/^(more|most)\s+/.test(s)) return s.replace(/^(more|most)\s+/, "").length > 1;
    if (s.indexOf(" ") >= 0) return false;
    if (!/^[a-zA-Z'\-]+$/.test(s)) return false;
    if (/([a-zA-Z])\1\1/.test(s)) return false;
    /* 20261223 ABC·E：以前 (er|est)\1 把 cleverer 这种合法比较级杀掉了，只剩最高级 */
    if (/(ing|ed)\1/.test(s)) return false;
    return true;
  }
  /* 20261223 ABC·A2：确定不产生屈折的功能词（冠词、代词、疑问词、介词、连词、情态、否定副词）。
     much / little 这类有 more / most 人工登记的，命中 FORMS 后不会被这条拦住。 */
  var FUNC_W = {};
  ("how why where when what who whom whose which whether "
    + "the a an this that these those there here "
    + "i you he she it we they me him her us them my your his its our their mine yours hers ours theirs "
    + "myself yourself himself herself itself ourselves themselves "
    + "and or but so if because though although while until unless since than as "
    + "of in on at to for with by from about into over under above below between among through during "
    + "against without within across along behind beside beyond toward towards upon off out up "
    + "not no never ever very too also just only almost always sometimes usually again soon already yet "
    + "quite rather "
    + "can could may might must shall should will would ought "
    + "each every other another such same either neither none all both")
    .split(" ").forEach(function (x) { if (x) FUNC_W[x] = 1; });

  /* 20261223 ABC·A：确实没有比较级 / 没有动词形态的词，词性数据再脏也不许造 */
  var NO_CMP = {};
  ("other another each both several before after under behind ever never might rather seldom "
    + "number wonder master custom solar lunar proper inner outer major minor americans "
    + "how the a an this that these those there here now then once twice very too also just "
    + "only even still almost always often sometimes usually again soon already yet "
    + "daily weekly monthly yearly iced")
    .split(" ").forEach(function (x) { if (x) NO_CMP[x] = 1; });
  var NO_VERB = {};
  ("might may must can could should would will shall ought need dare had better "
    + "the a an this that these those other another each both several before after under behind "
    + "ever never rather seldom solar lunar proper inner outer major minor")
    .split(" ").forEach(function (x) { if (x) NO_VERB[x] = 1; });

  /* v36b：确实没有形态变化的词也摆一行说明，做到「每个词点开都有东西」 */
  function noFormRow(orig, k, pos) {
    if (UNCOUNT[k]) return ["说明", "不可数名词，没有复数形态", "note"];
    if (/^[A-Z]/.test(String(orig || k))) return ["说明", "专有名词，一般不加 -s", "note"];
    if (pos.indexOf("代") >= 0) return ["说明", "代词不变形，变的是格：he → him", "note"];
    if (pos.indexOf("介") >= 0 || pos.indexOf("连") >= 0) return ["说明", "虚词，没有形态变化", "note"];
    if (pos.indexOf("情") >= 0) return ["说明", "情态动词没有三单和过去式形态", "note"];
    var pn = posCn(pos);
    return ["说明", (pn === "这类词" ? "这个词" : pn + "这个词") + "没有形态变化", "note"];
  }
  function autoForms(w) {
    var k = String(w).toLowerCase();
    /* 20261219 P1b：缓存键区分专名，免得先算小写 tom 再算 Tom 时串味 */
    var _ph0 = k.indexOf(" ") >= 0 || k.indexOf("-") >= 0;
    var _pr0 = !_ph0 && isProperW(w, k);
    var _ck = (_pr0 ? "#P#" : "") + k;
    if (AUTO_F.hasOwnProperty(_ck)) return AUTO_F[_ck];
    var rows = [], seen = {}, catHave = {};
    var SELF_BASE = { found: 1, left: 1, rose: 1 };
    function add(lb, v, cat, same) {
      if (!v) return;
      /* 20261223 ABC·E：人工登记的形态允许与原形同形（cut → 过去式/过去分词 cut），
         规则拼出来的仍旧不许同形，免得 be → be、me → me 这种空话。 */
      if (v === k && !same) return;
      if (cat && !formReal(v)) return;   /* 20261223 ABC·A：自动拼出来的才过闸，人工登记的形态原样信 */
      var _key = lb + "|" + v;
      if (seen[_key]) return;
      seen[_key] = 1; rows.push([lb, v, "auto"]);
      if (cat) catHave[cat] = 1;
    }
    /* 20261223 ABC·A2：found（创建）、left（向左）、rose（玫瑰）在词库里是独立词条，
       以前被当成 find / leave / rise 的变形，于是「创建」下面写的是 finds / finding。 */
    var mo = MORPH[k];
    if (mo && mo.b && !SELF_BASE[k]) {
      /* 它本身就是变形词：摆原形 + 原形那套，不再给它自己造变形 */
      rows.unshift(["原形", mo.b, "auto"]);
      /* 20261223 ABC·E：本身是变形词时不许同形 —— 否则 children 下面写「复数 children」 */
      (FORMS[mo.b] || []).forEach(function (r) { if (r && r[1]) add(r[0], r[1]); });
      AUTO_F[_ck] = rows;
      return AUTO_F[_ck];
    }
    (FORMS[k] || []).forEach(function (r) {
      if (r && r[1]) {
        add(r[0], r[1], null, true);
        catsIn(r[0]).forEach(function (c) { catHave[c] = 1; });
      }
    });
    /* 20261223 ABC·A2：功能词一律不出形态。以前 how → hows、not → notted、
       off → offer / offest、same → samer、quite → quiter 这些东西全被规则造出来了。 */
    if (FUNC_W[k] && !rows.length) {
      rows.push(["说明", "功能词，没有形态变化", "note"]);
      AUTO_F[_ck] = rows;
      return AUTO_F[_ck];
    }
    var info = WORD_SET[w] || WORD_SET[k] || {};
    var bro = (BOOK_SET[w] || BOOK_SET[k] || {});
    var rawPos = String(info.p || CORE_POS[w] || CORE_POS[k] || bro.p || "").trim();
    if (POS_FIX[k]) rawPos = POS_FIX[k];
    var _nar = narrowShape(k, posAll(rawPos));
    if (_nar) rawPos = _nar;
    var posList = posAll(rawPos);
    if (!posList.length) { var _gp = guessPos(k); if (_gp) posList = [_gp]; }
    var pos = posList.length ? (posCnOf(rawPos) || posList[0]) : "";
    /* 只当形容词/副词用、又没有别的实词词性，才谈得上比较级 */
    var _hasAA = posList.indexOf("形容词") >= 0 || posList.indexOf("副词") >= 0;
    var _hasOther = posList.some(function (x) {
      return x === "名词" || x === "动词" || x === "代词" || x === "限定词" || x === "介词"
        || x === "连词" || x === "情态动词" || x === "数词" || x === "助动词" || x === "冠词";
    });
    var pureAA = _hasAA && !_hasOther;
    var isPhrase = k.indexOf(" ") >= 0 || k.indexOf("-") >= 0;
    /* 20261219 P1：专名在这儿掐断 —— 绝不自动造 Chinas / Americas / Tom's 这类错形。
       词表里已经登记过的人工形态照旧保留；一条都没有就只给一行说明。 */
    if (!isPhrase && isProperW(w, k)) {
      if (!rows.length) rows.push(["说明", "专有名词：不加 -s，也没有三单和比较级", "note"]);
      AUTO_F[_ck] = rows;
      return AUTO_F[_ck];
    }
    if (!isPhrase) {
      if (posList.indexOf("名词") >= 0 && !UNCOUNT[k] && !catHave.pl) add("复数", formPlural(k), "pl");
      if (posList.indexOf("动词") >= 0 && !NO_VERB[k]) {
        if (!catHave.s3) add("三单", formS3(k), "s3");
        var e = formEd(k);
        if (!catHave.past) add("过去式", e[0], "past");
        if (!catHave.pp) add("过去分词", e[1], "pp");
        if (!catHave.ing) add("现在分词", formIng(k), "ing");
      }
      if (pureAA && !NO_CMP[k]) {
        var c = formCmp(k);
        if (!catHave.cmp) add("比较级", c[0], "cmp");
        if (!catHave.sup) add("最高级", c[1], "sup");
      }
    }
    if (!rows.length) rows.push(noFormRow(w, k, pos));
    AUTO_F[_ck] = rows;
    return AUTO_F[_ck];
  }
  function formsOf(w) {
    var k = String(w).toLowerCase();
    if (!k) return null;
    return autoForms(w);
  }
  var LV_TAG = { L1: "句式", L2: "时态", L3: "词法", L4: "从句", L5: "语态" };
  var LV_TAG4 = { 1: "句式", 2: "时态", 3: "词法", 4: "从句", 5: "语态" };
  var PS = ["名词", "动词", "形容词", "副词", "代词", "介词", "连词"];

  var $ = function (id) { return document.getElementById(id); };
  var elBubble = $("bubble"), elBody = $("sqBody"), elEnergy = $("energy");

  /* ---------- 存档 ---------- */
  var STORE_VER = "v5";
  var st;
  function migrateStore() {
    var v = null;
    try { v = localStorage.getItem("sq_ver"); } catch (e) {}
    if (v === STORE_VER) return;
    try {
      localStorage.removeItem("sq_fed");
      localStorage.removeItem("sq_ext");
      localStorage.setItem("sq_energy", "0");
      localStorage.setItem("sq_ver", STORE_VER);
    } catch (e) {}
  }
  function loadStore() {
    /* 20261219 P4：带 ?new=1 打开就清一次旧存档 —— 发给别人的链接用这个，
       别人手机上就算以前存过东西，也会从零开始。清完把地址栏参数去掉，刷新不会再清。 */
    try {
      if (/[?&]new=1(?:&|$)/.test(String(location.search || ""))) {
        ["sq_energy", "sq_fed", "sq_fedn", "sq_ext", "sq_del", "sq_streak", "sq_day", "sq_fruit",
          "sq_hit", "sq_seen", "sq_todo", "sq_quest", "sq_quest_cool", "sq_rv", "sq_sv", "sq_vc",
          "sq_sw", "sq_sched", "sq_wctx", "sq_use", "sq_master", "sq_wcn", "sq_impq",
          "sq_hint", "sq_mix", "sq_mix_sh", "sq_prog", "sq_glbook_v1", "sq_glstat_v1"].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
        try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
        window.__sqFresh = 1;
      }
    } catch (e) {}
    var energy = 0, fed = [], ext = [], streak = 0, lastDay = "", fruitUsed = 0, hit = {}, seen = {}, todo = {};
    var quest = null, questCool = [];
    try { energy = parseInt(localStorage.getItem("sq_energy") || "0", 10) || 0; } catch (e) {}
    try { fed = JSON.parse(localStorage.getItem("sq_fed") || "[]") || []; } catch (e) { fed = []; }
    try { ext = JSON.parse(localStorage.getItem("sq_ext") || "[]") || []; } catch (e) { ext = []; }
    try { streak = parseInt(localStorage.getItem("sq_streak") || "0", 10) || 0; } catch (e) {}
    try { lastDay = localStorage.getItem("sq_day") || ""; } catch (e) {}
    try { fruitUsed = parseInt(localStorage.getItem("sq_fruit") || "0", 10) || 0; } catch (e) {}
    /* v14 P2：每个词被用对过几次 —— 松果生熟就靠这个数 */
    try { hit = JSON.parse(localStorage.getItem("sq_hit") || "{}") || {}; } catch (e) { hit = {}; }
    /* v14 P2b：哪些「松果成熟」的旁白已经讲过一遍了，别每次都念 */
    try { seen = JSON.parse(localStorage.getItem("sq_seen") || "{}") || {}; } catch (e) { seen = {}; }
    /* v26 阶段5：要背清单（补给站里标了 ☆ 的词，攒着导出给背单词） */
    try { todo = JSON.parse(localStorage.getItem("sq_todo") || "{}") || {}; } catch (e) { todo = {}; }
    /* v27 阶段6-2：松鼠的委托（它翻出来的、你还没用上的词）与冷却名单 */
    try { quest = JSON.parse(localStorage.getItem("sq_quest") || "null"); } catch (e) { quest = null; }
    if (!quest || !quest.ws || !quest.ws.length || !quest.done) quest = null;
    try { questCool = JSON.parse(localStorage.getItem("sq_quest_cool") || "[]") || []; } catch (e) { questCool = []; }
    /* v29 阶段6-4 T4：复习 · 认词选义的对错记录（错过的词下轮先出） */
    var rvS = null;
    try { rvS = JSON.parse(localStorage.getItem("sq_rv") || "null"); } catch (e) { rvS = null; }
    if (!rvS || typeof rvS !== "object" || !rvS.hit || !rvS.miss) rvS = { hit: {}, miss: {}, right: 0, wrong: 0 };
    /* v30 阶段6-4 T5：第三关 · 句子里认的对错记录 */
    var svS = null;
    try { svS = JSON.parse(localStorage.getItem("sq_sv") || "null"); } catch (e) { svS = null; }
    if (!svS || typeof svS !== "object" || !svS.hit || !svS.miss) svS = { hit: {}, miss: {}, right: 0, wrong: 0 };
    /* v31 阶段6-4：第一关 · 词卡看到第几张 */
    var vcS = null;
    try { vcS = JSON.parse(localStorage.getItem("sq_vc") || "null"); } catch (e) { vcS = null; }
    if (!vcS || typeof vcS !== "object") vcS = { i: 0 };
    vcS.i = parseInt(vcS.i, 10) || 0;
    /* v31 阶段6-4 T6：第四关 · 组句的记录 */
    var swS = null;
    try { swS = JSON.parse(localStorage.getItem("sq_sw") || "null"); } catch (e) { swS = null; }
    if (!swS || typeof swS !== "object" || !swS.hit || !swS.miss) swS = { hit: {}, miss: {}, right: 0, wrong: 0, skip: 0 };
    /* v32：同一个词喂了几次 —— 重复投喂会涨这个数，等级靠它排 */
    var fedN = {};
    try { fedN = JSON.parse(localStorage.getItem("sq_fedn") || "{}") || {}; } catch (e) { fedN = {}; }
    /* v36 图二修复：词库批量删除 —— 只在 sq_del 里记一张“隐藏表”，词仓（sq_fed/sq_ext）一条都不动 */
    var delS = {};
    try { delS = JSON.parse(localStorage.getItem("sq_del") || "{}") || {}; } catch (e) { delS = {}; }
    /* v33 阶段6-4 T7：今日调度 —— 每个词今天去过哪几关、各关已练几个词 */
    var sched = null;
    try { sched = JSON.parse(localStorage.getItem("sq_sched") || "null"); } catch (e) { sched = null; }
    if (!sched || typeof sched !== "object" || !sched.gw || !sched.gc) sched = { day: "", gw: {}, gc: {}, by: {} };
    /* v43 P1c：长按收进来的词，记一句它当时所在的句子中文（没有就不记，不编） */
    var wctx = {};
    try { wctx = JSON.parse(localStorage.getItem("sq_wctx") || "{}") || {}; } catch (e) { wctx = {}; }
    if (typeof wctx !== "object") wctx = {};
    /* v44 P1d：这个词最后一次被用对是哪天 —— 补给站「快蔫了」靠它算 */
    var useS = {};
    try { useS = JSON.parse(localStorage.getItem("sq_use") || "{}") || {}; } catch (e) { useS = {}; }
    if (typeof useS !== "object") useS = {};
    /* v45 P1e：已经会了的词（从词仓挪走的）＋ 用户自己填的中文 */
    var masS = {};
    try { masS = JSON.parse(localStorage.getItem("sq_master") || "{}") || {}; } catch (e) { masS = {}; }
    if (typeof masS !== "object") masS = {};
    var wcnS = {};
    try { wcnS = JSON.parse(localStorage.getItem("sq_wcn") || "{}") || {}; } catch (e) { wcnS = {}; }
    if (typeof wcnS !== "object") wcnS = {};
    /* 20261220 P4：进度记忆 —— 同一个地址再进来，接着上次那句往下练 */
    var progS = null;
    try { progS = JSON.parse(localStorage.getItem("sq_prog") || "null"); } catch (e) { progS = null; }
    if (!progS || typeof progS !== "object") progS = {};
    progS.i = parseInt(progS.i, 10) || 0;
    progS.done = parseInt(progS.done, 10) || 0;
    progS.group = Array.isArray(progS.group) ? progS.group : [];
    progS.lastId = String(progS.lastId || "");
    st = { energy: energy, fed: {}, fedList: [], fedN: {}, ext: {}, del: {}, streak: streak, lastDay: lastDay, fruitUsed: fruitUsed, hit: {}, seen: seen, todo: {}, quest: quest, questCool: questCool, rv: rvS, sv: svS, vc: vcS, sw: swS, sched: sched, wctx: wctx, use: {}, mastered: {}, wcn: {}, prog: progS, lastBatch: null };
    /* 20261219 P2：本次从词库导入复习的词（按导入顺序排队，练过一个就出队） */
    var impQ = [];
    try { impQ = JSON.parse(localStorage.getItem("sq_impq") || "[]") || []; } catch (e) { impQ = []; }
    if (!Array.isArray(impQ)) impQ = [];
    st.impQ = impQ.filter(function (x) { return typeof x === "string" && x; });
    Object.keys(todo).forEach(function (k) { if (todo[k]) st.todo[k] = 1; });
    Object.keys(hit).forEach(function (k) { var v = parseInt(hit[k], 10) || 0; if (v > 0) st.hit[k] = v; });
    Object.keys(fedN).forEach(function (k) { var v = parseInt(fedN[k], 10) || 0; if (v > 0) st.fedN[k] = v; });
    fed.forEach(function (w) { if (!st.fed[w]) { st.fed[w] = 1; st.fedList.push(w); } if (!st.fedN[w]) st.fedN[w] = 1; });
    ext.forEach(function (w) { st.ext[w] = 1; });
    Object.keys(delS).forEach(function (k) { if (delS[k]) st.del[String(k).toLowerCase()] = 1; });
    Object.keys(useS).forEach(function (k) { var v = parseInt(useS[k], 10) || 0; if (v > 0) st.use[String(k).toLowerCase()] = v; });
    Object.keys(masS).forEach(function (k) { if (masS[k]) st.mastered[String(k).toLowerCase()] = 1; });
    Object.keys(wcnS).forEach(function (k) { if (wcnS[k]) st.wcn[String(k).toLowerCase()] = String(wcnS[k]); });
  }
  function persist() {
    try {
      localStorage.setItem("sq_energy", String(st.energy));
      localStorage.setItem("sq_fed", JSON.stringify(st.fedList));
      localStorage.setItem("sq_fedn", JSON.stringify(st.fedN || {}));
      localStorage.setItem("sq_ext", JSON.stringify(Object.keys(st.ext)));
      localStorage.setItem("sq_del", JSON.stringify(st.del || {}));
      localStorage.setItem("sq_streak", String(st.streak || 0));
      localStorage.setItem("sq_day", st.lastDay || "");
      localStorage.setItem("sq_fruit", String(st.fruitUsed || 0));
      localStorage.setItem("sq_hit", JSON.stringify(st.hit || {}));
      localStorage.setItem("sq_seen", JSON.stringify(st.seen || {}));
      localStorage.setItem("sq_todo", JSON.stringify(st.todo || {}));
      localStorage.setItem("sq_quest", JSON.stringify(st.quest || null));
      localStorage.setItem("sq_quest_cool", JSON.stringify(st.questCool || []));
      localStorage.setItem("sq_rv", JSON.stringify(rvStore()));
      localStorage.setItem("sq_sv", JSON.stringify(svStore()));
      localStorage.setItem("sq_vc", JSON.stringify(vcStore()));
      localStorage.setItem("sq_sw", JSON.stringify(swStore()));
      localStorage.setItem("sq_sched", JSON.stringify(schedStore()));
      localStorage.setItem("sq_wctx", JSON.stringify(st.wctx || {}));
      localStorage.setItem("sq_use", JSON.stringify(st.use || {}));
      localStorage.setItem("sq_master", JSON.stringify(st.mastered || {}));
      localStorage.setItem("sq_wcn", JSON.stringify(st.wcn || {}));
    } catch (e) {}
    /* 20261219 P2：导入复习的置顶队列跟着一起存 */
    try { localStorage.setItem("sq_impq", JSON.stringify(st.impQ || [])); } catch (e) {}
    /* 20261220 P4：进度记忆跟着一起存 */
    try { localStorage.setItem("sq_prog", JSON.stringify(st.prog || {})); } catch (e) {}
    paintMeta();
  }
  /* 20261220 P4：进度落盘 —— 只写 sq_prog 一个键，每换一句都记，代价很小。
     group 存这一组句子的 id，下次进来按交集判断「是不是接着上次那一组」。 */
  function progSave(i, id, group) {
    try {
      st.prog = st.prog || {};
      st.prog.i = i | 0;
      st.prog.lastId = String(id || "");
      st.prog.group = (group || []).filter(function (x) { return !!x; }).slice(0, 24);
      /* 20261221 P4收尾：连同当时的四维档位一起记，档位没变才还原上次那组 */
      try {
        st.prog.gear = JSON.stringify({ syn: gear.syn, tense: gear.tense, morph: gear.morph, long: gear.long });
        /* 20261222：难度也记一份。换了真题池后三档句长差得很明显（6~10 / 11~16 / 17~24），
           只比四维档位会把上次那组整组还原回来，切难度看着像没反应 */
        st.prog.diff = diffIdx();
      } catch (eg) {}
      st.prog.total = (st.prog.total | 0) + 0;
      st.prog.at = Date.now();
      st.prog.day = todayStr();
      localStorage.setItem("sq_prog", JSON.stringify(st.prog));
    } catch (e) {}
  }
  /* 这一句练完：累计数 +1 */
  function progDone(id) {
    try {
      st.prog = st.prog || {};
      st.prog.done = (st.prog.done | 0) + 1;
      st.prog.total = (st.prog.total | 0) + 1;
      st.prog.lastId = String(id || st.prog.lastId || "");
      st.prog.at = Date.now();
      st.prog.day = todayStr();
      localStorage.setItem("sq_prog", JSON.stringify(st.prog));
    } catch (e) {}
  }
  /* v14 P2：松果三态阈值 —— 0 生 / 1-2 熟 / ≥3 金边 */
  var RIPE_AT = 1, GOLD_AT = 3;
  /* v44 P1d：按天算日子，用来判断一颗松果多久没被碰过 */
  function dayNum() { return Math.floor(Date.now() / 86400000); }
  function hitOf(w) { return (st.hit[String(w).toLowerCase()] || 0); }
  function coneTier(n) { return n >= GOLD_AT ? "cone-gold" : n >= RIPE_AT ? "cone-ripe" : "cone-raw"; }
  function hitKey(t) {
    var k = (t && (t.b || t.w)) || t || "";
    return String(k).toLowerCase();
  }
  function hitUp(tokens, popMap) {
    var grew = 0;
    tokens.forEach(function (t) {
      var k = hitKey(t);
      if (!k) return;
      var before = st.hit[k] || 0;
      st.hit[k] = before + 1;
      if (!st.use) st.use = {};
      st.use[k] = dayNum();                     /* v44 P1d：用对一次就重新保鲜 */
      if (coneTier(before + 1) !== coneTier(before)) grew++;
      if (popMap) popMap[k] = st.hit[k];
    });
    return grew;
  }

  /* =======================================================
     v14 P2b：把「松果怎么熟了」讲明白 —— 用动作，不用说明文
     松果是用户喂的；它没吃，摊在窝边晒着；用对一个词就翻一颗
  ======================================================= */
  var CONE_ICO =
    '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">' +
    '<ellipse cx="6.4" cy="9.4" rx="3.2" ry="4.5" fill="#e0a04d" stroke="#c4823a" stroke-width=".8"/>' +
    '<path d="M4.4 6.9h4M4.2 9.4h4.4M4.4 11.7h3.8" stroke="#fff" stroke-opacity=".62" stroke-width=".85" stroke-linecap="round"/>' +
    '<path d="M6.4 5.1v-1.2" stroke="#c4823a" stroke-width=".9" stroke-linecap="round"/>' +
    '<path d="M12.2 3.1v1.5M11 4.2l1 1M13.5 4.2l-1 1" stroke="#e8b95e" stroke-width="1.1" stroke-linecap="round"/>' +
    '</svg>';

  /* grew 颗松果刚升到「熟」；goldNew 颗刚升到「金边」。只讲一次，之后只用短句。 */
  function coneTipHtml(grew, goldNew) {
    st.seen = st.seen || {};
    var out = "";
    if (grew > 0) {
      if (!st.seen.ripe) {
        st.seen.ripe = 1;
        out = "（把 <b>" + grew + "</b> 颗你喂我的松果挨个翻了个面，摊在窝边）" +
          "<span class='sub'>我攒着没吃，就等它们晒熟 —— 你用得越顺，熟得越快。</span>";
      } else {
        out = "（又翻了 <b>" + grew + "</b> 颗到向阳那面）";
      }
    }
    if (goldNew > 0 && !st.seen.gold) {
      st.seen.gold = 1;
      out += "<span class='sub'>（举起一颗，晒透了，翻过来是金的）</span>";
    }
    if (!out) return "";
    persist();
    return "<span class='ripeTip'>" + CONE_ICO + out + "</span>";
  }

  /* P2b：第一次看到词块左上角那颗松果，先说一句它是哪来的 */
  function coneTipFirstStation() {
    st.seen = st.seen || {};
    if (st.seen.tip) return;
    st.seen.tip = 1; persist();
    setTimeout(function () {
      saySoft("<span class='ripeTip'>" + CONE_ICO +
        "（指了指词块左上角）这些松果都是你喂我的，我一颗一颗摊在这儿晒 —— 你用一个词，我翻一颗。</span>", true);
    }, 760);
  }

  var WORD_SET = {};
  MID.forEach(function (x) { WORD_SET[x.w.toLowerCase()] = x; });
  FEED.forEach(function (x) { WORD_SET[x.w.toLowerCase()] = x; });
  /* A线：特供词也进词库索引（有释义/词性才算认识，不能被报成「自备词」） */
  BOOK.forEach(function (x) { var bk0 = String(x.w).toLowerCase(); if (!WORD_SET[bk0]) WORD_SET[bk0] = { w: x.w, p: x.p, cn: x.cn }; });
  /* v13：小松果袋里的词本来就是我认识的，不该被报成「不在我的词库里」 */
  /* 20261216 五册教材课后词表索引：词 → 教材条目（最早出现的那一册做角标） */
  var TB_SET = {}, TB_PH = {}, TB_CN = {}, tbOff = {};
  (function () {
    if (!window.TB5 || !TB5.books) return;
    (TB5.order || []).forEach(function (bk) {
      var gs = (TB5.groups || {})[bk] || [];
      (TB5.books[bk] || []).forEach(function (it) {
        var k = String(it.w).toLowerCase();
        if (!TB_SET[k]) {
          it.bk = bk;
          it.gname = (gs[it.g] || [""])[0];
          TB_SET[k] = it;
        }
        if (it.ph && !TB_PH[k]) TB_PH[k] = it.ph;
        if (it.cn && !TB_CN[k]) TB_CN[k] = it.cn;
      });
    });
    /* 教材词进词库索引：旧库已有的一律不覆盖，旧四仓口径一个字不动 */
    Object.keys(TB_SET).forEach(function (k) {
      if (WORD_SET[k]) return;
      WORD_SET[k] = { w: TB_SET[k].w, p: TB_SET[k].p, cn: TB_SET[k].cn, tb: 1 };
    });
  })();

  var CORE_SET = {};
  CORE.forEach(function (w) { CORE_SET[String(w).toLowerCase()] = 1; });

  var BELLY_STAGE = [
    { max: 0, t: "还空着肚子" },
    { max: 4, t: "腮帮子刚有动静" },
    { max: 14, t: "腮帮子有点鼓了" },
    { max: 34, t: "腮帮子鼓鼓的" },
    { max: 69, t: "都快塞不下了" },
    { max: 1e9, t: "鼓成两颗小球了" }
  ];

  function paintMeta() {
    rollEnergy(st.energy);
    var n = st.fedList.length;
    $("grainCnt").textContent = n;
    $("fruitCnt").textContent = Math.floor(n / 10);
    var s = BELLY_STAGE.filter(function (x) { return n <= x.max; })[0] || BELLY_STAGE[BELLY_STAGE.length - 1];
    $("bellyLabel").textContent = s.t;
    $("bellyTxt").textContent = n + " 个词";
    $("bellyFill").style.width = Math.min(100, n) + "%";
    paintMix();
    paintHoard();
    paintFruit();
  }

  /* ---------- 词源配比 ---------- */
  var CORE_POS = {};
  CORE_G.forEach(function (g) {
    var nm = g.name, p;
    if (nm.indexOf("代词") >= 0 || nm.indexOf("疑问") >= 0) p = "代词";
    else if (nm.indexOf("动词") >= 0) p = "动词";
    else if (nm.indexOf("名词") >= 0) p = "名词";
    else if (nm.indexOf("形容词") >= 0) p = "形容词";
    else if (nm.indexOf("副词") >= 0) p = "副词";
    else if (nm.indexOf("介词") >= 0) p = "介词";
    else if (nm.indexOf("连词") >= 0) p = "连词";
    else p = "限定词";
    g.ws.forEach(function (w) { CORE_POS[w] = p; });
  });
  /* 20261218：词性归一 —— 词表里存的是 adj. / n. / v. 这种缩写，CORE_POS 存的是中文，先统一成中文再判 */
  var POS_ABBR = [["ordinalnum", "数词"], ["modalv", "情态动词"], ["interj", "感叹词"], ["excl", "感叹词"],
                  ["abbr", "缩写"], ["num", "数词"], ["adj", "形容词"], ["adv", "副词"], ["pron", "代词"],
                  ["prep", "介词"], ["conj", "连词"], ["det", "限定词"], ["art", "冠词"],
                  ["n.", "名词"], ["n,", "名词"], ["v.", "动词"], ["v,", "动词"]];
  function posCnOf(raw) {
    var t = String(raw == null ? "" : raw).trim().toLowerCase();
    if (!t) return "";
    for (var i = 0; i < POS_ABBR.length; i++) { if (t.indexOf(POS_ABBR[i][0]) === 0) return POS_ABBR[i][1]; }
    var cn = posCn(t);
    return cn === "这类词" ? "" : cn;
  }
  /* 只认词表里真有的词性；查不到就返回空，宁可不出题也不瞎猜 */
  function posNorm(w) {
    return posCnOf(posOf(String(w == null ? "" : w).toLowerCase()));
  }
  function posOf(w) {
    var x = WORD_SET[w];
    if (x && x.p) return x.p;
    return CORE_POS[w] || "";
  }

  var DIF = [
    { name: "30-60", cls: "", dis: 2, mode: "diff", tip: "句子 30–60 个字符（约 5–10 词），多余词跟答案词性不同，一眼就能挑掉。" },
    { name: "60-90", cls: "mid", dis: 3, mode: "any", tip: "句子 60–90 个字符（约 10–15 词），多余词不再分词性，得看句子结构。" },
    { name: "90-120", cls: "hard", dis: 4, mode: "same", tip: "句子 90–120 个字符（约 15–20 词），多余词刻意和答案同词性，最容易看走眼。" },
    { name: "120+", cls: "hard", dis: 5, mode: "same", tip: "句子 120 个字符以上（约 20 词以上），长难句加同词性干扰词，最硬的一档。" }
  ];
  var mix = { v: 30, sh: null };
  var mixAuto = false;
  try {
    var mv = localStorage.getItem("sq_mix");
    if (mv !== null && mv !== "") mix.v = Math.max(0, Math.min(100, parseInt(mv, 10) || 0));
    var msh = localStorage.getItem("sq_mix_sh");
    if (msh) {
      var o = JSON.parse(msh);
      if (o && typeof o.own === "number") mix.sh = o;
    }
  } catch (e) {}

  function diffIdx() { return mix.v >= 80 ? 3 : (mix.v >= 60 ? 2 : (mix.v >= 35 ? 1 : 0)); }
  /* A方案 20261214：老板要“我背的单词定死，别的我自己定”。
     我的词按难度定死句数（入门 2 / 常练 3 / 挑战 4，一组 10 句），其余四类由用户自己拉雷达图。 */
  var OWN_SENT = [2, 3, 4, 4];
  var OWN_GROUP = 10;                        /* 一组 10 句，和 GEAR_GROUP 对齐 */
  function ownNeed() { return OWN_SENT[diffIdx()] || 2; }
  function ownShare() {
    var want = Math.round(ownNeed() * 100 / OWN_GROUP);
    var n = (st.fedList || []).length;
    var cap = Math.round(Math.min(12, n) / 12 * 60);   /* 词太少造不出句子时才降，降了会在界面上写明原因 */
    return Math.min(want, Math.max(cap, 0));
  }

  /* v18 阶段4：五路配比唯一公式。界面显示的和抽词用的是同一份数，不再两套 */
  /* v20 阶段5：手拉过之后以手拉结果为准（mix.sh），没手拉走推荐公式 */
  var MIX_KEYS = ["own", "core", "mid", "big", "bk"];
  function fixSh(o) {
    var t = 0, i, mx = "own";
    for (i = 0; i < MIX_KEYS.length; i++) {
      var k = MIX_KEYS[i];
      o[k] = Math.max(0, Math.round(o[k] || 0));
      t += o[k];
      if (o[k] > o[mx]) mx = k;
    }
    if (t !== 100) {
      o[mx] += 100 - t;
      if (o[mx] < 0) { o[mx] = 0; o.core += 100 - t; }
    }
    return o;
  }
  /* v24：推荐配比单独成型，雷达图上那条蓝线就是它 */
  function formulaShares() {
    var own = ownShare();
    var rest = 100 - own;
    var core = Math.round(rest * 0.3);          /* 小松果：固定三成底子 */
    var rest2 = rest - core;
    var big = Math.round(rest2 * 0.25);         /* 大松果：剩下的四分之一 */
    var rest3 = rest2 - big;
    var bk = Math.round(rest3 * mix.v / 100);   /* 特供：滑块控制 */
    var mid = rest3 - bk;                       /* 中松果：这段剩下的 */
    if (mid < 0) mid = 0;
    return fixSh({ own: own, core: core, mid: mid, big: big, bk: bk });
  }
  function mixShares() {
    if (mix.sh) return fixSh({
      own: mix.sh.own, core: mix.sh.core, mid: mix.sh.mid, big: mix.sh.big, bk: mix.sh.bk
    });
    return formulaShares();
  }
  /* ---------- v24：五轴雷达图，橙线=你的配比，蓝虚线=推荐配比 ---------- */
  var RADAR_AX = [
    { k: "own", t: "我的词" },
    { k: "core", t: "小松果" },
    { k: "mid", t: "中松果" },
    { k: "big", t: "大松果" },
    { k: "bk", t: "特供词" }
  ];
  function radarPts(cx, cy, r, getv) {
    var n = RADAR_AX.length, pts = [];
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      var v = Math.max(0, Math.min(100, getv(RADAR_AX[i].k))) / 100;
      pts.push([cx + Math.cos(a) * r * v, cy + Math.sin(a) * r * v, a]);
    }
    return pts;
  }
  function radarPoly(pts) {
    return pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ");
  }
  var RADAR_G = { W: 320, H: 236, cx: 160, cy: 118, R: 78 };
  function paintRadar(sh) {
    var box = $("mixRadar"); if (!box) return;
    var rec = formulaShares();
    var W = RADAR_G.W, H = RADAR_G.H, cx = RADAR_G.cx, cy = RADAR_G.cy, R = RADAR_G.R, n = RADAR_AX.length, i, j, s = "";
    for (j = 1; j <= 5; j++) {
      var rr = R * j / 5, gp = [];
      for (i = 0; i < n; i++) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / n;
        gp.push((cx + Math.cos(a) * rr).toFixed(1) + "," + (cy + Math.sin(a) * rr).toFixed(1));
      }
      s += '<polygon points="' + gp.join(" ") + '" fill="none" stroke="#e4d8c8" stroke-width="' + (j === 5 ? 1.1 : 0.6) + '"/>';
    }
    for (i = 0; i < n; i++) {
      var a2 = -Math.PI / 2 + i * 2 * Math.PI / n;
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(a2) * R).toFixed(1) + '" y2="' + (cy + Math.sin(a2) * R).toFixed(1) + '" stroke="#e4d8c8" stroke-width="0.6"/>';
    }
    s += '<polygon points="' + radarPoly(radarPts(cx, cy, R, function (k) { return rec[k]; })) + '" fill="rgba(139,167,191,.16)" stroke="#8ba7bf" stroke-width="1.3" stroke-dasharray="4 3"/>';
    var cur = radarPts(cx, cy, R, function (k) { return sh[k]; });
    s += '<polygon points="' + radarPoly(cur) + '" fill="rgba(231,155,58,.26)" stroke="#e79b3a" stroke-width="1.9"/>';
    for (i = 0; i < n; i++) {
      var ang = cur[i][2];
      var lx = cx + Math.cos(ang) * (R + 26), ly = cy + Math.sin(ang) * (R + 15);
      var anchor = Math.abs(Math.cos(ang)) < 0.25 ? "middle" : (Math.cos(ang) > 0 ? "start" : "end");
      var lv = sh[RADAR_AX[i].k];
      s += '<text class="rl" x="' + lx.toFixed(1) + '" y="' + (ly - 3).toFixed(1) + '" text-anchor="' + anchor + '">' + RADAR_AX[i].t + '</text>';
      s += '<text class="rv" x="' + lx.toFixed(1) + '" y="' + (ly + 10).toFixed(1) + '" text-anchor="' + anchor + '">' + lv + '%</text>';
      if (RADAR_AX[i].k === "own") {
        /* 我的词：按难度定死，画成灰点并标注，不给人拖 */
        s += '<circle cx="' + cur[i][0].toFixed(1) + '" cy="' + cur[i][1].toFixed(1) + '" r="4" fill="#b9ab98" stroke="#fff" stroke-width="1.1"/>';
        s += '<text class="rl" x="' + lx.toFixed(1) + '" y="' + (ly + 23).toFixed(1) + '" text-anchor="' + anchor + '" style="font-size:8.5px;fill:#a89479">难度定死</text>';
      } else {
        s += '<circle class="rhit" data-k="' + RADAR_AX[i].k + '" cx="' + cur[i][0].toFixed(1) + '" cy="' + cur[i][1].toFixed(1) + '" r="13" fill="rgba(231,155,58,0.001)"/>';
        s += '<circle class="rk" data-k="' + RADAR_AX[i].k + '" cx="' + cur[i][0].toFixed(1) + '" cy="' + cur[i][1].toFixed(1) + '" r="3.6" fill="#e79b3a" stroke="#fff" stroke-width="1.1"/>';
      }
    }
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="词源配比雷达图">' + s + '</svg>';
  }

  /* 我的词：喂过的、还能判词性的，才进抽取池 */
  function ownWords() {
    var out = [];
    (st.fedList || []).forEach(function (w) {
      var k = String(w).toLowerCase();
      if (k.length < 2) return;
      if (!/^[a-zA-Z'-]+$/.test(w)) return;
      if (!posOf(k)) return;
      if (out.indexOf(w) < 0) out.push(w);
    });
    return out;
  }

  /* 最近几题用过的我的词，避免一连好几题都是同一个 */
  var RECENT_OWN = [];

  /* 我的词单独抽：词性对得上优先，最近用过的靠后 */
  function sampleOwn(n, used, prefer, out) {
    if (n <= 0) return out;
    var pool = ownWords().filter(function (w) { return !used[String(w).toLowerCase()]; });
    if (!pool.length) return out;
    var fresh = pool.filter(function (w) { return RECENT_OWN.indexOf(String(w).toLowerCase()) < 0; });
    var src = fresh.length ? fresh : pool;
    var same = src.filter(function (w) { return (prefer || []).indexOf(posOf(String(w).toLowerCase())) >= 0; });
    var pickFrom = same.length ? same : src;
    shuffleArr(pickFrom);
    for (var i = 0; i < pickFrom.length && out.length < n; i++) {
      var w = pickFrom[i], k = String(w).toLowerCase();
      if (used[k]) continue;
      used[k] = 1; out.push(w);
      RECENT_OWN.unshift(k);
    }
    RECENT_OWN = RECENT_OWN.slice(0, 4);
    return out;
  }

  /* 按百分比把 n 个名额分给各路（最大余数法，保证加起来正好 n） */
  function splitQuota(sh, n) {
    var lanes = ["own", "core", "mid", "big", "bk"], i, tot = 0, raw = {}, base = {}, used = 0;
    for (i = 0; i < lanes.length; i++) tot += sh[lanes[i]] || 0;
    if (tot <= 0) { return { own: 0, core: n, mid: 0, big: 0, bk: 0 }; }
    for (i = 0; i < lanes.length; i++) {
      raw[lanes[i]] = n * (sh[lanes[i]] || 0) / tot;
      base[lanes[i]] = Math.floor(raw[lanes[i]]);
      used += base[lanes[i]];
    }
    var left = n - used;
    var order = lanes.slice().sort(function (a, b) { return (raw[b] - base[b]) - (raw[a] - base[a]); });
    for (i = 0; i < order.length && left > 0; i++) { base[order[i]]++; left--; }
    return base;
  }

  function paintMix() {
    if (!$("mixOwn")) return;
    var sh = mixShares();
    var d = DIF[diffIdx()];
    $("mixOwn").textContent = sh.own + "%";
    var needN = ownNeed(), canN = Math.min(needN, Math.floor(sh.own * OWN_GROUP / 100 + 0.5));
    $("mixOwnNote").textContent = "按难度定死 " + needN + " 句" +
      (canN < needN ? "（词不够，这档只能给 " + canN + " 句，先多喂几个词）" : "，不用你管");
    if ($("mixCore")) $("mixCore").textContent = sh.core + "%";
    if ($("mixMid")) $("mixMid").textContent = sh.mid + "%";
    if ($("mixBigG")) $("mixBigG").textContent = sh.big + "%";
    if ($("mixBig")) $("mixBig").textContent = sh.bk + "%";
    /* v20 阶段5：五点条按百分比铺开（v24b：长条已下线，有则更新，无则跳过） */
    MIX_KEYS.forEach(function (k) {
      var seg = document.querySelector('#mixBar .ms[data-k="' + k + '"]');
      if (!seg) return;
      seg.style.flexGrow = String(sh[k] || 0);
      seg.classList.toggle("zero", (sh[k] || 0) < 6);
      var p = seg.querySelector(".pct");
      if (p) p.textContent = sh[k] + "%";
    });
    $("mixSum").textContent = "你 " + sh.own + "% · 小 " + sh.core + "% · 中 " + sh.mid + "% · 大 " + sh.big + "% · 特供 " + sh.bk + "%";
    var dt = $("mixDiff"); dt.textContent = d.name; dt.className = "dtag " + d.cls;
    $("mixTip").textContent = d.tip + "（每题 " + d.dis + " 个多余词）";
    if ($("mixRange")) $("mixRange").value = mix.v;
    paintRadar(sh);
  }
  /* v20 阶段5：拖动某个圆点 —— 该段跟着手走，其余四段按原比例让位；顶到 0 / 满额就回弹 */
  var MIX_CAP = 85;
  function setMixShare(k, pct) {
    /* 我的词由难度定死，不许手拉 */
    if (k === "own") {
      say("「我的词」这一路按难度定死了：入门 " + OWN_SENT[0] + " 句 / 常练 " + OWN_SENT[1] + " 句 / 挑战 " + OWN_SENT[2] + " 句。想让它多占，换难度档就行。");
      return;
    }
    var ownLock = ownShare();
    var cur = mixShares(), next = { own: ownLock }, others = [], restSum = 0, i;
    for (i = 0; i < MIX_KEYS.length; i++) {
      if (MIX_KEYS[i] !== k && MIX_KEYS[i] !== "own") others.push(MIX_KEYS[i]);
    }
    for (i = 0; i < others.length; i++) restSum += (cur[others[i]] || 0);
    var v = Math.max(0, Math.min(Math.min(MIX_CAP, 100 - ownLock), Math.round(pct)));
    var remain = 100 - ownLock - v;
    for (i = 0; i < others.length; i++) {
      next[others[i]] = restSum > 0 ? Math.round(remain * (cur[others[i]] || 0) / restSum) : Math.round(remain / others.length);
    }
    next[k] = v;
    /* 凑整误差：补到最后一个没被拖的那一类 */
    var fixIdx = others.length ? others[others.length - 1] : k, tot = 0;
    for (i = 0; i < MIX_KEYS.length; i++) tot += (next[MIX_KEYS[i]] || 0);
    next[fixIdx] += 100 - tot;
    if (next[fixIdx] < 0) next[fixIdx] = 0;
    mix.sh = fixSh(next);
    mix.sh.own = ownLock;                       /* fixSh 可能挪动，钉回来 */
    tot = 0;
    for (i = 0; i < MIX_KEYS.length; i++) tot += (mix.sh[MIX_KEYS[i]] || 0);
    if (tot !== 100) mix.sh.core += 100 - tot;
    mix.v = mix.sh.bk;
    paintMix();
  }
  function mixResetAll() {
    mix.sh = null;
    mix.v = 30;
    try { localStorage.removeItem("sq_mix_sh"); localStorage.setItem("sq_mix", "30"); } catch (e) {}
    paintMix();
    if (tv.list && tv.list.length) { refreshOwnHead(); loadQ(); }
    say("配比回到推荐值：<b>" + DIF[diffIdx()].name + "</b>，每题 " + DIF[diffIdx()].dis + " 个多余词。");
  }
  function shuffleArr(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function sampleWords(pool, n, used, prefer, mode) {
    if (n <= 0) return [];
    var cand = [];
    pool.forEach(function (w) {
      var k = w.toLowerCase();
      if (used[k] || k.length < 2) return;
      if (!/^[a-zA-Z'-]+$/.test(w)) return;
      cand.push(w);
    });
    shuffleArr(cand);
    var out = [];
    var p = prefer || [];
    if (mode === "same" && p.length) {
      cand.forEach(function (w) { if (out.length < n && p.indexOf(posOf(w.toLowerCase())) >= 0) out.push(w); });
    } else if (mode === "diff" && p.length) {
      cand.forEach(function (w) { if (out.length < n && p.indexOf(posOf(w.toLowerCase())) < 0) out.push(w); });
    }
    cand.forEach(function (w) { if (out.length < n && out.indexOf(w) < 0) out.push(w); });
    out.forEach(function (w) { used[w.toLowerCase()] = 1; });
    return out;
  }
  var ALL_WORDS = FEED.map(function (x) { return x.w; });
  var MID_WORDS = MID.map(function (x) { return x.w; });
  var BIG_WORDS = ALL_WORDS.filter(function (w) { return CORE.indexOf(w) < 0 && MID_WORDS.indexOf(w) < 0; });

  function buildDistract(S) {
    var d = DIF[diffIdx()];
    var used = {}, prefer = [];
    S.ans.forEach(function (t) {
      used[t.w.toLowerCase()] = 1;
      if (t.b) used[t.b.toLowerCase()] = 1;
      var p = posOf((t.b || t.w).toLowerCase());
      if (p && prefer.indexOf(p) < 0) prefer.push(p);
    });
    (S.extra || []).forEach(function (w) { used[w.toLowerCase()] = 1; });
    var out = [];
    var keep = (S.extra || []).slice(0, 1);
    keep.forEach(function (w) { out.push(w); used[w.toLowerCase()] = 1; });

    var need0 = d.dis - out.length;
    if (need0 > 0) {
      /* v18/v19 阶段4：五路同一个配比，逐个别抽（轮盘），长期分布就等于界面上那几个百分比 */
      var sh = mixShares();
      var lanes = [
        { k: "own", w: sh.own, pool: ownWords() },
        { k: "core", w: sh.core, pool: CORE },
        { k: "mid", w: sh.mid, pool: MID_WORDS },
        { k: "big", w: sh.big, pool: BIG_WORDS },
        { k: "bk", w: sh.bk, pool: BOOK_WORDS_L }
      ].filter(function (l) { return l.w > 0 && l.pool && l.pool.length; });

      var tries = 0;
      while (out.length < d.dis && lanes.length && tries < 40) {
        tries++;
        var tot = 0, i;
        for (i = 0; i < lanes.length; i++) tot += lanes[i].w;
        var r = Math.random() * tot, lane = lanes[lanes.length - 1];
        for (i = 0; i < lanes.length; i++) { r -= lanes[i].w; if (r <= 0) { lane = lanes[i]; break; } }
        var before = out.length;
        if (lane.k === "own") {
          sampleOwn(1, used, prefer, out);
        } else {
          out = out.concat(sampleWords(lane.pool, 1, used, prefer, d.mode));
        }
        if (out.length === before) lane.w = 0;   /* 这一路抽空了，后面不再抽它 */
        lanes = lanes.filter(function (l) { return l.w > 0; });
      }
      /* 兜底：全池补齐，不让格子空着 */
      var gap = d.dis - out.length;
      if (gap > 0) {
        var all = CORE.concat(MID_WORDS).concat(BIG_WORDS).concat(BOOK_WORDS_L).concat(ownWords());
        out = out.concat(sampleWords(all, gap, used, null, null));
      }
    }
    return out;
  }

  /* ---------- 松鼠 ---------- */
  var bubT = 0;
  function bubbleShow(ms) {
    if (!elBubble) return;
    elBubble.classList.add("show");
    clearTimeout(bubT);
    bubT = setTimeout(function () { elBubble.classList.remove("show"); }, ms || 2800);
  }
  function say(txt, mood, withPop, kind, speakText) {
    elBubble.innerHTML = txt;
    bubbleShow(2200 + Math.min(2600, String(txt).length * 60));
    elBody.setAttribute("class", mood || "");
    headNudge();
    if (withPop) {
      elBubble.classList.remove("pop");
      void elBubble.offsetWidth;
      elBubble.classList.add("pop");
    }
    if (kind) ttsSay(speakText || txt, kind);   /* 只有 鼓励/安慰/动画 三类才发声 */
  }
  function resetMood(delay) { setTimeout(function () { elBody.setAttribute("class", ""); }, delay || 1400); }

  /* =======================================================
     v6 情绪层
     时间感知 / 稀有动作 / 连续天数 / 视线 / 抚摸 /
     瞌睡 / 判错温和化 / 合成音效 / 窝的成长
  ======================================================= */
  var elSvg = document.querySelector("#sqPet");
  var elEyes = $("sqEyes");
  var elBox = document.querySelector("#sqNest");
  var RM = false;
  try { RM = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) {}
  function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------- D. WebAudio 合成音效 ---------- */
  var SND = { ctx: null, on: true, ready: false };
  try { SND.on = localStorage.getItem("sq_snd") !== "0"; } catch (e) {}
  function sndCtx() {
    if (SND.ctx) return SND.ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { SND.ctx = new AC(); } catch (e) { return null; }
    return SND.ctx;
  }
  function tone(f0, f1, dur, type, vol, delay) {
    var c = sndCtx(); if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, hz, delay) {
    var c = sndCtx(); if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = c.createBufferSource(); s.buffer = buf;
    var f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = hz || 1800;
    var g = c.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(t0);
  }
  function sfx(name) {
    if (!SND.on) return;
    var c0 = sndCtx(); if (!c0) return;
    if (c0.state === "suspended") { try { c0.resume(); } catch (e) {} }
    SND.ready = true;
    if (name === "chew") { tone(150, 92, .07, "triangle", .10); tone(142, 86, .07, "triangle", .09, .09); }
    else if (name === "ding") { tone(880, 880, .12, "sine", .10); tone(1320, 1320, .22, "sine", .07, .07); }
    else if (name === "boop") { tone(300, 170, .16, "sine", .09); }
    else if (name === "flip") { noise(.13, .045, 2400); }
    else if (name === "whoosh") { noise(.17, .035, 900); }
    else if (name === "pop") { tone(520, 780, .08, "sine", .06); }
    /* v9 判题音效层次 */
    else if (name === "ok") { tone(760, 760, .10, "sine", .10); tone(1140, 1140, .14, "sine", .085, .085); }
    else if (name === "ok3") { tone(760, 760, .10, "sine", .10); tone(1010, 1010, .10, "sine", .085, .085); tone(1520, 1520, .20, "sine", .075, .17); }
    else if (name === "great") { tone(680, 680, .10, "triangle", .10); tone(905, 905, .10, "triangle", .095, .08); tone(1140, 1140, .10, "triangle", .09, .16); tone(1520, 1520, .28, "sine", .085, .24); noise(.16, .03, 3200, .24); }
    /* v12 P1b：一档"很轻的一声"—— 只在第一次错时响，不打断思路 */
    else if (name === "tick") { tone(600, 500, .055, "sine", .030); }
    else if (name === "soft") { tone(340, 250, .22, "sine", .07); tone(255, 205, .26, "sine", .055, .12); }
  }
  function sndBtnPaint() {
    var b = $("btnSound"); if (!b) return;
    b.textContent = SND.on ? "🔊" : "🔈";
    b.classList.toggle("off", !SND.on);
    b.setAttribute("aria-pressed", SND.on ? "true" : "false");
  }
  sndBtnPaint();
  if ($("btnSound")) $("btnSound").onclick = function (e) {
    e.stopPropagation();
    SND.on = !SND.on;
    try { localStorage.setItem("sq_snd", SND.on ? "1" : "0"); } catch (e2) {}
    sndBtnPaint();
    if (SND.on) { SND.ready = true; sfx("ding"); }
    saySoft(SND.on ? "声音开了。" : "那我安静吃。", true);
  };
  function unlockSnd() { SND.ready = true; sndCtx(); }
  document.addEventListener("pointerdown", unlockSnd, { once: true });
  document.addEventListener("touchstart", unlockSnd, { once: true });

  /* ---------- D2. 台词朗读（v11，三音色：女声鼓励 / 男声安慰 / 松鼠音配动画） ---------- */
  var TTS = { on: true, last: 0, tim: 0, ok: (typeof window !== "undefined" && !!window.speechSynthesis), cache: {} };
  try { TTS.on = localStorage.getItem("sq_tts") !== "0"; } catch (e0) {}

  /* 只念三类：动画效果(anim) / 安慰(comfort) / 鼓励(praise)。
     语法解释、✔ 统计、操作提示一律不念。 */
  var SEX = "f";
  try { var _sx = localStorage.getItem("sq_sex"); if (_sx === "m" || _sx === "f") SEX = _sx; } catch (e0b) {}
  var VOICE = {
    praise:  { nm: "鼓励" },
    comfort: { nm: "安慰" },
    anim:    { nm: "动画" },
    great:   { nm: "鼓励" }
  };
  /* 语速/音高参数只作用于系统语音兜底（无本地配音时）；本地配音为原速录音，不调语速 */
  var TUNE = {
    f: { praise: [1.06, 1.30], comfort: [0.99, 0.80], anim: [1.14, 1.86], great: [1.06, 1.30] },
    m: { praise: [1.00, 1.02], comfort: [0.94, 0.72], anim: [1.04, 1.30], great: [1.00, 1.02] }
  };
  var V_FEM = /Xiaoxiao|Xiaoyi|Xiaohan|Xiaomo|Xiaorui|Huihui|Yaoyao|Tingting|Xiaoshuang|Female|女/i;
  var V_MAL = /Kangkang|Yunxi|Yunjian|Yunyang|Yunhao|Yunfeng|Male|男/i;

  function ttsClean(s) {
    s = String(s == null ? "" : s)
      .replace(/<br\s*\/?>/gi, "。")
      .replace(/<[^>]+>/g, "")
      .replace(/（[^）]*）/g, "")
      .replace(/【[^】]*】/g, "")
      .replace(/时态｜[^。]*。/g, "")
      .replace(/✔[^。]*。/g, "")
      .replace(/[ \t\r\n]+/g, " ")
      .replace(/。{2,}/g, "。")
      .replace(/([.?!])\s*。/g, "$1")
      .replace(/^[。，、；：\s]+/, "")
      .trim();
    if (s.length > 60) s = s.slice(0, 60);
    return s;
  }
  function ttsZh() {
    if (!TTS.ok) return [];
    var vs = [];
    try { vs = window.speechSynthesis.getVoices() || []; } catch (e1) { return []; }
    return vs.filter(function (v) { return /zh[-_]?(CN|Hans)|Chinese|中文/i.test((v.lang || "") + " " + (v.name || "")); });
  }
  function ttsPick(kind) {
    if (!TTS.ok) return null;
    if (kind in TTS.cache) return TTS.cache[kind];
    var zh = ttsZh(), want = SEX, v = null;
    if (want === "m") {
      var ms = zh.filter(function (x) { return V_MAL.test(x.name || ""); });
      v = ms[0] || zh[0] || null;
    } else {
      var fs = zh.filter(function (x) { return V_FEM.test(x.name || ""); });
      v = fs[0] || zh[0] || null;   /* 松鼠音取女声，再靠 pitch 拉成童声 */
    }
    TTS.cache[kind] = v;
    return v;
  }
  if (TTS.ok && window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = function () { TTS.cache = {}; };
  }
  function ttsSet(u, kind) {
    var c = (TUNE[SEX] || TUNE.f)[kind] || (TUNE[SEX] || TUNE.f).anim;
    u.lang = "zh-CN"; u.rate = c[0]; u.pitch = c[1]; u.volume = 1;
    var v = ttsPick(kind);
    if (v) { u.voice = v; u.lang = v.lang || "zh-CN"; }
  }
  /* v17 读法：单词/形态的英文发音（与中文台词 TTS 分开） */
  var EN = { v: null, ok: (typeof window !== "undefined" && !!window.speechSynthesis) };
  function enVoice() {
    if (!EN.ok) return null;
    if (EN.v) return EN.v;
    var vs = window.speechSynthesis.getVoices() || [];
    var pick = null;
    for (var i = 0; i < vs.length; i++) {
      var l = (vs[i].lang || "").toLowerCase();
      if (l === "en-us") { pick = vs[i]; break; }
      if (!pick && l.indexOf("en") === 0) pick = vs[i];
    }
    EN.v = pick || null;
    return EN.v;
  }
  function enSay(txt) {
    if (!EN.ok || !txt) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(txt));
      var v = enVoice();
      if (v) u.voice = v;
      u.lang = (v && v.lang) || "en-US";
      u.rate = 0.88; u.pitch = 1; u.volume = 1;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function ipaOf(w) {
    if (!window.IPA || !w) return "";
    return IPA[w] || IPA[String(w).toLowerCase()] || "";
  }
  if (EN.ok && window.speechSynthesis.addEventListener) {
    window.speechSynthesis.addEventListener("voiceschanged", function () { EN.v = null; enVoice(); });
  }

  /* ---------- D2b. 本地配音（v36：女声晓晓 / 男声云夏，原速播放，不做语速调制） ---------- */
  var VOX_EL = null, VOX_KEYS = {};
  function voxKeys(sex) {
    if (VOX_KEYS[sex]) return VOX_KEYS[sex];
    if (!window.VOX) return [];
    var pack = (window.VOX && (window.VOX[sex] || window.VOX.f)) || {}, ks = [];
    for (var k in pack) ks.push(k);
    ks.sort(function (a, b) { return b.length - a.length; });
    VOX_KEYS[sex] = ks; return ks;
  }
  function voxFind(s) {
    if (!window.VOX || !s) return null;
    var pack = window.VOX[SEX] || window.VOX.f;
    if (!pack) return null;
    if (pack[s]) return pack[s];
    var ks = voxKeys(SEX);
    for (var i = 0; i < ks.length; i++) {
      if (ks[i].length >= 4 && s.indexOf(ks[i]) === 0) return pack[ks[i]];
    }
    return null;
  }
  function voxSay(s) {
    if (!window.VOX && window.__VOX_LOAD) { try { window.__VOX_LOAD(); } catch (e) {} }  /* 20261219 声音包还没到：顺手催一下 */
    var uri = voxFind(s);
    if (!uri) return false;
    try {
      if (TTS.tim) { clearTimeout(TTS.tim); TTS.tim = 0; }
      if (!VOX_EL) VOX_EL = new Audio();
      var a = VOX_EL;
      try { a.pause(); } catch (e) {}
      a.src = uri; a.volume = 1;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
      TTS.last = Date.now();
      return true;
    } catch (e) { return false; }
  }
  function voxStop() { if (VOX_EL) { try { VOX_EL.pause(); VOX_EL.currentTime = 0; } catch (e) {} } }

  function ttsPlay(s, kind) {
    if (!TTS.on || !TTS.ok || !VOICE[kind]) return;
    try {
      var u = new SpeechSynthesisUtterance(s);
      ttsSet(u, kind);
      TTS.last = Date.now();
      window.speechSynthesis.speak(u);
    } catch (e2) {}
  }
  function ttsSay(txt, kind) {
    if (!TTS.on || !VOICE[kind]) return;
    var s = ttsClean(txt);
    if (!s) return;
    if (voxSay(s)) return;              /* 有本地配音就用本地，音色恒定 */
    if (!TTS.ok) return;                /* 没有的句子退回系统 TTS */
    if (TTS.tim) { clearTimeout(TTS.tim); TTS.tim = 0; }
    var gap = 380 - (Date.now() - TTS.last);
    var shoot = function () {
      TTS.tim = 0;
      try { window.speechSynthesis.cancel(); } catch (e3) {}
      setTimeout(function () { ttsPlay(s, kind); }, 60);
    };
    if (gap <= 0) shoot(); else TTS.tim = setTimeout(shoot, gap);
  }
  function ttsStop() { voxStop(); try { window.speechSynthesis.cancel(); } catch (e4) {} }
  /* 开启时串行试听三种音色一遍 */
  function ttsDemo() {
    if (!TTS.on) return;
    var seq = ["一次就中！尾巴都翘起来了。", "这一格我想换一个词。", "转个圈给你看看——看到了吗？"];
    var i = 0;
    (function step() {
      if (i >= seq.length || !TTS.on) return;
      var uri = voxFind(ttsClean(seq[i++]));
      if (!uri) { setTimeout(step, 200); return; }
      var a = new Audio();
      a.onended = function () { setTimeout(step, 140); };
      a.onerror = function () { setTimeout(step, 140); };
      a.src = uri;
      var p = a.play();
      if (p && p.catch) p.catch(function () { setTimeout(step, 140); });
    })();
  }
  function ttsBtnPaint() {
    var b = $("btnVoice"); if (!b) return;
    b.textContent = TTS.on ? "\ud83d\udde3" : "\ud83e\udd2b";
    b.classList.toggle("off", !TTS.on);
    b.setAttribute("aria-pressed", TTS.on ? "true" : "false");
    b.title = TTS.on ? ("台词朗读：开（" + (SEX === "m" ? "男声" : "女声") + " · 原速预设）") : "台词朗读：关";
  }
  function sexBtnPaint() {
    var b = $("btnSex"); if (!b) return;
    b.textContent = SEX === "m" ? "男" : "女";
    b.classList.toggle("male", SEX === "m");
    b.title = "声音：" + (SEX === "m" ? "男声" : "女声") + "（点击切换）";
    b.setAttribute("aria-pressed", SEX === "m" ? "true" : "false");
  }
  sexBtnPaint();
  if ($("btnSex")) $("btnSex").onclick = function (e) {
    e.stopPropagation();
    SEX = SEX === "m" ? "f" : "m";
    try { localStorage.setItem("sq_sex", SEX); } catch (e7) {}
    TTS.cache = {}; VOX_KEYS = {};
    sexBtnPaint(); ttsBtnPaint();
    if (TTS.on) { sfx("ding"); setTimeout(function () { voxSay(voxFind(ttsClean("转个圈给你看看——看到了吗？")) ? ttsClean("转个圈给你看看——看到了吗？") : ""); }, 120); }
  };
  ttsBtnPaint();
  if ($("btnVoice")) $("btnVoice").onclick = function (e) {
    e.stopPropagation();
    TTS.on = !TTS.on;
    try { localStorage.setItem("sq_tts", TTS.on ? "1" : "0"); } catch (e5) {}
    ttsBtnPaint();
    if (TTS.on) {
      saySoft("我念给你听。<br><span style='color:#a89684'>（先听三种声音：鼓励 · 安慰 · 动画）</span>", false);
      sfx("ding");
      ttsStop();
      setTimeout(ttsDemo, 260);
    } else {
      ttsStop();
      saySoft("那我只看不念。", false);
      sfx("boop");
    }
  };

  /* ---------- E. 动效并发控制 ---------- */
  var ACT = { busy: false, t: 0 };
  function actPlay(cls, dur) {
    if (RM) return false;
    if (ACT.busy) return false;
    ACT.busy = true;
    clearTimeout(ACT.t);
    elBody.setAttribute("class", cls);
    ACT.t = setTimeout(function () { elBody.setAttribute("class", ""); ACT.busy = false; }, dur);
    return true;
  }

  /* ---------- 气泡/体态微动 ---------- */
  function saySoft(txt, pop, kind, speakText) {
    elBubble.innerHTML = txt;
    bubbleShow(2200 + Math.min(2600, String(txt).length * 60));
    if (kind) ttsSay(speakText || txt, kind);
    if (pop) {
      elBubble.classList.remove("pop");
      void elBubble.offsetWidth;
      elBubble.classList.add("pop");
    }
    headNudge();
  }
  var tiltT = 0, tiltUntil = 0, nudgeT = 0;
  function tilt(dir, dur) {
    if (RM || !elSvg) return;
    dur = dur || 1500;
    tiltUntil = Date.now() + dur;
    clearTimeout(tiltT);
    elSvg.style.transform = "rotate(" + (dir === "L" ? -4.5 : 4.5) + "deg)";
    tiltT = setTimeout(function () { elSvg.style.transform = ""; tiltUntil = 0; }, dur);
  }
  /* =======================================================
     v12 P1：松鼠跑过去，指住错的那一格
     档位按「同一格连错几次」走，不按错误类型频繁可怜巴巴
  ======================================================= */
  /* v12 P1b：错词块回池的两种最简做法 —— 0=视觉推回（默认，块还在槽里） 1=真退回词池（槽变空） */
  var PB_MODE = 1; /* B版定版：真推回；地址后加 ?pb=0 可临时回到 A 版 */
  try { if (new URLSearchParams(location.search).get("pb") === "1") PB_MODE = 1; } catch (e) {}

  /* B 版：把这一格里的词块真的摘下来、放回词池末尾 */
  function pushBackSlot(diff) {
    var pi = tv.picked[diff];
    if (pi === null || pi === undefined) return;
    var item = tv.pool[pi];
    tv.picked[diff] = null;
    tv.pool.splice(pi, 1);
    item.used = false;
    tv.pool.push(item);
    tv.picked = tv.picked.map(function (x) {
      return (x === null || x === undefined) ? x : (x > pi ? x - 1 : x);
    });
    renderSlots(); renderPool();
    var box = $("pool");
    var last = box ? box.lastElementChild : null;
    if (last) { last.classList.add("backin"); }
    sfx("whoosh");
  }
  /* v12 P1b：文案重写 —— 三个档全部重来，短、直白、有温度 */
  var LOSE_T1 = [
    "这一格我想换一个词。",
    "等一下，这里我觉得不对。",
    "这里先别急，我们再看看。",
    "这一格我有点拿不准。",
    "嗯，这个位置我打个问号。"
  ];
  var LOSE_T2 = [
    "又是这一格，我们再一起看看。",
    "还是这里，别着急，慢慢来。",
    "这一格有点倔，我们换个想法。",
    "它还是没站对，我们再试一次。"
  ];
  var LOSE_T3 = [
    "这一格摔了几次了，别急，我们一起看答案。",
    "没事的，这一格我们看答案学一下。",
    "不怪你，这一格确实难，看一眼答案。"
  ];
  /* v13：三次以内都要告诉用户「怎么改」，一档只给方向，不直接给答案 */
  var ROLE_CN = {
    S: "主语", O: "宾语", V: "动词", A: "状语", Det: "限定词", Q: "疑问词",
    Neg: "否定词", T: "there be", Conj: "连词", Adv: "副词", Aux: "助动词", P: "介词", C: "补语"
  };
  /* 20261221 错因新口径：说法只从《必须会的句式》《必须会的基本语法》里出，
     口吻照《02 我的语言风格》—— 说清这题坑在哪，不喊「错」 */
  /* 20261224 甲方案：词全挑对只是站位不同，松鼠自己挪回去后过关，不说成“你自己迈过去了” */
  var XW_WIN = [
    "归位了。",
    "摆回真题的位置，这句就过了。",
    "对了。真题就是这么排的。"
  ];
  var XW_WHY = {
    SWAP: "第 {n} 格换了岗。先说谁，再说干了什么，最后说落到谁身上。",
    SWAPS: "第 {n} 格换了岗。两块对调，念一遍，先后顺序就露出来了。",
    PICK: "第 {n} 格的类别没错，词要换成同一类的。",
    DET: "第 {n} 格要限定词。a、the、my 这类贴名词前头，跟名词不分开。",
    ADV: "第 {n} 格要副词。修饰动作的站动作后头，修饰形容词的站前头。",
    PRON: "第 {n} 格要代词。站主语位置用主格，站动词或介词后头用宾格。",
    QW: "第 {n} 格要疑问词。what、where 这类打头，站最前面一格。",
    AUX: "第 {n} 格要 Do 或 be。问句里它们拎到主语前面，别留在原地。",
    NEG: "第 {n} 格要 not。它贴着助动词或 be 动词，别自己往后跑。",
    V: "第 {n} 格要动词。这句讲什么时候的事，动词就照那个形态站。",
    NOUN: "第 {n} 格要主语或宾语。那儿站人、站物，别塞别的词块。",
    IMP: "第 {n} 格是祈使句的动词。祈使句不站主语，动词原形打头，直接叫人做事。",
    PREP: "第 {n} 格要介词。它和后面跟着的东西不能分家。",
    CONJ: "第 {n} 格要连接词。它站从句那一半的开头，把两半接起来。",
    THERE: "第 {n} 格走 there be。先亮 there be，再说有什么，最后说在哪。",
    POS: "第 {n} 格站错位了。主语先站，动词跟上，其余的跟着它排。",
    STRUCT: "整句重排。这句是{want}，一格一格来。"
  };
  var XW_SET = {
    q: "what who when where how why whose which whom".split(" "),
    aux: "do does did is am are was were be been can could will would shall should must may might has have had".split(" "),
    be: "is am are was were be".split(" "),
    det: "a an the this that these those some any my your his its our their every each no another both all many much few several".split(" ")
  };
  function xwClean(w) { return String(w || "").replace(/[^A-Za-z']/g, "").toLowerCase(); }
  function xwIn(list, w) { return list.indexOf(xwClean(w)) >= 0; }
  function xwFill(t, n, want) {
    var s = String(t).replace("{n}", n).replace("{c}", n);
    return want ? s.replace("{want}", want) : s;
  }
  function xwStruct(arr) {
    var w = (arr || []).map(xwClean), n = w.length;
    if (!n) return "主语 + 动词 + 宾语";
    if (w[0] === "there") return "There + be + 东西 + 地点";
    if (xwIn(XW_SET.q, w[0])) {
      if (w[1] && xwIn(XW_SET.be, w[1])) return "疑问词 + be + 主语 + 其余";
      if (w[1] && xwIn(XW_SET.aux, w[1])) return "疑问词 + Do/Does + 主语 + 动词";
      return "疑问词 + 主语 + 动词";
    }
    if (w.indexOf("not") >= 0) return "主语 + 助动词 + not + 动词";
    if (xwIn(XW_SET.be, w[0])) return "be + 主语 + 表语";
    if (xwIn(XW_SET.aux, w[0])) return "Do/Does + 主语 + 动词 + 其余";
    if (w[1] && xwIn(XW_SET.be, w[1])) return "主语 + be + 表语";
    if (w[1] && xwIn(XW_SET.aux, w[1])) return "主语 + 助动词 + 动词";
    if (w[2] && xwIn(XW_SET.be, w[2])) return "主语 + be + 过去分词";
    if (n <= 3) return "原句的先后";
    return "主语 + 动词 + 宾语";
  }
  /* 20261221：同一格连错第二次改口径，别让人一句话看两遍 */
  var _xwLast = "", _xwN = 0;
  function xwOnce(key, txt) {
    if (key === _xwLast) { _xwN++; } else { _xwLast = key; _xwN = 1; }
    return _xwN >= 2 ? "又是这一格。" + txt : txt;
  }
  /* 20261224：祈使句首词在题库里被标成 r=S，提示条不能按「主语」讲，要先认出祈使句 */
  function isImpS(S) {
    try {
      var l = (window.SV && SV.tagOf && S) ? (SV.tagOf(S).line || "") : "";
      return l.indexOf("祈使句") >= 0;
    } catch (e) { return false; }
  }
  function lightHint(diff, A, sameOrder, wrongs, imp) {
    /* 20261221：两档都走同一套口径，第 1 次说坑在哪，格子自己会动，不再喊「错在」 */
    var cell = diff + 1, base;
    if (wrongs && wrongs.length >= 2 && sameOrder)
      base = xwFill(A.length >= 5 ? XW_WHY.SWAP : XW_WHY.SWAPS, wrongs.map(function (i) { return i + 1; }).join("、"));
    else if (sameOrder) base = xwFill(XW_WHY.PICK, cell);
    else if (A.r === "V" || A.r === "Aux") base = xwFill(XW_WHY.V, cell);
    else if (imp && A.r === "S") base = xwFill(XW_WHY.IMP, cell);
    else if (A.r === "S" || A.r === "O") base = xwFill(XW_WHY.NOUN, cell);
    else if (A.r === "Det") base = xwFill(XW_WHY.DET, cell);
    else if (A.r === "Q") base = xwFill(XW_WHY.QW, cell);
    else if (A.r === "Neg") base = xwFill(XW_WHY.NEG, cell);
    else if (A.r === "T") base = xwFill(XW_WHY.THERE, cell);
    else if (A.r === "Conj") base = xwFill(XW_WHY.CONJ, cell);
    else if (A.r === "P") base = xwFill(XW_WHY.PREP, cell);
    else if (A.r === "Adv") base = xwFill(XW_WHY.ADV, cell);
    else base = xwFill(XW_WHY.POS, cell);
    return xwOnce(diff + "|" + A.r + "|" + sameOrder, base);
  }
  /* 20261220 P4：答错就把「错在哪」写到题面提示栏（红标那块），口吻照样是讲义：
     先给能照做的动作，破折号后面补一句大白话。下一题重新上提示时自动恢复。 */
  function paintWrong(msg) {
    var box = $("qTip"); if (!box || !msg) return;
    box.className = "qTip wrong";
    box.innerHTML = "<i>坑在｜</i>" + msg;
    box.onclick = null;
    box.classList.remove("open");
  }

  /* 20261224 甲：词全挑对、只是站的先后跟真题不一样。
     只认两种可核对的情形：一个词纯挪位、两个词对调；别的一律不认。 */
  function xwOrderOnly(S, pick) {
    var n = S.ans.length, a = [], p = [], i, k;
    for (i = 0; i < n; i++) {
      a.push(S.ans[i] ? S.ans[i].w : "");
      p.push(pick[i] ? pick[i].w : "");
    }
    if (!n || a.join("\u0001") === p.join("\u0001")) return null;
    var ca = {}, cu = {};
    for (i = 0; i < n; i++) { ca[a[i]] = (ca[a[i]] || 0) + 1; cu[p[i]] = (cu[p[i]] || 0) + 1; }
    var keys = Object.keys(ca);
    for (k = 0; k < keys.length; k++) if (ca[keys[k]] !== (cu[keys[k]] || 0)) return null;
    if (Object.keys(cu).length !== keys.length) return null;
    var same = function (arr) { return arr.join("\u0001") === a.join("\u0001"); };
    var q, t, c, x, tmp;
    for (q = 0; q < n; q++) {
      for (t = 0; t < n; t++) {
        if (q === t) continue;
        c = p.slice(); x = c.splice(q, 1)[0]; c.splice(t, 0, x);
        if (same(c)) return { word: p[q], other: "", from: q, to: t, pair: false };
      }
    }
    for (q = 0; q < n; q++) {
      for (t = q + 1; t < n; t++) {
        if (p[q] === p[t]) continue;
        c = p.slice(); tmp = c[q]; c[q] = c[t]; c[t] = tmp;
        if (same(c)) return { word: p[q], other: p[t], from: q, to: t, pair: true };
      }
    }
    return null;
  }
  /* 真题这句里这个词站在哪儿（只说能核对的事实） */
  function xwWhere(S, oo) {
    var n = S.ans.length;
    if (oo.pair) return "站在 <b>" + oo.other + "</b> " + (oo.to > oo.from ? "后面" : "前面");
    if (oo.to === 0) return "打头站";
    if (oo.to === n - 1) return "摆在最后";
    return "站在 <b>" + S.ans[oo.to - 1].w + "</b> 后面";
  }
  /* 能不能挪：只挪用户自己摆的格，锁定格和自动补的格一律不动 */
  function xwCanMove(oo) {
    if (!oo || !tv.picked) return false;
    var lo = Math.min(oo.from, oo.to), hi = Math.max(oo.from, oo.to), k;
    for (k = lo; k <= hi; k++) {
      if (tv.picked[k] === null || tv.picked[k] === undefined) return false;
      if ((tv.lockIdx || []).indexOf(k) >= 0) return false;
      if ((tv.autoIdx || []).indexOf(k) >= 0) return false;
    }
    return true;
  }
  function xwNudge(oo) {
    if (!xwCanMove(oo)) return false;
    var seq = tv.picked.slice(), x;
    if (oo.pair) { x = seq[oo.from]; seq[oo.from] = seq[oo.to]; seq[oo.to] = x; }
    else { x = seq.splice(oo.from, 1)[0]; seq.splice(oo.to, 0, x); }
    tv.picked = seq; tv.aim = null;
    try { tv.xwNudged = 1; } catch (e) {}
    renderSlots(); renderPool();
    return true;
  }
  /* 红标那块用“说一句”，不写“坑在” */
  function paintTell(msg) {
    var box = $("qTip"); if (!box || !msg) return;
    box.className = "qTip wrong";
    box.innerHTML = "<i>说一句｜</i>" + msg;
    box.onclick = null;
    box.classList.remove("open");
  }

  function headNudge() {
    if (RM || !elSvg) return;
    if (Date.now() < tiltUntil) return;
    clearTimeout(nudgeT);
    elSvg.style.transform = "rotate(2.6deg) translateX(1px)";
    nudgeT = setTimeout(function () { elSvg.style.transform = ""; }, 420);
  }

  /* ---------- B5. 视线跟随 ---------- */
  var lookSide = "";
  function eyesFollow(x, y) {
    if (RM || !elSvg) return;
    var r = elSvg.getBoundingClientRect();
    if (!r.width) return;
    var dx = x - (r.left + r.width / 2);
    var side = Math.abs(dx) < r.width * 0.22 ? "" : (dx > 0 ? "lookR" : "lookL");
    if (side === lookSide) return;
    elSvg.classList.remove("lookL", "lookR");
    if (side) elSvg.classList.add(side);
    lookSide = side;
  }
  document.addEventListener("mousemove", function (e) { eyesFollow(e.clientX, e.clientY); }, { passive: true });
  document.addEventListener("touchmove", function (e) {
    if (e.touches && e.touches[0]) eyesFollow(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  /* ---------- A2. 时间感知 ---------- */
  function dayPart() {
    var h = new Date().getHours();
    if (h < 5) return "late";
    if (h < 9) return "morning";
    if (h < 12) return "fore";
    if (h < 14) return "noon";
    if (h < 18) return "after";
    if (h < 23) return "night";
    return "late";
  }
  var GREET = {
    morning: ["早。今天先喂两个词醒醒脑。", "早上第一口，脑子最清楚。"],
    fore: ["上午的光刚好，来喂词？", "上午还长，慢慢嚼。"],
    noon: ["中午了，你也去吃点。", "趁这会儿喂我几个词。"],
    after: ["下午容易困，喂我几个词提提神。", "下午了，来点新词？"],
    night: ["晚上了。喂完就收工。", "夜里安静，适合啃词。"],
    late: ["这个点还没睡？我陪你嚼两个。", "这么晚了……喂完赶紧去睡。"]
  };
  function greetLine() { return pickOne(GREET[dayPart()] || GREET.after); }
  function dayPartTail() {
    var p = dayPart();
    if (p === "late") return " <span style='color:#a89684'>这个点了，喂完记得睡。</span>";
    if (p === "morning") return " <span style='color:#a89684'>早上的脑子最值钱。</span>";
    return "";
  }

  /* ---------- A4. 连续投喂天数 ---------- */
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function dayGap(a, b) {
    if (!a || !b) return 99;
    return Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);
  }
  function touchStreak() {
    var t = todayStr(), gap = dayGap(st.lastDay, t);
    if (!st.lastDay) { st.streak = 1; st.lastDay = t; persist(); return { gap: 0, streak: 1, first: true }; }
    if (st.lastDay === t) return { gap: 0, streak: st.streak || 1 };
    if (gap === 1) st.streak = (st.streak || 0) + 1;
    else if (gap > 1) st.streak = 1;
    else st.streak = st.streak || 1;
    st.lastDay = t;
    persist();
    return { gap: gap, streak: st.streak };
  }
  function streakTail(r) {
    if (!r || r.first) return "";
    if (r.gap > 1 && r.streak === 1) return "<br><span style='color:#a89684'>你有 " + (r.gap - 1) + " 天没来。我一直守在这儿——想你了，不怪你。</span>";
    if (r.streak === 3) return "<br><b>连着第 3 天。</b>你已经成了我的固定投喂人。";
    if (r.streak === 7) return "<br><b>整整 7 天。</b>窝里都有你的味道了。";
    if (r.streak > 7 && r.streak % 10 === 0) return "<br><b>连着 " + r.streak + " 天。</b>我数着呢。";
    if (r.streak >= 2) return "<br><span style='color:#a89684'>连着第 " + r.streak + " 天。</span>";
    return "";
  }

  /* ---------- A1. 话术池 ---------- */
  var MOOD = [
    "尾巴都翘起来了。", "爪子都是甜的。", "窝里又满一点。", "我记住你的好了。",
    "这才叫吃饭。", "腮帮子最有安全感的时候。", "嚼得脑袋直晃。", "这一口值了。",
    "腮帮子里有货了。", "别急，我慢慢咽。", "这味道我记住了。", "你再喂我真会胖。",
    "窝里那堆又高了一点。", "嚼的时候别打扰我。", "这一口比上一口香。", "先嚼哪颗我自己定。",
    "我尾巴自己动的，不怪我。", "有点困，但还能吃。", "嘴里塞满了还想说话。", "这词有点硬，但香。",
    "吃你的词是我一天的正事。", "你得早点来。", "我在听，边吃边听。", "这口留着过冬。",
    "嚼到一半忘了自己在嚼。", "很好，肚子有着落了。", "这波我吃得体面。", "腮帮子酸了也值。",
    "我偷偷留了一颗。", "你要是天天来就好了。", "别看我吃，我害羞。", "这个味道比较陌生，但我不挑。",
    "吃完了想打个嗝。", "你喂的词比词库的甜。"
  ];
  var FLY_SAY = [
    "好香！", "嚼嚼嚼…", "嗝～", "还要！", "甜！", "唔！", "啊——", "这口脆！",
    "别停。", "咔哧。", "腮帮子满啦。", "慢点儿喂。", "好吃到尾巴抖。", "再来！"
  ];
  var PRAISE = [
    "对了！这句稳稳的。", "完全正确，句式抓住了。", "漂亮，再来一句？", "对啦，这个你已经有了。",
    "这句没毛病。", "骨架摆对了，语序也顺。", "就是这个，记住这个手感。", "对得干脆。",
    "一句成立。", "你在变快。", "这个句式被你吃透了。", "干净，一次就中。"
  ];
  /* v9 判题情绪层：鼓励必须挂在事实上——一次就中 / 摔过又自己摆对 */
  var WIN_CLEAN = [
    "一次就中！尾巴都翘起来了。", "哇，这句你一眼就看穿了。", "咔一声全对，我腮帮子都惊了。",
    "干净利落，一个都没错。", "秒对！这颗松果给你留着。", "好快，我还没准备好你就拼完了。",
    "全中，连顺序都没差。", "这一下特别稳，手感来了。", "对得我原地转了个圈。",
    "一口气摆对，我服气。", "没给我挑毛病的机会，全对。", "这一句你拿得死死的。"
  ];
  var WIN_AGAIN = [
    "这次对了——刚才绊住的那一步，你自己迈过去了。", "对上了，刚才卡的那一格你现在说得清为什么了。",
    "改对了，这种自己找回来的对记得最牢。", "终于对上了，那口气可以松了。",
    "这回顺序对了，进步就在这一下。", "摔过一次还摆得对，这算真会。",
    "对了，刚才那个坑你回头看清楚了。", "对上了，这个比一次就中更值钱。"
  ];
  var WIN_COMBO3 = [
    "连对 3 题，<b>我开始有点崇拜你了。</b>", "三连对，<b>你手上有节奏了。</b>", "又对，<b>今天的状态你自己感觉得到吧。</b>"
  ];
  var WIN_COMBO5 = [
    "连对 <b>{n}</b> 题，我得缓缓。", "连对 <b>{n}</b> 题，这已经不是运气了。", "连对 <b>{n}</b> 题，窝里得给你腾个位置。"
  ];
  var TALK_REFED = [
    "这 <b>{n}</b> 个我都吃过了——不过再嚼一遍也香。",
    "又是老朋友。<b>{n}</b> 个，重嚼一遍当复习。",
    "<b>{n}</b> 个全是吃过的。没关系，反刍也是本事。"
  ];
  var TALK_FEW = [
    "收下 <b>{n}</b> 个新词，一小口，刚好。",
    "<b>{n}</b> 个，我先慢慢嚼，你别急着走。",
    "就 <b>{n}</b> 个？行，精打细算地吃。",
    "<b>{n}</b> 个新词。少是少点，但都进窝了。"
  ];
  /* v13：生词单独一句，先认生，再说吃法 —— 顺序不能反 */
  var EXT_LINE = [
    "其中 <b>{n}</b> 个不在我的词库里——我按你说的记下了，这几颗留到最后啃。",
    "有 <b>{n}</b> 个我不认识。没关系，先记下，我排在最后慢慢认。",
    "其中 <b>{n}</b> 个是生面孔。我把它们搁到最底下一层，慢慢磨。"
  ];
  var TALK_MANY = [
    "<b>{n}</b> 个新词一口吞了，腮帮子鼓起来。",
    "<b>{n}</b> 个！我先存颊囊，慢慢消化。",
    "一下子 <b>{n}</b> 个，你今天是下了狠心。",
    "<b>{n}</b> 个到手，窝要重新摆了。"
  ];
  var TALK_HUGE = [
    "哇，<b>{n}</b> 个！我全塞进颊囊了，得慢慢消化。",
    "<b>{n}</b> 个，你这是搬了半个词库过来。",
    "<b>{n}</b> 个……我今天不用干别的了，就嚼。"
  ];
  var TALK_FLOOD = [
    "<b>{n}</b> 个！！你这是把半个词库倒给我了。",
    "<b>{n}</b> 个？！我腮帮子装不下，得分几趟。"
  ];
  function moodTail() { return " <span style='color:#a89684'>" + pickOne(MOOD) + "</span>"; }

  /* ---------- A3. 稀有动作 ---------- */
  var RARE = [
    { k: "spin", t: "转个圈给你看看——看到了吗？" },
    { k: "big", t: "掏出一颗比你还大的松果。……分你一半？" },
    { k: "whisper", t: "过来点。我跟你说：你喂的词，我都记住了。" },
    { k: "give", t: "这个给你。别弄丢，我攒了很久。" }
  ];
  function bigAcorn() {
    var m = mouthPos();
    var d = document.createElement("div");
    d.className = "sqSay"; d.style.fontSize = "30px"; d.textContent = "🌰";
    d.style.left = (m.x - 40) + "px"; d.style.top = (m.y - 30) + "px";
    document.body.appendChild(d);
    requestAnimationFrame(function () {
      d.style.transform = "translate(-18px,8px) scale(1.6) rotate(-12deg)"; d.style.opacity = "0";
    });
    setTimeout(function () { d.remove(); }, 1100);
  }
  function giveAcorn() {
    var m = mouthPos();
    var d = document.createElement("div");
    d.className = "sqSay"; d.style.fontSize = "18px"; d.textContent = "🌰";
    d.style.left = (m.x + 6) + "px"; d.style.top = (m.y - 18) + "px";
    document.body.appendChild(d);
    requestAnimationFrame(function () {
      d.style.transform = "translate(56px,-30px) scale(1.1)"; d.style.opacity = "0";
    });
    setTimeout(function () { d.remove(); }, 1200);
  }
  function maybeRare(force) {
    if (RM) return false;
    if (!force && Math.random() > petRareP()) return false;  /* v46：概率挂心情，没精力就不闹 */
    var r = pickOne(RARE);
    if (r.k === "spin") { actPlay("spin", 860); tilt(pickOne(["L", "R"]), 1200); }
    else if (r.k === "big") bigAcorn();
    else if (r.k === "give") giveAcorn();
    setTimeout(function () { saySoft(r.t, true, "anim"); }, 130);
    return true;
  }

  /* ---------- B6. 抚摸互动 ---------- */
  var petCount = 0, petT = 0;
  function onPet(e) {
    if (!elSvg) return;
    var r = elSvg.getBoundingClientRect();
    if (!r.width) return;
    var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    if (px <= 0 || px >= 1 || py <= 0 || py >= 1) return;
    wake();
    if (typeof petRuffle === "function") petRuffle(e.clientX, e.clientY);   /* v49：手拂，心情 +2、冒一颗心 */
    petCount++;
    clearTimeout(petT);
    petT = setTimeout(function () { petCount = 0; }, 2600);
    if (petCount >= 3) {
      petCount = 0;
      if (actPlay("flipBelly", 760)) { saySoft("肚皮朝上了。……就这一次，挠轻点。", true, "anim"); }
      else { saySoft("别连着戳我，晕。", true, "anim"); }
      sfx("pop");
      return;
    }
    var cheek = (py > 0.16 && py < 0.38) && ((px > 0.14 && px < 0.4) || (px > 0.6 && px < 0.86));
    if (cheek) {
      if (!actPlay("eat", 720)) elBody.setAttribute("class", "");
      saySoft(pickOne(["腮帮子鼓的，别按。", "那儿是存粮的地方。", "呼——你在检查我吃饱没？"]), true, "anim");
      sfx("pop");
      return;
    }
    tilt("R", 880);
    saySoft(pickOne(["嗯，蹭到了。", "手别走。", "这样挺舒服的。", "再摸一下。", "耳朵后面也行。"]) + " <span style='color:#a89684'>（蹭了蹭你的手）</span>", true, "anim");
    sfx("pop");
  }
  if (elSvg) elSvg.addEventListener("click", onPet);

  /* ---------- B7. 瞌睡 / 噎住 ---------- */
  var sleepT = 0, zzzTimer = 0, sleeping = false;
  function clearZzz() {
    document.querySelectorAll(".zzz").forEach(function (x) { x.remove(); });
    clearInterval(zzzTimer); zzzTimer = 0;
  }
  function sleepNow() {
    if (sleeping || document.hidden || ACT.busy) return;
    if (typeof sqwNapEdge === "function" && sqwNapEdge()) return;   /* v49：先一步一顿挪到舞台边上，再趴下打盹 */
    if (SQW.el) { SQW.el.classList.remove("walking"); SQW.walking = false; }
    sleeping = true;
    elBody.setAttribute("class", "sleepy");
    elBody.classList.add("curled");  /* v47：蜷成一团 */
    clearZzz();
    var i = 0;
    var puffZ = function () {
      var m = mouthPos();
      var z = document.createElement("div");
      z.className = "zzz";
      z.textContent = (i % 2) ? "z" : "Z";
      z.style.left = (m.x + 22 + Math.random() * 10) + "px";
      z.style.top = (m.y - 26 - (i % 3) * 4) + "px";
      document.body.appendChild(z);
      setTimeout(function () { z.remove(); }, 2700);
      i++;
    };
    puffZ();  /* v47：刚躺下就先冒一个，别等一秒 */
    zzzTimer = setInterval(puffZ, 900);
  }
  function wake() {
    if (!sleeping) { paintSleepTimer(); return; }
    sleeping = false;
    clearZzz();
    elBody.setAttribute("class", "");
    actPlay("stretch", 900);
    saySoft(pickOne(["唔……我睡着了？", "伸个懒腰——刚打了个盹。", "醒了醒了，喂吧。"]), true, "anim");
  }
  function paintSleepTimer() {
    clearTimeout(sleepT);
    if (RM) return;
    sleepT = setTimeout(sleepNow, petSleepDelay());  /* v46：精力低时更早犯困 */
  }
  document.addEventListener("pointerdown", function () { wake(); paintSleepTimer(); }, { passive: true });
  document.addEventListener("keydown", function () { wake(); paintSleepTimer(); }, { passive: true });

  /* ---------- B8. 连对 ---------- */
  var combo = { n: 0 };
  function starRain(n) {
    if (RM || !elSvg) return;
    var r = elSvg.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + 8;
    var cnt = Math.min(n, 14);
    for (var i = 0; i < cnt; i++) {
      (function (i) {
        setTimeout(function () {
          var s = document.createElement("div");
          s.className = "spark";
          s.textContent = ["⭐", "✨", "🌟"][i % 3];
          s.style.left = (cx + (Math.random() * 120 - 60)) + "px";
          s.style.top = (cy - 20) + "px";
          document.body.appendChild(s);
          requestAnimationFrame(function () {
            s.style.transform = "translate(" + (Math.random() * 30 - 15) + "px," + (40 + Math.random() * 60) + "px) scale(.9)";
            s.style.opacity = "0";
          });
          setTimeout(function () { s.remove(); }, 1000);
        }, i * 45);
      })(i);
    }
  }

  /* ---------- v46 电子宠物：心情 / 精力 / 三个主动动作 ---------- */
  var PET = { mood: 62, energy: 76, last: "", playDays: 0, playLast: "" };
  var PET_LINE = {
    feed: ["这颗我收下了。我嚼慢一点。", "喂得正好，腮帮子有底了。", "你手一伸我就知道有吃的。", "松果比词好嚼。"],
    feedFull: ["腮帮子实在装不下了，先陪我坐会儿？", "撑了。歇一下再吃。"],
    play: ["追着自己尾巴跑了两圈。", "你抛我追，这事儿我认。", "跑得尾巴都直了。", "再来一圈？我还能跑。"],
    playTired: ["我跑不动了，先趴会儿。", "腿有点软了，让我歇一歇。"],
    sleep: ["那我眯一会儿，别走远。", "枕着松果睡最踏实。", "睡了。有事儿戳我。"],
    awake: ["我还不困，正想玩呢。", "刚醒过，精神着。"]
  };
  function petLoad() {
    try {
      var o = JSON.parse(localStorage.getItem("sq_pet") || "null");
      if (o && typeof o === "object") {
        PET.mood = Math.max(0, Math.min(100, parseInt(o.mood, 10) || 0));
        PET.energy = Math.max(0, Math.min(100, parseInt(o.energy, 10) || 0));
        PET.last = String(o.last || "");
        PET.playDays = Math.max(0, parseInt(o.playDays, 10) || 0);
        PET.playLast = String(o.playLast || "");
      }
    } catch (e) {}
  }
  function petSave() { try { localStorage.setItem("sq_pet", JSON.stringify(PET)); } catch (e) {} }
  function petPaint() {
    var mf = $("petMoodFill"), ef = $("petEnerFill"), mn = $("petMoodNum"), en = $("petEnerNum");
    if (mn) mn.textContent = Math.round(PET.mood);
    if (en) en.textContent = Math.round(PET.energy);
    if (mf) mf.style.width = Math.max(0, Math.min(100, PET.mood)) + "%";
    if (ef) ef.style.width = Math.max(0, Math.min(100, PET.energy)) + "%";
    /* v47：没有浮层了，状态直接挂在常显条与三枚钮上 */
    var pm = $("petMeters");
    if (pm) pm.classList.toggle("warn", PET.energy < 20);
    var fd = $("petActFeed"), pl = $("petActPlay"), sp = $("petActSleep");
    if (fd) fd.classList.toggle("hot", PET.mood < 35);
    if (pl) pl.classList.toggle("hot", PET.energy < 20);
    if (sp) sp.classList.toggle("hot", sleeping || PET.energy < 45);
  }
  /* 隔天打开：心情按天数掉，精力睡回来了；陪玩连天断档就重来 */
  function petDecay() {
    var t = todayStr();
    if (!PET.last) { PET.last = t; petSave(); petPaint(); return 0; }
    var gap = dayGap(PET.last, t);
    if (!(gap > 0)) { petPaint(); return 0; }
    PET.mood = Math.max(8, PET.mood - 6 * gap);
    PET.energy = Math.min(100, PET.energy + 22 * gap);
    if (gap > 1) PET.playDays = 0;
    PET.last = t;
    petSave(); petPaint();
    return gap;
  }
  /* 陪玩连着 3 天，窝里多一颗果子；最多多两颗 */
  function petBonusFruit() { return Math.min(2, Math.floor((PET.playDays || 0) / 3)); }
  /* 稀有动作概率挂心情；没精力就不闹 */
  function petRareP() {
    if (PET.energy < 20) return 0;
    var p = 0.05 + (PET.mood - 50) * 0.0016;
    return Math.max(0.01, Math.min(0.18, p));
  }
  function petSleepDelay() { return PET.energy < 20 ? 22000 : 60000; }

  /* v47 喂：松果从手边飞进嘴 → 连咬三口、腮帮鼓起来 → 冒星点 */
  function petFeed() {
    var wasFull = PET.mood >= 96;
    PET.mood = Math.min(100, PET.mood + 8);
    PET.energy = Math.min(100, PET.energy + 3);
    wake();
    if (wasFull) { saySoft(pickOne(PET_LINE.feedFull), true, "anim"); sfx("pop"); }
    else {
      actPlay("chewing", 1720);
      bigAcorn();
      saySoft(pickOne(PET_LINE.feed), true, "anim");
      sfx("chew");
      setTimeout(function () { sfx("chew"); }, 460);
      setTimeout(function () { starRain(4); }, 1560);
    }
    petSave(); petPaint();
  }
  /* v47 音符：玩的时候从头顶往上飘 */
  function petNotes(n) {
    if (RM || !elSvg) return;
    var r = elSvg.getBoundingClientRect();
    for (var i = 0; i < Math.min(n, 6); i++) {
      (function (i) {
        setTimeout(function () {
          var s = document.createElement("div");
          s.className = "sqSay";
          s.style.fontSize = "15px";
          s.style.color = "#7fa6c9";
          s.textContent = (i % 2) ? "♫" : "♪";
          s.style.left = (r.left + r.width * 0.64 + (Math.random() * 16 - 8)) + "px";
          s.style.top = (r.top + r.height * 0.3) + "px";
          document.body.appendChild(s);
          requestAnimationFrame(function () {
            s.style.transform = "translate(" + (16 + Math.random() * 18) + "px,-" + (30 + Math.random() * 20) + "px) scale(1.15)";
            s.style.opacity = "0";
          });
          setTimeout(function () { s.remove(); }, 1100);
        }, i * 110);
      })(i);
    }
  }
  function petPlay() {
    wake();
    if (PET.energy < 12) { saySoft(pickOne(PET_LINE.playTired), true, "anim"); sfx("soft"); return; }
    PET.mood = Math.min(100, PET.mood + 12);
    PET.energy = Math.max(0, PET.energy - 10);
    var t = todayStr(), beforeDays = PET.playDays || 0;
    if (PET.playLast === t) { if (!PET.playDays) PET.playDays = 1; }
    else if (dayGap(PET.playLast, t) === 1) PET.playDays = beforeDays + 1;
    else PET.playDays = 1;
    PET.playLast = t;
    var had = petBonusFruit();
    /* v47 玩：连跳两下、尾巴甩飞、飘音符，落地趴下喘气 */
    if (actPlay("hopping", 900)) {
      tilt(pickOne(["L", "R"]), 1400);
      sfx("whoosh");
      setTimeout(function () { petNotes(4); }, 500);
      setTimeout(function () {
        if (actPlay("panting", 1900)) setTimeout(function () { sfx("soft"); }, 240);
      }, 980);
    }
    var line = pickOne(PET_LINE.play);
    if (petBonusFruit() > had) line += " <b>连着第 " + PET.playDays + " 天陪我玩——窝里多那颗果子，是我留的。</b>";
    saySoft(line, true, "anim");
    petSave(); petPaint();
    paintHoard();
  }
  /* v47 睡：先把正在跑的动作收掉，再蜷成一团、爪子垫下巴、鼻子起伏 */
  function petSleep() {
    if (PET.energy >= 96 && !sleeping) { saySoft(pickOne(PET_LINE.awake), true, "anim"); sfx("soft"); return; }
    PET.energy = 100;
    PET.mood = Math.min(100, PET.mood + 4);
    clearTimeout(ACT.t); ACT.busy = false;
    if (sleeping) clearZzz();
    sleeping = false;
    elBody.setAttribute("class", "");
    sleepNow();
    saySoft(pickOne(PET_LINE.sleep), true, "anim");
    sfx("soft");
    petSave(); petPaint();
  }
  (function () {
    petLoad(); petPaint();
    var b1 = $("petActFeed"), b2 = $("petActPlay"), b3 = $("petActSleep");
    if (b1) b1.onclick = function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); petFeed(); };
    if (b2) b2.onclick = function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); petPlay(); };
    if (b3) b3.onclick = function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); petSleep(); };
  })();

  /* ---------- v48：整条舞台随便走 ---------- */
  var SQW = { x: 8, w: 0, left: 8, dir: -1, walking: false, timer: 0, idleT: 0, el: null, walk: null, look: "" };
  function sqwPetW() { return (SQW.el && SQW.el.offsetWidth) || 128; }
  function sqwMax() { return Math.max(0, (SQW.w || 0) - sqwPetW() - 8); }
  function sqwMeasure() { SQW.w = SQW.walk ? SQW.walk.clientWidth : 0; }
  /* v49：把 v48 的匀速滑行换成「A 一步一顿」—— 分步推进，每步抬脚前压、落地压扁，停一下再下一步 */
  var SQW_STEP = { t: 0, prints: 0 };
  function sqwPrint(x, faceR) {
    var box = $("sqPrints"); if (!box) return;
    var d = document.createElement("i");
    d.style.left = Math.round(x + (faceR ? 74 : 46)) + "px";
    d.style.bottom = (2 + (SQW_STEP.prints % 2) * 5) + "px";
    box.appendChild(d);
    SQW_STEP.prints++;
    setTimeout(function () { try { d.remove(); } catch (e) {} }, 2700);
  }
  function sqwStop() {
    clearTimeout(SQW_STEP.t); SQW_STEP.t = 0;
    clearTimeout(SQW.timer);
    SQW.walking = false;
    SQW.onArrive = null;
    if (SQW.el) SQW.el.classList.remove("walking");
    if (elBody) elBody.style.transform = "";
  }
  function sqwWalkTo(tx, fast) {
    if (!SQW.el || !SQW.walk || sleeping) return;
    var max = sqwMax();
    tx = Math.max(8, Math.min(max, tx));
    if (RM) { SQW.x = tx; SQW.el.style.left = tx + "px"; return; }
    var dx = tx - SQW.x;
    if (Math.abs(dx) < 4) return;
    SQW.dir = dx > 0 ? 1 : -1;
    SQW.el.classList.toggle("faceR", SQW.dir > 0);   /* 原图朝左，往右走才翻 */
    var dist = Math.abs(dx);
    /* v49：按 A 样片的 16px 一步拆，步幅细碎才对；追松果时改大步快跑，别让它挪 8 秒 */
    var steps = Math.max(2, Math.min(fast ? 20 : 14, Math.ceil(dist / (fast ? 26 : 16))));
    var stepLen = dist / steps;
    var tUp = fast ? 190 : 300, tLand = fast ? 90 : 200, tGap = fast ? 20 : 60;
    var lift = 9.5;                                  /* A 样片原值 */
    var lean = SQW.dir > 0 ? -2.6 : 2.6;             /* 父级 faceR 会镜像，符号反过来 */
    var i = 0;
    SQW.walking = true;
    SQW.el.classList.add("walking");
    clearTimeout(SQW.timer);
    clearTimeout(SQW_STEP.t);
    var pose = function (y, rot, sy) {
      if (!elBody) return;
      elBody.style.transform = "translateY(" + y + "px) rotate(" + rot + "deg) scaleY(" + sy + ")";
    };
    var one = function () {
      if (!SQW.walking) return;
      i++;
      SQW.x = Math.max(8, Math.min(max, SQW.x + SQW.dir * stepLen));
      SQW.el.style.left = SQW.x.toFixed(1) + "px";
      pose(-lift, lean, 1.05);                       /* 抬脚 + 身体前压 */
      sqwPrint(SQW.x, SQW.dir > 0);
      SQW_STEP.t = setTimeout(function () {
        if (!SQW.walking) return;
        pose(0, 0, .87);                             /* 落地压扁 13% */
        SQW_STEP.t = setTimeout(function () {
          if (!SQW.walking) return;
          pose(0, 0, 1);
          if (i >= steps) {
            SQW.walking = false;
            SQW.el.classList.remove("walking");
            if (elBody) elBody.style.transform = "";
            sqwIdle(1400);
            var cb = SQW.onArrive; SQW.onArrive = null;
            if (cb) cb();
            return;
          }
          SQW_STEP.t = setTimeout(one, tGap);
        }, tLand);
      }, tUp);
    };
    one();
  }
  function sqwIdle(delay) {
    clearTimeout(SQW.idleT);
    SQW.idleT = setTimeout(function () {
      if (RM) return;
      if (sleeping || (typeof ACT !== "undefined" && ACT.busy) || SQW.walking) { sqwIdle(2600); return; }
      var max = sqwMax();
      if (max < 24) { sqwIdle(6000); return; }
      /* v49：没人理它时只在身边踱几步，不再整条舞台来回跑 */
      var span = Math.min(110, Math.max(40, max * 0.35));
      var t = SQW.x + (Math.random() * 2 - 1) * span;
      t = Math.max(8, Math.min(max, t));
      if (Math.abs(t - SQW.x) < 18) t = SQW.x > max / 2 ? Math.max(8, SQW.x - 60) : Math.min(max, SQW.x + 60);
      sqwWalkTo(t);
      sqwIdle(5200 + Math.random() * 5200);
    }, delay || 6000);
  }
  function sqwInit() {
    SQW.el = $("sqPet"); SQW.walk = $("sqWalk");
    if (!SQW.el || !SQW.walk) return;
    sqwMeasure();
    SQW.el.style.left = SQW.x + "px";
    window.addEventListener("resize", function () {
      sqwMeasure();
      SQW.x = Math.max(8, Math.min(sqwMax(), SQW.x));
      SQW.el.style.left = SQW.x + "px";
    }, { passive: true });
    SQW.walk.addEventListener("click", function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest("#sqPet")) return;  /* 点松鼠＝抚摸，不挪窝 */
      var r = SQW.walk.getBoundingClientRect();
      if (!r.width) return;
      SQW.walk.classList.add("touched");
      var px = ev.clientX - r.left;
      /* v49：点空地＝朝那儿抛一颗松果（有币才抛），它一步一顿追上去吃掉；没币照旧走过去 */
      if (typeof sqhThrow === "function" && sqhThrow(px)) return;
      if (elBubble) { elBubble.innerHTML = "这就来。"; bubbleShow(1400); }
      sfx("soft");
      sqwWalkTo(px - sqwPetW() / 2);
    });
    sqwIdle(6000);
  }
  sqwInit();

  /* ---------- C. 窝的成长 / 能量滚动 / 词果 ---------- */
  var HOARD_STAGE = [
    { need: 0, n: 1, cls: "lv1" },
    { need: 60, n: 3, cls: "lv2" },
    { need: 160, n: 6, cls: "lv3" },
    { need: 360, n: 10, cls: "lv4" },
    { need: 620, n: 15, cls: "lv5" },
    { need: 920, n: 21, cls: "lv6" }
  ];
  function hoardStage() {
    var n = st.fedList.length, s = HOARD_STAGE[0];
    HOARD_STAGE.forEach(function (x) { if (n >= x.need) s = x; });
    return s;
  }
  function paintHoard() {
    var box = $("hoard"); if (!box) return;
    var s = hoardStage();
    var bonus = petBonusFruit();  /* v46：陪玩连着 3 天，窝里多一颗果子 */
    if (elBox) elBox.className = "sqNest " + s.cls;
    var key = s.cls + (bonus ? "+p" + bonus : "");
    if (box.dataset.lv === key) return;
    box.dataset.lv = key;
    box.innerHTML = "";
    for (var i = 0; i < s.n + bonus; i++) {
      var it = document.createElement("i");
      it.textContent = "🌰";
      it.style.animationDelay = (i * 0.13).toFixed(2) + "s";
      box.appendChild(it);
    }
  }
  var energyShown = null, rollRaf = 0;
  /* v43 P1c：底部那颗松果改当词库入口 —— 数字跟词库实有条数走，点开就是全部词 */
  function paintEnergyEntry() {
    if (!elEnergy) return;
    var n = (st && st.fedList) ? st.fedList.length : 0;
    elEnergy.innerHTML = '🌰 <b>' + n + '</b> 词库';
    elEnergy.classList.toggle("has", n > 0);
    elEnergy.title = "词库 " + n + " 个词（能量 " + ((st && st.energy) || 0) + "）· 点开看全部";
  }
  function rollEnergy(to) {
    energyShown = to;
    cancelAnimationFrame(rollRaf);
    paintEnergyEntry();
  }
  function fruitAvail() { return Math.max(0, Math.floor(st.fedList.length / 10) - (st.fruitUsed || 0)); }
  function paintFruit() {
    var b = $("fruitBox"); if (!b) return;
    var a = fruitAvail();
    b.classList.toggle("ready", a >= 3);
    b.title = a >= 3 ? "点我：用 3 颗词果换一次绝活" : "每 10 个词结 1 颗词果，攒满 3 颗可换绝活";
  }
  function drawCard() {
    var pool = st.fedList.filter(function (w) { return WORD_SET[w] || CORE_POS[w]; });
    if (!pool.length) return null;
    var w = pickOne(pool);
    var rec = WORD_SET[w] || {};
    var cn = shortCn(rec.cn || "");
    var p = rec.p || CORE_POS[w] || "";
    var d = document.createElement("div");
    d.className = "wcard";
    d.innerHTML = '<div class="wk">词 卡</div>' +
      '<div class="ww">' + w + '</div>' +
      '<div class="wp">' + (p || "—") + '</div>' +
      '<div class="wc">' + (cn || "（还没有释义）") + '</div>' +
      '<div class="wn">第 ' + ((st.cards || 0) + 1) + ' 张口粮卡</div>';
    document.body.appendChild(d);
    requestAnimationFrame(function () { d.classList.add("on"); });
    setTimeout(function () { d.classList.remove("on"); setTimeout(function () { d.remove(); }, 420); }, 2700);
    st.cards = (st.cards || 0) + 1;
    persist();
    return w;
  }
  if ($("fruitBox")) $("fruitBox").onclick = function () {
    var a = fruitAvail();
    if (a < 3) { say("词果还不够。每 10 个词结 1 颗，攒到 3 颗我表演个绝活，再给你抽一张词卡。"); return; }
    st.fruitUsed = (st.fruitUsed || 0) + 3;
    persist();
    sfx("ding");
    maybeRare(true);
    setTimeout(function () { drawCard(); }, 900);
  };

  /* ---------- 启动问候 ---------- */
  function bootTalk() {
    var n = st.fedList.length;
    var petGap = petDecay();  /* v46：隔天打开按天数掉心情，精力睡回来 */
    /* v28 阶段6-3：隔了一天才打开，第一句先轻声提上次是哪天，再照常说天气/时段 */
    var pre = "";
    if (awayLast && daysAgo(awayLast) >= 1) pre = homeLongLine(awayLast) + "<br>";
    var line = pre + (n ? (coreTalk() + dayPartTail()) : greetLine());
    if (petGap >= 3) line += "<br><b>" + petGap + " 天没来了。</b>我一直守在这儿。";
    else if (PET.energy < 20) line += "<br><span style='color:#a89684'>（眼皮往下掉）今天没什么力气，陪我坐会儿？</span>";
    say(line, null, true);
    paintSleepTimer();
    if (dayPart() === "late" && !RM) {
      setTimeout(function () {
        elBody.setAttribute("class", "sleepy");
        setTimeout(function () { elBody.setAttribute("class", ""); }, 2600);
        saySoft(line + "<br><span style='color:#a89684'>（打了个哈欠）你先睡，我守窝。</span>", true);
      }, 2800);
    }
  }


  /* ---------- Tab ---------- */
  var tab = "feed";
  function switchTab(t) {
    tab = t;
    sfx("flip");
    document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("on", x.dataset.tab === t); });
    $("feedPage").style.display = t === "feed" ? "flex" : "none";
    $("trainPage").style.display = t === "train" ? "flex" : "none";
    $("stationPage").style.display = t === "station" ? "flex" : "none";
    $("gloryPage").style.display = t === "glory" ? "flex" : "none";
    $("reviewPage").style.display = "none";   /* 20261224 词火（原复习）由光辉岁月二级层开合 */
    if (t === "feed") { paintFeedStat(); paintVault(); say(coreTalk()); }
    else if (t === "station") { paintStation(); say(!sta.layer ? "先挑一个仓：<b>小松果袋</b>是起步词，进去还要点一类；中松果仓按词性，仁爱特供按册。" : (sta.layer === "core" ? "小松果袋在这儿，点一类进去看词。" : (sta.layer === "mid" ? "中松果仓按词性摆好了，一组五个。" : "仁爱特供按五册摆好了，词牌右上角就是它的册次。"))); coneTipFirstStation(); }
    else if (t === "train") {
      if (!tv.list || !tv.list.length) buildGear();
      else { refreshOwnHead(); loadQ(); }   /* v24：进造句页先把前两句换成你的词，并刷新画面 */
      paintMix();
      if (mixAuto) $("mixCard").classList.add("open");
      /* v27 阶段6-2：进页先亮委托卡，它再开口说实话 */
      var qp = questShow();
      questTalkIdle();
      if (!st.fedList.length) say("还没喂过词，先去投喂页。");
      else if (qp.left.length) say("（翻了翻词仓）这组用上 <b>" + qp.left.join("、") + "</b> 就成。");
      else say("用你自己喂的词拼一句。");
    }
    else if (t === "glory") { try { window.GLORY.enter(); } catch (e) { rvEnter(); } }
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tab").forEach(function (b) {
    b.onclick = function () { if (tab !== b.dataset.tab) switchTab(b.dataset.tab); };
  });

  /* =======================================================
     v33 阶段6-4 T7：调度壳 · 四关轮转与每日上限
     · 一个词一天最多出现在两个关卡（第一关词卡也算一关）
     · 每关每日题量上限：词卡 12 / 认词 10 / 句子里认 10 / 组句 8
     · 第四关「跳过」不算失败、不记对错，也不占这个词当天的关卡名额
     · 点读只出声：不进题目序列、不推进题号、不计入调度
  ======================================================= */
  var SCHED_CAP = { 1: 12, 2: 10, 3: 10, 4: 8 };
  var SCHED_NAME = { 1: "第一关 词卡", 2: "第二关 认词", 3: "第三关 句子里认", 4: "第四关 组句" };
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function schedStore() {
    if (!st.sched || typeof st.sched !== "object") st.sched = { day: "", gw: {}, gc: {}, by: {} };
    var S = st.sched;
    if (!S.gw || typeof S.gw !== "object") S.gw = {};
    if (!S.gc || typeof S.gc !== "object") S.gc = {};
    if (!S.by || typeof S.by !== "object") S.by = {};
    var d = todayStr();
    if (S.day !== d) { S.day = d; S.gw = {}; S.gc = {}; S.by = {}; }   /* 跨天清零 */
    return S;
  }
  function schedSave() {
    try { localStorage.setItem("sq_sched", JSON.stringify(schedStore())); } catch (e) {}
  }
  function schedBypassOn(g) { var S = schedStore(); return !!(S.by && S.by[String(g)]); }
  function schedBypass(g, on) {
    var S = schedStore();
    if (on) S.by[String(g)] = 1; else delete S.by[String(g)];
    schedSave();
  }
  /* 这个词今天已经在哪几关露过面 */
  function schedGuansOf(w) {
    var S = schedStore(), o = S.gw[String(w || "").toLowerCase()];
    return o ? Object.keys(o) : [];
  }
  function schedAllow(w, g) {
    if (schedBypassOn(g)) return true;
    var gs = schedGuansOf(w), k = String(g);
    if (gs.indexOf(k) >= 0) return true;     /* 这一关今天已经出过它，同关内可重复 */
    return gs.length < 2;                    /* 一天最多两个关卡 */
  }
  function schedMark(w, g) {
    var key = String(w || "").toLowerCase();
    if (!key) return;
    if (schedBypassOn(g)) return;            /* 破例不限量的题不占名额 */
    var S = schedStore(), k = String(g);
    var o = S.gw[key] || (S.gw[key] = {});
    if (o[k]) return;
    o[k] = 1;
    S.gc[k] = (S.gc[k] || 0) + 1;
    schedSave();
  }
  function schedUnmark(w, g) {
    var key = String(w || "").toLowerCase();
    if (!key || schedBypassOn(g)) return;
    var S = schedStore(), k = String(g), o = S.gw[key];
    if (!o || !o[k]) return;
    delete o[k];
    if (!Object.keys(o).length) delete S.gw[key];
    S.gc[k] = Math.max(0, (S.gc[k] || 1) - 1);
    schedSave();
  }
  function schedCnt(g) { return schedStore().gc[String(g)] || 0; }
  function schedLeft(g) { return Math.max(0, (SCHED_CAP[g] || 0) - schedCnt(g)); }
  function schedFull(g) { return schedLeft(g) <= 0; }
  function schedLimit(g, n) { if (schedBypassOn(g)) return n; return Math.min(n, schedLeft(g)); }
  function schedFilter(pool, g) {
    var out = [];
    (pool || []).forEach(function (w) { if (schedAllow(w, g)) out.push(w); });
    return out;
  }
  /* 第一关用：只按上限切一批词，先不记账（翻到哪张才记哪张，别浪费名额） */
  function schedPick(pool, g, n) {
    if (schedBypassOn(g)) return (pool || []).slice(0, n);
    var lim = schedLimit(g, n);
    if (lim <= 0) return [];
    var picked = schedFilter(pool, g).slice(0, lim);
    /* 20261224 批二②间隔重复：到期该复习的词提到最前，名额不变 */
    try { if (window.__SRS) picked = window.__SRS.order(picked); } catch (e) {}
    return picked;
  }
  /* 轮转：从 from 往后找第一个还没做满的关；四关都满返回 0 */
  function schedNextGuan(from) {
    for (var i = 1; i <= 4; i++) {
      var g = ((from + i - 1) % 4) + 1;
      if (!schedFull(g)) return g;
    }
    return 0;
  }
  function schedBarHTML() {
    var parts = [];
    for (var g = 1; g <= 4; g++) {
      var c = schedCnt(g), cap = SCHED_CAP[g];
      parts.push('<span class="sc' + (c >= cap ? " full" : "") + '" title="'
        + SCHED_NAME[g] + '：今天已练 ' + c + ' 个词，最多 ' + cap + ' 个">'
        + "一二三四".charAt(g - 1) + " " + c + "/" + cap + '</span>');
    }
    return '<div class="schBar"><span class="lab">今日</span>' + parts.join("") + '</div>';
  }
  function schedPoolOf(g) { return (g === 3) ? svPool() : rvPool(); }
  function schedDoneHTML(g, prg, kind) {
    var nx = (kind === "cap") ? schedNextGuan(g) : 0;
    var allDone = (kind === "cap") && !nx;          /* 四关都满了 */
    var t1 = (kind !== "cap") ? "这些词今天都练过两关了" : (allDone ? "今天四关都做满了" : "这一关今天做满了");
    var s1 = (kind !== "cap")
      ? "一个词一天最多出现在两个关卡。<br>窝里的词今天都用满了，明天同一批词会换个关卡考。"
      : (allDone
        ? "四关都到上限了，今天先歇着。<br>明天同一批词会换个关卡排给你。"
        : SCHED_NAME[g] + " 今天已经练过 " + schedCnt(g) + " 个词（上限 " + SCHED_CAP[g] + "）。<br>明天再来，这批词会重新排给你。");
    var btn = nx
      ? '<button class="btn main" id="scNext">接着做第' + "一二三四".charAt(nx - 1) + '关</button>'
      : '<button class="btn main" id="scRest">' + (kind === "cap" ? "今天先到这儿" : "这批词今天歇着") + '</button>';
    return rvHeadHTML(g, prg || ("今日 " + schedCnt(g) + "/" + SCHED_CAP[g]))
      + '<div class="rvDone"><div class="big">' + t1 + '</div><div class="sm">' + s1 + '</div>'
      + '<div class="rvFoot">' + btn + '<button class="btn ghost" id="scMore">再练一轮·不限量</button></div></div>';
  }
  function schedBindDone(g) {
    var b1 = $("scNext"), b2 = $("scRest"), b3 = $("scMore");
    if (b1) b1.onclick = function () { sfx("flip"); setRVGuan(schedNextGuan(g) || g); };
    if (b2) b2.onclick = function () { sfx("soft"); saySoft("今天到这儿，明天同一批词换个关卡考。", true, "anim"); };
    if (b3) b3.onclick = function () {
      sfx("flip");
      schedBypass(g, true);
      if (g === 1) vc.ready = false;
      else if (g === 2) rv.ready = false;
      else if (g === 3) sv.ready = false;
      else sw.ready = false;
      saySoft("这一轮不限量，题目照出。", true, "anim");
      setRVGuan(g);
    };
  }
  function schedDone(g, prg, kind) {
    var box = $("rvBody"); if (!box) return;
    box.innerHTML = schedDoneHTML(g, prg, kind);
    rvBindHead();
    schedBindDone(g);
  }
  /* 空列表时先判是「今日满」还是「真的没词」；点读不进这条线 */
  function schedGate(g, emptyFn) {
    if (!schedBypassOn(g)) {
      if (schedFull(g)) { schedDone(g, "", "cap"); return; }
      var pool = null;
      try { pool = schedPoolOf(g); } catch (e) { pool = null; }
      if (pool && pool.length && !schedFilter(pool, g).length) { schedDone(g, "", "two"); return; }
    }
    emptyFn();
  }

  /* =======================================================
     v29 阶段6-4 T4：第二关 · 认词选义
     · 只考窝里有的词：喂过的、导入的、词库里的、造句用对过的
     · 题干只给英文与音标（判分关卡不露汉语），选项给四个中文
     · 干扰项优先同词性、字数相近、首字不同
     · 错过的词下一轮排前面（sq_rv.miss 计数），答对的记 sq_rv.hit
  ======================================================= */
  var RV_N = 10;
  var rv = { list: [], i: 0, right: 0, wrong: 0, locked: false, ready: false };
  var RV_CAND = null;

  function rvStore() {
    if (!st.rv || typeof st.rv !== "object") st.rv = { hit: {}, miss: {}, right: 0, wrong: 0 };
    if (!st.rv.hit || typeof st.rv.hit !== "object") st.rv.hit = {};
    if (!st.rv.miss || typeof st.rv.miss !== "object") st.rv.miss = {};
    st.rv.right = parseInt(st.rv.right, 10) || 0;
    st.rv.wrong = parseInt(st.rv.wrong, 10) || 0;
    return st.rv;
  }
  function rvSave() {
    try { localStorage.setItem("sq_rv", JSON.stringify(rvStore())); } catch (e) {}
  }
  /* 干扰项来源：所有能查到中文释义的词 */
  function rvCandPool() {
    if (RV_CAND) return RV_CAND;
    var out = [], seen = {};
    function push(w) {
      var k = String(w || "").toLowerCase();
      if (!k || seen[k]) return;
      if (!/^[a-z][a-z'-]{1,18}$/.test(k)) return;
      if (!wordCnOf(k)) return;
      seen[k] = 1; out.push(k);
    }
    FEED.forEach(function (x) { push(x.w); });
    CORE.forEach(push);
    MID_WORDS.forEach(push);
    if (window.BOOK_SET) Object.keys(window.BOOK_SET).forEach(push);
    RV_CAND = out;
    return out;
  }
  /* v32：这个词到哪一级了 —— 投喂次数 + 用对次数，越大越是「反复喂、用得最多」的那批 */
  function fedLvOf(w) {
    var k = String(w || "").trim().toLowerCase();
    if (!k) return 0;
    var n = (st.fedN && st.fedN[k]) || 0;
    return n + hitOf(k);
  }
  /* 考谁：窝里有的词，配比按「错过次数 → 用对次数」排，先补短板 */
  /* v34：喂进来的英文词和短语都认 —— 以前只认单个词，喂了短语整个窝就变空 */
  function rvWordOk(k) {
    k = String(k || "").trim().toLowerCase();
    if (!k || k.length > 40) return false;
    if (!/^[a-z][a-z'\- /]{0,39}$/.test(k)) return false;
    if (/\s{2,}/.test(k)) return false;
    if (/\(|\)|\.|,|;|:|!|\?/.test(k)) return false;
    return true;
  }
  /* 20261219 P2：答过一个就从置顶队列里撤它，下一轮回正常排序 */
  function impDrop(w) {
    var k = String(w || "").toLowerCase();
    if (!k || !st || !st.impQ || !st.impQ.length) return;
    st.impQ = st.impQ.filter(function (x) { return String(x).toLowerCase() !== k; });
    try { localStorage.setItem("sq_impq", JSON.stringify(st.impQ)); } catch (e) {}
  }
  /* 20261224 光辉岁月：每个词在真题句库里出现过几次，第一次用时算一遍，之后直接用缓存 */
  var ZKFREQ = null;
  function zkFreqOf(w) {
    if (!ZKFREQ) {
      ZKFREQ = {};
      var A = window.ZK_SENT_ALL || [], i, j, ans, t;
      for (i = 0; i < A.length; i++) {
        ans = A[i] && A[i].ans;
        if (!ans || !ans.length) continue;
        for (j = 0; j < ans.length; j++) {
          t = String((ans[j] && ans[j].w) || "").toLowerCase().replace(/[^a-z']/g, "");
          if (!t || t.length < 2) continue;
          ZKFREQ[t] = (ZKFREQ[t] || 0) + 1;
        }
      }
    }
    w = String(w || "").toLowerCase().replace(/[^a-z']/g, "");
    return ZKFREQ[w] || 0;
  }
  function rvPool() {
    var seen = {}, out = [];
    function push(w) {
      var k = String(w || "").trim().toLowerCase();
      if (!k || seen[k]) return;
      if (!rvWordOk(k)) return;
      seen[k] = 1; out.push(k);
    }
    (st.fedList || []).forEach(push);
    Object.keys(st.ext || {}).forEach(push);
    Object.keys(st.todo || {}).forEach(push);
    Object.keys(st.hit || {}).forEach(push);
    /* v32：等级高的排前面 —— 反复喂过、用对得多的词先出 */
    /* 20261219 P2：从词库导入复习的词整队置顶，按导入顺序排；答过一个就出队，其余照旧按等级 */
    var qpos = {};
    ((st && st.impQ) || []).forEach(function (w, i) { qpos[String(w).toLowerCase()] = i + 1; });
    out.sort(function (a, b) {
      var pa = qpos[a] || 0, pb = qpos[b] || 0;
      if (pa && pb) return pa - pb;
      if (pa) return -1;
      if (pb) return 1;
      /* 20261224 光辉岁月：先按近五年高考真题里的出现频次，从高到低；频次一样再按喂过的等级 */
      var fa = zkFreqOf(a), fb = zkFreqOf(b);
      if (fb !== fa) return fb - fa;
      return fedLvOf(b) - fedLvOf(a);
    });
    return out;
  }
  function rvDistractOf(k, cn, n) {
    var pool = rvCandPool(), pos = posOf(k);
    var same = [], other = [];
    pool.forEach(function (w) {
      if (w === k) return;
      var c = wordCnOf(w);
      if (!c || c === cn || c.charAt(0) === cn.charAt(0)) return;
      if (Math.abs(c.length - cn.length) > 7) return;
      if (pos && posOf(w) === pos) same.push(c); else other.push(c);
    });
    shuffleArr(same); shuffleArr(other);
    var out = [], used = {};
    used[cn] = 1;
    same.concat(other).forEach(function (c) {
      if (out.length < n && !used[c]) { used[c] = 1; out.push(c); }
    });
    return out;
  }
  function rvWordDistractOf(k, cn, n) {
    var pool = rvCandPool(), out = [], used = {}, tries = 0;
    used[k] = 1;
    while (out.length < n && tries < 4000) {
      tries++;
      var w = pool[Math.floor(Math.random() * pool.length)];
      if (used[w]) continue;
      var c = wordCnOf(w);
      if (!c || c === cn) continue;
      if (Math.abs(w.length - k.length) > 4) continue;
      used[w] = 1; out.push(w);
    }
    return out;
  }
  function rvMake(n) {
    /* v33 T7：只出今天还能进第二关的词，且不超过今日剩余题量 */
    var pool = schedBypassOn(2) ? rvPool() : schedFilter(rvPool(), 2);
    if (!pool.length) return [];
    n = schedLimit(2, n);
    if (n <= 0) return [];
    var S = rvStore();
    /* 20261219 P2：导入的这批词压在最前，按导入顺序；其余照旧按错次、用对排 */
    var qpos = {};
    ((st && st.impQ) || []).forEach(function (w, i) { qpos[String(w).toLowerCase()] = i + 1; });
    pool.sort(function (a, b) {
      var qa = qpos[a] || 0, qb = qpos[b] || 0;
      if (qa && qb) return qa - qb;
      if (qa) return -1;
      if (qb) return 1;
      var ma = S.miss[a] || 0, mb = S.miss[b] || 0;
      if (mb !== ma) return mb - ma;
      return (S.hit[b] || 0) - (S.hit[a] || 0);
    });
    var head = pool.slice(0, Math.max(n * 3, 24));
    /* 20261219 P2：导入词的顺序不打乱，保证刚导入的那几个先被考到 */
    var qlist = [];
    head = head.filter(function (w) { if (qpos[w]) { qlist.push(w); return false; } return true; });
    shuffleArr(head);
    head = qlist.concat(head);
    var half = Math.ceil(n / 2), list = [];
    for (var i = 0; i < head.length && list.length < n; i++) {
      var k = head[i], cn = wordCnOf(k);
      /* v32：查不到中文释义的词不考意思（选项会是「词」本身），留给词卡和组句 */
      if (!cn || cn.indexOf("「") === 0) continue;
      /* v29：前一半「看词选义」，后一半「看义选词」，两屏各半 */
      var dir = list.length < half ? "e2c" : "c2e", opts;
      if (dir === "e2c") {
        var ds = rvDistractOf(k, cn, 3);
        if (ds.length < 3) continue;
        opts = [{ text: cn, ok: 1 }].concat(ds.map(function (c) { return { text: c, ok: 0 }; }));
      } else {
        var dw = rvWordDistractOf(k, cn, 3);
        if (dw.length < 3) continue;
        opts = [{ text: k, ok: 1 }].concat(dw.map(function (w) { return { text: w, ok: 0 }; }));
      }
      shuffleArr(opts);
      list.push({ w: k, cn: cn, ipa: ipaOf(k), dir: dir, opts: opts });
      schedMark(k, 2);
    }
    return list;
  }
  function rvRender() {
    var box = $("rvBody");
    if (!box) return;
    if (!rv.list.length) { schedGate(2, rvEmpty); return; }
    if (rv.i >= rv.list.length) { rvSummary(); return; }
    var q = rv.list[rv.i], e2c = q.dir === "e2c";
    var html = rvHeadHTML(2, '第 ' + (rv.i + 1) + ' / ' + rv.list.length + ' 题');;
    if (e2c) {
      html += '<div class="rvCard"><div class="rvWord" data-w="' + q.w + '">' + q.w + '<span class="spk" id="rvSpk">🔊</span></div>';
      if (q.ipa) html += '<div class="rvIpa">' + q.ipa + '</div>';
      html += '<div class="rvAsk">它是什么意思？</div></div>';
    } else {
      html += '<div class="rvCard"><div class="rvWord cn">' + q.cn + '</div>'
        + '<div class="rvAsk">上面这个词，是下面哪个？</div></div>';
    }
    html += '<div class="rvOpts" id="rvOpts">';
    q.opts.forEach(function (o, i) {
      html += '<button class="rvOpt' + (e2c ? '' : ' en') + '" data-ok="' + (o.ok ? 1 : 0) + '">'
        + '<span class="ix">' + "ABCD".charAt(i) + '</span>'
        + '<span class="tx">' + o.text + '</span></button>';
    });
    html += '</div>';
    box.innerHTML = html;
    rvBindHead();
    rv.locked = false;
    var spk = $("rvSpk");
    if (spk) spk.onclick = function () { sfx("tick"); enSay(q.w); };
    if (!e2c) saySoft("看中文，挑英文。", false, "anim");
    var wrap = $("rvOpts");
    if (wrap) {
      Array.prototype.forEach.call(wrap.querySelectorAll(".rvOpt"), function (b) {
        b.onclick = function () { rvPick(b); };
      });
    }
  }
  function rvPick(btn) {
    if (rv.locked) return;
    rv.locked = true;
    var q = rv.list[rv.i], ok = btn.getAttribute("data-ok") === "1";
    var S = rvStore();
    Array.prototype.forEach.call($("rvOpts").querySelectorAll(".rvOpt"), function (b) {
      if (b.getAttribute("data-ok") === "1") b.classList.add("ok");
      else if (b === btn) b.classList.add("no");
      else b.classList.add("dim");
    });
    if (ok) {
      rv.right++; S.right++; S.hit[q.w] = (S.hit[q.w] || 0) + 1;
      sfx("ding");
      saySoft("对。<b>" + q.w + "</b> 是" + q.cn + "。", true, "anim");
    } else {
      rv.wrong++; S.wrong++; S.miss[q.w] = (S.miss[q.w] || 0) + 1;
      sfx("soft");
      saySoft("不是。<b>" + q.w + "</b> 是" + q.cn + "。", true, "anim");
    }
    impDrop(q.w);
    try { if (window.__SRS) window.__SRS.mark(q.w, ok); } catch (e) {}   /* 20261224 批二②：排下次 */
    rvSave();
    setTimeout(function () { rv.i++; rvRender(); }, ok ? 900 : 2000);
  }
  /* T7：结算页的「下一关」按今日调度轮转，四关都满了就说做满 */
  function rvNextLabel(from) {
    var nx = schedNextGuan(from);
    if (!nx) return "今天四关都做满了";
    if (nx === from) return "这一关再来一轮";
    return "接着做第" + "一二三四".charAt(nx - 1) + "关";
  }
  function rvSummary() {
    var box = $("rvBody");
    var tot = rv.right + rv.wrong, pct = tot ? Math.round(rv.right * 100 / tot) : 0;
    var line = pct >= 90 ? "记得挺牢，这几颗算熟透了。"
      : pct >= 70 ? "差不多熟了，还有几个晃眼。"
      : "还得再见两回。没记住的下轮先出来。";
    box.innerHTML = rvHeadHTML(2, '这一轮结束')
      + '<div class="rvDone"><div class="big">对 ' + rv.right + ' / ' + tot + '</div>'
      + '<div class="sm">' + line + '</div>'
      + '<div class="rvFoot"><button class="btn main" id="rvAgain">再来一轮</button>'
      + '<button class="btn next" id="rvToSv">' + rvNextLabel(2) + '</button></div></div>';
    rvBindHead();
    $("rvAgain").onclick = function () { sfx("flip"); rvStart(); };
    $("rvToSv").onclick = function () { sfx("flip"); setRVGuan(schedNextGuan(2) || 3); };
    sfx("great");
    saySoft("这一轮对了 " + rv.right + " 个。", true, "anim", "这一轮对了，全收下。");
  }
  function rvEmpty() {
    var box = $("rvBody");
    box.innerHTML = rvHeadHTML(2, '窝里还没有能考的词')
      + '<div class="rvDone"><div class="big">先有词</div>'
      + '<div class="sm">喂 1 个词就能开这一关。<br>去「投喂」页喂一个，或随便用对一个词。</div>'
      + '<div class="rvFoot"><button class="btn main" id="rvGoFeed">去投喂</button></div></div>';
    rvBindHead();
    $("rvGoFeed").onclick = function () { sfx("flip"); switchTab("feed"); };
  }
  function rvStart() {
    rv.list = rvMake(RV_N);
    rv.i = 0; rv.right = 0; rv.wrong = 0;
    rvRender();
  }
  function rvEnter() {
    schedStore();                                  /* 跨天自动清零 */
    /* T7 轮转：当前关今天做满了，进来就接到下一个还没满的关 */
    if (!schedBypassOn(RV_GUAN) && schedFull(RV_GUAN)) {
      var g2 = schedNextGuan(RV_GUAN);
      if (g2) RV_GUAN = g2;
    }
    var wantIn = RV_GUAN;
    RV_GUAN = rvAutoGuan(wantIn);   /* v34：这一关出不了题就换一个能出的 */
    RV_SWAPFROM = (RV_GUAN === wantIn) ? 0 : wantIn;
    if (RV_GUAN === 1) {
      if (!vc.ready) { vc.ready = true; vcStart(); } else vcRender();
      if (vc.list.length) saySoft("先一张一张看词卡，能点着听。", true, "anim");
      return;
    }
    if (RV_GUAN === 4) {
      if (!sw.ready) { sw.ready = true; swStart(); } else swRender();
      if (sw.list.length) saySoft("把词块按顺序摆，拼成一句。拼不出来可以跳过。", true, "anim");
      return;
    }
    if (RV_GUAN === 3) {
      if (!sv.ready) { sv.ready = true; svStart(); }
      else svRender();
      if (sv.list.length) saySoft("一句一句来，先读这句，再选它的意思。", true, "anim");
      return;
    }
    if (!rv.ready) { rv.ready = true; rvStart(); }
    else rvRender();
    if (rv.list.length) saySoft("看词，选意思。", true, "anim");
  }

  /* =======================================================
     v31 阶段6-4：第一关 · 词卡（四关的第一关）
     · 一屏一张词卡：词、音标、词性 + 核心义、一句例句（目标词蓝色高亮）
     · 点读贯穿：点词读词、点整句读整句、点例句里的单词读单词；送进 TTS 的永远是英文
     · 第一关不判分、不记对错，看到第几张存在 sq_vc
  ======================================================= */
  var vc = { list: [], i: 0, ready: false };
  function vcStore() {
    if (!st.vc || typeof st.vc !== "object") st.vc = { i: 0 };
    st.vc.i = parseInt(st.vc.i, 10) || 0;
    return st.vc;
  }
  function vcSave() {
    try { localStorage.setItem("sq_vc", JSON.stringify(vcStore())); } catch (e) {}
  }
  function vcStart() {
    /* v33 T7：第一关也受调度管 —— 一天最多 12 张词卡，看过的词记进今日调度 */
    vc.list = schedPick(rvPool(), 1, 60);
    vc.i = 0;
    if (vc.list.length) {
      var S = vcStore();
      if (S.i > 0 && S.i < vc.list.length) vc.i = S.i;
    }
    vc.ready = true;
    vcRender();
  }
  function vcSentOf(k) {
    var r = null;
    try { r = svSentOf(k); } catch (e) { r = null; }
    return r;
  }
  function vcRender() {
    var box = $("rvBody");
    if (!box) return;
    if (!vc.list.length) { schedGate(1, vcEmpty); return; }
    if (vc.i < 0) vc.i = 0;
    if (vc.i >= vc.list.length) vc.i = vc.list.length - 1;
    var k = vc.list[vc.i], cn = wordCnOf(k), ipa = ipaOf(k), pos = posOf(k);
    schedMark(k, 1);   /* T7：翻到这一张，才算这个词今天进过第一关 */
    try { if (window.__SRS) window.__SRS.touch(k); } catch (e) {}   /* 20261224 批二②：今天见过 */
    if (cn && cn.indexOf("「") === 0) cn = "";
    var sen = vcSentOf(k), last = vc.i >= vc.list.length - 1;
    var html = rvHeadHTML(1, "第 " + (vc.i + 1) + " / " + vc.list.length + " 张");
    html += '<div class="vcCard"><div class="vcW">' + svEsc(k)
      + '<span class="spk" id="vcSpk">🔊</span></div>';
    if (ipa) html += '<div class="vcIpa">' + svEsc(ipa) + '</div>';
    if (cn) html += '<div class="vcCn">' + (pos ? '<span class="pos">' + svEsc(pos) + '</span>' : "") + svEsc(cn) + '</div>';
    if (sen && sen.toks && sen.toks.length) {
      var mk = svEndMark(sen.en);
      html += '<div class="vcLine"><div class="vcEn" id="vcSent">'
        + sen.toks.map(function (t) {
            return '<span class="wd' + (t.tgt ? " tgt" : "") + '" data-w="' + svEsc(t.w) + '">' + svEsc(t.w) + '</span>';
          }).join(" ") + mk
        + '</div>';
      if (sen.cn) html += '<div class="vcLineCn">' + svEsc(sen.cn) + '</div>';
      /* 20261218：原文原句标出处，教材册单元 / 真题年份地区，点开能核对 */
      if (sen.srcName || sen.point) html += '<div class="vcTip">出处：' + svEsc(sen.srcName || sen.point) + '</div>';
      html += '<div class="vcTip">点词听词，点哪个词读哪个词。</div>';
    } else {
      html += '<div class="vcLine"><div class="vcLineCn">这个词还没配到例句，先把意思记住。</div></div>';
    }
    html += '</div>';
    html += '<div class="vcNav"><button class="btn" id="vcPrev"' + (vc.i <= 0 ? " disabled" : "") + '>上一个</button>'
      + '<button class="btn ' + (last ? "next" : "main") + '" id="vcNext">' + (last ? "接着做第二关" : "下一个") + '</button></div>';
    box.innerHTML = html;
    rvBindHead();
    var spk = $("vcSpk");
    if (spk) spk.onclick = function () { sfx("tick"); enSay(k); };
    var sn = $("vcSent");
    if (sn) {
      Array.prototype.forEach.call(sn.querySelectorAll(".wd"), function (w) {
        w.onclick = function () { sfx("tick"); enSay(w.getAttribute("data-w")); };
      });
    }
    $("vcPrev").onclick = function () {
      if (vc.i <= 0) return;
      sfx("flip"); vc.i--; vcSave(); vcRender();
    };
    $("vcNext").onclick = function () {
      sfx("flip");
      if (vc.i >= vc.list.length - 1) { setRVGuan(2); return; }
      vc.i++; vcSave(); vcRender();
    };
  }
  function vcEmpty() {
    var box = $("rvBody");
    var n = (st.fedList || []).length;
    var ttl = n ? "窝里有词，但这几个练不了" : "窝里还没有词";
    var why = n
      ? ('窝里已经有 ' + n + ' 个词，但没有能练的英文词或短语。<br>中文、带符号、太长的都不算，去「投喂」补一个英文词。')
      : '喂 1 个词就能看词卡。<br>去「投喂」页喂一个就行。';
    box.innerHTML = rvHeadHTML(1, ttl)
      + '<div class="rvDone"><div class="big">' + (n ? "这几个练不了" : "先有词") + '</div>'
      + '<div class="sm">' + why + '</div>'
      + '<div class="rvFoot"><button class="btn main" id="vcGoFeed">去投喂</button></div></div>';
    rvBindHead();
    $("vcGoFeed").onclick = function () { sfx("flip"); switchTab("feed"); };
  }

  /* =======================================================
     v31 阶段6-4 T6：第四关 · 组句
     · 给中文，把打乱的词块按顺序摆回英文原句
     · 摆满自动判分：顺序全对才算对；不对就亮正解
     · 可以跳过，跳过不算错
     · 判分前不给整句朗读（读整句等于给答案），点词块读的是那个词
  ======================================================= */
  var SW_N = 8;
  var sw = { list: [], i: 0, right: 0, wrong: 0, skip: 0, cur: [], rest: [], locked: false, ready: false };
  function swStore() {
    if (!st.sw || typeof st.sw !== "object") st.sw = { hit: {}, miss: {}, right: 0, wrong: 0, skip: 0 };
    if (!st.sw.hit || typeof st.sw.hit !== "object") st.sw.hit = {};
    if (!st.sw.miss || typeof st.sw.miss !== "object") st.sw.miss = {};
    st.sw.right = parseInt(st.sw.right, 10) || 0;
    st.sw.wrong = parseInt(st.sw.wrong, 10) || 0;
    st.sw.skip = parseInt(st.sw.skip, 10) || 0;
    return st.sw;
  }
  function swSave() {
    try { localStorage.setItem("sq_sw", JSON.stringify(swStore())); } catch (e) {}
  }
  function swNorm(x) {
    return String(x || "").toLowerCase().replace(/[^a-z'\s]/g, " ").replace(/\s+/g, " ").trim();
  }
  /* v32：组句题源按等级排 —— 反复投喂 + 用对最多的词先出，而且每个词都强制出现在句子里；
     句子只走极简模板（主+系+表 / 主+谓+宾），别的成分压到最少，好摆也好认 */
  function swMake(n) {
    /* v33 T7：只出今天还能进第四关的词，且不超过今日剩余题量 */
    var pool = schedBypassOn(4) ? rvPool() : schedFilter(rvPool(), 4);
    n = schedLimit(4, n);
    if (!pool.length || n <= 0) return [];
    var S = swStore(), used = {}, list = [];
    var order = pool.slice();
    order.sort(function (a, b) {
      var la = fedLvOf(a), lb = fedLvOf(b);
      if (lb !== la) return lb - la;                  /* 等级最高的一批排最前 */
      var ca = wordCnOf(a), cb = wordCnOf(b);
      var oa = (ca && ca.indexOf("「") !== 0) ? 1 : 0, ob = (cb && cb.indexOf("「") !== 0) ? 1 : 0;
      if (ob !== oa) return ob - oa;                  /* 有中文释义的排前，题干看得懂 */
      return (S.miss[b] || 0) - (S.miss[a] || 0);      /* 同等级里上轮错过的排前 */
    });
    for (var t = 0; t < order.length && list.length < n; t++) {
      var k = order[t];
      if (used[k]) continue;
      var q = swSimpleOf(k, list.length);
      if (!q) continue;
      used[k] = 1;
      list.push({ w: k, cn: q.cn, ans: q.ans, en: q.en, lv: fedLvOf(k) });
      schedMark(k, 4);
    }
    return list;
  }
  /* v32：极简句工厂 —— 目标词必须真在句子里，词块只留 3~6 个 */
  function swSimpleOf(k, idx) {
    var K = String(k).toLowerCase();
    /* 复数词走复数简句，别用单数模板说出 "This is my children" */
    if (typeof svIsPlural === "function" && svIsPlural(k)) {
      var P = null;
      try { P = svPluralSent(k, String(wordCnOf(k) || "").replace(/[「」]/g, "")); } catch (e) { P = null; }
      if (P && P.toks && P.toks.length >= 3) {
        var ws2 = [], got2 = false;
        P.toks.forEach(function (x) {
          var w = String(x.w || "");
          if (String(w).toLowerCase() === K) got2 = true;
          ws2.push(w);
        });
        if (got2) return { ans: ws2, cn: P.cn || "", en: P.en || ws2.join(" ") };
      }
    }
    for (var t = 0; t < 3; t++) {
      var S = null;
      try { S = ownTplOne(k, (idx + t) % 3); } catch (e) { S = null; }
      if (!S || !S.ans || !S.ans.length) continue;
      var got = false;
      (S.ans || []).forEach(function (x) {
        if (String(x.b || x.w || "").toLowerCase() === K) got = true;
      });
      if (!got) continue;
      var ans = S.ans.map(function (x) { return String(x.w || ""); }).filter(Boolean);
      if (ans.length < 3) continue;   /* 20261221：取消 13 词上限 */
      return { ans: ans, cn: S.cn || "", en: ans.join(" ") };
    }
    return null;
  }
  function swNewQ() {
    var q = sw.list[sw.i];
    sw.cur = [];
    if (!q) { sw.rest = []; return; }
    var bank = q.ans.map(function (w, i) { return { w: w, i: i }; });
    var guard = 0;
    do { shuffleArr(bank); guard++; }
    while (guard < 8 && bank.map(function (o) { return o.w; }).join(" ") === q.ans.join(" "));
    sw.rest = bank;
  }
  function swStart() {
    sw.list = swMake(SW_N);
    sw.i = 0; sw.right = 0; sw.wrong = 0; sw.skip = 0;
    sw.ready = true;
    swNewQ();
    swRender();
  }
  function swRender() {
    var box = $("rvBody");
    if (!box) return;
    if (!sw.list.length) { schedGate(4, swEmpty); return; }
    if (sw.i >= sw.list.length) { swSummary(); return; }
    var q = sw.list[sw.i];
    var html = rvHeadHTML(4, "第 " + (sw.i + 1) + " / " + sw.list.length + " 题");
    html += '<div class="rvCard"><div class="swCn">' + svEsc(q.cn) + '</div>'
      + '<div class="swTgt">这句要用上你喂的 <b>' + svEsc(q.w) + '</b></div>'
      + '<div class="rvAsk">把下面的词块按顺序摆好，拼成这句话。</div></div>';
    html += '<div class="swSlot" id="swSlot"></div>';
    html += '<div class="swBank" id="swBank"></div>';
    html += '<div class="swFoot"><button class="swSkip" id="swSkip">这题先跳过</button></div>';
    box.innerHTML = html;
    rvBindHead();
    sw.locked = false;
    swPaint();
    var sk = $("swSkip");
    var qq = sw.list[sw.i];
    if (sk) sk.onclick = function () {
      if (sw.locked) return;
      sw.locked = true;
      sw.skip++;
      swStore().skip++;
      if (qq && qq.w) schedUnmark(qq.w, 4);   /* T7：跳过等于没做过，不占今日名额、不计失败 */
      swSave();
      sfx("soft");
      saySoft("跳过，不算错。", false, "anim");
      setTimeout(function () { sw.i++; swNewQ(); swRender(); }, 650);
    };
  }
  function swPaint() {
    var slot = $("swSlot"), bank = $("swBank");
    if (!slot || !bank) return;
    slot.innerHTML = sw.cur.length
      ? sw.cur.map(function (o, j) {
          return '<button class="swChip" data-slot="' + j + '">' + svEsc(o.w) + '</button>';
        }).join("")
      : '<span class="swHole">点下面的词块，按顺序摆进来</span>';
    bank.innerHTML = sw.rest.map(function (o, j) {
      return '<button class="swChip bank" data-bank="' + j + '">' + svEsc(o.w) + '</button>';
    }).join("");
    Array.prototype.forEach.call(slot.querySelectorAll("[data-slot]"), function (b) {
      b.onclick = function () {
        if (sw.locked) return;
        var j = parseInt(b.getAttribute("data-slot"), 10);
        if (isNaN(j) || !sw.cur[j]) return;
        sfx("tick");
        enSay(sw.cur[j].w);
        var o = sw.cur.splice(j, 1)[0];
        sw.rest.push(o);
        swPaint();
      };
    });
    Array.prototype.forEach.call(bank.querySelectorAll("[data-bank]"), function (b) {
      b.onclick = function () {
        if (sw.locked) return;
        var j = parseInt(b.getAttribute("data-bank"), 10);
        if (isNaN(j) || !sw.rest[j]) return;
        sfx("tick");
        var o = sw.rest.splice(j, 1)[0];
        enSay(o.w);
        sw.cur.push(o);
        swPaint();
        swCheck();
      };
    });
  }
  function swCheck() {
    var q = sw.list[sw.i];
    if (!q || !q.ans || sw.cur.length < q.ans.length) return;
    sw.locked = true;
    var got = sw.cur.map(function (o) { return o.w; }).join(" ");
    var ok = swNorm(got) === swNorm(q.ans.join(" "));
    var S = swStore();
    var slot = $("swSlot");
    if (slot) slot.classList.add(ok ? "ok" : "no");
    var line = '<div class="swRes ' + (ok ? "ok" : "no") + '">'
      + (ok ? "对了。" : "不是。这句该是：<b>" + svEsc(q.ans.join(" ")) + svEndMark(q.en) + '</b>')
      + '<span class="spk" id="swSpkAll">🔊</span>'
      + '<div class="swResCn">' + svEsc(q.cn) + '</div></div>';
    var box = $("rvBody");
    if (box) box.insertAdjacentHTML("beforeend", line);
    var all = $("swSpkAll");
    if (all) all.onclick = function () { sfx("tick"); enSay(q.en + svEndMark(q.en)); };
    if (ok) {
      sw.right++; S.right++; S.hit[q.w] = (S.hit[q.w] || 0) + 1;
      sfx("ding");
      saySoft("对了。", true, "anim");
    } else {
      sw.wrong++; S.wrong++; S.miss[q.w] = (S.miss[q.w] || 0) + 1;
      sfx("soft");
      saySoft("不是。这句该是 <b>" + q.ans.join(" ").replace(/[<>&]/g, "") + "</b>。", true, "anim", "不是，这句该是");
    }
    swSave();
    setTimeout(function () { sw.i++; swNewQ(); swRender(); }, ok ? 1200 : 2800);
  }
  function swSummary() {
    var box = $("rvBody");
    var done = sw.right + sw.wrong, pct = done ? Math.round(sw.right * 100 / done) : 0;
    var line = pct >= 90 ? "句子摆得挺顺，这几颗算熟透了。"
      : pct >= 70 ? "大体能拼，个别顺序还打晃。"
      : "顺序还不稳，下一轮错过的先出来。";
    var sub = sw.skip ? line + "（跳过 " + sw.skip + " 题，不算错）" : line;
    box.innerHTML = rvHeadHTML(4, "这一轮结束")
      + '<div class="rvDone"><div class="big">对 ' + sw.right + ' / ' + done + '</div>'
      + '<div class="sm">' + sub + '</div>'
      + '<div class="rvFoot"><button class="btn main" id="swAgain">再来一轮</button>'
      + '<button class="btn next" id="swToVc">回第一关看看</button></div></div>';
    rvBindHead();
    $("swAgain").onclick = function () { sfx("flip"); swStart(); };
    $("swToVc").onclick = function () { sfx("flip"); setRVGuan(1); };
    sfx("great");
    saySoft("这一轮拼对了 " + sw.right + " 个。", true, "anim", "这一轮拼对了，全收下。");
  }
  function swEmpty() {
    var box = $("rvBody");
    box.innerHTML = rvHeadHTML(4, "窝里还没有能拼的句子")
      + '<div class="rvDone"><div class="big">先有词</div>'
      + '<div class="sm">喂 1 个词就能拼句子。<br>去「投喂」页喂一个就行，句子用你喂的词造。</div>'
      + '<div class="rvFoot"><button class="btn main" id="swGoFeed">去投喂</button></div></div>';
    rvBindHead();
    $("swGoFeed").onclick = function () { sfx("flip"); switchTab("feed"); };
  }

  /* =======================================================
     v30 阶段6-4 T5：第三关 · 句子里认
     · 一句英文，四个汉语意思，选「这句里它落成哪个」
     · 句子优先用句库里真有的句子（含这个词形），没有就用「你的词」模板句
     · 点读贯穿这一关：整句能听、单点某个词也能听，点读不占题位（不推进题号）
     · 判分前不露汉语，判分后才给「这句里它落成：X」和整句中文
  ======================================================= */
  var SV_N = 10;
  var sv = { list: [], i: 0, right: 0, wrong: 0, locked: false, ready: false };
  var RV_GUAN = 1;
  var RV_SWAPFROM = 0;   /* v34：被自动换关时的原目标关，用来给一句解释 */          /* 复习页当前第几关：1 = 词卡，2 = 认词，3 = 句子里认（v31 起默认进第一关） */
  var SV_BANK = null;       /* 句库索引：词形 → 含它的句子 */

  function svStore() {
    if (!st.sv || typeof st.sv !== "object") st.sv = { hit: {}, miss: {}, right: 0, wrong: 0 };
    if (!st.sv.hit || typeof st.sv.hit !== "object") st.sv.hit = {};
    if (!st.sv.miss || typeof st.sv.miss !== "object") st.sv.miss = {};
    st.sv.right = parseInt(st.sv.right, 10) || 0;
    st.sv.wrong = parseInt(st.sv.wrong, 10) || 0;
    return st.sv;
  }
  function svSave() {
    try { localStorage.setItem("sq_sv", JSON.stringify(svStore())); } catch (e) {}
  }
  function svEsc(t) {
    return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  /* 各关共用的抬头：关卡切换 + 这一关的进度 */
  /* v34：被自动换关时说明一句，别让人以为点错了 */
  function rvSwapTip(g) {
    var from = RV_SWAPFROM;
    if (!from || from === g) return "";
    var why = "这一关今天做满了";
    if (from === 2 && !schedFull(2)) why = "第二关要看中文释义，这个词还没配";
    else if (from === 3 && !schedFull(3)) why = "第三关要用这个词造句，它还凑不出句子";
    else if (from === 1 && !schedFull(1)) why = "第一关这会儿开不了";
    return '<div class="rvSwap">' + why + '，先做第' + "一二三四".charAt(g - 1) + '关。</div>';
  }
  function rvHeadHTML(g, prg) {
    return '<div class="rvTop"><div class="rvLvs">'
      + '<button class="rvLv' + (g === 1 ? " on" : "") + '" data-g="1">第一关 词卡</button>'
      + '<button class="rvLv' + (g === 2 ? " on" : "") + '" data-g="2">第二关 认词</button>'
      + '<button class="rvLv' + (g === 3 ? " on" : "") + '" data-g="3">第三关 句子里认</button>'
      + '<button class="rvLv' + (g === 4 ? " on" : "") + '" data-g="4">第四关 组句</button>'
      + '</div><span class="prg">' + (prg || "") + '</span></div>' + schedBarHTML() + rvSwapTip(g);
  }
  function rvBindHead() {
    var box = $("rvBody"); if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll(".rvLv"), function (b) {
      b.onclick = function () {
        var g = parseInt(b.getAttribute("data-g"), 10) || 1;
        /* T7：同关点自己，只要没做满就什么都不做；做满了就翻到满页给个交代 */
        if (g === RV_GUAN && (schedBypassOn(g) || !schedFull(g))) return;
        sfx("flip"); setRVGuan(g);
      };
    });
  }
  /* v34：有词就一定要能打开 —— 这一关出不了题（词没配中文释义 / 今天已做满），
     自动轮转到能出题的那一关，别让人只看到「窝里还没有词」 */
  function rvCanOpen(g) {
    var pool = rvPool();
    if (!pool.length) return false;
    if (!schedBypassOn(g) && schedLeft(g) <= 0) return false;
    if (g === 1) return true;
    if (g === 2) {
      for (var i = 0; i < pool.length; i++) {
        var c = wordCnOf(pool[i]);
        if (c && c.indexOf("\u300c") !== 0) return true;
      }
      return false;
    }
    if (g === 3) {
      var sp = [];
      try { sp = svPool(); } catch (e) { sp = []; }
      for (var j = 0; j < sp.length; j++) {
        var c3 = wordCnOf(sp[j]);
        if (c3 && c3.indexOf("\u300c") !== 0) return true;
      }
      return false;
    }
    return true;   /* 第四关：只要窝里有词，模板句就能拼一句 */
  }
  function rvAutoGuan(pref) {
    var p = (pref === 2 || pref === 3 || pref === 4) ? pref : 1;
    for (var i = 0; i < 4; i++) {
      var g = ((p - 1 + i) % 4) + 1;
      if (rvCanOpen(g)) return g;
    }
    return p;
  }
  function setRVGuan(g) {
    RV_GUAN = (g === 4) ? 4 : ((g === 3) ? 3 : (g === 1 ? 1 : 2));
    var want = RV_GUAN;
    RV_GUAN = rvAutoGuan(want);   /* v34：点的那关出不了题，自动换成能出的关 */
    RV_SWAPFROM = (RV_GUAN === want) ? 0 : want;
    /* T7：这一关今天已经满了，重进就是满页，不再刷旧题 */
    if (!schedBypassOn(RV_GUAN) && schedFull(RV_GUAN)) {
      if (RV_GUAN === 4) sw.ready = false;
      else if (RV_GUAN === 3) sv.ready = false;
      else if (RV_GUAN === 1) vc.ready = false;
      else rv.ready = false;
    }
    if (RV_GUAN === 4) {
      if (!sw.ready) { sw.ready = true; swStart(); } else swRender();
    } else if (RV_GUAN === 3) {
      if (!sv.ready) { sv.ready = true; svStart(); } else svRender();
    } else if (RV_GUAN === 1) {
      if (!vc.ready) { vc.ready = true; vcStart(); } else vcRender();
    } else {
      if (!rv.ready) { rv.ready = true; rvStart(); } else rvRender();
    }
    window.scrollTo(0, 0);
  }
  /* 句库索引：一个词形 → 出现它的句子（同一句同一格只记一次） */
  function svBankIdx() {
    if (SV_BANK) return SV_BANK;
    SV_BANK = {};
    var arr = window.SENTENCES || [];
    for (var i = 0; i < arr.length; i++) {
      var t = arr[i], ans = t.ans || [];
      for (var j = 0; j < ans.length; j++) {
        var tid = String(t.id || i) + "-" + j;
        var ks = [String(ans[j].w || "").toLowerCase(), String(ans[j].b || "").toLowerCase()];
        for (var q = 0; q < ks.length; q++) {
          var k = ks[q];
          if (!k) continue;
          var bx = SV_BANK[k] || (SV_BANK[k] = []);
          var dup = false;
          for (var z = 0; z < bx.length; z++) { if (bx[z].tid === tid) { dup = true; break; } }
          if (!dup) bx.push({ t: t, j: j, tid: tid });
        }
      }
    }
    return SV_BANK;
  }
  /* ==== B方案 20261215：出题前自检，不过就不出 ==== */
  /* 句库里的形容词/副词很少，直接给一张「中文落地词」表，比查释义串准 */
  var QG_CN = {
    "new": "新", "happily": "高兴,快乐,开心,愉快", "yesterday": "昨天,昨日", "carefully": "仔细,认真,小心,用心",
    "clean": "干净,清洁", "quickly": "快,迅速,快速", "heavy": "重,沉", "beautiful": "漂亮,美丽,好看,美",
    "home": "家", "hot": "热", "now": "现在,目前,此刻,正", "tomorrow": "明天,明日", "very": "很,非常,太,这么,如此,十分",
    "cold": "冷,凉", "please": "请", "busy": "忙", "happy": "高兴,快乐,开心", "famous": "有名,著名,出名",
    "tall": "高", "today": "今天,今日", "then": "然后,那时,当时", "good": "好", "quite": "相当,挺",
    "well": "好,很,不错", "already": "已经,已", "interesting": "有趣,有意思", "here": "这里,这儿,来,在",
    "fast": "快,迅速", "late": "晚,迟", "early": "早", "last": "上,上一,上个,上次,昨,去", "next": "下,下一,下个,下次,明,次",
    "big": "大", "smart": "聪明", "too": "太", "slowly": "慢", "up": "上,起,站,起来", "hard": "努力,用力,辛苦,难",
    "old": "老,旧,岁,多大,年纪,岁数", "down": "下,坐,躺,放下,记下,倒", "just": "刚,只是,就", "yet": "还,尚", "more": "更多,多,更",
    "often": "经常,常,常常", "together": "一起,一块,共同", "always": "总是,一直,始终",
    "there": "那里,那儿", "kind": "善良,和善,友好,好", "really": "真的,确实,真",
    "so": "如此,这么,那么,这样,太,所以", "such": "如此,这么,这样,那么"
  };
  /* 同形过去式：read/put/cut 这些过去式和原形一样，不能当病句 */
  var QG_SAME = { read: 1, put: 1, cut: 1, hit: 1, let: 1, set: 1, cost: 1, hurt: 1, spread: 1, beat: 1, burst: 1, shut: 1 };
  function qGate(S) {
    try {
      if (!S || !S.ans || !S.ans.length) return false;
      var cn = String(cnOf(S) || "");
      if (!cn.trim()) {
        /* 20261222：真题句一律没有中文译文，中文相关的检查全部跳不过去没关系，
           但「至少两个词」这条仍然守住，免得半截句子进题面 */
        if (ZK_NO_CN) {
          if (!S.ans || S.ans.length < 2) { window.__QQ = "short:" + S.id; return false; }
          return true;
        }
        window.__QQ = "cn-empty:" + S.id; return false;
      }
      var ans = S.ans, i, w, r, c, hit, cands, j;
      /* ===== 20261220 P4：先把「不是人话」的题挡在外面上屏之前 =====
         a) 强调句、倒装这类花活，中文带「正是 / 的正是」腔调的，一律不出；
         b) 答案第一个词得是个能开头的词，不能一上来就是 and / that / because；
         c) 一句不超过 13 个词（高考范围，简单、结构清楚就够了）；
         d) 中文说「我哥哥 / 我妈妈」，英文必须真有 my + 那个词，不许凭空少个人。 */
      var ansTxt = ans.map(function (x) { return String(x.w || ""); }).join(" ").replace(/\s+/g, " ").trim();
      var lowAns = " " + ansTxt.toLowerCase().replace(/[^a-z' ]/g, " ").replace(/\s+/g, " ") + " ";
      if (/\u6b63\u662f|\u5c31\u662f\u8bf4/.test(cn)) { window.__QQ = "emph:" + S.id; return false; }
      /* 20261220 P4b：中文病句（"十分慢慢地"、"一个好的朋友"）不出 —— 用户要求绝不能出错题 */
      if (/(\u5341\u5206|\u975e\u5e38|\u5f88|\u592a|\u633a|\u76f8\u5f53|\u7279\u522b)(\u6162\u6162|\u5feb\u5feb|\u8f7b\u8f7b|\u9759\u9759|\u597d\u597d|\u5927\u5927|\u5c0f\u5c0f|\u65e9\u65e9|\u591a\u591a)\u5730/.test(cn)) { window.__QQ = "cnadv:" + S.id; return false; }
      if (/(\u4e00\u4e2a|\u4e00\u4f4d|\u4e00\u53ea|\u4e00\u4ef6|\u4e00\u672c|\u4e00\u8f86|\u4e00\u5f20)\u597d\u7684/.test(cn)) { window.__QQ = "cnart:" + S.id; return false; }
      /* 只有「真不能开头」的才拦：连词开头、关系词开头。像 When/If/While/Whose/Is 这些都能正常开头，不拦 */
      if (/^(and|but|or|so|because|than|then)\b/i.test(ansTxt)) { window.__QQ = "nohead:" + S.id; return false; }
      if (!/[？?]\s*$/.test(cn) && /^(that|which|who|whom)\s+(?!is\b|are\b|was\b|were\b)/i.test(ansTxt)) { window.__QQ = "nohead2:" + S.id; return false; }
      /* 20261221：13 词上限取消，长句不拦；要练长句就用「搭好架子」 */
      if (ans.length < 2) { window.__QQ = "short:" + S.id; return false; }
      var KIN = { "\u54e5\u54e5": "brother", "\u59d0\u59d0": "sister", "\u5f1f\u5f1f": "brother", "\u59b9\u59b9": "sister",
        "\u7238\u7238": "father", "\u5988\u5988": "mother", "\u7236\u6bcd": "parents", "\u670b\u53cb": "friend",
        "\u8001\u5e08": "teacher", "\u540c\u5b66": "classmate", "\u7237\u7237": "grandfather", "\u5976\u5976": "grandmother" };
      var kk, needMy = "";
      for (kk in KIN) { if (cn.indexOf(kk) >= 0) { needMy = KIN[kk]; break; } }
      /* 中文说了这个人，英文里就得真有这个词；不追究是 my 还是 his/her/their —— 追不得那么多，容易错杀好句 */
      var KINALIAS = { brother: "brother|brothers", sister: "sister|sisters", father: "father|dad|daddy",
        mother: "mother|mom|mum|mommy", parents: "parent|parents", friend: "friend|friends",
        teacher: "teacher|teachers", classmate: "classmate|classmates",
        grandfather: "grandfather|grandpa", grandmother: "grandmother|grandma" };
      if (needMy && !(new RegExp("\\b(" + (KINALIAS[needMy] || needMy) + ")\\b")).test(lowAns)) { window.__QQ = "kin:" + needMy + ":" + S.id; return false; }
      /* 1) 英文里的形容词/副词，中文必须落地：中文没有，学生照中文拼不出来 */
      for (i = 0; i < ans.length; i++) {
        r = ans[i].r || ""; w = String(ans[i].w || "").toLowerCase().replace(/[^a-z']/g, "");
        if ((r !== "Adj" && r !== "Adv") || w.length <= 1) continue;
        hit = false;
        cands = QG_CN[w];
        if (cands) {
          cands.split(",").forEach(function (x) { if (x && cn.indexOf(x) >= 0) hit = true; });
          if (!hit) { window.__QQ = "adj:" + w + "=" + cands + ":" + S.id; return false; }
          continue;
        }
        c = "";
        try { c = wordCnOf(w) || ""; } catch (e) { c = ""; }
        if (!c || c.indexOf("\u300c") === 0) continue;          /* 没释义表，不判 */
        c = c.replace(/[a-zA-Z.]+/g, " ");
        for (j = 0; j < c.length; j++) {
          var ch = c.charAt(j);
          if (!/[\u4e00-\u9fa5]/.test(ch) || "的地得了着很".indexOf(ch) >= 0) continue;
          if (cn.indexOf(ch) >= 0) hit = true;
        }
        if (!hit) { window.__QQ = "adj2:" + w + "=" + c + ":" + S.id; return false; }
      }
      /* 2) 时间词与动词形态对不上：中文说昨天/明天，英文动词得跟着变 */
      var t = " " + ans.map(function (x) { return String(x.w || "").toLowerCase().replace(/[^a-z' ]/g, ""); }).join(" ") + " ";
      var fms = ans.map(function (x) { return String(x.fm || ""); });
      var modal = /\b(can|could|must|should|may|might|will|shall)\b/.test(t);
      var pastCn = /(\u6628\u5929|\u6628\u65e5|\u524d\u5929|\u4e0a\u5468|\u4e0a\u4e2a\u661f\u671f|\u53bb\u5e74|\u521a\u624d)/.test(cn);
      var futCn = /(\u660e\u5929|\u660e\u65e5|\u4e0b\u5468|\u4e0b\u4e2a\u661f\u671f|\u660e\u5e74|\u540e\u5929)/.test(cn);
      if (cn.indexOf("\u8fd8\u662f") >= 0) { pastCn = false; futCn = false; }   /* 今天去还是明天去：选择问句，不算时态冲突 */
      var futEn = /\b(will|shall|going)\b/.test(t);
      var pastEn = /\b(was|were|did|had)\b/.test(t) || fms.some(function (f) { return f === "p" || f === "ed"; });
      if (!pastEn) {
        for (i = 0; i < ans.length; i++) {
          var bw = String(ans[i].w || "").toLowerCase().replace(/[^a-z']/g, "");
          if (QG_SAME[bw]) { pastEn = true; break; }
        }
      }
      if (pastCn && futEn) { window.__QQ = "T-pf:" + S.id + "|" + cn; return false; }
      if (futCn && !futEn && !modal) { window.__QQ = "T-f:" + S.id + "|" + cn; return false; }
      if (pastCn && !pastEn && !modal) { window.__QQ = "T-p:" + S.id + "|" + cn; return false; }
      return true;
    } catch (e) { return true; }
  }
  window.__QGate = qGate;
  /* 给一个词找一句能用的英文句：句库里真有 → 用它；没有 → 用「你的词」模板句 */
  /* 句库里少数句子本身语法有毛病（We are my friend / The book that I likes is here），
     第三关是给学生看的，宁可换一句，也不把病句摆出来 */
  function svBadSent(en) {
    var t = " " + String(en || "").toLowerCase().replace(/[.,!?;:]/g, " ").replace(/\s+/g, " ") + " ";
    if (/\b(i|we|they|you)\s+(am|are|is)\s+my\b/.test(t)) return true;
    if (/\b(i|we|they|you)\s+(likes|goes|does|has|watches|studies|plays|reads|visits|buys|eats|drinks|runs|comes|sees|gives|takes|makes|knows|thinks|says)\b/.test(t)) return true;
    if (/\b(he|she|it)\s+(like|go|do|have|watch|study|play|read|visit|buy|eat|drink|run|come|see|give|take|make|know|think|say)\b/.test(t)) return true;
    if (/\b(i|we|they|you)\s+(am|are)\s+(he|she|it)\b/.test(t)) return true;
    if (/\b(i|we|they|you)\s+(needs|wants|gets|tells|helps|lives|loves|hates|opens|closes|turns|finds|keeps|leaves|writes|draws|teaches|learns|feels|looks|hopes|starts|stops)\b/.test(t)) return true;
    if (/\b(do|does|did|not)\s+(goes|does|likes|has|needs|wants|visits|studies|watches|plays|reads|buys|eats|drinks|runs|comes|sees|gives|takes|makes|knows|thinks|says)\b/.test(t)) return true;
    return false;
  }
  /* 目标词在同一句里出现两遍（模板拼接导致）就换一句 */
  function svTgtTwice(toks, K) {
    var n = 0;
    for (var i = 0; i < toks.length; i++) {
      var w = String(toks[i].w || "").toLowerCase().replace(/[^a-z']/g, "");
      if (!w) continue;
      if (w === K || w.replace(/s$/, "") === K.replace(/s$/, "")) n++;
    }
    return n > 1;
  }
  function svSentOf(k) {
    var K = String(k).toLowerCase();
    /* 20261218：复习第一关也改成先取真题/教材原文原句（和造句页同一套总闸），
       池里确实没有这个词的句子，才退回旧句库兜底，不空题。 */
    try {
      if (typeof poolPick === "function") {
        /* 20261223：例题卡只显示「英文 + 中文译文」，所以这里要优先取带译文的那句；
           以前传 false 会取到没译文的句子，卡片上就只剩英文和出处一行。 */
        var PS = poolPick(K, true);
        if (PS && PS.ans && PS.ans.length >= 2) {
          var ptoks = [], pbad = false, pi;
          for (pi = 0; pi < PS.ans.length; pi++) {
            var pw = String(PS.ans[pi].w || "");
            if (!pw) { pbad = true; break; }
            if (pw === ",") continue;
            ptoks.push({ w: pw, tgt: !!PS.ans[pi].b });
          }
          var pen = ptoks.map(function (x) { return x.w; }).join(" ");
          if (!pbad && ptoks.length >= 2 && !svBadSent(pen) && !svTgtTwice(ptoks, K)) {
            return { toks: ptoks, en: pen, cn: PS.cn || "", tgt: K, src: "pool", point: PS.point, srcName: PS.src };
          }
        }
      }
    } catch (e) {}
    var idx = svBankIdx()[K] || [];
    /* A方案 20261214：复习句子越短越好，短才看得清目标词。
       句库先按词数升序，只从「最短的一批」里随机挑，避免天天同一句 */
    if (idx.length) {
      var order = idx.slice().sort(function (x, y) {
        var la = (x.t.ans || []).length, lb = (y.t.ans || []).length;
        return la - lb;
      });
      var minL = (order[0] && order[0].t.ans) ? order[0].t.ans.length : 0;
      var pool = order.filter(function (p) {
        var L = (p.t.ans || []).length;
        return L <= minL + 2 && L <= 8;
      });
      if (!pool.length) pool = order.slice(0, 6);
      pool = pool.slice(0, 10);
      shuffleArr(pool);
      for (var n = 0; n < pool.length; n++) {
        var pk0 = pool[n];
        var a0 = pk0.t.ans || [];
        var e0 = a0.map(function (x) { return String(x.w || ""); }).join(" ");
        if (svBadSent(e0)) continue;
        var tks = a0.map(function (x, i) { return { w: String(x.w || ""), tgt: i === pk0.j }; });
        if (svTgtTwice(tks, K)) continue;
        return {
          toks: tks, en: tks.map(function (x) { return x.w; }).join(" "),
          cn: pk0.t.cn || "", tgt: String(a0[pk0.j].w || k), src: "bank"
        };
      }
    }
    var C = wordCnOf(k) || "";
    /* 没有中文释义的词不进第三关：选项得是汉语意思，否则等于把英文原词摆在选项里 */
    if (!C || C.indexOf("「") === 0) return null;
    if (svIsPlural(k)) return svPluralSent(k, C);
    /* A方案 20261214：模板句也挑最短的那一版；目标词出现两遍的直接不要 */
    var best = null, bestLen = 999;
    for (var ti = 0; ti < 6; ti++) {
      var T = null;
      try { T = ownTplOne(k, ti); } catch (e) { T = null; }
      if (!T || !T.ans || !T.ans.length) continue;
      var tt = [], mk = false;
      T.ans.forEach(function (x) {
        var w = String(x.w || "");
        var base = String(x.b || x.w || "").toLowerCase();
        var isT = !mk && base === K;
        if (isT) mk = true;
        tt.push({ w: w, tgt: isT });
      });
      if (!mk) continue;
      if (svTgtTwice(tt, K)) continue;
      if (tt.length < bestLen) { bestLen = tt.length; best = { toks: tt, cn: T.cn || "" }; }
    }
    if (!best) return null;
    return {
      toks: best.toks, en: best.toks.map(function (x) { return x.w; }).join(" "),
      cn: best.cn, tgt: k, src: "tpl"
    };
  }

  /* 句末标点：疑问句给问号，感叹句给叹号，其余句号（句库词块本身不带标点） */
  function svEndMark(en) {
    var t = String(en || "").trim();
    if (!t || /[.?!]$/.test(t)) return "";
    var ws = t.split(/\s+/), f = (ws[0] || "").toLowerCase(), sec = (ws[1] || "").toLowerCase();
    if (f === "do" && /^(not|n't)$/.test(sec.replace(/’/g, "'"))) return ".";   /* 祈使否定：Do not run. */
    if (f === "what" || f === "how") {
      if (/^(i|you|we|they|he|she|it|this|that|these|those|my|our|his|her|their)$/.test(sec)) return "."; /* 名词性从句作主语，是陈述句 */
      return /^(a|an|the|nice|good|beautiful|interesting|big|small|cold|hot|happy|kind|fine|great|fast|slow|tall|many|much)$/.test(sec) ? "!" : "?";
    }
    if (/^(do|does|did|is|are|was|were|am|can|could|will|would|shall|should|may|might|must|have|has|had|whose|which|who|whom|where|when|why)$/.test(f)) return "?";
    return ".";
  }
  function svDot(t) {
    var x = String(t || "").trim().replace(/\s+([,.;:?!])/g, "$1");
    if (!x) return x;
    if (/[.?!]$/.test(x)) return x;
    return x + svEndMark(x);
  }
  /* 复数形态：句库没句时，模板句得配复数的说法，不能出「These friend is」这种错句 */
  var SV_PLURAL_SET = { children: 1, people: 1, men: 1, women: 1, feet: 1, teeth: 1, mice: 1, geese: 1 };
  /* 20261218：不可数/以 s 结尾但算单数的词，不能当复数配 These are —— 否则出「These are my news」这种病句 */
  var SV_UNCOUNT = { news: 1, maths: 1, math: 1, physics: 1, politics: 1, economics: 1, money: 1, bread: 1,
    music: 1, homework: 1, information: 1, fun: 1, advice: 1, weather: 1, furniture: 1, luggage: 1,
    paper: 1, rice: 1, milk: 1, juice: 1, work: 1, sports: 1, series: 1, means: 1, glass: 1, grass: 1,
    class: 1, bus: 1, dress: 1, boss: 1, gas: 1 };
  /* 20261218：只有这些中文词干塞进「它很X。」才不会出洋相 */
  var OWN_ADJ_SET = { "好":1,"坏":1,"大":1,"小":1,"高":1,"矮":1,"长":1,"短":1,"快":1,"慢":1,"新":1,"旧":1,
    "热":1,"冷":1,"暖":1,"凉":1,"早":1,"晚":1,"远":1,"近":1,"忙":1,"累":1,"饿":1,"渴":1,"贵":1,"宽":1,"窄":1,
    "厚":1,"薄":1,"深":1,"浅":1,"辣":1,"甜":1,"酸":1,"苦":1,"咸":1,"香":1,"软":1,"硬":1,"脏":1,"乱":1,
    "干净":1,"安静":1,"吵闹":1,"漂亮":1,"美丽":1,"英俊":1,"可爱":1,"聪明":1,"愚蠢":1,"快乐":1,"高兴":1,
    "伤心":1,"难过":1,"生气":1,"害怕":1,"紧张":1,"害羞":1,"自信":1,"勇敢":1,"友好":1,"善良":1,"诚实":1,
    "礼貌":1,"粗鲁":1,"耐心":1,"懒惰":1,"勤奋":1,"努力":1,"重要":1,"有趣":1,"无聊":1,"危险":1,"安全":1,
    "健康":1,"便宜":1,"昂贵":1,"容易":1,"困难":1,"简单":1,"复杂":1,"清楚":1,"明亮":1,"黑暗":1,"潮湿":1,
    "干燥":1,"油腻":1,"新鲜":1,"现代":1,"和平":1,"精彩":1,"糟糕":1,"严格":1,"小心":1,"粗心":1,"仔细":1,
    "热情":1,"冷淡":1,"慷慨":1,"自私":1,"结实":1,"整齐":1,"舒服":1,"舒适":1,"难受":1,"好吃":1,"好看":1,
    "好用":1,"好玩":1,"放松":1,"相似":1,"真实":1,"巨大":1,"自豪":1,"幸运":1 };
  /* 20261218：这些中文词放进「这是我的X」说得通语法、说不通人话，单数句直接不用（复数句不拦） */
  var OWN_SG_BAD = /(年|月|日|周|星期|天|午|晚|夜|春|夏|秋|冬|季|气|交通|困难|销售|锻炼|精神|感觉|预算|塑料|年龄|系统|服务|结果|目标|时间|社会|文化|教育|政策|经济|新闻|媒体|人口|重要性|健康|兴趣|音乐|睡眠|工程师|工人|教师|老师|警察|医生|护士|司机|演员|导演|经理|顾问|学生|使用者|用户|农民)/;
  /* 20261218：能安全放进「这是我的X」的具体物/熟人名单，名单外的名词一律不造自有词句 */
  var OWN_NOUN_SET = {
    "actor":1, "actors":1, "airport":1, "airports":1, "apple":1, "apples":1, "bag":1, "bags":1,
    "ball":1, "balls":1, "banana":1, "bananas":1, "bank":1, "banks":1, "basket":1, "basketball":1,
    "basketballs":1, "baskets":1, "bed":1, "beds":1, "bike":1, "bikes":1, "bird":1, "birds":1,
    "boat":1, "boats":1, "book":1, "books":1, "bottle":1, "bottles":1, "box":1, "boxes":1,
    "bridge":1, "bridges":1, "brother":1, "brothers":1, "bus":1, "cake":1, "cakes":1, "camera":1,
    "cameras":1, "car":1, "card":1, "cards":1, "cars":1, "cat":1, "cats":1, "chair":1,
    "chairs":1, "child":1, "children":1, "childs":1, "cities":1, "city":1, "citys":1, "classroom":1,
    "classrooms":1, "clock":1, "clocks":1, "cloud":1, "clouds":1, "computer":1, "computers":1, "countries":1,
    "cow":1, "cows":1, "cup":1, "cups":1, "dancer":1, "dancers":1, "desk":1, "desks":1,
    "doctor":1, "doctors":1, "dog":1, "dogs":1, "doll":1, "dolls":1, "door":1, "doors":1,
    "driver":1, "drivers":1, "egg":1, "eggs":1, "elephant":1, "elephants":1, "families":1, "farm":1,
    "farmer":1, "farmers":1, "farms":1, "father":1, "fathers":1, "film":1, "films":1, "fish":1,
    "fishes":1, "flower":1, "flowers":1, "football":1, "footballs":1, "fork":1, "forks":1, "friend":1,
    "friends":1, "game":1, "games":1, "garden":1, "gardens":1, "gift":1, "gifts":1, "grass":1,
    "horse":1, "horses":1, "hospital":1, "hospitals":1, "hotel":1, "hotels":1, "house":1, "houses":1,
    "key":1, "keys":1, "kid":1, "kids":1, "kite":1, "kites":1, "knife":1, "knifes":1,
    "knives":1, "lake":1, "lakes":1, "leaf":1, "leafs":1, "leaves":1, "letter":1, "letters":1,
    "libraries":1, "library":1, "librarys":1, "lion":1, "lions":1, "map":1, "maps":1, "market":1,
    "markets":1, "mirror":1, "mirrors":1, "monkey":1, "monkeys":1, "moon":1, "moons":1, "mother":1,
    "mothers":1, "mountain":1, "mountains":1, "movie":1, "movies":1, "museum":1, "museums":1, "nurse":1,
    "nurses":1, "orange":1, "oranges":1, "panda":1, "pandas":1, "parent":1, "parents":1, "park":1,
    "parks":1, "pear":1, "pears":1, "pen":1, "pencil":1, "pencils":1, "pens":1, "phone":1,
    "phones":1, "photo":1, "photos":1, "picture":1, "pictures":1, "plane":1, "planes":1, "plate":1,
    "plates":1, "rabbit":1, "rabbits":1, "radio":1, "radios":1, "restaurant":1, "restaurants":1, "river":1,
    "rivers":1, "road":1, "roads":1, "room":1, "rooms":1, "rubber":1, "rubbers":1, "ruler":1,
    "rulers":1, "school":1, "schools":1, "sea":1, "seas":1, "sheep":1, "sheeps":1, "shop":1,
    "shops":1, "singer":1, "singers":1, "sister":1, "sisters":1, "sky":1, "skys":1, "song":1,
    "songs":1, "spoon":1, "spoons":1, "star":1, "stars":1, "station":1, "stations":1, "store":1,
    "stores":1, "stories":1, "story":1, "storys":1, "street":1, "streets":1, "student":1, "students":1,
    "sun":1, "suns":1, "table":1, "tables":1, "teacher":1, "teachers":1, "ticket":1, "tickets":1,
    "tiger":1, "tigers":1, "toy":1, "toys":1, "train":1, "trains":1, "tree":1, "trees":1,
    "umbrella":1, "umbrellas":1, "village":1, "villages":1, "watch":1, "watches":1, "window":1, "windows":1,
    "worker":1, "workers":1, "zoo":1, "zoos":1 };
  /* 词形带否定前缀/后缀，中文释义却没有否定字 —— 说明释义对不上（unhappy 记成「高兴的」），不造 */
  var OWN_NEG_HEAD = /^(un|in|im|il|ir|dis|mis|non)/i;
  var OWN_NEG_TAIL = /(less|free)$/i;
  function ownNegNeed(k) { return OWN_NEG_HEAD.test(k) || OWN_NEG_TAIL.test(k); }
  function ownHasNeg(cn) { return /[不没无非未否]/.test(cn); }
  /* 抽象名词后缀：公司/人口/重要性这类塞进「这是我的X」不自然，一律不造 */
  var OWN_ABS = /(tion|sion|ity|ness|ance|ence|ment|ship|ism|hood|dom|logy|graphy|ics|ure)$/i;

  function svIsPlural(k) {
    var K = String(k).toLowerCase();
    if (SV_UNCOUNT[K]) return false;
    if (SV_PLURAL_SET[K]) return true;
    if (!/[a-z]s$/.test(K)) return false;
    if (/(ss|us|is|ous|ics|sis)$/.test(K)) return false;
    return true;
  }
  function svPluralSent(k, cn) {
    /* 20261218 停用：这是现场拼的模板句（"I like these X" / "These are very nice"），
       会跟任意名词硬凑，属于老板红线里的造病句来源。一律改由原文池出句。 */
    return null;
    var C = cn || "", pick = Math.floor(Math.random() * 3), pre, post, cnT;
    if (pick === 0) { pre = ["I", "like", "these"]; post = []; cnT = "我喜欢这些" + C + "。"; }
    else if (pick === 1) { pre = ["These", "are", "very", "nice"]; post = []; cnT = "这些" + C + "很好。"; }
    else { pre = ["We", "need", "these"]; post = []; cnT = "我们需要这些" + C + "。"; }
    /* 第二种模板要保证「目标词」夹在 These 与 are 之间 */
    var toks = (pick === 1 ? [{ w: "These", tgt: false }, { w: String(k), tgt: true }, { w: "are", tgt: false }, { w: "very", tgt: false }, { w: "nice", tgt: false }]
      : pre.map(function (x) { return { w: x, tgt: false }; }).concat([{ w: String(k), tgt: true }]).concat(post.map(function (x) { return { w: x, tgt: false }; })));
    return { toks: toks, en: toks.map(function (x) { return x.w; }).join(" "), cn: cnT, tgt: String(k), src: "tpl2" };
  }
  /* 出谁：窝里有的词，且这一句真造得出来（句库有句 / 模板能造） */
  function svPool() {
    var base = rvPool(), out = [];
    base.forEach(function (k) { if (svSentOf(k)) out.push(k); });
    return out;
  }
  function svMake(n) {
    /* v33 T7：只出今天还能进第三关的词，且不超过今日剩余题量 */
    var pool = schedBypassOn(3) ? svPool() : schedFilter(svPool(), 3);
    if (!pool.length) return [];
    n = schedLimit(3, n);
    if (n <= 0) return [];
    var S = svStore();
    pool.sort(function (a, b) {
      var ma = S.miss[a] || 0, mb = S.miss[b] || 0;
      if (mb !== ma) return mb - ma;
      return (S.hit[b] || 0) - (S.hit[a] || 0);
    });
    var head = pool.slice(0, Math.max(n * 3, 24));
    shuffleArr(head);
    var list = [];
    for (var i = 0; i < head.length && list.length < n; i++) {
      var k = head[i], cn = wordCnOf(k);
      if (!cn) continue;
      var S2 = svSentOf(k);
      if (!S2) continue;
      var ds = rvDistractOf(k, cn, 3);
      if (ds.length < 3) continue;
      var opts = [{ text: cn, ok: 1 }].concat(ds.map(function (c) { return { text: c, ok: 0 }; }));
      shuffleArr(opts);
      list.push({ w: k, cn: cn, S: S2, opts: opts });
      schedMark(k, 3);
    }
    return list;
  }
  function svRender() {
    var box = $("rvBody");
    if (!box) return;
    if (!sv.list.length) { schedGate(3, svEmpty); return; }
    if (sv.i >= sv.list.length) { svSummary(); return; }
    var q = sv.list[sv.i];
    var html = rvHeadHTML(3, '第 ' + (sv.i + 1) + ' / ' + sv.list.length + ' 题');
    html += '<div class="rvCard"><div class="rvSent" id="svSent">';
    q.S.toks.forEach(function (t, i) {
      var w = svEsc(t.w);
      /* 句库按词块切分，标点前会留空格：tomorrow , → tomorrow, */
      if (i > 0 && !/^[,.;:?!]$/.test(t.w)) html += " ";
      html += t.tgt
        ? '<b class="wd" data-w="' + w + '">' + w + '</b>'
        : '<span class="wd" data-w="' + w + '">' + w + '</span>';
    });
    html += svEndMark(q.S.en);
    html += '</div><div class="rvAsk">这句里它落成哪个意思？</div><div id="svGrd"></div></div>';
    html += '<div class="rvOpts" id="rvOpts">';
    q.opts.forEach(function (o, i) {
      html += '<button class="rvOpt" data-ok="' + (o.ok ? 1 : 0) + '">'
        + '<span class="ix">' + "ABCD".charAt(i) + '</span>'
        + '<span class="tx">' + svEsc(o.text) + '</span></button>';
    });
    html += '</div>';
    box.innerHTML = html;
    rvBindHead();
    sv.locked = false;
    Array.prototype.forEach.call(box.querySelectorAll("#svSent .wd"), function (w) {
      w.onclick = function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        sfx("tick"); enSay(w.getAttribute("data-w"));
      };
    });
    var wrap = $("rvOpts");
    if (wrap) {
      Array.prototype.forEach.call(wrap.querySelectorAll(".rvOpt"), function (b) {
        b.onclick = function () { svPick(b); };
      });
    }
  }
  function svPick(btn) {
    if (sv.locked) return;
    sv.locked = true;
    var q = sv.list[sv.i], ok = btn.getAttribute("data-ok") === "1";
    var S = svStore();
    Array.prototype.forEach.call($("rvOpts").querySelectorAll(".rvOpt"), function (b) {
      if (b.getAttribute("data-ok") === "1") b.classList.add("ok");
      else if (b === btn) b.classList.add("no");
      else b.classList.add("dim");
    });
    var g = $("svGrd");
    if (g) {
      var cnLine = cnOf(q.S) ? '<div class="rvSentCn">' + svEsc(cnOf(q.S)) + '</div>' : "";
      g.innerHTML = '<div class="rvGrd">这句里 <b>' + svEsc(q.S.tgt) + '</b> 落成：<b>'
        + svEsc(q.cn) + '</b>' + cnLine + '</div>';
    }
    if (ok) {
      sv.right++; S.right++; S.hit[q.w] = (S.hit[q.w] || 0) + 1;
      sfx("ding");
      saySoft("对。这句里 <b>" + svEsc(q.w) + "</b> 是" + svEsc(q.cn) + "。", true, "anim", "对，这个词的意思是");
    } else {
      sv.wrong++; S.wrong++; S.miss[q.w] = (S.miss[q.w] || 0) + 1;
      sfx("soft");
      saySoft("不是。这句里 <b>" + svEsc(q.w) + "</b> 是" + svEsc(q.cn) + "。", true, "anim", "不是，这个词的意思是");
    }
    try { if (window.__SRS) window.__SRS.mark(q.w, ok); } catch (e) {}   /* 20261224 批二②：排下次 */
    svSave();
    setTimeout(function () { sv.i++; svRender(); }, ok ? 1200 : 2400);
  }
  function svSummary() {
    var box = $("rvBody");
    var tot = sv.right + sv.wrong, pct = tot ? Math.round(sv.right * 100 / tot) : 0;
    var line = pct >= 90 ? "句子里也认得住，这几个词算真到手了。"
      : pct >= 70 ? "大意跟得上，就有几个词在句子里晃。"
      : "句子还没连成串。下轮先把错的这几句再来一遍。";
    box.innerHTML = rvHeadHTML(3, "这一轮结束")
      + '<div class="rvDone"><div class="big">对 ' + sv.right + ' / ' + tot + '</div>'
      + '<div class="sm">' + line + '</div>'
      + '<div class="rvFoot"><button class="btn main" id="svAgain">再来一轮</button>'
      + '<button class="btn ghost" id="svToRv">回第二关</button></div></div>';
    rvBindHead();
    $("svAgain").onclick = function () { sfx("flip"); svStart(); };
    $("svToRv").onclick = function () { sfx("flip"); setRVGuan(2); };
    sfx("great");
    saySoft("这一轮对了 " + sv.right + " 个。", true, "anim", "这一轮对了，全收下。");
  }
  function svEmpty() {
    var box = $("rvBody");
    box.innerHTML = rvHeadHTML(3, "窝里还没有能考的句子")
      + '<div class="rvDone"><div class="big">先有词</div>'
      + '<div class="sm">喂 1 个词（最好带中文释义）就能考。<br>去「投喂」页喂一个，这一关就凑得出句子。</div>'
      + '<div class="rvFoot"><button class="btn main" id="svGoFeed">去投喂</button></div></div>';
    rvBindHead();
    $("svGoFeed").onclick = function () { sfx("flip"); switchTab("feed"); };
  }
  function svStart() {
    sv.list = svMake(SV_N);
    sv.i = 0; sv.right = 0; sv.wrong = 0;
    svRender();
  }

  /* ---------- 公共 ---------- */
  var sel = { feed: {}, station: {} };
  function selList(k) { return Object.keys(sel[k]); }
  /* 20261218 老板要求：一个词只留最常考的一个意思。公共入口 —— 词卡、词仓、清单全走这里 */
  function oneCn(cn) {
    var s = String(cn == null ? "" : cn).replace(/^(n|v|adj|adv|prep|conj|pron|num|art)\.\s*/i, "").trim();
    if (!s) return s;
    /* 变形词「XX 的过去分词：义」——冒号后面才是意思，前面是词形说明 */
    var m = s.match(/^(.*?(过去式|过去分词|现在分词|复数形式|复数|第三人称单数|比较级|最高级)[^：:]*)[：:]\s*(.+)$/);
    if (m) s = m[3].trim();
    /* 只取第一个义项；括号里的顿号、逗号不算分隔 */
    var depth = 0, cut = -1;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === "（" || ch === "(") depth++;
      else if (ch === "）" || ch === ")") { if (depth) depth--; }
      else if (depth === 0 && (ch === "；" || ch === ";" || ch === "，" || ch === ",")) { cut = i; break; }
    }
    var one = (cut > 0 ? s.slice(0, cut) : s).trim();
    return one || s;
  }
  function shortCn(cn) { return oneCn(cn); }

  /* ============ v26 阶段5：要背清单 → 导出给背单词（vocab-mini） ============
     1) 补给站词卡左上角 ☆ 标记不会的词；
     2) 清单里可复制纯文本，也可导出 JSON（格式与 vocab-mini 的自录词导入一致）；
     3) 背单词自带的词不进导出文件，只在提示里点名，避免它那边整批被跳过。 */
  var MINI_BUILTIN = {};
  ("about,across,ad,add,at,away,bad,big,book,bus,buy,by,call,car,choice,cold,cut,day,do,download,due,each,enjoy,enter,fair,fare,fee,food,foot,for,four,games,genes,go,groan,grown,hand,hear,heard,heart,her,herd,here,his,hot,hotel,hour,if,in,indicated,inn,jeans,job,just,knot,know,late,like,loan,lone,long,mail,make,male,many,measure,meat,meet,month,most,much,nearest,need,no,not,now,of,off,our,out,over,pair,park,parking,pass,pear,play,read,red,require,right,ring,rise,road,rose,rows,sea,see,she,shoe,shoo,short,sit,son,stadium,strictly,sun,sure,team,the,their,there,they,think,this,threw,through,time,to,too,up,vain,vein,very,visual,walk,want,wash,weak,week,when,which,witch,wood,work,would,wring,write,year,you,you're,your,zone").split(",").forEach(function (k) { MINI_BUILTIN[k] = 1; });

  function todoKeys() {
    var o = st.todo || {}, out = [];
    Object.keys(o).forEach(function (w) { if (o[w]) out.push(w); });
    return out;
  }
  function todoSync() {
    var n = todoKeys().length;
    if ($("todoCnt")) $("todoCnt").textContent = n;
    if ($("todoCnt2")) $("todoCnt2").textContent = n;
  }
  /* A方案 20261214：点亮「要背」的夸张反馈 —— 星星飞向按钮 + 按钮抖 + 数字跳 */
  function todoBurst(srcEl) {
    if (RM) return;
    var btn = $("btnTodo");
    if (btn) {
      btn.classList.remove("hit"); void btn.offsetWidth; btn.classList.add("hit");
      setTimeout(function () { btn.classList.remove("hit"); }, 640);
    }
    var cnt = $("todoCnt");
    if (cnt) {
      cnt.classList.remove("jump"); void cnt.offsetWidth; cnt.classList.add("jump");
      setTimeout(function () { cnt.classList.remove("jump"); }, 640);
    }
    if (!btn || !srcEl) return;
    var tr = btn.getBoundingClientRect(), sr = srcEl.getBoundingClientRect();
    var tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2;
    var sx = sr.left + sr.width / 2, sy = sr.top + sr.height / 2;
    var gl = ["⭐", "✨", "🌟", "💫", "⭐"];
    for (var i = 0; i < 5; i++) {
      (function (i) {
        setTimeout(function () {
          var s = document.createElement("div");
          s.className = "flyStar";
          s.textContent = gl[i % gl.length];
          s.style.left = sx + "px"; s.style.top = sy + "px";
          s.style.fontSize = (13 + Math.random() * 8) + "px";
          document.body.appendChild(s);
          requestAnimationFrame(function () {
            var dx = (tx - sx) + (Math.random() * 26 - 13);
            var dy = (ty - sy) + (Math.random() * 26 - 13);
            s.style.transform = "translate(" + dx + "px," + dy + "px) scale(.4) rotate(" + (Math.random() * 240 - 120) + "deg)";
            s.style.opacity = "0";
          });
          setTimeout(function () { s.remove(); }, 840);
        }, i * 55);
      })(i);
    }
    setTimeout(function () {
      var p = document.createElement("div");
      p.className = "flyStar";
      p.textContent = "💛";
      p.style.left = (tx - 9) + "px"; p.style.top = (ty - 9) + "px";
      p.style.fontSize = "18px";
      document.body.appendChild(p);
      requestAnimationFrame(function () { p.style.transform = "scale(2)"; p.style.opacity = "0"; });
      setTimeout(function () { p.remove(); }, 620);
    }, 340);
  }
  function toggleTodo(w, quiet) {
    if (!st.todo) st.todo = {};
    if (st.todo[w]) delete st.todo[w]; else st.todo[w] = 1;
    persist();
    /* 只重画被点的那张卡，不整页重排 */
    var card = document.querySelector('.chip[data-w="' + (window.CSS && CSS.escape ? CSS.escape(w) : w) + '"]');
    if (card) {
      var t = card.querySelector(".tstar");
      if (t) {
        var wasOn = t.classList.contains("on");
        t.className = "tstar" + (st.todo[w] ? " on" : "");
        t.textContent = st.todo[w] ? "★" : "☆";
        t.title = st.todo[w] ? "已在词库，点一下移出" : "点亮就把这个词收进词库";
        if (st.todo[w] && !wasOn && !quiet) {
          void t.offsetWidth; t.classList.add("pop");
          setTimeout(function () { t.classList.remove("pop"); }, 640);
          todoBurst(t);
        }
      }
    }
    todoSync(); paintTodo();
    if (!quiet) say(st.todo[w]
      ? "<b>" + w + "</b> 收进词库了 ★<br><span style='color:#a89684'>右上角「🌰 词库」的数字会跟着涨，攒几个就点「拿去造句子」。</span>"
      : "<b>" + w + "</b> 从词库里拿掉了。");
  }
  /* 20261218：五角星点了就收词进库 / 再点移出；只改这一张卡，不整页重排 */
  /* 20261218：词库键是小写原形（Russian→russian、treatments→treatment），
     星标按同一个键判断，否则「词已进库但星不亮」 */
  function fedBaseOf(w) {
    var k = String(w == null ? "" : w).toLowerCase(), b = k;
    var fm = [];
    try { fm = formsOf(k) || []; } catch (e) {}
    fm.forEach(function (r) { if (r && r[0] === "原形" && r[1]) b = String(r[1]).toLowerCase(); });
    return b;
  }
  function fedHas(w) {
    var k = String(w == null ? "" : w).toLowerCase();
    if (!k) return false;
    if (st.fed[w] || st.fed[k]) return true;
    return !!st.fed[fedBaseOf(k)];
  }
  function starWord(w, card, starEl) {
    var k = String(w || "").toLowerCase();
    if (!k) return;
    if (fedHas(w)) {
      var _bk = fedBaseOf(k);
      st.fedList = (st.fedList || []).filter(function (x) { var lx = String(x).toLowerCase(); return lx !== k && lx !== _bk; });
      delete st.fed[k]; delete st.fedN[k]; delete st.ext[k]; delete st.wctx[k];
      delete st.fed[_bk]; delete st.fedN[_bk]; delete st.ext[_bk]; delete st.wctx[_bk];
      persist();
      if (starEl) { starEl.className = "tstar"; starEl.textContent = "☆"; starEl.title = "点亮就把「" + w + "」收进词库"; }
      if (card) card.classList.remove("done");
      sfx("tick");
      say("「<b>" + w + "</b>」从词库移出了。");
      try { paintFeedStat(); paintVault(); } catch (e) {}
      return;
    }
    var okAdd = collectWord(w, "");
    if (starEl) {
      starEl.className = "tstar" + (okAdd || fedHas(w) ? " on" : "");
      starEl.textContent = (okAdd || fedHas(w)) ? "★" : "☆";
      starEl.title = "「" + w + "」已在词库，点一下移出";
      if (okAdd) { void starEl.offsetWidth; starEl.classList.add("pop"); setTimeout(function () { starEl.classList.remove("pop"); }, 620); }
    }
    if (card && (okAdd || fedHas(w))) card.classList.add("done");
  }
  function todoText(all) {
    var ks = todoKeys();
    if (!all) ks = ks.filter(function (w) { return !MINI_BUILTIN[String(w).toLowerCase()]; });
    return ks.map(function (w) {
      var cn = wordCnOf(w);
      return cn ? (w + "\t" + cn) : w;
    }).join("\n");
  }
  function paintTodo() {
    var body = $("todoBody"); if (!body) return;
    var ks = todoKeys();
    body.innerHTML = "";
    if (!ks.length) {
      body.innerHTML = "<div class='todoEmpty'>清单还空着。<br>补给站里看到不会的词，点词卡左上角的 ☆ 就行。</div>";
      todoSync(); return;
    }
    ks.forEach(function (w) {
      var k = String(w).toLowerCase();
      var bi = !!MINI_BUILTIN[k];
      var d = document.createElement("div");
      d.className = "todoItem" + (bi ? " builtin" : "");
      var sp = document.createElement("span"); sp.textContent = w; d.appendChild(sp);
      var cn = wordCnOf(w);
      if (cn) { var em = document.createElement("em"); em.textContent = cn; d.appendChild(em); }
      d.title = bi ? (w + "：背单词里自带这个词，导出时会跳过") : (w + "：点一下移出清单");
      d.onclick = function () { toggleTodo(w, true); };
      body.appendChild(d);
    });
    todoSync();
  }
  function todoFoot(txt) { if ($("todoFoot")) $("todoFoot").innerHTML = txt || ""; }
  function ymd() {
    var t = new Date(), z = function (n) { return (n < 10 ? "0" : "") + n; };
    return t.getFullYear() + z(t.getMonth() + 1) + z(t.getDate());
  }
  function todoExport() {
    var ks = todoKeys();
    if (!ks.length) { todoFoot("清单是空的，先在上面标几个词。"); return; }
    var words = [], skipped = [];
    ks.forEach(function (w) {
      var k = String(w).toLowerCase();
      if (MINI_BUILTIN[k]) { skipped.push(w); return; }
      words.push({
        w: k,
        cn: wordCnOf(w),
        pos: "",
        ipa: ipaOf(w) || "",
        eg: "",
        fam: [],
        etym: "",
        at: ymd()
      });
    });
    if (!words.length) {
      todoFoot("这 " + ks.length + " 个词背单词里都自带（" + skipped.slice(0, 6).join("、") + (skipped.length > 6 ? " 等" : "") + "），不用导文件。<br>用「复制清单」去它的词库里逐个勾就行。");
      say("这 <b>" + ks.length + "</b> 个词背单词里都有，不用导文件。<br><span style='color:#a89684'>复制清单，去它词库勾一下更快。</span>");
      return;
    }
    var payload = { app: "vocab-mini", kind: "custom-words", ver: 1, at: ymd(), words: words };
    var url = "";
    try {
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "要背词-vocab-mini-" + ymd() + ".json";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      todoFoot("这台机器不让下载文件，换 Edge 试试，或者直接用「复制清单」。");
      return;
    }
    if (url) setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 5000);
    var msg = "已导出 <b>" + words.length + "</b> 个词。";
    if (skipped.length) msg += "<br>另有 " + skipped.length + " 个（" + skipped.slice(0, 5).join("、") + (skipped.length > 5 ? " 等" : "") + "）背单词里自带，没放进文件。";
    todoFoot(msg);
    say("导出好了，<b>" + words.length + "</b> 个新词。<br><span style='color:#a89684'>在背单词里点「导入」，选这个文件就行。</span>");
  }
  function todoCopy() {
    var txt = todoText(true);
    if (!txt) { todoFoot("清单是空的，先在上面标几个词。"); return; }
    var done = false;
    try {
      var ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      done = document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (e) {}
    if (!done && navigator.clipboard) { try { navigator.clipboard.writeText(txt); done = true; } catch (e) {} }
    todoFoot(done ? ("已复制 " + todoKeys().length + " 个词（词 + 中文）。") : "复制没成功，长按清单里的词也能挑。");
  }
  /* 20261217：原「导出给背单词」位置改成「拿去造句子」，点一下直接拿清单里的词造一句 */
  var todoTi = 0;
  function todoToSentence() {
    var ks = todoKeys();
    if (!ks.length) { todoFoot("清单是空的，先在补给站里点词卡左上角 ☆ 收几个词。"); return; }
    var w = ks[todoTi % ks.length];
    todoTi++;
    todoOpen(false);
    feedWordToSentence(w, false);
    say("拿 <b>" + w + "</b> 造一句。<br><span style='color:#a89684'>清单里还有 <b>" + ks.length + "</b> 个词，再点一次「拿去造句子」就换下一个。</span>", "ok", true);
  }
  function todoOpen(on) {
    var m = $("todoMask"); if (!m) return;
    if (on) { paintTodo(); todoFoot(""); m.classList.add("on"); }
    else m.classList.remove("on");
  }
  var todoArm = 0, todoArmT = null;
  function todoBind() {
    if ($("btnTodo")) $("btnTodo").onclick = function () { todoOpen(true); };
    if ($("todoClose")) $("todoClose").onclick = function () { todoOpen(false); };
    if ($("todoMask")) $("todoMask").onclick = function (e) { if (e.target === this) todoOpen(false); };
    if ($("todoCopy")) $("todoCopy").onclick = function () { todoCopy(); };
    if ($("todoExport")) $("todoExport").onclick = function () { todoToSentence(); };
    if ($("todoClear")) $("todoClear").onclick = function () {
      var b = this, n = todoKeys().length;
      if (!n) return;
      if (!todoArm) {
        todoArm = 1; b.textContent = "再点一次清空"; b.classList.add("armed");
        todoFoot("会清掉 <b>" + n + "</b> 个标记，词仓和喂过的记录不动。");
        clearTimeout(todoArmT);
        todoArmT = setTimeout(function () { todoArm = 0; b.textContent = "清空"; b.classList.remove("armed"); todoFoot(""); }, 4000);
        return;
      }
      clearTimeout(todoArmT); todoArm = 0; b.textContent = "清空"; b.classList.remove("armed");
      st.todo = {};
      persist(); todoSync(); paintTodo(); paintStation();
      todoFoot("清单清空了。");
    };
  }

  /* 20261218 音标气泡：点词卡右下小喇叭，在卡上方冒一下 /音标/，1.8 秒自己消失 */
  function showIpaTip(ipa, anchor) {
    var old = document.querySelector(".ipaTip");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var r = anchor.getBoundingClientRect();
    var d = document.createElement("div");
    d.className = "ipaTip";
    d.textContent = "/" + ipa + "/";
    document.body.appendChild(d);
    var w = d.offsetWidth, h = d.offsetHeight;
    var vw = window.innerWidth || 400;
    var left = Math.max(6, Math.min(r.left + r.width / 2 - w / 2, vw - w - 6));
    var top = r.top - h - 6;
    if (top < 6) top = r.bottom + 6;
    d.style.left = left + "px";
    d.style.top = top + "px";
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1800);
  }


  function makeChip(w, kind, tb, withVault) {
    var tbInfo = tb;   /* 20261217 函数后面有个同名 var tb 会把它盖掉，先留住教材词条 */
    /* v16 阶段1：WORDSET 键为小写，大写词（China / America）需小写兜底，否则中文取不到 */
    var info = WORD_SET[w] || WORD_SET[String(w).toLowerCase()] || {};
    var bk = BOOK_SET[w] || BOOK_SET[String(w).toLowerCase()];
    var done = fedHas(w);
    var hitN = hitOf(w);
    var d = document.createElement("div");
    d.className = "chip" + (sel[kind][w] ? " sel" : "") + (done ? " done" : "")
      + (w.length >= 11 ? " narrow" : w.length >= 8 ? " long" : "")
      + " " + coneTier(hitN);
    d.setAttribute("data-w", w);
    d.setAttribute("data-hit", String(hitN));
    var cone = document.createElement("i");
    cone.className = "cone";
    cone.title = hitN ? ("用对过 " + hitN + " 次") : "还没用对过";
    d.appendChild(cone);
    var a = document.createElement("span"); a.textContent = w; d.appendChild(a);
    /* v17 读法：词旁小喇叭，点一下听标准读法（悬停看音标） */
    /* v20 阶段5：喇叭里直接带音标，看着就是个能点的按钮 */
    var ipa = (tb && tb.ph) ? tb.ph : ipaOf(w);   /* 20261216 教材卡按课本音标 */
    var spk = document.createElement("i");
    spk.className = "spk";
    spk.innerHTML = "<u style='text-decoration:none;font-size:9px'>🔊</u>" + (ipa ? "<b>/" + ipa + "/</b>" : "");
    spk.title = (ipa ? "/" + ipa + "/" : "") + " 点一下听读法";
    spk.onclick = function (ev) {
      ev.stopPropagation(); enSay(w);
      /* 20261218 整屏词表里音标不占卡面，点小喇叭冒一下 */
      if (ipa && this.closest && this.closest(".coreSheet")) showIpaTip(ipa, this);
    };
    d.appendChild(spk);
    /* 20261216 教材卡：角标给出册次，星号词加 ★，白体词标「拓展」 */
    if (tb) {
      var tgT = document.createElement("i");
      tgT.className = "bk";
      tgT.textContent = tb.bk;
      tgT.title = ((window.TB5 && TB5.meta[tb.bk]) || tb.bk) + (tb.gname ? " · " + tb.gname : "") + " · 词表第 " + tb.pg + " 页";
      d.appendChild(tgT);
      if (tb.st) {
        var tgS = document.createElement("i"); tgS.className = "bk tbstar"; tgS.textContent = "★";
        tgS.title = "课本词表里带星号"; d.appendChild(tgS);
      }
      if (!tb.bd) {
        var tgW = document.createElement("i"); tgW.className = "bk tbwide"; tgW.textContent = "拓展";
        tgW.title = "课本词表里是白体词（非黑体）"; d.appendChild(tgW);
      }
    }
    /* A线：看得出这个词来自哪一册（教材卡已有自己的册次角标，不重复贴） */
    if (bk && !tb) {
      var tg = document.createElement("i");
      tg.className = "bk";
      tg.textContent = bk.bk;
      tg.title = (BOOK_META[bk.bk] || bk.bk) + (bk.u ? " · 第 " + bk.u + " 单元" : "") + (bk.s ? "（" + bk.s + "）" : "");
      d.appendChild(tg);
    }
    /* v16 阶段1：中文取值多级兜底 —— 词库同名词条 cn 为空时，回退到分册词释义，避免出现“—” */
    var cnTxt = tb
      ? ((tb.p ? tb.p + " " : "") + (tb.cn ? shortCn(tb.cn) : "—"))
      : info.cn
      ? shortCn(info.cn)
      : (CORE_CN[w] || CORE_CN[String(w).toLowerCase()]
        ? shortCn(CORE_CN[w] || CORE_CN[String(w).toLowerCase()])
        : (bk && bk.cn ? shortCn(bk.cn) : (bk ? (bk.b ? "见 " + bk.b : "—") : (st.ext[w] ? "自备词" : ""))));
    if (cnTxt) { var b = document.createElement("span"); b.className = "cn"; b.textContent = cnTxt; d.appendChild(b); }
    /* v16 阶段2：原形卡可展开看三态（-s / -ed / -ing 等），变形词已并到原形下 */
    /* 20261218：全站统一入口 —— 词卡上只留一个「常见变形」，旧的「变形 ▾」按钮不再生成 */
    var fm = formsOf(w);
    /* 20261217 教材词卡：底部一个「＋ 进词库」，点一下就等于长按收词 */
    /* 20261218：底部从「＋ 进词库」改成「常见变形」—— 点开只列词表里真有的变形，每个变形旁边自己带「进词库」；
       这个词真没变形（虚词、缩写、专名），就不摆这个按钮，不硬凑 */
    /* 20261218：五个标签（小松果袋 / 中松果仓 / 仁爱特供 / 课本词表 / 词仓）一律摆「常见变形」 */
    var realFm = (fm || []).filter(function (r) { return r && r[1] && r[2] !== "note"; });
    if (realFm.length) {
      var vb = document.createElement("i");
      vb.className = "vaultBtn";
      vb.textContent = "常见变形";
      vb.title = "看 " + w + " 的 " + realFm.length + " 个变形，每个都能单独进词库";
      vb.onclick = function (ev) { ev.stopPropagation(); showMorph(w, this); };
      d.appendChild(vb);
    }
    /* v26 阶段5：不会的词点左上角 ☆ 收进要背清单 */
    /* 20261218：五角星 = 词库。点亮就是在词库里，再点一下移出 */
    var tb = document.createElement("i");
    tb.className = "tstar" + (done ? " on" : "");
    tb.textContent = done ? "★" : "☆";
    tb.title = done ? ("「" + w + "」已在词库，点一下移出") : ("点亮就把「" + w + "」收进词库");
    tb.onclick = function (ev) { ev.stopPropagation(); starWord(w, d, tb); };
    d.appendChild(tb);
    d.onclick = function () {
      if (done) { say("<b>" + w + "</b> 早就吃过了，换一个。"); return; }
      if (sel[kind][w]) { delete sel[kind][w]; d.classList.remove("sel"); }
      else { sel[kind][w] = 1; d.classList.add("sel"); }
      paintSel(kind);
    };
    return d;
  }

  /* v16 阶段2：原形卡展开 —— 三态气泡 */
  try { if (location.search.indexOf("sqdebug") >= 0) window.__showMorph = function (w) { return showMorph(w, document.body); }; window.__judge = function () { return judge(); }; window.__cnBad = function (s) { return cnBad(s); }; window.__wcn = function (w) { return wcnOf(w); }; window.__buildGear = function () { return buildGear(); }; } catch (e) {}
  function closeMorph() {
    var p = document.querySelector(".mfPop");
    if (p && p.parentNode) p.parentNode.removeChild(p);
    document.removeEventListener("click", closeMorph);
  }
  function showMorph(w, anchor) {
    closeMorph();
    var rows = formsOf(w);
    if (!rows || !rows.length) return;
    var pop = document.createElement("div");
    pop.className = "mfPop";
    var h = document.createElement("div");
    h.className = "mfHead";
    var hipa = ipaOf(w);
    h.innerHTML = "<b>" + w + "</b>" + (hipa ? "<em>🔊 /" + hipa + "/</em>" : "") + " 的变化";
    if (hipa) {
      var he = h.querySelector("em");
      if (he) he.onclick = function (ev) { ev.stopPropagation(); enSay(w); };
    }
    pop.appendChild(h);
    rows.forEach(function (r) {
      var row = document.createElement("div");
      var isNote = (r[2] === "note");
      row.className = "mfRow" + (isNote ? " nt" : "");
      if (isNote) {
        row.innerHTML = "<i>" + r[0] + "</i><span>" + r[1] + "</span>";
        pop.appendChild(row);
        return;
      }
      var fipa = ipaOf(r[1]);
      row.innerHTML = "<i>" + r[0] + "</i><span>" + r[1] + "</span>"
        + (fipa ? "<b>🔊 /" + fipa + "/</b>" : "")
        + ((r[2] === "rule" || r[2] === "auto") ? "<em>推</em>" : "");
      row.title = "点一下听 " + r[1];
      row.onclick = function (ev) { ev.stopPropagation(); enSay(r[1]); };
      var sv = document.createElement("i");
      sv.className = "mfSave";
      sv.textContent = "进词库";
      sv.title = "把 " + r[1] + " 收进词库";
      sv.onclick = function (ev) {
        ev.stopPropagation();
        if (sv.className.indexOf("on") >= 0) return;
        /* C方案 20261215：这一项按变形本身收进补给站（不并到原形），数字会跟着涨 */
        var okAdd = collectWord(r[1], "", true);
        sv.textContent = okAdd ? "已进 ✓" : "已有";
        sv.className = "mfSave" + (okAdd ? " on" : " dup");
      };
      row.appendChild(sv);
      pop.appendChild(row);
    });
    var note = document.createElement("div");
    note.className = "mfNote";
    var mm0 = morphOf(w);
    var onlyNote = rows.length === 1 && rows[0][2] === "note";
    note.innerHTML = onlyNote
      ? ("「" + w + "」没有别的写法，记住原词就行")
      : (mm0 && mm0.b
        ? ("点任意一行听读法；「" + w + "」本身就是 <b>" + mm0.b + "</b> 的变形，上面先摆原形")
        : "点任意一行听读法；标「推」的是按规则推出来的，词表里没单列");
    pop.appendChild(note);
    document.body.appendChild(pop);
    var r0 = anchor.getBoundingClientRect();
    pop.style.visibility = "hidden";
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.min(Math.max(8, r0.left + r0.width / 2 - pw / 2), window.innerWidth - pw - 8);
    var top = r0.bottom + 6;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, r0.top - ph - 6);
    pop.style.left = left + "px"; pop.style.top = top + "px";
    pop.style.visibility = "visible";
    setTimeout(function () { document.addEventListener("click", closeMorph); }, 0);
  }

  /* ===========================================================
     v36 图二修复：词库批量删除（多选 → 确认 → 落库）
     落库只写一个独立的 sq_del 隐藏表，词仓 sq_fed / sq_ext 一条都不动，
     所以“喂过没有”的账不会乱；撤回来就从这个表里删掉。
  =========================================================== */
  var delArm = 0, delT = 0, delUndo = null, delUT = 0;
  function delCount() { return Object.keys(st.del || {}).length; }
  function syncDelBtn(n) {
    var b = $("btnDelSel"); if (!b) return;
    if (delArm) { b.classList.add("armed"); b.textContent = "删 " + n + " 个?"; return; }
    b.classList.remove("armed");
    b.textContent = delUndo && delUndo.length ? "撤销删除" : "🗑 删除";
  }
  function delArmReset() { delArm = 0; clearTimeout(delT); syncDelBtn(selList("station").length); }
  function doBatchDelete() {
    var words = selList("station");
    if (!words.length) return;
    var tbl = st.del || (st.del = {});
    words.forEach(function (w) { tbl[String(w).toLowerCase()] = 1; });
    /* 委托卡上要是正好摆着这几个词，也得跟着换，不然它会拿删掉的词出题 */
    if (st.quest && st.quest.ws) {
      var keepQ = st.quest.ws.filter(function (w) { return !tbl[String(w).toLowerCase()]; });
      if (keepQ.length !== st.quest.ws.length) {
        if (keepQ.length) st.quest.ws = keepQ; else st.quest = null;
      }
    }
    var n = words.length;
    sel.station = {}; paintSel("station");
    cshow = {}; goffB = {}; PS.forEach(function (p) { goff[p] = 0; });
    persist();
    try { refreshOwnHead(false); } catch (e) {}
    paintStation(); paintLayerBars(); paintVault(); paintQuest();
    delUndo = words.slice(); clearTimeout(delUT);
    delUT = setTimeout(function () {
      delUndo = null; syncDelBtn(selList("station").length);
    }, 15000);
    syncDelBtn(0);
    say("撤下来 <b>" + n + "</b> 个：" + words.slice(0, 6).join("、") + (n > 6 ? " 等" : "")
      + "。<br><span class='sub'>只从词库列表里撤，词仓和喂过的记录一条没动；点「撤销删除」就全放回来。</span>");
  }
  function undoDelete() {
    if (!delUndo || !delUndo.length) { syncDelBtn(selList("station").length); return; }
    var ws = delUndo; delUndo = null; clearTimeout(delUT);
    ws.forEach(function (w) { if (st.del) delete st.del[String(w).toLowerCase()]; });
    cshow = {}; goffB = {}; PS.forEach(function (p) { goff[p] = 0; });
    persist(); paintStation(); paintLayerBars(); paintVault(); syncDelBtn(0);
    say("放回来了：" + ws.slice(0, 6).join("、") + (ws.length > 6 ? " 等" : "") + "。");
  }
  $("btnDelSel").onclick = function () {
    if (delUndo && !delArm) { undoDelete(); return; }
    var n = selList("station").length;
    if (!n) { say("先点几个词，再按删除。"); return; }
    if (!delArm) {
      delArm = 1; syncDelBtn(n);
      say("删掉这 <b>" + n + "</b> 个？（只是从词库列表撤下来）再点一次就执行。<span class='sub'>4 秒没动静就当没问。</span>");
      clearTimeout(delT); delT = setTimeout(delArmReset, 4000);
      return;
    }
    delArm = 0; clearTimeout(delT); doBatchDelete();
  };

  function paintSel(kind) {
    var n = selList(kind).length;
    $("selCnt2").textContent = n;
    $("btnFeedSt").disabled = n === 0;
    $("btnFeedSt").textContent = n ? "喂 " + n + " 个" : "喂给小松鼠";
    if (kind === "station") { syncDelBtn(n); paintCoreFoot(); }
  }

  /* 20261218：气泡（小松果袋 / 中松果仓 / 仁爱特供 / 课本词表）里勾词，底栏被弹层盖住看不见，
     所以勾完直接在这个气泡底部冒出「喂这 N 个」。点了就真喂，词卡当场化掉、松鼠有反应。 */
  function paintCoreFoot() {
    var box = $("coreFoot"); if (!box) return;
    var n = coreSheetOn ? selList("station").length : 0;
    if (!n) { box.className = "coreFoot"; box.innerHTML = ""; return; }
    box.className = "coreFoot on";
    box.innerHTML = "<span class='cfCnt'>已选 <b>" + n + "</b> 个</span>"
      + "<button class='btn ghost tiny' id='cfClear'>取消勾选</button>"
      + "<button class='btn main tiny' id='cfFeed'>喂这 " + n + " 个</button>";
    var cc = $("cfClear");
    if (cc) cc.onclick = function () {
      sel.station = {};
      paintSel("station"); _paintCoreSheet(); paintCoreFoot();
    };
    var cf = $("cfFeed");
    if (cf) cf.onclick = function () {
      var words = selList("station");
      if (!words.length) { say("还没挑呢，点几个词再喂。"); return; }
      sel.station = {};
      var justFed = {}; words.forEach(function (w) { justFed[w] = 1; });
      var chips = document.querySelectorAll(".coreSheet .chip");
      for (var ci = 0; ci < chips.length; ci++) {
        if (justFed[chips[ci].getAttribute("data-w")]) chips[ci].classList.add("gone");
      }
      sfx("pop");
      try { feedWords(words, this); } catch (e) { say("喂的时候出了点岔子：" + e.message); }
      paintSel("station"); paintFeedStat(); paintVault();
      setTimeout(function () { _paintCoreSheet(); paintCoreFoot(); }, 320);
    };
  }

  /* ---------- 投喂动画 ---------- */
  var MOUTH = { x: 0, y: 0 };
  function mouthPos() {
    var m = document.querySelector("#sqMouth");
    if (m && m.getBoundingClientRect) {
      var r = m.getBoundingClientRect();
      MOUTH.x = r.left + r.width / 2;
      MOUTH.y = r.top + r.height / 2;
      return MOUTH;
    }
    /* v48：零件换成位图后没有 #sqMouth，按松鼠框估算嘴的位置 */
    var p = document.getElementById("sqPet") || document.querySelector(".sqSvg") || document.querySelector(".sqBox");
    if (!p) return MOUTH;
    var b = p.getBoundingClientRect();
    MOUTH.x = b.left + b.width * 0.5;
    MOUTH.y = b.top + b.height * 0.32;
    return MOUTH;
  }

  function flyWords(n, btn) {
    sfx("whoosh");
    var br = btn.getBoundingClientRect();
    var sx = br.left + br.width / 2, sy = br.top + br.height / 2;
    var m = mouthPos();
    var dx0 = m.x - sx, dy0 = m.y - sy;
    var cnt = Math.min(n, RM ? 3 : 12);
    var step = cnt > 8 ? 38 : 55;

    for (var i = 0; i < cnt; i++) {
      (function (i) {
        setTimeout(function () {
          var d = document.createElement("div");
          d.className = "flyer";
          d.innerHTML = (i === cnt - 1 && n > cnt) ? ("+" + (n - cnt + 1) + "<span class='dot'></span>") : "🌰<span class='dot'></span>";
          d.style.left = (sx - 16 + (Math.random() * 22 - 11)) + "px";
          d.style.top = (sy - 16) + "px";
          document.body.appendChild(d);
          var dx = dx0 + (Math.random() * 20 - 10), dy = dy0 + (Math.random() * 16 - 8);
          requestAnimationFrame(function () {
            d.style.transform = "translate(" + dx + "px," + dy + "px) scale(.45) rotate(" + (Math.random() * 40 - 20) + "deg)";
            d.style.opacity = "0.15";
          });
          setTimeout(function () { d.remove(); chomp(); }, 600);
        }, i * step);
      })(i);
    }

    setTimeout(function () {
      var m2 = mouthPos();
      for (var j = 0; j < (RM ? 0 : 6); j++) {
        (function (j) {
          var s = document.createElement("div");
          s.className = "spark";
          s.textContent = ["✨", "🥜", "💛", "⭐"][j % 4];
          s.style.left = (m2.x - 8 + (Math.random() * 40 - 20)) + "px";
          s.style.top = (m2.y - 8) + "px";
          document.body.appendChild(s);
          requestAnimationFrame(function () {
            s.style.transform = "translate(" + (Math.random() * 70 - 35) + "px," + (-46 - Math.random() * 40) + "px) scale(1.2)";
            s.style.opacity = "0";
          });
          setTimeout(function () { s.remove(); }, 1000);
        })(j);
      }
      var fn = document.createElement("div");
      fn.className = "floatNum";
      fn.textContent = "+" + (n * 2) + " 🌰";
      fn.style.left = (m2.x - 24) + "px";
      fn.style.top = (m2.y - 30) + "px";
      document.body.appendChild(fn);
      requestAnimationFrame(function () { fn.style.transform = "translateY(-56px)"; fn.style.opacity = "0"; });
      setTimeout(function () { fn.remove(); }, 1200);

      var word = document.createElement("div");
      word.className = "sqSay";
      word.textContent = pickOne(FLY_SAY);
      word.style.left = (m2.x + 26) + "px";
      word.style.top = (m2.y - 16) + "px";
      document.body.appendChild(word);
      requestAnimationFrame(function () {
        word.style.transform = "translate(12px,-46px) scale(1.15)";
        word.style.opacity = "0";
      });
      setTimeout(function () { word.remove(); }, 1100);
    }, cnt * step + 120);
  }

  function chomp() {
    sfx("chew");
    elBody.setAttribute("class", "eat");
    setTimeout(function () { elBody.setAttribute("class", ""); }, 900);
  }

  function randMood() { return moodTail(); }

  function fillN(tpl, n) { return tpl.replace(/\{n\}/g, "<b>" + n + "</b>"); }
  function feedTalkHead(nNew, nAll) {
    if (nAll === 0) return "还没挑呢，点几个词再喂。";
    if (nNew === 0) return fillN(pickOne(TALK_REFED), nAll);
    if (nNew <= 3) return fillN(pickOne(TALK_FEW), nNew);
    if (nNew <= 10) return fillN(pickOne(TALK_MANY), nNew);
    if (nNew <= 30) return fillN(pickOne(TALK_HUGE), nNew);
    return fillN(pickOne(TALK_FLOOD), nNew);
  }
  function feedTalk(nNew, nAll) {
    if (nAll === 0) return "还没挑呢，点几个词再喂。";
    return feedTalkHead(nNew, nAll) + moodTail() + dayPartTail();
  }

  /* ---------- 核心投喂执行 ---------- */
  function feedWords(words, btn) {
    var before = st.fedList.length, nNew = 0, nExt = 0;
    words.forEach(function (w) {
      if (!st.fed[w]) {
        st.fed[w] = 1; st.fedList.push(w); nNew++;
        st.fedN[w] = 1;
        if (!WORD_SET[w] && !CORE_SET[String(w).toLowerCase()]) { st.ext[w] = 1; nExt++; }
      } else {
        /* v32：同一个词再喂一次就涨一级 —— 反复投喂的词最该在练习里露脸 */
        st.fedN[w] = (st.fedN[w] || 1) + 1;
      }
    });
    if (!words.length) { say("还没挑呢，点几个词再喂。"); return 0; }
    st.energy += 2 * words.length;
    persist();
    var sr = touchStreak();

    flyWords(words.length, btn);
    if (words.length >= 26) {
      setTimeout(function () {
        if (actPlay("choke", 900)) {
          saySoft("咳——咳！这么多，我噎住了。<br><span style='color:#a89684'>（好不容易咽下去，腮帮子鼓成球）</span>", true, "anim");
        }
      }, 1000);
    }
    setTimeout(function () { elBody.setAttribute("class", "happy"); }, 900);
    setTimeout(function () { elBody.setAttribute("class", ""); }, 2600);

    var after = st.fedList.length;
    var fruits = Math.floor(after / 10) - Math.floor(before / 10);
    /* v13 台词顺序：先收下 → 再说生词（几颗） → 再说吃法情绪 → 最后时段寒暄 */
    var msg = feedTalkHead(nNew, words.length);
    if (nExt) msg += "<br><span style='color:#a89684'>" + fillN(pickOne(EXT_LINE), nExt) + "</span>";
    msg += moodTail() + dayPartTail();
    if (sr) msg += streakTail(sr);
    if (fruits > 0) msg += "<br><b>🍎 又结了 " + fruits + " 颗词果。</b>";
    if (!nNew) msg += "<br><span style='color:#a89684'>这 " + words.length + " 个早就在仓里了，所以仓里的数字不涨；每个词的重嚼次数各 +1。</span>";
    if (before < CORE.length && after >= CORE.length) {
      msg += "<br><b>🎉 小松果袋空了。</b><br>造句页五个层级现在都能练。";
    }
    say(msg, "happy", true);
    setTimeout(function () { maybeRare(); }, 1400);
    /* v27 阶段6-2：喂完词它顺手翻一张委托，搁在造句页顶上 */
    try { questEnsure(false); paintQuest(); } catch (e) {}
    /* v24/v32：刚喂的词立刻顶到前两句（委托卡上的词优先），不用退出重进 */
    refreshOwnHead(true);
    if (tv && tv.list && tv.list.length) loadQ();
    return nNew;
  }

  /* =======================================================
     投喂页 —— 粘贴识别
  ======================================================= */
  var paste = [];   // [{w, st}]
  /* 20261219 P3：从词库「投喂给小松鼠」带过来的词。它们本来就在库（st 是 fed），
     但用户点一下就是要再喂一次 —— 所以这几个词允许按钮亮着，喂了给它们加重嚼次数。 */
  var carrySet = {};

  function normWord(w) { return w.toLowerCase().replace(/^[-']+|[-']+$/g, ""); }

  /* v35：投喂分词支持短语 —— 一行一个的写法 look after 不再被拆成两个词 */
  var PARTICLE = (function () {
    var a = ("up down out off on in into onto about for with at to from by of as over through "
      + "after before back away around across along behind below beneath beside between beyond "
      + "during inside outside past since toward towards under upon within without against among via than near like").split(" ");
    var o = {}; a.forEach(function (k) { o[k] = 1; }); return o;
  })();

  var STOPHEAD = (function () {
    var a = "i you he she it we they this that these those is am are was were do does did there my your his her our their".split(" ");
    var o = {}; a.forEach(function (k) { o[k] = 1; }); return o;
  })();

  function parseWords(txt) {
    var lines = (txt || "").toLowerCase().split(/\r?\n/);
    var out = [], seen = {};

    function push(w) {
      w = String(w || "").replace(/[^a-z'\- ]/g, " ").replace(/\s+/g, " ").trim();
      w = normWord(w);
      if (!w) return;
      if (w.length === 1 && w !== "a" && w !== "i") return;
      if (w.length > 40) return;
      if (seen[w]) return;
      seen[w] = 1;
      var s = st.fed[w] ? "fed" : (WORD_SET[w] ? "new" : "ext");
      out.push({ w: w, st: s });
    }

    lines.forEach(function (line) {
      // 逗号、分号、顿号是硬分隔
      line.split(/[,;，；、]+/).forEach(function (seg) {
        seg = seg.trim();
        if (!seg) return;
        var toks = seg.match(/[a-z][a-z'\-]*/g) || [];
        if (!toks.length) return;
        if (toks.length === 1) { push(toks[0]); return; }
        // 一段里多个词：带介词/小品词 -> 判为短语，整段保留（look after / give up / take care of / a lot of）
        // 防线：超过 4 个词、或开头是代词/be 变形 -> 当成句子，按空格拆开
        var isPhrase = toks.length <= 4
          && !STOPHEAD[toks[0]]
          && toks.some(function (t) { return PARTICLE[t]; });
        if (isPhrase) { push(seg); return; }
        // 否则按空格拆成独立单词（squirrel acorn gather）
        toks.forEach(function (t) { push(t); });
      });
    });
    return out;
  }

  function paintPaste() {
    var ta = $("taInput");
    paste = parseWords(ta.value);
    /* 20261219 P3：框被清空了就把「从词库带来几个」的提示条收起来 */
    var ctip = $("carryTip");
    if (ctip && !String(ta.value || "").trim()) ctip.style.display = "none";
    var nNew = paste.filter(function (x) { return x.st !== "fed"; }).length;
    var nFed = paste.length - nNew;
    /* 从词库带来的已收词也算可喂 —— 否则全是老词时按钮一直是灰的，用户以为没反应 */
    var nCarry = paste.filter(function (x) { return x.st === "fed" && carrySet[x.w]; }).length;

    var hint = paste.length
      ? "识别到 <b>" + paste.length + "</b> 个" + (nFed ? "（" + nFed + " 个已经吃过）" : "")
      : "识别到 0 个单词";
    if (nCarry) {
      hint = "识别到 <b>" + paste.length + "</b> 个（其中 <b>" + nCarry + "</b> 个是从词库带来的，"
        + "再喂一次不会重复入库，只让它们的重嚼次数 +1）";
    }
    $("parseHint").innerHTML = hint;

    var btn = $("btnFeedPaste");
    var nGo = nNew + nCarry;
    btn.disabled = nGo === 0;
    btn.textContent = nGo ? "一键投喂 " + nGo + " 个" : "一键投喂";

    var box = $("pvWrap");
    box.innerHTML = "";
    paste.slice(0, 40).forEach(function (x) {
      var d = document.createElement("span");
      d.className = "pv " + (x.st === "fed" ? "fed" : x.st === "ext" ? "ext" : "");
      var info = WORD_SET[x.w];
      var pbk = BOOK_SET[x.w];
      var label = info ? shortCn(info.cn) : (x.st === "ext" ? "新词" : "");
      d.innerHTML = x.w + (pbk ? "<i class='bk'>" + pbk.bk + "</i>" : "") + (label ? "<em>" + label + "</em>" : "");
      box.appendChild(d);
    });
    if (paste.length > 40) {
      var more = document.createElement("span");
      more.className = "pv";
      more.innerHTML = "还有 " + (paste.length - 40) + " 个没显示";
      box.appendChild(more);
    }
  }

  $("taInput").oninput = paintPaste;
  $("btnClearTa").onclick = function () {
    $("taInput").value = "";
    carrySet = {};
    paintPaste();
    say("清空了，重新粘。");
  };
  $("btnFeedPaste").onclick = function () {
    var words = paste.filter(function (x) { return x.st !== "fed" || carrySet[x.w]; })
      .map(function (x) { return x.w; });
    if (!words.length) { say("这里没有新词，都是吃过的。"); return; }
    feedWords(words, $("btnFeedPaste"));
    carrySet = {};
    $("taInput").value = "";
    paintPaste();
    paintFeedStat();
    paintStation();
    paintVault();
    catClearCheck();
  };

  /* ---------- 小松果袋进度 ---------- */
  function coreTalk() {
    var n = CORE.filter(function (w) { return st.fed[w]; }).length;
    if (!n) return "把今天学会的词粘进框里，我一次全吃掉。";
    if (n < CORE.length) return "起步词吃了 <b>" + n + "</b> 个，还差 " + (CORE.length - n) + " 个。";
    return "起步词都齐了，去造句页看看能拼出什么。";
  }


  /* ---------- v20 阶段4B：我的词仓 ---------- */
  var vq = "", vArm = 0, vArmT = 0;
  function vEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function vaultRows() {
    var list = (st.fedList || []).slice().reverse();
    var q = String(vq || "").trim().toLowerCase();
    if (!q) return list;
    return list.filter(function (w) {
      if (String(w).toLowerCase().indexOf(q) >= 0) return true;
      var info = WORD_SET[w] || WORD_SET[String(w).toLowerCase()] || {};
      return String(wcnOf(w) || "").toLowerCase().indexOf(q) >= 0;
    });
  }
  /* =======================================================
     v43 P1c：词库入口 · 一键复制全部 · 长按收词
  ======================================================= */
  var vNewMark = "";   /* 刚收进来的那个词，词库里闪一下好认 */

  /* 一行一条的纯文本：词 空格 /音标/ 空格 中文；缺音标/缺中文就不写，绝不现编 */
  function vaultLine(w) {
    var cn = shortCn(wcnOf(w));
    var ipa = ipaOf(w);
    return String(w) + (ipa ? " /" + ipa + "/" : "") + (cn ? " " + cn : "");
  }
  function vaultCopyText() { return (st.fedList || []).map(vaultLine).join("\n"); }

  function clipText(txt, ok, bad) {
    var fin = false;
    function done(good) { if (fin) return; fin = true; good ? ok() : bad(); }
    function fb() {
      try {
        var ta = document.createElement("textarea");
        ta.value = txt;
        ta.setAttribute("readonly", "readonly");
        ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        try { ta.setSelectionRange(0, txt.length); } catch (e) {}
        var r = document.execCommand("copy");
        document.body.removeChild(ta);
        done(!!r);
      } catch (e) { done(false); }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { done(true); }, fb);
        return;
      }
    } catch (e) {}
    fb();
  }

  function openVault() {
    /* v44 P1d：词库不再切页、不再滚到底部，就地开一个挂在按钮下面的气泡 */
    var vp = $("vaultPop");
    paintVault();
    if (vp) {
      if (vp.classList.contains("on")) { vp.classList.remove("on"); return; }
      vp.classList.add("on");
      var sp = $("sndPop"); if (sp) sp.classList.remove("on");
    }
    var n = (st.fedList || []).length;
    if (!n) {
      say("词库还空着。<br><span style='color:#a89684'>上面粘几个词，我吃完就一件一件摆这儿。</span>");
      return;
    }
    say("词库里 <b>" + n + "</b> 个词都在这儿。<br><span style='color:#a89684'>点一行能听发音，「复制全部」一键拿走。</span>");
  }

  if (elEnergy) {
    elEnergy.onclick = function () { sfx("tick"); openVault(); };
    elEnergy.onkeydown = function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") { e.preventDefault(); openVault(); }
    };
  }
  if ($("btnVaultCopy")) $("btnVaultCopy").onclick = function () {
    var btn = this, n = (st.fedList || []).length;
    if (!n) { say("词库还空着，没东西可复制。<br><span style='color:#a89684'>先在上面粘几个词喂我。</span>"); return; }
    clipText(vaultCopyText(), function () {
      sfx("pop");
      btn.textContent = "已复制";
      clearTimeout(btn._cpT);
      btn._cpT = setTimeout(function () { btn.textContent = "复制全部"; }, 1600);
      say("复制好了：<b>" + n + "</b> 个词，一行一个。<br><span style='color:#a89684'>有音标和中文就跟着一起走，粘到哪儿都能用。</span>");
    }, function () {
      say("没能自动复制。<br><span style='color:#a89684'>换个浏览器再点一次，或者手动选中词条复制。</span>");
    });
  };

  /* E方案 20261215：补给站顶部「长按任意词」提示的演示 */
  function bindVaultHint() {
    var d = $("vHintDemo");
    if (!d) return;
    var go = function (ev) {
      if (ev) ev.stopPropagation();
      d.classList.remove("press");
      void d.offsetWidth;
      d.classList.add("press");
      sfx("tick");
      say("按住不放 <b>0.6 秒</b>就是长按 —— 刚给你演示的就是这一下。"
        + "<br><span style='color:#a89684'>在造句页长按词块：收进词库；在补给站长按词卡：这个词直接勾上，接着点别的词就能一起删、一起喂给小松鼠。</span>");
      setTimeout(function () { d.classList.remove("press"); }, 700);
    };
    d.onclick = go;
    d.onkeydown = function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") { e.preventDefault(); go(e); }
    };
  }
  try { bindVaultHint(); } catch (e) {}

  /* 长按 0.6 秒收词：收进词库，不重复；短按维持原样（点词块拼句、点词听音） */
  function collectWord(w, ctxCn, asForm, noRepaint) {
    var raw = String(w == null ? "" : w).trim();
    if (!raw) return false;
    var key = raw.toLowerCase();
    if (!/^[a-z][a-z'\-]*$/.test(key)) { say("「" + raw + "」不是英文单词，收不了。"); return false; }
    var fm = formsOf(key) || [], base = key, vars = [], formBase = key;
    fm.forEach(function (r) {
      if (!r || !r[1]) return;
      if (r[0] === "原形") { formBase = String(r[1]).toLowerCase(); if (!asForm) base = formBase; }
      else if (r[2] !== "note") vars.push(r[1]);
    });
    if (asForm) {
      /* 变形单独成条：只查它自己有没有收过 */
      if (st.fed[key]) {
        sfx("tick");
        say("「<b>" + key + "</b>」已经在词库里了。");
        return false;
      }
    } else if (st.fed[base] || st.fed[key]) {
      sfx("tick");
      say("「<b>" + key + "</b>」词库里已经有了，不重复收。");
      return false;
    }
    if (asForm) base = key;
    st.fed[base] = 1;
    st.fedList.push(base);
    if (!st.fedN[base]) st.fedN[base] = 1;
    if (!WORD_SET[base] && !CORE_SET[base] && !BOOK_SET[base]) st.ext[base] = 1;
    var line = String(ctxCn == null ? "" : ctxCn).trim();
    if (line) { if (!st.wctx) st.wctx = {}; st.wctx[base] = line; }
    vNewMark = base;
    persist();
    paintVault(); paintFeedStat(); paintStation();
    sfx("pop");
    if (asForm) {
      say("把「<b>" + base + "</b>」单独收进词库了"
        + (formBase && formBase !== base ? "（<b>" + formBase + "</b> 的变形）" : "")
        + "。<br><span style='color:#a89684'>它会像别的词一样进补给站，能选题、能看变形；右上角数字跟着涨了一个。</span>");
    } else {
      var t = "已收进词库：<b>" + base + "</b>";
      if (vars.length) t += "（原形 " + base + "，变形 " + vars.slice(0, 4).join("/") + "）";
      else t += "（没有形态变化）";
      if (base !== key) t += "<br><span style='color:#a89684'>你按的是变形「" + key + "」，按原形收的。</span>";
      say(t + "<br><span style='color:#a89684'>右上角词库数字跟着涨了一个。这一类的卡上收完就不再摆它 —— 想再找它点顶部「🌰 词库」。</span>");
    }
    setTimeout(function () { vNewMark = ""; }, 3000);
    return true;
  }

  var LP_MS = 600, lpTimer = 0, lpEl = null, lpFire = false;
  function lpFind(t) {
    var x = t;
    while (x && x !== document.body) {
      if (x.dataset && x.dataset.w) return x;
      x = x.parentNode;
    }
    return null;
  }
  document.addEventListener("pointerdown", function (e) {
    var el = lpFind(e.target);
    if (!el) return;
    clearTimeout(lpTimer);
    if (lpEl) lpEl.classList.remove("lpOn");
    lpEl = el; lpFire = false;
    el.classList.add("lpOn");
    var w = el.dataset.w;
    var ctxCn = (tab === "train" && $("cn")) ? ($("cn").textContent || "") : "";
    lpTimer = setTimeout(function () {
      lpFire = true;
      var curEl = lpEl;
      if (curEl) curEl.classList.remove("lpOn");
      lpEl = null;
      try { if (navigator.vibrate) navigator.vibrate(15); } catch (err) {}
      /* E方案 20261215：补给站里长按 = 批量处理（直接把这个词勾上，接着点别的词一起办） */
      if (tab === "station" && curEl && curEl.classList && curEl.classList.contains("chip")) {
        curEl.click();
        var selN = selList("station").length;
        say("批量处理：已选 <b>" + selN + "</b> 个词。"
          + "<br><span style='color:#a89684'>接着点别的词继续加选，然后点下面的「喂 N 个」或上面的「🗑 删除」一起办。</span>");
        return;
      }
      collectWord(w, ctxCn);
    }, LP_MS);
  }, true);
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
    document.addEventListener(ev, function () {
      var fired = lpFire;
      clearTimeout(lpTimer); lpTimer = 0;
      if (lpEl) lpEl.classList.remove("lpOn");
      lpEl = null; lpFire = false;
      if (!fired) return;
      /* 长按已经收过词了，松手那一下不能再触发点击（拼句/发音） */
      var stop = function (e2) { e2.stopPropagation(); e2.preventDefault(); document.removeEventListener("click", stop, true); };
      document.addEventListener("click", stop, true);
      setTimeout(function () { document.removeEventListener("click", stop, true); }, 400);
    }, true);
  });

  /* ===== v45 P1e：E 动机 · 只让特殊位置的词能批量挪走 =====
     特殊位置只有三种，都是「已经出了力」的词：
       ① 饿着：喂进来一次都没用过
       ② 快蔫：>= 5 天没碰过
       ③ 抢救任务里还没做的
     其余词不给勾，只能留在词仓里练 —— 不搞全库一键清。 */
  var vPick = {};
  var vShown = [];   /* 20261218：词仓当前画面上的词，批量勾选就勾这些 */
  function vSpecial() {
    var out = {}, r = hungerScan(), i, k;
    for (i = 0; i < r.eat.length; i++) out[String(r.eat[i].w).toLowerCase()] = "饿着";
    for (i = 0; i < r.dry.length; i++) {
      k = String(r.dry[i].w).toLowerCase();
      out[k] = out[k] ? out[k] + "·快蔫" : "快蔫";
    }
    var q = st.quest;
    if (q && q.ws) {
      for (i = 0; i < q.ws.length; i++) {
        k = String(q.ws[i]).toLowerCase();
        if (!(q.done || {})[k]) out[k] = out[k] ? out[k] + "·抢救" : "抢救";
      }
    }
    return out;
  }
  /* 20261218：普通词也允许勾选、允许送进复习 —— 不再只限特殊位置上的词 */
  function vPickedList() {
    var out = [];
    Object.keys(vPick).forEach(function (k) {
      if (st.fed[k]) out.push(k);
    });
    return out;
  }
  function paintFoot() {
    var box = $("vaultFoot"); if (!box) return;
    if (!(st.fedList || []).length) { box.innerHTML = ""; return; }
    var pick = vPickedList();
    var h = "<span class='vSug'>" + (pick.length
      ? ("已选中 <b>" + pick.length + "</b> 个，接着点「导入复习页面」。")
      : "勾上要练的词（普通词也能勾），或者点「投喂给小松鼠」一次全勾。") + "</span>";
    h += "<button class='btn ghost tiny' id='btnVaultPickAll'>投喂给小松鼠</button>";
    h += "<button class='btn tiny' id='btnVaultStudy'" + (pick.length ? "" : " disabled") + ">导入复习页面</button>";
    h += "<button class='btn ghost tiny' id='btnVaultMaster'" + (pick.length ? "" : " disabled") + ">我会了·移出</button>";
    if (st.lastBatch && st.lastBatch.length) h += "<button class='btn ghost tiny' id='btnVaultUndo'>撤回刚才那 " + st.lastBatch.length + " 个</button>";
    box.innerHTML = h;
    var pa = $("btnVaultPickAll");
    if (pa) pa.onclick = function () {
      /* 20261219 P3：这个键不再原地悄悄喂 —— 把勾好（没勾就是这一页）的词带到投喂页，
         框里预填好、顶上写明带了几个，老板看一眼再按「一键投喂」才算真进去。 */
      var pick = vPickedList();
      var list = pick.length ? pick
        : ((vShown && vShown.length) ? vShown.map(function (x) { return String(x); }) : (st.fedList || []).slice());
      var words = [], seen = {};
      list.forEach(function (x) {
        var k = String(x).toLowerCase();
        if (!k || seen[k] || !st.fed[k]) return;
        seen[k] = 1; words.push(k);
      });
      if (!words.length) { say("这一页没有能带过去的词。"); return; }
      sfx("pop");
      /* 20261219 P3：浮层不关就切页，页面上半截被词库盖着，看着像「点了没反应」——
         所以先关浮层，再把视线落到框上 */
      var vp0 = $("vaultPop"); if (vp0) vp0.classList.remove("on");
      var ta = $("taInput");
      if (ta) {
        var had = ta.value.trim();
        ta.value = (had ? had + "\n" : "") + words.join(", ");
      }
      /* 这几个词本来就在库，记下来：paintPaste 才会把「一键投喂」点亮，喂下去给它们加重嚼次数 */
      carrySet = {};
      words.forEach(function (x) { carrySet[x] = 1; });
      vPick = {};
      switchTab("feed");
      paintVault();
      var tip = $("carryTip");
      if (tip) {
        tip.style.display = "";
        tip.innerHTML = "从词库带来 <b>" + words.length + "</b> 个词，已经填进下面的框里。"
          + "它们本来就在库里，这次喂进去不会重复入库，是给它们加重嚼次数（练的时候更容易抽到）。"
          + "看一眼，点「一键投喂」就喂进去。";
      }
      if (typeof paintPaste === "function") paintPaste();
      if (ta) { try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {} }
      say("带过来 <b>" + words.length + "</b> 个词，看看框里对不对。", "ok", true);
      /* 20261219 P3：switchTab 会把页面滚回顶部，这里再把黄条拽到眼睛跟前 */
      setTimeout(function () {
        var t2 = $("carryTip") || $("taInput");
        if (!t2 || !t2.scrollIntoView) return;
        try { t2.scrollIntoView({ block: "center", behavior: "smooth" }); }
        catch (e) { try { t2.scrollIntoView(); } catch (e2) {} }
      }, 80);
    };
    var bs = $("btnVaultStudy");
    if (bs) bs.onclick = vaultStudy;
    var bm = $("btnVaultMaster");
    if (bm) bm.onclick = vaultMaster;
    var bu = $("btnVaultUndo");
    if (bu) bu.onclick = vaultUndo;
  }
  /* 20261218：勾好的词真正送进复习——不删词、不清仓，直接切到复习页第一关 */
  function vaultStudy() {
    var pick = vPickedList();
    if (!pick.length) return;
    var n = pick.length;
    /* 20261219 P2：把这批词记成「本次导入队列」，复习第一关、第二关都先出它们 */
    st.impQ = pick.map(function (x) { return String(x).toLowerCase(); });
    try { localStorage.setItem("sq_impq", JSON.stringify(st.impQ)); } catch (e) {}
    vPick = {};
    var vp = $("vaultPop"); if (vp) vp.classList.remove("on");
    paintVault();
    switchTab("glory");
    try { window.GLORY.openWord(); } catch (e) {}
    if (typeof setRVGuan === "function") setRVGuan(1);
    say("已把 <b>" + n + "</b> 个词送进复习，这几个词排在复习最前头，第一个就考它。", "ok", true);
  }
  function vaultMaster() {
    var pick = vPickedList();
    if (!pick.length) return;
    var back = [];
    pick.forEach(function (k) {
      var w = (st.fedList || []).filter(function (x) { return String(x).toLowerCase() === k; })[0] || k;
      back.push(w);
      st.fedList = (st.fedList || []).filter(function (x) { return String(x).toLowerCase() !== k; });
      delete st.fed[k];
      if (st.ext) delete st.ext[k];
      if (st.wctx) delete st.wctx[k];
      st.mastered[k] = 1;
    });
    st.lastBatch = back;
    vPick = {};
    /* 出了力就回点东西：每个词回 2 颗松果，一次最多 20 颗。只换训练，不换装饰 */
    var gain = Math.min(20, back.length * 2);
    st.energy = (st.energy || 0) + gain;
    var up = "";
    if (diffIdx() === 0 && window.__setDiffLevel) {
      window.__setDiffLevel(1);
      up = "难度顺手抬到了「常练」——标了会的词不再拿去做入门题。";
    }
    persist();
    paintVault(); paintFeedStat(); paintStation();
    if (typeof paintQuest === "function") paintQuest();
    say("挪走 <b>" + back.length + "</b> 个，换回 <b>" + gain + "</b> 颗松果。<br>" +
      "还要练的只剩 <b>" + (st.fedList || []).length + "</b> 个。" +
      (up ? "<br>" + up : "") +
      "<br><span style='color:#a89684'>点错了下面有「撤回」。</span>", "ok", true);
  }
  function vaultUndo() {
    var back = st.lastBatch || [];
    if (!back.length) return;
    back.forEach(function (w) {
      var k = String(w).toLowerCase();
      delete st.mastered[k];
      if (!st.fed[k]) {
        st.fed[k] = 1;
        (st.fedList || (st.fedList = [])).push(w);
        if (!st.fedN[k]) st.fedN[k] = 1;
      }
    });
    st.lastBatch = null;
    persist();
    paintVault(); paintFeedStat(); paintStation();
    if (typeof paintQuest === "function") paintQuest();
    say("撤回来了：<b>" + back.length + "</b> 个词回到词仓。", "ok", true);
  }

  function paintVault() {
    var body = $("vaultBody"); if (!body) return;
    var all = (st.fedList || []).length;
    if ($("vaultCnt")) $("vaultCnt").textContent = all;
    var clr = $("btnVaultClear");
    /* v45 P1e：不再给「整仓一键清空」，批量动作只走底部那条，而且只限特殊位置词 */
    if (clr) { clr.style.display = "none"; }
    var rows = vaultRows();
    body.innerHTML = "";
    if (!all) {
      body.innerHTML = "<div class='vEmpty'>词仓还空着。上面粘几个词，我吃完就一件一件摆到这儿。</div>";
      paintFoot(); return;
    }
    if (!rows.length) {
      body.innerHTML = "<div class='vEmpty'>词仓里没有跟「" + vEsc(vq) + "」对得上的。</div>";
      paintFoot(); return;
    }
    var spMap = vSpecial();
    vShown = rows.map(function (x) { return String(x).toLowerCase(); });
    rows.forEach(function (w) {
      var wkey = String(w).toLowerCase();
      var spTag = spMap[wkey] || "";
      var cn = shortCn(wcnOf(w));
      var ipa = ipaOf(w), hit = hitOf(w);
      var d = document.createElement("div");
      d.className = "vw" + ((cn ? "" : " ext")) + ((w === vNewMark) ? " vwNew" : "");
      var a = document.createElement("span"); a.className = "vwW"; a.textContent = w; d.appendChild(a);
      /* 20261218 词仓也统一：★ 点亮=在词库（点一下移出），并摆「常见变形」，跟另外四个标签一致 */
      var sv = document.createElement("i");
      sv.className = "tstar on"; sv.textContent = "★";
      sv.title = "「" + w + "」已在词库，点一下移出";
      sv.onclick = function (ev) { ev.stopPropagation(); starWord(w, d, this); };
      d.insertBefore(sv, a);
      var vfm = (formsOf(w) || []).filter(function (r) { return r && r[1] && r[2] !== "note"; });
      if (vfm.length) {
        var vmb = document.createElement("i");
        vmb.className = "vaultBtn"; vmb.textContent = "常见变形";
        vmb.title = "看 " + w + " 的 " + vfm.length + " 个变形，每个都能单独进词库";
        vmb.onclick = function (ev) { ev.stopPropagation(); showMorph(w, this); };
        d.appendChild(vmb);
      }
      if (ipa) { var ip = document.createElement("i"); ip.className = "vwIpa"; ip.textContent = "/" + ipa + "/"; d.appendChild(ip); }
      if (cn) {
        var em = document.createElement("em"); em.className = "vwCn"; em.textContent = cn; d.appendChild(em);
      } else {
        /* 词典里查不到就直说「待补」，点一下自己填，只存本机 */
        var tp = document.createElement("em");
        tp.className = "vwCn vwTodo"; tp.textContent = "待补";
        tp.title = "词典里没有它的中文，点一下自己填";
        tp.onclick = function (ev) {
          ev.stopPropagation();
          var v = window.prompt("给「" + w + "」填中文（只写主要意思）：", "");
          if (v && v.trim()) { wcnSet(w, v.trim()); sfx("pop"); paintVault(); }
        };
        d.appendChild(tp);
      }
      if (hit) { var h = document.createElement("i"); h.className = "vwHit"; h.textContent = "✓" + hit; d.appendChild(h); }
      /* P1c：长按收进来的词，记了当时那句中文的，点这个「句」能回看 */
      var cx = (st.wctx && st.wctx[w]) || "";
      if (cx) {
        var cxb = document.createElement("i");
        cxb.className = "vwHit"; cxb.textContent = "句"; cxb.style.cursor = "pointer";
        cxb.title = "当时那句的中文：" + cx;
        cxb.onclick = function (ev) { ev.stopPropagation(); say("<span style='color:#a89684'>收「" + w + "」时那句：</span><br>" + cx); };
        d.appendChild(cxb);
      }
      /* 20261218：每个词都能勾 —— 普通词也要能跟别的词一起送进复习页面 */
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.className = "vwPick";
      cb.checked = !!vPick[wkey];
      cb.title = spTag ? ("在特殊位置上（" + spTag + "），勾起来一起送走") : "勾起来，跟别的词一起送进复习页面";
      cb.onclick = function (ev) {
        ev.stopPropagation();
        if (this.checked) vPick[wkey] = 1; else delete vPick[wkey];
        d.classList.toggle("sp", !!this.checked);
        paintFoot();
      };
      d.insertBefore(cb, d.firstChild);
      if (vPick[wkey]) d.classList.add("sp");
      d.onclick = function () { enSay(w); };
      body.appendChild(d);
    });
    paintFoot();
  }
  if ($("vaultSearch")) $("vaultSearch").oninput = function () { vq = this.value; paintVault(); };
  if ($("btnVaultClear")) $("btnVaultClear").onclick = function () {
    var clr = this;
    if (!st.fedList.length) return;
    if (!vArm) {
      vArm = 1;
      clr.textContent = "再点一次清空";
      say("词仓里 <b>" + st.fedList.length + "</b> 个词会一起清掉。<br><span style='color:#a89684'>词果和用对记录不动。确定就再点一下。</span>");
      clearTimeout(vArmT);
      vArmT = setTimeout(function () { vArm = 0; clr.textContent = "清空"; }, 4000);
      return;
    }
    clearTimeout(vArmT); vArm = 0; clr.textContent = "清空";
    st.fedList = []; st.fed = {}; st.ext = {}; st.fedN = {};
    /* v27 阶段6-2：词仓都清空了，委托也跟着作废 */
    st.quest = null; st.questCool = [];
    persist(); paintQuest();
    paintVault(); paintFeedStat(); paintStation(); paintMix(); paintPaste();
    say("词仓清空了。<br><span style='color:#a89684'>想重新囤，上面粘词就行。</span>");
  };

  function paintFeedStat() {
    var learned = CORE.filter(function (w) { return st.fed[w]; }).length;
    $("coreProg").textContent = "小松果袋 " + learned + " / " + CORE.length;
    paintLayerBars();
  }

  /* =======================================================
     补给站 —— 三层（小松果 / 中松果 / 大松果）
  ======================================================= */
  var sta = { layer: null, q: "", book: "all", cg: null };   /* 20261217 首屏只给仓库入口，点一层才看词；cg：小松果袋当前分类，null=分类首页 */
  /* v36 图二：删掉的词（sq_del 隐藏表）不到任何列表里露面 */
  function isDel(w) { return !!(st.del && st.del[String(w == null ? "" : (w.w || w)).toLowerCase()]); }
  function alive(rows) { return (rows || []).filter(function (x) { return !isDel(x); }); }
  /* v36：语料里不在三套词单的单词（fed 时进了 st.ext），也照样进大松果仓，能搜、能选、能看变形 */
  function extRows() {
    var out = [];
    Object.keys(st.ext || {}).forEach(function (k) {
      if (!k) return;
      if (WORD_SET[k] || CORE_SET[k] || BOOK_SET[k]) return;   /* 本来就在词单里的不算“自备” */
      if (isDel(k)) return;
      var pv = CORE_POS[k] || "";
      if (!pv) { try { pv = guessPos(k); } catch (e) { pv = ""; } }
      out.push({ w: k, p: pv || "其他", cn: "", ext: 1 });
    });
    return out;
  }
  function layerRows(l) {
    if (l === "core") return CORE.map(function (w) { return { w: w, p: CORE_POS[w] || "", cn: (WORD_SET[w] || {}).cn || CORE_CN[w] || "" }; }).filter(function (x) { return !isDel(x.w); });
    if (l === "mid") return alive(MID);
    if (l === "mid2") return alive(BOOK);
    if (String(l).indexOf("tb:") === 0) return [];   /* 20261216 教材五册：走独立分支 */
    return alive(FEED).concat(extRows());
  }
  function layerWords(l) { return layerRows(l).map(function (x) { return x.w; }); }

  function paintLayerBars() {
    function fedN(arr) { return arr.filter(function (x) { return st.fed[x.w]; }).length; }
    /* v36 图二：概览数字也按“删掉的不算”来算，删完计数立刻跟着掉 */
    var rowsC = layerRows("core"), rowsM = layerRows("mid"), rowsA = layerRows("all");
    var rowsB = BOOK_STEM.filter(function (x) { return !isDel(x.w); });
    var cm = fedN(rowsC), mm = fedN(rowsM), bm = fedN(rowsB);
    /* v15：词库基数变大后，投喂几个词算出来的百分比不足 1px，进度条等于看不见 —— 有量就给 2px 保底 */
    function setBar(id, n, total) {
      var el = $(id); if (!el) return;
      el.style.width = (total ? n / total * 100 : 0) + "%";
      el.style.minWidth = n > 0 ? "2px" : "0";
    }
    function setNum(id, n) { var el = $(id); if (el) el.textContent = n; }
    setBar("barCore", cm, rowsC.length);
    setBar("barMid", mm, rowsM.length);
    setBar("barBook", bm, rowsB.length);
    setBar("barAll", fedN(rowsA), rowsA.length);
    setNum("numCore", rowsC.length); setNum("numMid", rowsM.length);
    setNum("numBook", rowsB.length); setNum("numAll", rowsA.length);
    /* 20261216 五册教材卡：每册自己的数字和投喂进度 */
    if (window.TB5 && TB5.order && TB5.books) {
      TB5.order.forEach(function (bk) {
        var rowsT = (TB5.books[bk] || []).filter(function (x) { return !isDel(x.w); });
        setBar("barTB" + bk, fedN(rowsT), rowsT.length);
        setNum("numTB" + bk, rowsT.length);
      });
    }
  }

  /* A线：仁爱特供层的独立换批指针 */
  var goffB = {};

  /* 大松果仓：按词性分组，每组 5 个，独立换批 */
  var goff = {};
  PS.forEach(function (p) { goff[p] = 0; });

  function groupBlock(title, sub, words, onShuffle, btnTxt, tbMode) {
    var head = document.createElement("div");
    head.className = "grpTitle";
    head.innerHTML = title + " <i>" + sub + "</i>";
    if (onShuffle) {
      var b = document.createElement("button");
      b.className = "more"; b.textContent = btnTxt || "换一批 ↻";
      b.onclick = onShuffle;
      head.appendChild(b);
    }
    var grid = document.createElement("div"); grid.className = "grid";
    words.forEach(function (w) { grid.appendChild(makeChip(w, "station", tbMode ? (TB_SET[String(w).toLowerCase()] || null) : null, !!tbMode)); });
    var frag = document.createDocumentFragment();
    frag.appendChild(head); frag.appendChild(grid);
    return frag;
  }

  /* v13 小松果袋：每组手上的这一捧，投喂后只减不补；要新的得自己说一声 */
  var cshow = {};
  var catDoneMemo = {};
  var REFILL_LINE = [
    "又要一捧？行，我翻了一下，这几个还没嚼过。",
    "你点我就给，从不推辞。喏，都是没动过的。",
    "这组我翻到底了——剩下的都摆在你眼前。",
    "再给你挑几个。别嫌少，我一共就这些。"
  ];
  var CAT_DONE_LINE = [
    "【{g}】<b>{n}</b> 个，全进我肚子了。<br>这一整类，我从此不怕。",
    "【{g}】吃完了。<b>{n}</b> 个一个不剩——你什么时候点的，我都记得。",
    "【{g}】我全收下了。<b>{n}</b> 个，这一类现在归我管。"
  ];
  function doneBlock(title, sub, txt) {
    var head = document.createElement("div");
    head.className = "grpTitle"; head.innerHTML = title + " <i>" + sub + "</i>";
    var d = document.createElement("div"); d.className = "catDone"; d.innerHTML = txt;
    var frag = document.createDocumentFragment();
    frag.appendChild(head); frag.appendChild(d);
    return frag;
  }
  function refillCore(g) {
    var left = g.ws.filter(function (w) { return !st.fed[w]; });
    if (!left.length) return;
    var cur = cshow[g.name] || [];
    var avail = left.filter(function (w) { return cur.indexOf(w) < 0; });
    if (!avail.length) avail = left;
    cshow[g.name] = avail.slice(0, 5);
    paintStation();
    sfx("pop");
    elBody.setAttribute("class", "happy"); resetMood(1500);
    var rl = pickOne(REFILL_LINE); say(rl, "happy", true, "praise", rl);
  }
  function catClearCheck() {
    CORE_G.forEach(function (g) {
      var all = g.ws.length;
      if (!all) return;
      var fedn = g.ws.filter(function (w) { return st.fed[w]; }).length;
      if (fedn === all && !catDoneMemo[g.name]) {
        catDoneMemo[g.name] = 1;
        sfx("great"); starRain(18); actPlay("spin", 900);
        say(pickOne(CAT_DONE_LINE).replace(/\{g\}/g, g.name).replace(/\{n\}/g, all), "happy", true, "great", "全进我肚子了。这一整类，我从此不怕。");
      }
    });
  }

  /* =======================================================
     v44 P1d：补给站两头堵（B 饥饿消耗 + E 保质期抢救）
     一头：喂进来还没动过的词，排最久的那颗先摆出来
     一头：用过的词放太久会蔫，把最快蔫的那颗摆出来
     一次只摆一颗，点它就是拿它去做一句 —— 做完就算喂过 / 重新保鲜
     不点也不扣分、不挡路，全当没看见
  ======================================================= */
  var DRY_DAYS = 5;
  function aliveFed() {
    return (st.fedList || []).filter(function (w) {
      return w && !st.del[String(w).toLowerCase()];
    });
  }
  function hungerScan() {
    var list = aliveFed(), eat = [], dry = [], today = dayNum(), i, k, d;
    for (i = 0; i < list.length; i++) {
      k = String(list[i]).toLowerCase();
      d = (st.use && st.use[k]) || 0;
      if (!d) eat.push({ w: list[i], age: 1e9, at: i });
      else if (today - d >= DRY_DAYS) dry.push({ w: list[i], age: today - d, at: i });
    }
    eat.sort(function (a, b) { return a.at - b.at; });          /* 最先喂进来的最饿 */
    dry.sort(function (a, b) { return b.age - a.age; });        /* 最久没碰的最先蔫 */
    return { eat: eat, dry: dry };
  }
  function paintHunger() {
    var bar = $("hgBar"); if (!bar) return;
    var r = hungerScan(), e = r.eat[0], d = r.dry[0];
    var h = "";
    h += "<button class='hgCell eat' title='" +
      (r.eat.length ? "还有 " + r.eat.length + " 个词喂进来还没用过，点这颗拿它去造一句"
        : (aliveFed().length ? "每个喂进来的词都用过了" : "词库还空着，去投喂页喂几个词进来")) +
      "'" + (e ? " data-w='" + e.w + "'" : " disabled") + ">" +
      "<span class='hgIco'>🥜</span><span class='hgTxt'>" +
      "<span class='hgK'>饿着 · 还没有动过</span>" +
      "<span class='hgW'>" + (e ? e.w : (aliveFed().length ? "都动过了" : "还没有词")) + "</span></span>" +
      "<span class='hgN'>" + r.eat.length + "</span></button>";
    h += "<button class='hgCell dry' title='" +
      (r.dry.length ? "还有 " + r.dry.length + " 个词放了超过 " + DRY_DAYS + " 天，点这颗重新保鲜" : "都还在新鲜期") +
      "'" + (d ? " data-w='" + d.w + "'" : " disabled") + ">" +
      "<span class='hgIco'>🍂</span><span class='hgTxt'>" +
      "<span class='hgK'>" + (d ? "快蔫 · " + d.age + " 天没碰"
        : (aliveFed().length ? "快蔫 · 都在新鲜期" : "快蔫 · 还没有词")) + "</span>" +
      "<span class='hgW'>" + (d ? d.w : (aliveFed().length ? "一颗都没有" : "先去喂几个")) + "</span></span>" +
      "<span class='hgN'>" + r.dry.length + "</span></button>";
    bar.innerHTML = h;
    Array.prototype.forEach.call(bar.querySelectorAll(".hgCell[data-w]"), function (b) {
      b.onclick = function () {
        var w = b.getAttribute("data-w");
        if (!w) return;
        sfx("pop");
        feedWordToSentence(w, b.className.indexOf("dry") >= 0);
      };
    });
  }
  function feedWordToSentence(w, isDry) {
    if (!tv.lv) tv.lv = 1;
    if (!tv.kp) tv.kp = "L1-1";
    var q = null;
    try { q = ownTplOne(w, (tv.i || 0) % 2); } catch (err) { q = null; }
    if (!q) { say("这句没造出来，换一颗试试。"); return; }
    var keep = (tv.list && tv.list.length) ? tv.list.slice() : [];
    tv.list = [q].concat(keep);
    tv.i = 0;
    switchTab("train");
    loadQ();
    say(isDry
      ? "这颗快蔫了：<b>" + w + "</b>。用一次，接着又能放几天。"
      : "这颗还饿着：<b>" + w + "</b>。拿它造一句，就算喂进去了。", "ok", true);
  }
  function paintAging() {
    var box = $("stWrap"); if (!box) return;
    var r = hungerScan(), sag = {}, dry = {}, i;
    for (i = 0; i < r.eat.length; i++) sag[String(r.eat[i].w).toLowerCase()] = 1;
    for (i = 0; i < r.dry.length; i++) dry[String(r.dry[i].w).toLowerCase()] = 1;
    Array.prototype.forEach.call(box.querySelectorAll(".chip[data-w]"), function (c) {
      var k = String(c.getAttribute("data-w")).toLowerCase();
      c.classList.toggle("sag", !!sag[k]);
      c.classList.toggle("dry", !!dry[k]);
    });
  }

  function paintStation() { _paintStationCore(); try { paintGkOptSix(); } catch (e) {} paintHunger(); paintAging(); if (coreSheetOn) _paintCoreSheet(); }
  function _paintStationCore() {
    var box = $("stWrap");
    box.innerHTML = "";
    var q = sta.q.trim().toLowerCase();

    /* 20261217：还没点进任何一层时，这里先不铺词，避免所有仓的词挤在一屏 */
    if (!sta.layer) {
      box.innerHTML = "<div class='empty'>上面点一个仓进去看词。<br>"
        + "小松果袋进去还要再点一类，才见到那一类的词。</div>";
      paintLayerBars();
      return;
    }

    /* 20261217 小松果袋：内容全部搬进气泡浮层，页面下方不再铺任何卡 */
    if (sta.layer === "core") {
      box.innerHTML = "<div class='empty'>小松果袋从上面弹出来看。<br>没弹出来就再点一次「🌰 小松果袋」。</div>";
      paintLayerBars();
      return;
    }

    /* 20261222 高考六类：内容同样从气泡里看 */
    if (sta.layer === "zk6") {
      box.innerHTML = "<div class='empty'>八类词从上面弹出来看。<br>没弹出来就再点一次上面那张分类卡。</div>";
      paintLayerBars();
      return;
    }

    /* 20261217 五册教材课后词表：内容搬进气泡，先单元再按课本词表顺序看词 */
    if (String(sta.layer).indexOf("tb:") === 0) {
      box.innerHTML = "<div class='empty'>" + String(sta.layer).slice(3) + " 的词表从上面弹出来看。<br>没弹出来就再点一次这张卡。</div>";
      paintLayerBars();
      return;
    }

    /* 20261217 仁爱特供：内容搬进气泡 */
    if (sta.layer === "mid2") {
      box.innerHTML = "<div class='empty'>仁爱特供从上面弹出来看。<br>没弹出来就再点一次「📘 仁爱特供」。</div>";
      paintLayerBars();
      return;
    }

    /* 20261217 中松果仓 / 大松果仓：内容搬进气泡，按考试作用六类看 */
    /* 20261227 六类真题选项词：内容同样从气泡里看 */
    if (sta.layer === "gkopt") {
      box.innerHTML = "<div class='empty'>真题选项词的词从上面弹出来看。<br>没弹出来就再点一次上面那张分类卡。</div>";
      paintLayerBars();
      return;
    }
    var layerName = sta.layer === "mid" ? "中松果仓" : "大松果仓";
    box.innerHTML = "<div class='empty'>" + layerName + "从上面弹出来看。<br>没弹出来就再点一次这张卡。</div>";
    paintLayerBars();
  }

  /* ===== 20261217 补给站二级气泡：小松果 / 中松果 / 大松果 / 仁爱特供 / 五册教材，全从上面弹 ===== */
  var coreSheetOn = false;
  var sheetLayer = null;   /* 这次气泡对应哪一仓：core / mid / all / mid2 / tb:7A */

  function openSheet(layer) {
    sheetLayer = layer || "core";
    coreSheetOn = true;
    sta.cg = null;
    sta.sg = null;
    var m = $("coreMask");
    if (m) m.classList.add("on");
    _paintCoreSheet();
    paintCoreFoot();
  }

  function openCoreSheet() { openSheet("core"); }

  function closeCoreSheet() {
    coreSheetOn = false;
    sheetLayer = null;
    var m = $("coreMask");
    if (m) m.classList.remove("on");
    var box = $("coreFoot"); if (box) { box.className = "coreFoot"; box.innerHTML = ""; }
  }

  /* 按当前是哪个仓，交给对应的画法 */
  function _paintCoreSheet() {
    var L = sheetLayer || "core";
    if (L === "zk6") return _paintZK6Sheet();
    if (L === "gkopt") return _paintGkOptSheet();
    if (L === "mid" || L === "all") return _paintExamSheet(L);
    if (L === "mid2") return _paintBookSheet();
    if (String(L).indexOf("tb:") === 0) return _paintTBSheet(String(L).slice(3));
    return _paintCoreOnly();
  }

  function _paintCoreOnly() {
    var box = $("coreBody");
    if (!box) return;
    box.innerHTML = "";
    var q = (sta.q || "").trim().toLowerCase();
    var ttl = $("coreTitle"), tp = $("coreTip");
    if (ttl) ttl.textContent = sta.cg ? ("🌰 小松果袋 · " + sta.cg) : "🌰 小松果袋";
    if (tp) tp.innerHTML = sta.cg
      ? "每类先给五个，看完点「再给我几个 ↻」；词卡左上角 ☆ 收进词库。"
      : ("共 " + CORE_G.length + " 类。点一类进去看词，每类先给五个。");
    {
      /* 20261217 小松果袋改二级：这一层只列 10 个分类卡，点一类进去才是那一组的词 */
      if (q) {
        sta.cg = null;
        var hit = CORE.filter(function (w) {
          if (isDel(w)) return false;   /* v36：删掉的不出现在搜索结果里 */
          var info = WORD_SET[w] || {};
          return w.toLowerCase().indexOf(q) >= 0 || (info.cn || CORE_CN[w] || "").toLowerCase().indexOf(q) >= 0;
        });
        if (!hit.length) { box.innerHTML = "<div class='empty'>小松果袋里没这个词。<br>去仁爱特供里按册找找看？</div>"; return; }
        box.appendChild(groupBlock("搜索到", hit.length + " 个", hit.slice(0, 20)));
        return;
      }

      /* 二级：某一类里面，摆法与原来完全一致（先给 5 个 + 再给我几个） */
      if (sta.cg) {
        var gIn = null;
        CORE_G.forEach(function (g) { if (g.name === sta.cg) gIn = g; });
        if (gIn) {
          var keepIn = gIn.ws.filter(function (w) { return !isDel(w); });
          var leftIn = keepIn.filter(function (w) { return !st.fed[w]; });
          var cntIn = (keepIn.length - leftIn.length) + "/" + keepIn.length;
          var backRow = document.createElement("div");
          backRow.className = "grpTitle";
          backRow.innerHTML = gIn.name + " <i>" + cntIn + "</i>";
          var backBtn = document.createElement("button");
          backBtn.className = "more"; backBtn.textContent = "‹ 小松果袋";
          backBtn.onclick = function () { sta.cg = null; paintStation(); window.scrollTo(0, 0); };
          backRow.appendChild(backBtn);
          box.appendChild(backRow);
          if (!leftIn.length) {
            box.appendChild(doneBlock(gIn.name, cntIn, "这一类的 " + keepIn.length + " 个词，全在我这儿了。"));
          } else {
            var curIn = cshow[gIn.name];
            if (!curIn) curIn = leftIn.slice(0, 5);
            else curIn = curIn.filter(function (w) { return !st.fed[w] && !isDel(w); });
            if (!curIn.length) curIn = leftIn.slice(0, 5);
            cshow[gIn.name] = curIn;
            box.appendChild(groupBlock(gIn.name, cntIn, curIn, function () { refillCore(gIn); }, "再给我几个 ↻"));
          }
          paintLayerBars();
          return;
        }
        sta.cg = null;
      }

      /* 分类首页：10 个分类卡，沿用补给站首页那张卡的样式 */
      var catWrap = document.createElement("div"); catWrap.className = "layers";
      CORE_G.forEach(function (g) {
        /* v36 图二：删掉的词不算这一组的，总数跟着掉 */
        var keepC = g.ws.filter(function (w) { return !isDel(w); });
        if (!keepC.length) return;
        var leftC = keepC.filter(function (w) { return !st.fed[w]; });
        var fedC = keepC.length - leftC.length;
        var pctC = keepC.length ? (fedC / keepC.length * 100) : 0;
        var card = document.createElement("button");
        card.className = "layerCard";
        card.innerHTML = '<span class="ln">' + g.name + ' <span class="num">' + keepC.length + '</span></span>'
          + '<span class="lc">已投喂 ' + fedC + ' / ' + keepC.length + '</span>'
          + '<span class="lbar"><i style="width:' + pctC + '%"></i></span>';
        card.onclick = function () { sta.cg = g.name; paintStation(); window.scrollTo(0, 0); };
        catWrap.appendChild(card);
      });
      if (!catWrap.children.length) box.innerHTML = "<div class='empty'>小松果袋空了。</div>";
      else box.appendChild(catWrap);
      paintLayerBars();
      return;
    }
  }

  /* ===== 20261217 中松果 / 大松果：按「考试作用」六类看词，一词只归一类 ===== */
  var exOff = {};   /* 每一类翻到第几批 */

  function _examCatOf(w) {
    return EXAM_CLS[String(w).toLowerCase()] || "高频实词";
  }

  function _paintExamSheet(L) {
    var box = $("coreBody");
    if (!box) return;
    box.innerHTML = "";
    var ttl = $("coreTitle"), tp = $("coreTip");
    var rows = alive(layerRows(L));
    var nameAll = (L === "mid") ? "🥜 中松果仓" : "🧺 大松果仓";
    var q = sta.q.trim().toLowerCase();
    var cat = sta.cg;

    if (ttl) ttl.textContent = cat ? (nameAll + " · " + cat) : nameAll;

    /* 搜索：在这一仓里跨六类找 */
    if (q) {
      sta.cg = null;
      if (tp) tp.innerHTML = "在 " + nameAll + " 里搜「" + sta.q + "」。";
      var hits = rows.filter(function (x) {
        return String(x.w).toLowerCase().indexOf(q) >= 0 || String(x.cn || "").toLowerCase().indexOf(q) >= 0;
      });
      if (!hits.length) { box.innerHTML = "<div class='empty'>" + nameAll + "里没找着。<br>换个拼法或中文试试。</div>"; return; }
      box.appendChild(groupBlock("搜索到", hits.length + " 个",
        hits.slice(0, 20).map(function (x) { return x.w; })));
      return;
    }

    /* 二级：某一类里面的词 */
    if (cat) {
      if (tp) tp.innerHTML = ((EXAM_SIX.note || {})[cat] || "") + "<br>看完点「再给我几个 ↻」，词卡左上角 ☆ 收进词库。";
      var all = rows.filter(function (x) { return _examCatOf(x.w) === cat; }).map(function (x) { return x.w; });
      var left = all.filter(function (w) { return !st.fed[w]; });
      var cnt = (all.length - left.length) + "/" + all.length;
      if (!all.length) { box.innerHTML = "<div class='empty'>这一类在这个仓里没有词。</div>"; return; }
      if (!left.length) {
        box.appendChild(doneBlock(cat, cnt, "这一类的 <b>" + all.length + "</b> 个词，全在我这儿了。"));
        return;
      }
      var key = L + "|" + cat;
      var off = (exOff[key] || 0) % left.length;
      var show = [];
      for (var i = 0; i < 5 && i < left.length; i++) show.push(left[(off + i) % left.length]);
      box.appendChild(groupBlock(cat, cnt, show, (function (k, o, n) {
        return function () { exOff[k] = (o + 5 >= n) ? 0 : o + 5; paintStation(); };
      })(key, off, left.length), "再给我几个 ↻"));
      var back = document.createElement("button");
      back.className = "more";
      back.style.marginTop = "10px";
      back.textContent = "‹ " + nameAll;
      back.onclick = function () { sta.cg = null; paintStation(); };
      box.appendChild(back);
      paintLayerBars();
      return;
    }

    /* 一级：六张类目卡，带词数和进度 */
    if (tp) tp.innerHTML = "共 " + EXAM_ORDER.length + " 类，按考试里实际怎么用分的。点一类进去看词，每类先给五个。";
    var wrap = document.createElement("div"); wrap.className = "layers";
    EXAM_ORDER.forEach(function (g) {
      var all = rows.filter(function (x) { return _examCatOf(x.w) === g; }).map(function (x) { return x.w; });
      if (!all.length) return;
      var fed = all.filter(function (w) { return st.fed[w]; }).length;
      var pct = all.length ? (fed / all.length * 100) : 0;
      var card = document.createElement("button");
      card.className = "layerCard";
      card.innerHTML = '<span class="ln">' + g + ' <span class="num">' + all.length + '</span></span>'
        + '<span class="lc">' + ((EXAM_SIX.note || {})[g] || "") + '</span>'
        + '<span class="lbar"><i style="width:' + pct + '%"></i></span>';
      card.onclick = function () { sta.cg = g; paintStation(); };
      wrap.appendChild(card);
    });
    if (!wrap.children.length) box.innerHTML = "<div class='empty'>这个仓空了。</div>";
    else box.appendChild(wrap);
    paintLayerBars();
  }

  /* ===== 20261222 补给站第一屏：按考试需要分八类，再分二级（数据 data/zk_sub.js） ===== */
  var ZK8 = window.ZK_SUB || { order: [], note: {}, top: {}, sub: {} };
  var ZK8_ORDER = ZK8.order || [];
  var ZK8_TOP = ZK8.top || {};
  var ZK8_SUB = ZK8.sub || {};
  var zk8Off = {};        /* 每个二级组翻到第几批 */
  var ZK8_GIDX = null;

  function zk8Idx() {
    if (ZK8_GIDX) return ZK8_GIDX;
    ZK8_GIDX = {};
    Object.keys(ZK8_SUB).forEach(function (cat) {
      var m = {};
      (ZK8_SUB[cat] || []).forEach(function (g) {
        (g.w || []).forEach(function (w) { m[String(w).toLowerCase()] = g.n; });
      });
      ZK8_GIDX[cat] = m;
    });
    return ZK8_GIDX;
  }
  function zk8CatOf(w) { return ZK8_TOP[String(w).toLowerCase()] || "高频事物词"; }
  function zk8SubOf(w, cat) {
    var m = zk8Idx()[cat] || {};
    return m[String(w).toLowerCase()] || "其他";
  }
  function zk8Rows() { return alive(MID); }
  function zk8WordsOf(cat) {
    return zk8Rows().filter(function (x) { return zk8CatOf(x.w) === cat; }).map(function (x) { return x.w; });
  }
  function zk8GroupsOf(cat) {
    var got = {};
    zk8WordsOf(cat).forEach(function (w) {
      var g = zk8SubOf(w, cat);
      (got[g] = got[g] || []).push(w);
    });
    var out = [];
    (ZK8_SUB[cat] || []).forEach(function (g) {
      if (got[g.n] && got[g.n].length) { out.push({ n: g.n, w: got[g.n] }); delete got[g.n]; }
    });
    Object.keys(got).forEach(function (k) {
      if (got[k] && got[k].length) out.push({ n: k, w: got[k] });
    });
    return out;
  }

  function paintZK6Cards() {
    var wrap = $("layersExam");
    if (!wrap) return;
    var rows = zk8Rows();
    wrap.innerHTML = "";
    ZK8_ORDER.forEach(function (cat) {
      var all = zk8WordsOf(cat);
      if (!all.length) return;
      var fed = all.filter(function (w) { return st.fed[w]; }).length;
      var pct = all.length ? (fed / all.length * 100) : 0;
      var card = document.createElement("button");
      card.className = "layerCard" + (sta.layer === "zk6" && sta.cg === cat && !sta.sg ? " on" : "");
      card.innerHTML = '<span class="ln">' + cat + ' <span class="num">' + all.length + '</span></span>'
        + '<span class="lc">' + ((ZK8.note || {})[cat] || "") + '</span>'
        + '<span class="lbar"><i style="width:' + pct + '%"></i></span>';
      card.onclick = function () {
        sta.layer = "zk6";
        sta.cg = cat;
        sta.sg = null;
        sel.station = {};
        paintSel("station");
        openSheet("zk6");
        sta.cg = cat;
        paintStation();
        say("<b>" + cat + "</b>：这一类共 <b>" + all.length + "</b> 个词，先按组挑一个进去看。");
        window.scrollTo(0, 0);
      };
      wrap.appendChild(card);
    });
    var tip = $("layersExamTip");
    if (!tip) {
      tip = document.createElement("div");
      tip.id = "layersExamTip";
      tip.style.cssText = "font-size:12px;color:#8d7a67;margin:8px 0 4px;line-height:1.5;";
      wrap.parentNode.insertBefore(tip, wrap);
    }
    tip.innerHTML = "八类按考试里实际怎么用分，合计 <b>" + rows.length + "</b> 个词，一词只归一类；点进去还能按组再挑。";
  }

  /* ===== 20261226 真题选项词：2022—2026 五年六类题干与选项里出现过的词 ===== */
  function gkoCfg() { return window.GK_OPT || { order: [], note: {}, korder: [], knote: {}, rows: [] }; }
  function gkoRows() { return gkoCfg().rows || []; }
  function gkoPit(r) { return r[4] || "常规实词"; }

  /* 20261227 第一屏只留六类：六类真题选项词直接当一级界面，点哪类进哪类 */
  function paintGkOptSix() {
    var wrap = $("layersGkOpt");
    if (!wrap) return;
    wrap.innerHTML = "";
    var cfg = gkoCfg();
    if (!gkoRows().length) return;
    (cfg.order || []).forEach(function (g) {
      var all = gkoOf(g);
      if (!all.length) return;
      var card = document.createElement("button");
      card.className = "layerCard" + (sta.layer === "gkopt" && sta.cg === g ? " on" : "");
      card.innerHTML = '<span class="ln">' + g + ' <span class="num">' + all.length + '</span></span>'
        + '<span class="lc">' + ((cfg.note || {})[g] || "") + '</span>'
        + '<span class="lbar"><i style="width:100%"></i></span>';
      card.onclick = function () {
        sta.layer = "gkopt";
        sta.q = "";
        sta.gkOpen = "";
        sta.gkShow = {};
        paintSel("station");
        openSheet("gkopt");          /* openSheet 会清 cg，所以设 cg 必须在它后面 */
        sheetLayer = "gkopt"; coreSheetOn = true;
        sta.cg = g;
        sta.sg = null;
        _paintGkOptSheet();
        paintStation();
        say("<b>" + g + "</b>：这一类共 <b>" + all.length + "</b> 个词，下面按坑的机制分好组了。");
        window.scrollTo(0, 0);
      };
      wrap.appendChild(card);
    });
  }
  function gkoOf(cat) { return gkoRows().filter(function (r) { return r[3] === cat; }); }

  function gkoChip(r) {
    var w = String(r[0] || "");
    var ipa = ipaOf(w);
    var d = document.createElement("button");
    d.type = "button";
    d.className = "gkoChip";
    d.style.cssText = "position:relative;display:block;width:100%;text-align:left;border:1px solid #e6d5bf;background:#fff;border-radius:10px;padding:8px 40px 8px 10px;margin:0 0 6px;cursor:pointer;font-family:inherit";
    var main = document.createElement("span");
    main.style.cssText = "display:block";
    var top = document.createElement("span");
    top.style.cssText = "display:flex;align-items:center;gap:6px;min-width:0";
    var wd = document.createElement("b");
    wd.style.cssText = "flex:0 0 auto;font-size:18px;font-weight:700;color:#2b2016;letter-spacing:.2px;line-height:1.2";
    wd.textContent = w;
    top.appendChild(wd);
    if (r[1]) {
      var ps = document.createElement("i");
      ps.style.cssText = "flex:0 0 auto;font-style:normal;font-size:11px;color:#a1734a";
      ps.textContent = r[1];
      top.appendChild(ps);
    }
    if (r[5] > 1) {
      var cnt = document.createElement("i");
      cnt.style.cssText = "flex:0 0 auto;font-style:normal;font-size:10.5px;color:#c9b6a3";
      cnt.textContent = "×" + r[5];
      top.appendChild(cnt);
    }
    if (ipa) {
      var ipEl = document.createElement("i");
      ipEl.style.cssText = "flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:normal;font-size:11.5px;color:#b9a291";
      ipEl.textContent = "/" + ipa + "/";
      top.appendChild(ipEl);
    }
    /* 20261227：喇叭与常见变形收成小钮，挤进单词这一行右端，把底部那一行空间省出来 */
    var tools = document.createElement("span");
    tools.style.cssText = "flex:0 0 auto;margin-left:auto;display:flex;align-items:center;gap:5px";
    var spk = document.createElement("i");
    spk.className = "gkSpk";
    spk.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:1px solid #e3cdb2;background:#fffaf3;border-radius:50%;font-size:11px;font-style:normal;line-height:1;cursor:pointer";
    spk.textContent = "🔊";
    spk.title = (ipa ? "/" + ipa + "/ " : "") + "点一下听读法";
    spk.onclick = function (ev) { ev.stopPropagation(); enSay(w); };
    tools.appendChild(spk);
    var realFm = [];
    try { realFm = (formsOf(w) || []).filter(function (x) { return x && x[1] && x[2] !== "note"; }); } catch (e) {}
    if (realFm.length) {
      var vb = document.createElement("i");
      vb.className = "gkVault";
      vb.style.cssText = "display:inline-flex;align-items:center;height:22px;padding:0 7px;border:1px solid #e3cdb2;background:#fffaf3;border-radius:11px;font-size:10.5px;font-style:normal;color:#a1734a;cursor:pointer;white-space:nowrap";
      vb.textContent = "变形";
      vb.title = "看 " + w + " 的 " + realFm.length + " 个常见变形，每个都能单独进词库";
      vb.onclick = function (ev) { ev.stopPropagation(); showMorph(w, this); };
      tools.appendChild(vb);
    }
    top.appendChild(tools);
    main.appendChild(top);
    var cn = document.createElement("span");
    cn.style.cssText = "display:block;margin-top:4px;font-size:14px;line-height:1.55;color:#4a3b2c";
    cn.textContent = r[2] || "暂无中文";
    main.appendChild(cn);
    d.appendChild(main);
    /* 20261227：五角星挪到右侧空白处并放大到 24px，一眼能看到 */
    var done = false;
    try { done = fedHas(w); } catch (e) {}
    var stEl = document.createElement("i");
    stEl.className = "gkStar" + (done ? " on" : "");
    stEl.style.cssText = "position:absolute;right:5px;top:50%;transform:translateY(-50%);font-size:28px;line-height:1;font-style:normal;cursor:pointer;-webkit-user-select:none;user-select:none;color:" + (done ? "#e6a100" : "#cdbba8");
    stEl.textContent = done ? "★" : "☆";
    stEl.title = done ? ("「" + w + "」已在词库，点一下移出") : ("点亮就把「" + w + "」收进词库");
    stEl.onclick = function (ev) {
      ev.stopPropagation();
      starWord(w, null, null);
      var on = false;
      try { on = fedHas(w); } catch (e) {}
      stEl.textContent = on ? "★" : "☆";
      stEl.style.color = on ? "#e6a100" : "#cdbba8";
      stEl.title = on ? ("「" + w + "」已在词库，点一下移出") : ("点亮就把「" + w + "」收进词库");
    };
    d.appendChild(stEl);
    d.onclick = function () { sta.gkOpen = w; _paintGkOptSheet(); };
    return d;
  }

  function gkoDetailBox(r) {
    var d = document.getElementById("gkoDetail");
    if (!d) return;
    d.style.display = "block";
    d.innerHTML = "";
    var ipa = ipaOf(r[0]);
    var ys = (r[6] || []).join(" / ");
    var src = r[7] || [];
    var kn = (gkoCfg().knote || {})[gkoPit(r)] || "";
    var h = document.createElement("div");
    h.innerHTML = '<b style="font-size:15px">' + r[0] + '</b>'
      + (r[1] ? ' <i style="color:#8d7a67;font-style:normal;font-size:11px">' + r[1] + '</i>' : '')
      + (ipa ? ' <span style="color:#8d7a67;font-size:11px">/' + ipa + '/</span>' : '')
      + ' <span style="font-size:10px;border:1px solid #d9c7b0;border-radius:6px;padding:0 4px;color:#a1734a">' + r[3] + '</span>'
      + ' <span style="font-size:10px;border:1px solid #e3cdb2;border-radius:6px;padding:0 4px;color:#8a6b4f">' + gkoPit(r) + '</span>';
    d.appendChild(h);
    var p = document.createElement("div");
    p.style.cssText = "margin-top:4px;font-size:12px;color:#5d4a38;line-height:1.6";
    p.innerHTML = (r[2] ? r[2] : '中文：暂无')
      + '<br><span style="color:#8d7a67">真题里出现 ' + r[5] + ' 次 · 年份 ' + ys + '</span>'
      + (kn ? '<br><span style="color:#8d7a67">坑：' + kn + '</span>' : '');
    d.appendChild(p);
    if (src && src[0]) {
      var p2 = document.createElement("div");
      p2.style.cssText = "margin-top:5px;font-size:12px;color:#3d2f24;background:#fff;border-left:3px solid #e0c9a6;padding:4px 7px;border-radius:0 6px 6px 0;line-height:1.5";
      p2.innerHTML = '<span style="color:#a1734a">' + src[0] + ' 年' + (src[1] ? '第 ' + src[1] + ' 题' : '') + (src[2] ? ' 选项 ' + src[2] : '') + '</span><br>' + (src[3] || '');
      d.appendChild(p2);
    }
    var spk = document.createElement("button");
    spk.type = "button";
    spk.textContent = "🔊 听读法";
    spk.style.cssText = "margin-top:6px;border:1px solid #e0c9a6;background:#fff;border-radius:7px;padding:2px 8px;font-size:11px;color:#8a6b4f;cursor:pointer;font-family:inherit";
    spk.onclick = function () { enSay(r[0]); };
    d.appendChild(spk);
    var cl = document.createElement("button");
    cl.type = "button";
    cl.textContent = "×";
    cl.style.cssText = "position:absolute;right:6px;top:4px;border:0;background:none;font-size:16px;color:#c9b6a3;cursor:pointer";
    cl.onclick = function () { sta.gkOpen = ""; d.style.display = "none"; };
    d.appendChild(cl);
  }

  function _paintGkOptSheet() {
    var box = $("coreBody");
    if (!box) return;
    box.innerHTML = "";
    var ttl = $("coreTitle"), tp = $("coreTip");
    var cfg = gkoCfg();
    var cat = sta.cg;
    var q = String(sta.q || "").trim().toLowerCase();
    if (!sta.gkShow) sta.gkShow = {};
    var catShown = cat ? (cat.charAt(0) === "@" ? "按坑：" + cat.slice(1) : cat) : "";
    if (ttl) ttl.textContent = "🧾 真题选项词" + (catShown ? " · " + catShown : "");

    var det = document.createElement("div");
    det.id = "gkoDetail";
    det.style.cssText = "display:none;position:relative;border:1px solid #e6d5bf;background:#fffaf2;border-radius:10px;padding:8px 10px;margin:0 0 10px";
    box.appendChild(det);

    if (q) {
      var hits = gkoRows().filter(function (r) {
        return String(r[0]).toLowerCase().indexOf(q) >= 0 || String(r[2] || '').indexOf(q) >= 0;
      });
      if (tp) tp.innerHTML = "在五年真题选项的全部 <b>" + gkoRows().length + "</b> 个词里搜「" + sta.q + "」。";
      if (!hits.length) { box.innerHTML = "<div class='empty'>没找着。<br>换个拼法或中文试试。</div>"; return; }
      hits.slice(0, 30).forEach(function (r) { box.appendChild(gkoChip(r)); });
      if (hits.length > 30) {
        var more = document.createElement("div");
        more.style.cssText = "font-size:11px;color:#8d7a67;text-align:center;margin:6px 0";
        more.textContent = "还有 " + (hits.length - 30) + " 个没列出来，再写细一点找。";
        box.appendChild(more);
      }
      return;
    }

    if (!cat) {
      if (tp) tp.innerHTML = "五年六类题干与选项里的词，共 <b>" + gkoRows().length + "</b> 个，全部收进来没筛。<b>主分类</b>按出自哪门题的哪个位置分六类，点一类进去，那一类的词再按坑的机制分组。";
      var w1 = document.createElement("div");
      w1.style.cssText = "font-size:12px;color:#8d7a67;margin:10px 0 4px;line-height:1.5";
      w1.innerHTML = "<b>主分类 · 出自哪类题</b>（六类，点进去看这一类里的词）：";
      box.appendChild(w1);
      var wrap = document.createElement("div");
      wrap.className = "layers";
      (cfg.order || []).forEach(function (g) {
        var all = gkoOf(g);
        if (!all.length) return;
        var card = document.createElement("button");
        card.className = "layerCard";
        card.innerHTML = '<span class="ln">' + g + ' <span class="num">' + all.length + '</span></span>'
          + '<span class="lc">' + ((cfg.note || {})[g] || "") + '</span>';
        card.onclick = function () {
          sheetLayer = "gkopt"; coreSheetOn = true;
          sta.cg = g; sta.sg = null; sta.gkOpen = ""; sta.gkShow = {};
          _paintGkOptSheet();
          window.scrollTo(0, 0);
        };
        wrap.appendChild(card);
      });
      box.appendChild(wrap);
      return;
    }

    var rows, head;
    if (cat.charAt(0) === "@") {
      var kk = cat.slice(1);
      rows = gkoRows().filter(function (r) { return gkoPit(r) === kk; });
      head = "二级标签 · 坑：" + kk + " · " + rows.length + " 个词";
    } else {
      rows = gkoOf(cat);
      head = cat + " · 共 " + rows.length + " 个词，下面按二级标签（坑）分组";
    }
    if (tp) tp.innerHTML = head + "；点一个词看它出在哪年哪题、原句长什么样。";

    var back = document.createElement("button");
    back.type = "button";
    back.textContent = "← 回到六类";
    back.style.cssText = "border:1px solid #e0c9a6;background:#fff;border-radius:7px;padding:2px 9px;font-size:11px;color:#8a6b4f;cursor:pointer;margin:0 0 8px;font-family:inherit";
    back.onclick = function () { sta.cg = null; sta.gkOpen = ""; sta.gkShow = {}; _paintGkOptSheet(); };
    box.appendChild(back);

    (cfg.korder || []).forEach(function (k) {
      var grp = rows.filter(function (r) { return gkoPit(r) === k; });
      if (!grp.length) return;
      var show = sta.gkShow[k] || 5;
      var t = document.createElement("div");
      t.style.cssText = "font-size:12px;color:#3d2f24;font-weight:600;margin:10px 0 3px";
      t.innerHTML = k + ' <span style="font-weight:400;color:#8d7a67">' + grp.length + ' 个</span>';
      box.appendChild(t);
      var tip2 = document.createElement("div");
      tip2.style.cssText = "font-size:11px;color:#a1917f;margin:0 0 5px;line-height:1.45";
      tip2.textContent = (cfg.knote || {})[k] || "";
      box.appendChild(tip2);
      grp.slice(0, show).forEach(function (r) { box.appendChild(gkoChip(r)); });
      if (grp.length > show) {
        var mb = document.createElement("button");
        mb.type = "button";
        mb.textContent = "再来 5 个 ↻（还剩 " + (grp.length - show) + " 个）";
        mb.style.cssText = "width:100%;border:1px dashed #dcc6a8;background:#fffdf8;border-radius:9px;padding:5px;font-size:11px;color:#8a6b4f;cursor:pointer;margin:0 0 6px;font-family:inherit";
        mb.onclick = function () { sta.gkShow[k] = show + 5; _paintGkOptSheet(); };
        box.appendChild(mb);
      }
    });

    if (sta.gkOpen) {
      var found = gkoRows().filter(function (r) { return String(r[0]) === String(sta.gkOpen); })[0];
      if (found) { gkoDetailBox(found); det.scrollIntoView({ block: "nearest" }); }
    }
  }

  function _paintZK6Sheet() {
    var box = $("coreBody");
    if (!box) return;
    box.innerHTML = "";
    var ttl = $("coreTitle"), tp = $("coreTip");
    var cat = sta.cg, sg = sta.sg;
    var q = sta.q.trim().toLowerCase();
    if (ttl) ttl.textContent = "🧺 高考八类" + (cat ? " · " + cat : "") + (sg ? " · " + sg : "");

    /* 搜索：在全量词里跨八类找 */
    if (q) {
      var hits = zk8Rows().filter(function (x) {
        return String(x.w).toLowerCase().indexOf(q) >= 0 || String(x.cn || "").toLowerCase().indexOf(q) >= 0;
      });
      if (tp) tp.innerHTML = "在八类全部 <b>" + zk8Rows().length + "</b> 个词里搜「" + sta.q + "」。";
      if (!hits.length) { box.innerHTML = "<div class='empty'>没找着。<br>换个拼法或中文试试。</div>"; return; }
      box.appendChild(groupBlock("搜索到", hits.length + " 个", hits.slice(0, 20).map(function (x) { return x.w; })));
      return;
    }

    /* 一级：八张卡 */
    if (!cat) {
      if (tp) tp.innerHTML = "按考试需要分八类，点一类进去，再按组挑词。";
      var wrap = document.createElement("div"); wrap.className = "layers";
      ZK8_ORDER.forEach(function (g) {
        var all = zk8WordsOf(g);
        if (!all.length) return;
        var fedN2 = all.filter(function (w) { return st.fed[w]; }).length;
        var card = document.createElement("button");
        card.className = "layerCard";
        card.innerHTML = '<span class="ln">' + g + ' <span class="num">' + all.length + '</span></span>'
          + '<span class="lc">' + ((ZK8.note || {})[g] || "") + '</span>'
          + '<span class="lbar"><i style="width:' + (all.length ? fedN2 / all.length * 100 : 0) + '%"></i></span>';
        card.onclick = function () { sta.cg = g; sta.sg = null; paintStation(); };
        wrap.appendChild(card);
      });
      if (!wrap.children.length) box.innerHTML = "<div class='empty'>八类词表还没加载上。</div>";
      else box.appendChild(wrap);
      return;
    }

    var groups = zk8GroupsOf(cat);
    var allC = zk8WordsOf(cat);

    /* 二级：这一类的分组 */
    if (!sg) {
      if (!groups.length) { box.innerHTML = "<div class='empty'>这一类还没有词。</div>"; return; }
      if (tp) tp.innerHTML = ((ZK8.note || {})[cat] || "") + "<br>共 <b>" + allC.length + "</b> 个词，分 <b>"
        + groups.length + "</b> 组，点一组进去看词。";
      var wrap2 = document.createElement("div"); wrap2.className = "layers";
      groups.forEach(function (g) {
        var fedN = g.w.filter(function (w) { return st.fed[w]; }).length;
        var b = document.createElement("button");
        b.className = "layerCard";
        b.innerHTML = '<span class="ln">' + g.n + ' <span class="num">' + g.w.length + '</span></span>'
          + '<span class="lbar"><i style="width:' + (g.w.length ? fedN / g.w.length * 100 : 0) + '%"></i></span>';
        b.onclick = function () { sta.sg = g.n; paintStation(); };
        wrap2.appendChild(b);
      });
      box.appendChild(wrap2);
      var back0 = document.createElement("button");
      back0.className = "more";
      back0.style.marginTop = "10px";
      back0.textContent = "‹ 回八类首页";
      back0.onclick = function () { sta.cg = null; sta.sg = null; paintStation(); };
      box.appendChild(back0);
      return;
    }

    /* 三级：这一组里的词，五个一翻 */
    var grp = null;
    for (var gi = 0; gi < groups.length; gi++) { if (groups[gi].n === sg) { grp = groups[gi]; break; } }
    if (!grp) { sta.sg = null; paintStation(); return; }
    /* 20261223 ABC·C：以前收进词库就把这张卡从本组撤掉，★ 再也点不着，等于「点星进库」
       有去无回。现在整组照旧摆，收过的卡自己亮 ★，再点一下就移出 —— 图上那个红框
       点下去是进库，点回来是移出，两头都通。 */
    var left = grp.w.slice();
    var fedCnt = 0;
    for (var fi = 0; fi < grp.w.length; fi++) if (st.fed[grp.w[fi]]) fedCnt++;
    if (tp) tp.innerHTML = cat + " · " + sg + "<br>这一组共 <b>" + grp.w.length + "</b> 个词，已进词库 <b>"
      + fedCnt + "</b>。看完点「再给我几个 ↻」，词卡左上角 ☆ 收进词库，★ 再点一下移出。";
    {
      var key = cat + "/" + sg;
      var off = (zk8Off[key] || 0) % left.length;
      var show = [];
      for (var i = 0; i < 5 && i < left.length; i++) show.push(left[(off + i) % left.length]);
      box.appendChild(groupBlock(sg, fedCnt + "/" + grp.w.length, show, (function (k, o, n) {
        return function () { zk8Off[k] = (o + 5 >= n) ? 0 : o + 5; paintStation(); };
      })(key, off, left.length), "再给我几个 ↻"));
    }
    var back = document.createElement("button");
    back.className = "more";
    back.style.marginTop = "10px";
    back.textContent = "‹ 回「" + cat + "」分组";
    back.onclick = function () { sta.sg = null; paintStation(); };
    box.appendChild(back);
  }


  /* 「其他仓」折叠：教材册次、松鼠学舌、旧松果仓都还在，收起来不占第一屏 */
  (function () {
    var b = $("btnMoreStores"), more = $("layersMore");
    if (!b || !more) return;
    b.onclick = function () {
      var open = more.style.display !== "none";
      more.style.display = open ? "none" : "block";
      b.textContent = open ? "其他仓：教材册次 / 松鼠学舌 / 旧松果仓 ▾" : "其他仓：教材册次 / 松鼠学舌 / 旧松果仓 ▴";
    };
  })();

  /* ===== 20261217 仁爱特供：气泡里按册次看，逻辑沿用原来的 ===== */
  function _paintBookSheet() {
    var box = $("coreBody");
    if (!box) return;
    box.innerHTML = "";
    var ttl = $("coreTitle"), tp = $("coreTip");
    var q = sta.q.trim().toLowerCase();
    if (ttl) ttl.textContent = "📘 仁爱特供";
    if (tp) tp.innerHTML = "教材词 <b>" + BOOK_STEM.length + "</b> 个，来自五本分册，变形词并到原形，点上面选册，词牌标册次。";
    var MULTI_ROWS = stemsOf(BOOK_MULTI.map(function (m) {
      return { w: m.w, bk: (m.bks || []).join("/"), u: 0, p: m.p || "其他", cn: m.cn || "", s: "五册重复" };
    }));
    var aliveB = function (rows) { return rows.filter(function (x) { return !isDel(x.w); }); };  /* v36 图二 */
    var allB = sta.book === "multi"
      ? aliveB(MULTI_ROWS)
      : aliveB(stemsOf(BOOK.filter(function (x) { return sta.book === "all" || x.bk === sta.book; })));
    var bar = document.createElement("div"); bar.className = "bkBar";
    var mkBtn = function (k, txt, n) {
      var b = document.createElement("button");
      b.className = "bkBtn" + (sta.book === k ? " on" : "");
      b.innerHTML = txt + " <i>" + n + " 词</i>";
      b.onclick = function () {
        sta.book = k; goffB = {}; sel.station = {}; paintSel("station");
        say(k === "all"
          ? "五册全在这儿，共 <b>" + BOOK_STEM.length + "</b> 个特供词（变形已并到原形下）。"
          : k === "multi"
            ? "这 <b>" + BOOK_MULTI.length + "</b> 个词在不止一册里出现过，单独收在这儿了。"
            : (BOOK_META[k] || k) + "：<b>" + n + "</b> 个词，按词性摆好了。");
        paintStation();
      };
      return b;
    };
    bar.appendChild(mkBtn("all", "全部五册", aliveB(BOOK_STEM).length));
    BK_ORDER.forEach(function (k) {
      bar.appendChild(mkBtn(k, k, aliveB(stemsOf(BOOK.filter(function (x) { return x.bk === k; }))).length));
    });
    if (BOOK_MULTI.length) bar.appendChild(mkBtn("multi", "🔁 五册重复", aliveB(MULTI_ROWS).length));
    box.appendChild(bar);

    if (sta.book === "multi" && !q) {
      var tip = document.createElement("div");
      tip.className = "grpTitle";
      tip.innerHTML = "跨册重复词 <i>" + aliveB(MULTI_ROWS).length + " 个 · 每词列在不止一册</i>";
      box.appendChild(tip);
    }

    if (q) {
      var hitsB = allB.filter(function (x) {
        return x.w.toLowerCase().indexOf(q) >= 0 || (x.cn || "").toLowerCase().indexOf(q) >= 0;
      });
      /* v16 阶段2：搜变形词（bigger/cooking…）自动带到原形 */
      var aliasTip = "";
      var mo = morphOf(q);
      if (mo && !hitsB.some(function (x) { return String(x.w).toLowerCase() === mo.b; })) {
        var baseRow = allB.filter(function (x) { return String(x.w).toLowerCase() === mo.b; })[0];
        if (baseRow) { hitsB = [baseRow].concat(hitsB); aliasTip = "「" + q + "」是 <b>" + baseRow.w + "</b> 的变形，带你去原形。"; }
        else {
          var fr = BOOK_SET[mo.b];
          if (fr) { hitsB = [fr].concat(hitsB); aliasTip = "「" + q + "」是 <b>" + fr.w + "</b> 的变形，它在别的册里。"; }
        }
      }
      if (!hitsB.length) {
        var e1 = document.createElement("div"); e1.className = "empty";
        e1.innerHTML = "仁爱特供里没找到。<br>换个拼法或中文试试。";
        box.appendChild(e1); paintLayerBars(); return;
      }
      if (aliasTip) {
        var at = document.createElement("div"); at.className = "aliasTip";
        at.innerHTML = aliasTip; box.appendChild(at);
      }
      box.appendChild(groupBlock("搜索到", hitsB.length + " 个", hitsB.slice(0, 20).map(function (x) { return x.w; })));
      paintLayerBars(); return;
    }

    var anyB = false;
    var PNORM = function (x) {
      var p0 = x.p || "其他";
      return PS.concat(["其他"]).indexOf(p0) >= 0 ? p0 : "其他";
    };
    PS.concat(["其他"]).forEach(function (p) {
      var all = allB.filter(function (x) { return PNORM(x) === p; }).map(function (x) { return x.w; });
      if (!all.length) return;
      anyB = true;
      var off = (goffB[p] || 0) % all.length;
      var show = [];
      for (var i = 0; i < 5 && i < all.length; i++) show.push(all[(off + i) % all.length]);
      var fedn = all.filter(function (w) { return st.fed[w]; }).length;
      box.appendChild(groupBlock(p, fedn + "/" + all.length, show, (function (p, n) {
        return function () { goffB[p] = (goffB[p] || 0) + 5; paintStation(); };
      })(p, all.length)));
    });
    if (!anyB) {
      var e2 = document.createElement("div"); e2.className = "empty";
      e2.innerHTML = "这一册没有可喂的词。";
      box.appendChild(e2);
    }
    paintLayerBars();
    return;
  }

  /* ===== 20261217 五册教材：先单元，点进去严格按课本词表顺序列词，每词带「进词库」 ===== */
  function _tbUnits(bk) {
    var grp = (TB5.groups || {})[bk] || [];
    var tbAll = (TB5.books[bk] || []).filter(function (x) { return !isDel(x.w); });
    var units = [], idx = {};
    grp.forEach(function (g, gi) {
      var mt = String(g[0] || "").match(/^Unit\s*([0-9]+)/i);
      var u = mt ? ("Unit " + mt[1]) : "其他";
      if (idx[u] === undefined) { idx[u] = units.length; units.push({ u: u, gis: [], n: 0 }); }
      var rec = units[idx[u]];
      rec.gis.push(gi);
      rec.n += tbAll.filter(function (x) { return x.g === gi; }).length;
    });
    return units;
  }

  function _paintTBSheet(bk) {
    var box = $("coreBody");
    if (!box) return;
    box.innerHTML = "";
    var ttl = $("coreTitle"), tp = $("coreTip");
    if (!window.TB5 || !TB5.books || !TB5.books[bk]) {
      if (ttl) ttl.textContent = bk;
      box.innerHTML = "<div class='empty'>这一册的词表没加载上。</div>";
      return;
    }
    var tbAll = TB5.books[bk].filter(function (x) { return !isDel(x.w); });
    var q = sta.q.trim().toLowerCase();
    var curU = sta.cg;

    if (ttl) ttl.textContent = "📖 " + bk + (curU ? " · " + curU : "");

    if (q) {
      sta.cg = null;
      if (tp) tp.innerHTML = "在 " + bk + " 课本词表里搜「" + sta.q + "」。";
      var hitT = tbAll.filter(function (x) {
        return String(x.w).toLowerCase().indexOf(q) >= 0 || String(x.cn || "").toLowerCase().indexOf(q) >= 0;
      });
      if (!hitT.length) { box.innerHTML = "<div class='empty'>" + bk + " 这册词表里没找着。<br>换个拼法或中文试试。</div>"; return; }
      box.appendChild(groupBlock("搜索到 · " + bk + " 课本词表", hitT.length + " 个",
        hitT.slice(0, 20).map(function (x) { return x.w; }), null, null, true));
      return;
    }

    if (!curU) {
      if (tp) tp.innerHTML = "课本课后词表原样 <b>" + tbAll.length + "</b> 个词。先点一个单元，进去按课本词表顺序看词。";
      var units = _tbUnits(bk);
      var wrap = document.createElement("div"); wrap.className = "layers";
      units.forEach(function (u) {
        var fed = 0;
        u.gis.forEach(function (gi) {
          tbAll.forEach(function (x) { if (x.g === gi && st.fed[x.w]) fed++; });
        });
        var card = document.createElement("button");
        card.className = "layerCard";
        card.innerHTML = '<span class="ln">' + u.u + ' <span class="num">' + u.n + '</span></span>'
          + '<span class="lc">课本词表 ' + u.n + ' 词 · 已进词库 ' + fed + '</span>'
          + '<span class="lbar"><i style="width:' + (u.n ? (fed / u.n * 100) : 0) + '%"></i></span>';
        card.onclick = function () { sta.cg = u.u; paintStation(); };
        wrap.appendChild(card);
      });
      if (!wrap.children.length) box.innerHTML = "<div class='empty'>这一册没有可看的单元。</div>";
      else box.appendChild(wrap);
      return;
    }

    var uRec = null;
    _tbUnits(bk).forEach(function (u) { if (u.u === curU) uRec = u; });
    if (!uRec) { box.innerHTML = "<div class='empty'>这个单元没找到。</div>"; return; }
    var list = [];
    uRec.gis.slice().sort(function (x, y) { return x - y; }).forEach(function (gi) {
      tbAll.forEach(function (x) { if (x.g === gi) list.push(x.w); });
    });
    if (!list.length) { box.innerHTML = "<div class='empty'>这个单元的词都删完了。</div>"; return; }
    var fedU = list.filter(function (w) { return st.fed[w]; }).length;
    if (tp) tp.innerHTML = "严格照课本词表顺序摆着，<b>" + list.length + "</b> 个词，已进词库 <b>" + fedU + "</b>。每个词下面有「常见变形」，点开能一个一个进词库。";
    box.appendChild(groupBlock(curU, list.length + " 词 · 课本顺序 · 已进 " + fedU, list,
      function () { sta.cg = null; paintStation(); }, "‹ 回单元", true));
  }

  document.querySelectorAll(".layerCard").forEach(function (b) {
    b.onclick = function () {
      /* 20261217 补给站：每一仓都从上面弹气泡，页面下方不再铺卡 */
      var lay = b.dataset.layer;
      document.querySelectorAll(".layerCard").forEach(function (x) { x.classList.toggle("on", x === b); });
      sta.layer = lay;
      sta.cg = null;
      sel.station = {};
      paintSel("station");
      openSheet(lay);
      paintStation();
      window.scrollTo(0, 0);
      if (lay === "core") {
        say("小松果袋：<b>" + CORE.length + "</b> 个起步词，分成 <b>" + CORE_G.length + "</b> 类。点一类进去，每类先给五个，看完再点「再给我几个」。");
      } else if (lay === "mid" || lay === "all") {
        say("<b>" + (lay === "mid" ? "中松果仓" : "大松果仓") + "</b>：<b>" + (lay === "mid" ? MID.length : FEED.length)
          + "</b> 个词，按考试里实际怎么用分成 <b>" + EXAM_ORDER.length + "</b> 类。点一类进去，每类先给五个。");
      } else if (lay === "mid2") {
        say("仁爱特供：<b>" + BOOK_STEM.length + "</b> 个教材词，来自五本分册。顶上先选册，词牌上标着它是哪一册的。");
      } else if (String(lay).indexOf("tb:") === 0) {
        var tbBkN = String(lay).slice(3);
        var nTB = (window.TB5 && TB5.books && TB5.books[tbBkN]) ? TB5.books[tbBkN].length : 0;
        say("<b>" + tbBkN + "</b> 课本课后词表：<b>" + nTB + "</b> 个词，按课本原样收着。先点单元，进去按课本词表顺序看词，每个词下面有「常见变形」，点开能一个一个进词库。");
      }
    };
  });

  /* 20261217 小松果袋气泡：× 关、遮罩空白关、‹ 回分类首页 */
  (function () {
    var cm = $("coreMask"), cx = $("coreClose");
    if (cx) cx.onclick = function () { closeCoreSheet(); };
    if (cm) cm.onclick = function (e) { if (e.target === cm) closeCoreSheet(); };
  })();

  var stTimer = null;
  var _stSearchEl = $("stSearch");
  if (_stSearchEl) _stSearchEl.oninput = function () {
    clearTimeout(stTimer);
    var v = this.value;
    sta.cg = null;   /* 20261217 一搜索就回分类首页，跨 10 类找 */
    stTimer = setTimeout(function () { sta.q = v; paintStation(); }, 180);
  };
  $("btnFeedSt").onclick = function () {
    var words = selList("station");
    if (!words.length) { say("还没挑呢，点几个词再喂。"); return; }
    sel.station = {};
    var justFed = {};
    words.forEach(function (w) { justFed[w] = 1; });
    /* v13：刚喂掉的那几块就地化掉，剩下的原位不动、不补新词 */
    var chips = document.querySelectorAll("#stWrap .chip");
    for (var ci = 0; ci < chips.length; ci++) {
      if (justFed[chips[ci].getAttribute("data-w")]) chips[ci].classList.add("gone");
    }
    feedWords(words, $("btnFeedSt"));
    paintSel("station"); paintFeedStat(); paintVault();
    setTimeout(function () { paintStation(); catClearCheck(); }, 320);
  };

  /* =======================================================
     造句
  ======================================================= */
  var tv = { lv: 1, kp: null, tag: null, list: [], i: 0, picked: null, pool: [], tries: 0, done: 0, slotFail: {} };
  /* v18 阶段4：一组之内的账，走完给个小结算 */
  var gstat = { ok: 0, okFirst: 0, tries: 0, own: {} };
  function gstatReset() { gstat.ok = 0; gstat.okFirst = 0; gstat.tries = 0; gstat.own = {}; }

  /* ---------- 20261210 三步：知识含量＝四个下拉（句式 / 时态语态 / 词法 / 加长） ----------
     旧的「层级 / 知识点 / 再筛一层」三下拉和「按知识配比混合」雷达链路到此下线：
     四个下拉各选一档，四项同时成立的句子才进池子，池子的真实词块数与加权难度直接算给用户看。
     每个档位下面挂着它对应的知识点 code（句库字段一个没改），命中判定看 kp 或 tags。 */
  var GEAR_DEF = [
    { k: "syn", name: "句式", opts: [
      { v: "",    t: "不限" },
      { v: "g1",  t: "主谓宾",           codes: ["L1-1"], w: 0 },
      { v: "g2",  t: "主系表",           codes: ["L1-2"], w: 0 },
      { v: "g3",  t: "There be",         codes: ["L1-8"], w: 0 },
      { v: "g4",  t: "否定句",           codes: ["L1-3"], w: 1 },
      { v: "g5",  t: "一般疑问句",       codes: ["L1-4"], w: 1 },
      { v: "g6",  t: "特殊疑问句",       codes: ["L1-5"], w: 1 },
      { v: "g7",  t: "选择疑问句",       codes: ["L1-6"], w: 1 },
      { v: "g8",  t: "祈使句",           codes: ["L1-7"], w: 0 },
      { v: "g9",  t: "感叹句",           codes: ["L5-2"], w: 1 },
      { v: "g10", t: "强调句",           codes: ["L5-3"], w: 1 },
      { v: "g11", t: "时间状语从句",     codes: ["L4-1"], w: 2 },
      { v: "g12", t: "宾语从句",         codes: ["L4-2"], w: 2 },
      { v: "g13", t: "表语从句",         codes: ["L4-3"], w: 2 },
      { v: "g14", t: "定语从句（全部）", codes: ["L4-4"], w: 3 },
      { v: "g15", t: "条件状语从句",     codes: ["L4-5"], w: 2 },
      /* 20261215 定语从句拆 5 档：老句已按关系词打细分 tag，新句 kp 直接是细档码 */
      { v: "g16", t: "定语从句·who",        codes: ["L4-4-1"], w: 3 },
      { v: "g17", t: "定语从句·that/which", codes: ["L4-4-2"], w: 3 },
      { v: "g18", t: "定语从句·whom",       codes: ["L4-4-3"], w: 3 },
      { v: "g19", t: "定语从句·whose",      codes: ["L4-4-4"], w: 3 },
      { v: "g20", t: "定语从句·where/when", codes: ["L4-4-5"], w: 3 },
      /* 20261215 第 3 批：从句层追加主语从句 + 让步/目的/结果/比较状语从句（新句 kp 就是档码） */
      { v: "g21", t: "主语从句",     codes: ["L4-6"],  w: 2 },
      { v: "g22", t: "让步状语从句", codes: ["L4-7"],  w: 2 },
      { v: "g23", t: "目的状语从句", codes: ["L4-8"],  w: 2 },
      { v: "g24", t: "结果状语从句", codes: ["L4-9"],  w: 2 },
      { v: "g25", t: "比较状语从句", codes: ["L4-10"], w: 2 }
    ]},
    { k: "tense", name: "时态语态", opts: [
      { v: "",   t: "不限" },
      { v: "g1", t: "一般现在时",       codes: ["L2-1"], w: 0 },
      { v: "g2", t: "一般过去时",       codes: ["L2-2"], w: 0 },
      { v: "g3", t: "不规则动词过去式", codes: ["L2-3"], w: 1 },
      { v: "g4", t: "一般将来时",       codes: ["L2-4"], w: 0 },
      { v: "g5", t: "be going to",      codes: ["L2-5"], w: 0 },
      { v: "g6", t: "现在进行时",       codes: ["L2-6"], w: 1 },
      { v: "g7", t: "现在完成时",       codes: ["L2-7"], w: 2 },
      { v: "g8", t: "被动语态",         codes: ["L5-1"], w: 2 }
    ]},
    { k: "morph", name: "词法", opts: [
      { v: "",   t: "不限" },
      { v: "g1", t: "可数名词单数",     codes: ["L3-1"], w: 0 },
      { v: "g2", t: "不可数名词",       codes: ["L3-2"], w: 1 },
      { v: "g3", t: "代词",             codes: ["L3-3"], w: 0 },
      { v: "g4", t: "冠词",             codes: ["L3-4"], w: 1 },
      { v: "g5", t: "形容词",           codes: ["L3-5"], w: 1 },
      { v: "g6", t: "副词",             codes: ["L3-6"], w: 1 },
      { v: "g7", t: "介词",             codes: ["L3-7"], w: 1 },
      { v: "g8", t: "连词",             codes: ["L3-8"], w: 1 },
      { v: "g9", t: "情态动词",         codes: ["L5-4"], w: 1 }
    ]},
    { k: "long", name: "简单句加长工具", opts: [
      { v: "",   t: "不限" },
      { v: "g1", t: "介词短语",         codes: ["L3-7"], w: 1 },
      { v: "g2", t: "连词连接两句",     codes: ["L3-8"], w: 2 }
    ]}
  ];
  var gear = { syn: "", tense: "", morph: "", long: "" };
  var GEAR_GROUP = 10;         /* v39：一组 10 句，四维各保底 2 句 */
  var gearCover = null, gearRot = 0;
  var gearRecent = [];
  /* 20261215 实时反馈：老板最后动过的那个下拉。这组句子里，这个下拉所选档位
     先排到前面（第 1 句起），改哪个哪里立刻看得见；选「不限」则清空。 */
  var gearFocus = null;
  var gearFocusHit = 0;   /* 上一组里真正命中老板所选档位的句数，用来提示 */

  function gearSel(k) { return $("g" + k.charAt(0).toUpperCase() + k.slice(1)); }
  function gearOpt(k, v) {
    var d = GEAR_DEF.filter(function (x) { return x.k === k; })[0];
    if (!d) return null;
    return d.opts.filter(function (o) { return o.v === (v || "") })[0] || d.opts[0];
  }
  function gearHit(s, o) {
    if (!o || !o.codes) return true;
    if (s.kp && o.codes.indexOf(s.kp) >= 0) return true;
    return (s.tags || []).some(function (c) { return o.codes.indexOf(c) >= 0; });
  }
  function gearOn() {          /* 激活了几档（不限不算） */
    var n = 0;
    GEAR_DEF.forEach(function (d) { var o = gearOpt(d.k, gear[d.k]); if (o.codes) n++; });
    return n;
  }
  function gearCount(o) {      /* 单档在库里的绝对句数，用来标在选项上 */
    if (!o || !o.codes) return ALL.length;
    return ALL.filter(function (s) { return gearHit(s, o); }).length;
  }
  /* ===== v38 修 bug：中文与词块同源守卫（从 v38full 捡回，服务全句库出题） =====
     两条硬规则，命中就不出这道题：
     ① 英文用 and then 硬拼两句 → 中文常出现「我妹妹很漂亮」这种后半截主语错位；
     ② 否定词「不/没」直接压在地点词上（不盒子里） → 中文读不通，词块也对不上。 */
  /* 20261213 句库病句治理：地点白名单补齐桌子里/抽屉里/书店里等常用地点，
     否则「能不桌子里」「不抽屉里」这类缺介词句仍会被放出。 */
  var PLACE_CN = ["桌子上", "桌子里", "盒子上", "盒子里", "抽屉里", "椅子上", "床上", "教室里", "房间里", "学校里",
    "公园里", "花园里", "家里", "我包里", "包里", "城市里", "车站", "河边", "图书馆", "超市", "书店里", "医院",
    "办公室里", "办公室", "黑板上", "餐厅里", "博物馆里", "厨房里", "厨房", "树上", "the tree"];
  /* 地点词紧邻这些字时，说明前面漏了介词「在」（在/到/去/来/于 才算合格） */
  var PLACE_BARE_PREV = "不没能须以该会经算天周候么谁个";
  function cnBad(S) {
    if (!S) return "空句";
    var cn = String(S.cn || "").replace(/\s/g, "");
    var aw = [];
    (S.ans || []).forEach(function (t) { if (t && t.w) aw.push(String(t.w).toLowerCase()); });
    if (!cn) return "无中文";
    if (aw.indexOf("and") >= 0 && aw.indexOf("then") >= 0) return "两句硬拼";
    for (var i = 0; i < PLACE_CN.length; i++) {
      var p = PLACE_CN[i], at = cn.indexOf(p);
      while (at > 0) {
        var prev = cn.charAt(at - 1), nxt = cn.charAt(at + p.length);
        if (/[不没]$/.test(cn.slice(0, at))) return "否定压在地点上";
        /* 缺介词：地点词前既不是「在到去来于」，后接又不是判断/存在动词，且前一字属典型漏「在」位置 */
        if ("在到去来于".indexOf(prev) < 0 && "有是会".indexOf(nxt) < 0 && PLACE_BARE_PREV.indexOf(prev) >= 0) {
          return "地点短语缺介词在";
        }
        at = cn.indexOf(p, at + 1);
      }
    }
    if (/能不(?!能)/.test(cn)) return "情态否定「能不」误拼";
    if (/打算[很相当太有]/.test(cn)) return "「打算」搭配不通";
    if (/^正是/.test(cn)) return "强调句语序错位";
    if (/[这那](?![个本支只份位座块把封所杯碗张扇道颗些种台辆间名群次件朵棵])(?:干净|高|忙|新|重|高兴|漂亮|冷|热|有名)的(?:书|苹果|包|盒子|信|报纸|故事|单词|学校|城市|房间|蛋糕|钢笔|钥匙|桌子|门|窗户|衣服|花|树|鸟|猫|狗|车)/.test(cn)) {
      return "指示代词缺量词";
    }
    var mi = cn.lastIndexOf("吗");
    if (mi >= 0 && cn.slice(mi + 1).replace(/[？?！!。.，,]/g, "").length > 0) return "疑问语气词位置错";
    return "";
  }

  /* ===== v39：四维改「一组十句、每维保底两回」 =====
     句库是「单 kp + 多 tags」，一句天然同时挂在好几个维度上，按 tags 叠加永远做不平。
     所以每句只认一个主维度，按 kp 前缀定，四维互斥不重复：
       L1-*（含 L4-* 从句、L5-2 感叹、L5-3 强调）→ 句式
       L2-* / L5-1                               → 时态语态
       L3-*（含 L5-4 情态动词）                  → 词法
       L3-7 介词 / L3-8 连词                      → 加长（从词法里让出，不两头都算）
     一组 10 句：四维各保底 2 句共 8 句，余下 2 句轮转给两个维度做第 3 句，下一组轮到另外两个。
     四个下拉不再是「四档硬交集」，改成各自那一维的取句偏好：配额永远优先，选窄了也不塌组。 */
  var MAIN_DIMS = ["syn", "tense", "morph", "long"];
  var MAIN_DIM_CN = { syn: "句式", tense: "时态语态", morph: "词法", long: "加长", other: "其它" };
  function mainDim(s) {
    /* 20261222：真题句没有 kp 知识点，主维度在数据里已经算好（d 字段），直接取 */
    if (s && s.zk && s.d) return String(s.d);
    var kp = String((s && s.kp) || "");
    if (kp === "L3-7" || kp === "L3-8") return "long";
    if (/^L1-/.test(kp) || /^L4-/.test(kp) || kp === "L5-2" || kp === "L5-3") return "syn";
    if (/^L2-/.test(kp) || kp === "L5-1") return "tense";
    if (/^L3-/.test(kp) || kp === "L5-4") return "morph";
    return "";
  }
  /* v45 P1e：这句命中的是哪一档 —— 直接写在题面上，不用回头看下拉 */
  function dimTagOf(s) {
    var kp0 = String((s && s.kp) || "");
    /* A方案：换着说的题自己带维度，别写成“其它”糊弄 */
    if (kp0 === "VR") return (MAIN_DIM_CN[s.vrDim] || "其它") + "·" + (VR_NAME[s.vrTy] || "变式");
    var d = mainDim(s) || "other", kp = kp0, opt = "";
    /* v45 P1e：自有词句没有 kp，写“其它”等于没说，直接标成自有词句 */
    if (!kp) return String((s && s.id) || "").indexOf("pool-") === 0 ? "原文句" : "自有词句";
    for (var i = 0; i < GEAR_DEF.length && !opt; i++) {
      var opts = GEAR_DEF[i].opts || [];
      for (var j = 0; j < opts.length; j++) {
        var o = opts[j];
        if (o.codes && o.codes.indexOf(kp) >= 0) { opt = o.t; break; }
      }
    }
    return (MAIN_DIM_CN[d] || "其它") + (opt ? "·" + opt : "");
  }
  /* A方案 20261214：自然出句按难度定句长 —— 入门≈5 词、常练≈9 词、挑战≈12 词。
     只做“优先挑这一带”，某维挑不出 6 句就按离目标最近排队取，绝不让某一维出不了题。 */
  var LEN_TARGET = [45, 75, 105, 155];   /* 高考版：四档按句子字符数定目标 30-60/60-90/90-120/120+ */
  /* 20261221 取消 2~13 词总限制后，难度改成按词数区间硬分三档。
     20261222 换真题池后再按老板的口径收一次：基础 6~10 词 / 中档 11~16 词 / 偏难 17~24 词。
     高考真题里 37 词那种超长句不进自然出句（留给搭架子和原文点读），所以上限卡 24。 */
  var LEN_RANGE = [[30, 60], [60, 90], [90, 120], [120, 400]];   /* 高考版 20261225：改成四档，单位＝句子字符数 */
  /* 20261215 实时反馈配套：入门档不再把长难句硬卡死。
     简单句（L1/L2/L3 层）照旧按目标词数收窄；从句层（kp 以 L4 开头）本身句子就长，
     硬卡 3–7 词会把 who / whom / whose / where-when 这些细档整档砍空，
     老板选了却出不来题。所以从句层在入门档放宽到 4–12 词，其余规则不变。 */
  /* 20261226 低分段（第一档 30–60 字符）句式偏好：教材那种一眼看懂的主谓宾最优先，
     带从句 / 转折 / 分词结构的往后排。词汇本来就是高考真题原词，不动数据，只调取句顺序。 */
  var EASY_CLAUSE = /\b(which|whom|whose|although|though|whereas|unless|whether|whoever|whatever)\b/i;
  function easyRank(txt) {
    var t = String(txt || "");
    if (!t) return 2;
    var w = t.split(/\s+/);
    if (EASY_CLAUSE.test(t)) return 1;
    if (/,\s*(and|but|so|yet|or)\b/i.test(t)) return 1;
    if (/\b(is|was|were|are|been|being)\s+\w+(ed|en)\b/i.test(t)) return 1;
    return w.length <= 12 ? 0 : 1;
  }
  function easyText(s) {
    if (!s) return "";
    if (typeof s.en === "string" && s.en) return s.en;
    if (typeof s.e === "string" && s.e) return s.e;
    if (s.t && s.t.length) return String(s.t.join(" "));
    return "";
  }
  function lenBand(list, tgt, tol) {
    var rg = LEN_RANGE[diffIdx()] || LEN_RANGE[0];
    return list.filter(function (s) {
      var n = (s && s.en) ? String(s.en).length : 0;
      return n >= rg[0] && n <= rg[1];
    });
  }
  function gearPool() {
    /* 出题前先剔掉中文和词块对不上的句子，题库只动这一次 */
    if (!gearPool.clean) {
      gearPool.clean = 1;
      for (var ci = ALL.length - 1; ci >= 0; ci--) {
        var qc = ALL[ci];
        /* 20261222：真题句本来就没有中文译文，中文一致性检查对它们不适用，
           不跳过会把整个真题池当成"无中文"删光 */
        if (qc && qc.zk) continue;
        if (cnBad(qc)) ALL.splice(ci, 1);
      }
    }
    var base = { syn: [], tense: [], morph: [], long: [], other: [] };
    ALL.forEach(function (s) { var d = mainDim(s); (d ? base[d] : base.other).push(s); });
    /* 句长按难度收窄：收窄后仍够出题才用，否则这一维保持全量 */
    var _frame = false;
    try { _frame = (tyNow() === "frame"); } catch (e) {}
    var _lt = LEN_TARGET[diffIdx()];
    gearPool.band = { tgt: _lt, cut: {}, frame: _frame };
    /* 20261215：收窄前留一份整维库存，供「细分档位被句长砍空」时回退 */
    var baseFull = {};
    MAIN_DIMS.forEach(function (d) { baseFull[d] = base[d].slice(); });
    if (!_frame) {
      MAIN_DIMS.forEach(function (d) {
        /* 20261221：按词数区间硬分档，本档就只出本档的句子，绝不拿相邻档顶上 */
        var near = lenBand(base[d], _lt, 2);
        /* 20261226 第一档：句式简单的排前面，从句/转折/被动结构排后面 */
        if (diffIdx() === 0 && near.length > 1) {
          near = near.slice().sort(function (a, b) {
            return easyRank(easyText(a)) - easyRank(easyText(b)) || easyText(a).length - easyText(b).length;
          });
        }
        base[d] = near;
        if (near.length >= 6) gearPool.band.cut[d] = 1;
      });
    }
    var prefer = {};
    MAIN_DIMS.forEach(function (d) {
      var o = gearOpt(d, gear[d]);
      if (!o.codes) { prefer[d] = base[d].slice(); return; }
      var hit = base[d].filter(function (s) { return gearHit(s, o); });
      /* 20261215：老板点了某一档，最少也得有 15 句可选（一组 10 句，挑得开、重复少）。
         句长收窄后凑不满 15 句，就退回收窄前的整维库存，按离目标句长最近的顺序取，
         这样既保证 15 句，也不会一进回退就全是超长句。 */
      /* 20261221：档位只在本难度区间里挑，凑不满就少出，不跨档硬凑 */
      prefer[d] = hit;
    });
    var list = [];
    MAIN_DIMS.forEach(function (d) { list = list.concat(base[d]); });
    return { list: list, all: ALL.length, on: gearOn(), base: base, prefer: prefer };
  }
  function coverOf(list) {
    var c = { syn: 0, tense: 0, morph: 0, long: 0, other: 0 };
    list.forEach(function (s) { var d = mainDim(s); c[d ? d : "other"]++; });
    return c;
  }
  function paintCover(cover) {
    /* v40：四个下拉框之外不再显示任何说明文字（老板要求框外留白） */
    var box = $("coverLine");
    if (box && box.parentNode) box.parentNode.removeChild(box);
  }
  /* 难度：档位权重占六成（从句 / 被动 / 连词越往上越硬），句子真实平均长度占四成 */
  function gearStar(list) {
    var w = 0;
    GEAR_DEF.forEach(function (d) { var o = gearOpt(d.k, gear[d.k]); if (o && o.codes) w += (o.w || 0); });
    var sum = 0;
    list.forEach(function (s) { sum += (s.ans || []).length; });
    var avg = list.length ? sum / list.length : 0;
    var sw = 1 + w * 4 / 8;
    var sl = avg ? 1 + Math.max(0, Math.min(4, (avg - 3) / 9 * 4)) : 1;
    return Math.max(1, Math.min(5, Math.round(0.6 * sw + 0.4 * sl)));
  }
  function gearStars(n) {
    var s = "";
    for (var i = 1; i <= 5; i++) s += (i <= n ? "★" : "☆");
    return s;
  }
  function gearLenText(list) {
    if (!list.length) return "—";
    var mn = 99, mx = 0, sum = 0;
    list.forEach(function (s) {
      var n = (s.ans || []).length;
      if (n < mn) mn = n;
      if (n > mx) mx = n;
      sum += n;
    });
    return mn + "–" + mx + " 块（平均 " + (sum / list.length).toFixed(1) + "）";
  }
  function gearDesc() {
    return GEAR_DEF.map(function (d) {
      var o = gearOpt(d.k, gear[d.k]);
      return d.name + (o.codes ? "·" + o.t : "·不限");
    }).join(" ｜ ");
  }
  function gearBrief() {
    var n = gearOn();
    return n ? "已选 " + n + " 档" : "四档都不限";
  }
  /* 选项文字带命中数；换过去会 0 句的档位直接置灰，点不出空组 */
  function fillGear() {
    GEAR_DEF.forEach(function (d) {
      var s = gearSel(d.k);
      if (!s) return;
      s.innerHTML = "";
      d.opts.forEach(function (o) {
        var el = document.createElement("option");
        el.value = o.v;
        el.textContent = o.t;
        s.appendChild(el);
      });
      s.value = gear[d.k] || "";
      if (s.value !== (gear[d.k] || "")) { gear[d.k] = ""; s.value = ""; }   /* 选中项失效就退回不限 */
    });
  }
  function paintGearInfo() {
    fillGear();
    var r = gearPool(), list = r.list;
    var tail = " · 长度 " + gearLenText(list) + " · 难度 " + gearStars(gearStar(list)) +
      " · 每组 " + GEAR_GROUP + " 句";
    var dimCnt = MAIN_DIMS.map(function (d) { return MAIN_DIM_CN[d] + " " + r.base[d].length; }).join(" · ");
    var band = (gearPool.band && gearPool.band.tgt && !gearPool.band.frame) ? (" · 本档句长约 " + gearPool.band.tgt + " 词") : "";
    if (!r.on) {
      paintCrossHint("四档都不限 ＝ 本档可用 " + list.length + " 句（" + dimCnt + "）" + tail + band);
    } else {
      var pick = [];
      GEAR_DEF.forEach(function (d) {
        var o = gearOpt(d.k, gear[d.k]);
        if (o.codes) pick.push(d.name + "·" + o.t + " " + r.prefer[d.k].length + " 句");
      });
      paintCrossHint("每维保底 2 句：" + pick.join(" ｜ ") + tail + band);
    }
    if ($("kpDesc")) $("kpDesc").textContent = "";   /* v40：框外不再显示说明文字 */
    /* 20261221：顶上那句摘要改由 paintZkCap 按「考点」写，这里不再覆盖 */
    return r;
  }
  function gearGroup(res, want) {
    res = res || paintGearInfo();
    want = want || GEAR_GROUP;
    /* 余下 2 句轮转给两维：单数轮给句式/时态语态，双数轮给词法/加长，下一组自动轮换 */
    var extra = (gearRot++ % 2) ? ["morph", "long"] : ["syn", "tense"];
    /* v45 P1e：标了「已经会」的词，入库门档不再出 —— 入门档只出还有生词的句子 */
    var M = st.mastered || {}, easy = diffIdx();
    function allKnown(s) {
      if (easy) return false;
      var bs = bodyWords(s);
      if (!bs.length) return false;
      return bs.every(function (k) { return M[k]; });
    }
    function take(d, n) {
      var rawPref = ((res.prefer && res.prefer[d]) || []).filter(qGate), rawAll = ((res.base && res.base[d]) || []).filter(qGate);
      var pref = rawPref.filter(function (s) { return !allKnown(s); });
      if (!pref.length) pref = rawPref;          /* 全被挡完就放开，不能让入门档出不了题 */
      var all = rawAll.filter(function (s) { return !allKnown(s); });
      if (!all.length) all = rawAll;
      var fresh = pref.filter(function (s) { return gearRecent.indexOf(s.id) < 0; });
      var src = (fresh.length >= n ? fresh : pref).slice();
      shuffleArr(src);
      var got = src.slice(0, n);
      if (got.length < n) {
        /* 该维下拉口径下句子不够，用同维其余句子补，绝不跨维借 */
        var more = all.filter(function (s) { return got.indexOf(s) < 0 && gearRecent.indexOf(s.id) < 0; });
        shuffleArr(more);
        got = got.concat(more.slice(0, n - got.length));
      }
      return got;
    }
    /* 四维各保底 2 句；老板刚动过的那个下拉给到 3 句，且排在组首 */
    var left = Math.max(0, want - MAIN_DIMS.length * 2), quota = {};
    MAIN_DIMS.forEach(function (d) {
      quota[d] = 2;
      if (left > 0 && d === gearFocus && gear[d]) { quota[d] = 3; left--; }
    });
    MAIN_DIMS.forEach(function (d) {
      if (left > 0 && extra.indexOf(d) >= 0 && quota[d] < 3) { quota[d] = 3; left--; }
    });
    /* 20261215：老板刚改的那个下拉，命中档位的句子挑出来排在最前，第 1 句就能看见变化 */
    var lead = [], tail = [];
    MAIN_DIMS.forEach(function (d) {
      var o = gearOpt(d, gear[d]);
      take(d, quota[d]).forEach(function (s) {
        if (d === gearFocus && o && o.codes && gearHit(s, o)) lead.push(s);
        else tail.push(s);
      });
    });
    shuffleArr(tail);
    var out = lead.concat(tail);
    if (out.length < want) {
      /* 某维库存不足（库小或下拉太窄），用其它维富余句子补齐一组，缺口照实显示在覆盖行 */
      var spare = [];
      MAIN_DIMS.forEach(function (d) {
        spare = spare.concat(((res.base && res.base[d]) || []).filter(function (s) { return out.indexOf(s) < 0; }));
      });
      shuffleArr(spare);
      out = out.concat(spare.slice(0, want - out.length));
    }
    out = out.slice(0, want);
    /* 20261219 P5：起手别吓人 —— 不管什么难度、什么知识含量，这组前 3 题只摆 ≤7 个词的句子；
       凑不到 3 句短句就把整组按词数从少到多排，保证第一个题尽量短。 */
    var shortL = [], restL = [];
    out.forEach(function (s) {
      var n = (s && s.ans) ? s.ans.length : 99;
      if (n <= 7) shortL.push(s); else restL.push(s);
    });
    if (shortL.length >= 3) {
      out = shortL.concat(restL);
    } else if (shortL.length) {
      out = shortL.concat(restL.sort(function (a, b) { return (a.ans || []).length - (b.ans || []).length; }));
    } else if (out.length && !window.__sqShortWarn) {
      /* 20261219 P5：整组都超过 7 个词，兜底只提示一次 —— 让老板用「搭好架子」的 7 词框架自己拼 */
      window.__sqShortWarn = 1;
      setTimeout(function () {
        say("这组句子都超过 7 个词。想短一点，点上面题型里的「搭好架子」，用 7 个词的框自己拼。", "", true);
      }, 400);
    }
    /* 命中档位保留在最前，其余打乱；下面这个数用于告诉老板这组真的体现了几次 */
    gearFocusHit = lead.filter(function (s) { return out.indexOf(s) >= 0; }).length;
    gearRecent = out.map(function (s) { return String(s.id); }).concat(gearRecent).slice(0, 80);
    return out;
  }
  /* v40：重造一组时，尽量挑还没练过的「你的词」句，别每组开头都是同一句 */
  function ownTplFresh() {
    var need = ownNeed();
    var base = ownTplList(need + 2).filter(qGate);
    var out = base.filter(function (s) { return gearRecent.indexOf(String(s.id)) < 0; });
    if (out.length < need) {
      var ws = (st.fedList || []).filter(function (w) { return typeof w === "string" && w.length >= 2; });
      for (var t = 0; t < 9 && out.length < need; t++) {
        for (var i = 0; i < ws.length && out.length < need; i++) {
          var S = null;
          try { S = ownTplOne(ws[i], t); } catch (e) { S = null; }
          if (S && qGate(S) && gearRecent.indexOf(String(S.id)) < 0 &&
              !out.some(function (x) { return x.id === S.id; })) out.push(S);
        }
      }
    }
    /* 词少、模板都用过时只留一句，别每一组开头都是同一句 */
    if (!out.length) out = base.slice(0, 1);
    return out;
  }
  function buildGear(res, keepDone) {
    res = res || paintGearInfo();
    if (!res.list || !res.list.length) {
      /* 20261223 P1：四维档位筛空了就换考法/考点那条通道兜底，绝不静默留着旧题组 */
      try { if (zkRebuild()) return; } catch (e) {}
      return;
    }
    /* 投喂过的词照旧占前两句；自家造的句子不占四维配额，也不参与长度难度统计 */
    var ownS = ownTplFresh(), ownHead = ownS.slice(0, 2);
    if (ownHead.length > ownNeed()) ownHead = ownHead.slice(0, ownNeed());
    var want = Math.max(4, GEAR_GROUP - ownHead.length);
    var grp = gearGroup(res, want);
    /* 20261223 P1：反过来了 —— 老板要求投喂过的词必须在第 1 题就看见，所以排到最前 */
    if (ownHead.length) grp = ownHead.concat(grp);
    gearRecent = grp.map(function (s) { return String(s.id); }).concat(gearRecent).slice(0, 80);
    gearCover = coverOf(grp); paintCover(gearCover);
    tv.kp = null; tv.tag = null;
    tv.ownNeed = ownHead.length;
    tv.frameMode = 0; tv.frameBak = null;
    tv.list = grp; tv.i = 0; if (!keepDone) tv.done = 0; gstatReset();
    /* 20261220 P4：进度记忆 —— 新组跟上次那组有重叠，就从上次停下的那句接着走 */
    /* 20261221 P4收尾：组是每次随机出的，光靠重叠判断会接力失败（实测 overlap 0），
       所以先把上次那整组还原回来，再跳到上次停下的位置；档位变了就不还原，照常出新组。 */
    try {
      var pg = (st && st.prog) || {};
      var pgs = (pg.group || []).filter(function (x) { return !!x; });
      var gNow = JSON.stringify({ syn: gear.syn, tense: gear.tense, morph: gear.morph, long: gear.long });
      /* 20261222：老存档没有 diff 字段，一律当“档位变了”处理，照常出新组，别把旧档的组顶上来 */
      if (!keepDone && pgs.length >= 4 && pg.gear === gNow && pg.diff === diffIdx()) {
        var box = (window.__SQ && window.__SQ.ALL && window.__SQ.ALL.length) ? window.__SQ.ALL : (res.list || []);
        var byId = {};
        box.forEach(function (x) { byId[String(x.id)] = x; });
        var back = [];
        pgs.forEach(function (id) { var s = byId[String(id)]; if (s) back.push(s); });
        if (back.length >= Math.min(4, pgs.length)) {
          grp = back.slice();
          gearRecent = grp.map(function (s) { return String(s.id); }).concat(gearRecent).slice(0, 80);
          gearCover = coverOf(grp); paintCover(gearCover);
          tv.list = grp;
          tv.i = (pg.i > 0 && pg.i < grp.length) ? pg.i : 0;
        }
      } else if (!keepDone && pgs.length && pg.i > 0 && pg.i < grp.length) {
        var ids = {}, ov = 0;
        grp.forEach(function (x) { ids[String(x.id)] = 1; });
        pgs.forEach(function (x) { if (ids[String(x)]) ov++; });
        if (ov >= 2) tv.i = pg.i;
      }
    } catch (e) {}
    loadQ();
  }
  GEAR_DEF.forEach(function (d) {
    var s = gearSel(d.k);
    if (!s) return;
    s.onchange = function () {
      gear[d.k] = this.value;
      /* 20261215：动了下拉就把当前这组整个换掉，选档排到第 1 句，
         哪怕只是变给老板看，也得当场看见题面变了 */
      gearFocus = (this.value && gearOpt(d.k, this.value).codes) ? d.k : null;
      buildGear(paintGearInfo());
      var o = gearOpt(d.k, gear[d.k]);
      var n = tv.list ? tv.list.length : 0;
      if (!o.codes) {
        say("<b>" + d.name + "</b> 改回「不限」，这组 <b>" + n + "</b> 句按四维保底重出。");
        return;
      }
      var hitN = gearFocusHit;
      say("已按「<b>" + o.t + "</b>」换题：这组 <b>" + n + "</b> 句里有 <b>" + hitN +
        "</b> 句是这一档" + (hitN && lead_ok() ? "，第 1 句就是它" : "") + "。");
      function lead_ok() {
        var s0 = tv.list && tv.list[0];
        return !!(s0 && gearHit(s0, o));
      }
    };
  });
  function paintCrossHint(txt, warn) {
    /* v40：四个下拉框下面不再显示任何说明文字 */
    var box = $("crossHint");
    if (box) { box.className = "crossHint hide"; box.textContent = ""; }
  }

  function bodyWords(S) {
    var out = [];
    S.ans.forEach(function (x) {
      var k = (x.b || x.w).toLowerCase();
      if (WORD_SET[k] && out.indexOf(k) < 0) out.push(k);
    });
    return out;
  }
  function fedCount(S) {
    return bodyWords(S).filter(function (k) { return !!st.fed[k]; }).length;
  }
  function allFed(S) {
    var bs = bodyWords(S);
    if (!bs.length) return true;
    return bs.every(function (k) { return !!st.fed[k]; });
  }


  /* ---------- v19 阶段4D：让你的词真正进句子 ---------- */
  var OWNT_ROT = 0;
  function wordCnOf(k) {
    var i = WORD_SET[k] || {};
    var cn = i.cn || CORE_CN[k] || ((BOOK_SET[k] || {}).cn || "");
    cn = shortCn(String(cn || ""));
    return cn.split(/[;；,，/]/)[0].trim();
  }
  /* 三类模板对可数 / 不可数都成立，中文用自己的词义填 */
  /* v20 阶段5：代词、动词也能各出两句，保证“前两句一定用上你的词” */
  var SUBJ_PRON = { i: 1, you: 1, he: 1, she: 1, it: 1, we: 1, they: 1, we: 1 };
  var OBJ_PRON = { me: 1, him: 1, her: 1, us: 1, them: 1, my: 1, your: 1, his: 1, its: 1, our: 1, their: 1 };

  /* ===== 20261218 原文池：出题只从真题/教材原文取句，现场拼句一律停用 =====
     老板红线：任何位置的造句子不得出现语法错误、单词错误。
     做法：池里的句子全部来自教材对话原文、教材听力原文、高考真题原文，逐字不改；
           出题时只从池里挑，池里查不到就不出题（宁可少题，不出病句）。 */
  var POOL = (window.SENT_POOL && window.SENT_POOL) || { tb: [], ls: [], ex: [] };
  var POOL_IDX = null, POOL_ROT = {}, POOL_SEQ = 0, POOL_BASE2 = null;
  /* 20261221：池子里的 token 常常带句尾标点（fat. / seeds,），建索引和比对前先剥干净。
     以前直接拿 "fat." 当键，导致 fat / mistake 这类词在自有池里"查不到句"。 */
  function poolKey(t) {
    return String(t || "").toLowerCase().replace(/^[^a-z']+/, "").replace(/[^a-z']+$/, "");
  }
  function poolForms(w) {
    var out = {}, k = poolKey(w), i;
    if (!k) return out;
    out[k] = 1;
    try {
      if (window.MORPH) {
        if (!POOL_BASE2) {
          POOL_BASE2 = {};
          for (var f in window.MORPH) {
            if (!Object.prototype.hasOwnProperty.call(window.MORPH, f)) continue;
            var b = window.MORPH[f] && window.MORPH[f].b;
            if (!b) continue;
            (POOL_BASE2[b] || (POOL_BASE2[b] = [])).push(f);
          }
        }
        if (POOL_BASE2[k]) for (i = 0; i < POOL_BASE2[k].length; i++) out[POOL_BASE2[k][i]] = 1;
        if (window.MORPH[k] && window.MORPH[k].b) out[window.MORPH[k].b] = 1;
      }
    } catch (e) {}
    /* 20261219 P1：专名不做规则屈折，China 不跟 Chinas 互认 */
    if (PROPER[k]) return out;
    /* 规则兜底：跑动几个常见屈折，保证 play/played/plays/playing 互认 */
    var stem = k;
    if (/ies$/.test(k) && k.length > 4) stem = k.slice(0, -3) + "y";
    else if (/ied$/.test(k) && k.length > 4) stem = k.slice(0, -3) + "y";
    /* 20261221：只有 boxes / watches / dishes / glasses 这类才按 es 剥。
       cookies / samples / caves / vehicles / teammates 是"词干本来以 e 结尾、只加了 s"，
       以前一律按 es 剥成 cooki / sampl / cav / vehicl，导致这些词在池里查不到句。 */
    else if (/(s|x|z|ch|sh)es$/.test(k) && k.length > 4) stem = k.slice(0, -2);
    else if (/ed$/.test(k) && k.length > 3) stem = k.slice(0, -2);
    else if (/ing$/.test(k) && k.length > 4) stem = k.slice(0, -3);
    else if (/s$/.test(k) && k.length > 2) stem = k.slice(0, -1);
    /* 20261222：形态派生必须给源词设最小长度。
       以前 we 会派生出 wed / wing，be 会派生出 bed，导致 wing / bed 的候选池
       被"In modern times, we..."这类不含目标词的句子占满，出句为空。 */
    if (stem !== k && stem.length >= 3) {
      out[stem] = 1;
      if (/e$/.test(stem)) out[stem + "ing"] = 1;
      if (/y$/.test(stem)) { out[stem.slice(0, -1) + "ies"] = 1; out[stem.slice(0, -1) + "ied"] = 1; }
      out[stem + "s"] = 1; out[stem + "ed"] = 1; out[stem + "ing"] = 1;
      if (stem.charAt(stem.length - 1) === stem.charAt(stem.length - 2)) {
        out[stem.slice(0, -1) + "ed"] = 1; out[stem.slice(0, -1) + "ing"] = 1;
      }
    }
    /* 20261221：上面那套是"把 k 当变形、剥后缀找原形"，只对变形词有用。
       但词表里给的是原形（seed / hundred / cookie），句子里的却是 seeds / hundreds / cookies，
       而 seed / hundred 结尾正好是 ed，被当成过去式剥成 se / hundr，正向形态全丢。
       所以这里再从 k 自己往下生成一层屈折形态，两个方向都兜住。 */
    /* 20261222：正向派生同样要设长度门槛（>=3）。
       we / be / he 这类两字母词不派生，否则 we->wing、be->bed 会把别的句子拉进索引；
       以 e 结尾的短词（see）也不走 drop-e，避免 see->seed 撞真词。 */
    if (k && k.length >= 3) {
      out[k] = 1;
      /* 20261222：cookies / movies / lies 这类是"词干以 e 结尾加 s"，不是 candy 那种 y 变 ies。
         以前 ies 一律倒推成 y，cookies 变 cooky，导致 cookie 在池里查不到句。
         这里把"去 s"的候选一并放进来，两种来源都能命中。 */
      if (/(ies|ied)$/.test(k) && k.length >= 5) out[k.slice(0, -1)] = 1;
      if (/(s|x|z|ch|sh)$/.test(k)) out[k + "es"] = 1;
      else if (/[^aeiou]y$/.test(k)) { out[k.slice(0, -1) + "ies"] = 1; out[k.slice(0, -1) + "ied"] = 1; }
      else out[k + "s"] = 1;
      if (/[^e]e$/.test(k) && k.length >= 4) { out[k + "d"] = 1; out[k.slice(0, -1) + "ing"] = 1; }
      else if (!/e$/.test(k)) { out[k + "ed"] = 1; out[k + "ing"] = 1; }
      if (/[^aeiou][aeiou][^aeiouwxy]$/.test(k)) {
        var dd = k + k.slice(-1); out[dd + "ed"] = 1; out[dd + "ing"] = 1;
      }
    }
    return out;
  }
  function buildPoolIdx() {
    POOL_IDX = {};
    var add = function (key, rec) {
      key = poolKey(key);
      if (!key || key.length < 2) return;
      (POOL_IDX[key] || (POOL_IDX[key] = [])).push(rec);
    };
    var pushOne = function (rec, hasCn) {
      rec.hasCn = !!hasCn;
      var seen = {}, i, t, lt, fs, j;
      for (i = 0; i < rec.t.length; i++) {
        t = rec.t[i];
        if (t === ",") continue;
        lt = poolKey(t);
        if (!lt) continue;
        if (seen[lt]) continue;
        seen[lt] = 1;
        add(lt, rec);
        fs = poolForms(lt);
        for (var f in fs) if (Object.prototype.hasOwnProperty.call(fs, f) && f !== lt) add(f, rec);
      }
    };
    var i;
    for (i = 0; i < (POOL.tb || []).length; i++) pushOne(POOL.tb[i], !!(POOL.tb[i].c || zkCnByEn(POOL.tb[i].e)));
    for (i = 0; i < (POOL.ls || []).length; i++) pushOne(POOL.ls[i], false);
    for (i = 0; i < (POOL.ex || []).length; i++) pushOne(POOL.ex[i], !!(POOL.ex[i].c || zkCnByEn(POOL.ex[i].e)));   /* 真题句带官方中文译文的才算“有中文” */
  }
  function poolSrc(rec) {
    if (rec.y) return "真题 " + rec.y + " 年" + String(rec.a || "").replace(/^年/, "");
    if (rec.b) return "教材 " + rec.b + (rec.u ? " · " + rec.u : "");
    return "原文";
  }
  function poolMakeS(rec, k) {
    var fk = poolForms(k), ans = [], i;
    for (i = 0; i < rec.t.length; i++) {
      var tk = rec.t[i];
      if (tk === ",") { ans.push({ w: ",", r: "PUNC" }); continue; }
      var o = { w: tk, r: i === 0 ? "S" : "" };
      if (fk[poolKey(tk)] === 1) o.b = k;
      ans.push(o);
    }
    POOL_SEQ++;
    return {
      id: "pool-" + k + "-" + POOL_SEQ,
      lv: (typeof tv !== "undefined" && tv) ? tv.lv : 1,
      kp: "", pat: "原文句",
      cn: rec.c || zkCnByEn(rec.e) || "",  /* 20261222：池里没译文就按英文反查 ZK_CN，题面中文栏不再空 */
      point: "这是原话，出处：" + poolSrc(rec),
      src: poolSrc(rec),
      en: rec.e || ans.map(function (x) { return x.w; }).join(" "),
      ans: ans
    };
  }
  /* 总闸：ans 拼回去必须逐字等于池里的原句（逗号块单独算），且句中确实有目标词 */
  function poolGate(S, w) {
    if (!S || !S.ans || S.ans.length < 2) return false;
    var words = 0, hit = false, fk = poolForms(w);
    for (var i = 0; i < S.ans.length; i++) {
      var c = S.ans[i] || {}, t = String(c.w || "");
      if (!t) return false;
      if (t === ",") continue;
      words++;
      if (t.indexOf(" ") >= 0) return false;
      if (fk[poolKey(t)] === 1) hit = true;
    }
    if (words < 2) return false;   /* 20261221：取消 13 词上限，长句照样进出题池 */
    if (!/^[A-Z]/.test(String(S.ans[0].w || ""))) return false;
    return hit;
  }
  /* ===== 20261221 高考版：卷别 × 考点 两道筛，外加文化词只列不考 ===== */
  var ZK_Q = "a";        /* 卷别：a 不限 / q1 新高考Ⅰ / q2 新高考Ⅱ / qn 全国卷 / qbj 北京 / qtj 天津 / qsh 上海 / qzj 浙江 */
  var ZK_PC = "";        /* 考点：空 = 不限，否则取六类之一 */
  try {
    var _zq = localStorage.getItem("zk_q"); if (_zq) ZK_Q = _zq;
    var _zp = localStorage.getItem("zk_pc"); if (_zp) ZK_PC = _zp;
  } catch (e) {}
  var ZK_CUL = (function () {
    var out = {};
    try {
      (window.ZK_CULTURE_WORDS || []).forEach(function (w) { if (w) out[String(w).toLowerCase()] = 1; });
    } catch (e) {}
    return out;
  })();
  function zkRecOk(rec, k) {
    if (ZK_CUL[k]) return false;                    /* 文化词（erhu 这类）只列不考 */
    if (ZK_Q !== "a") {
      var q = String(rec.q || "");
      if (ZK_Q === "r") { if (q !== "r" && q !== "x") return false; }
      else if (q !== ZK_Q) return false;
    }
    if (ZK_PC) {
      var cls = ((window.ZK_EXAM_SIX || {}).cls || {})[k] || "";
      if (cls !== ZK_PC) return false;
    }
    return true;
  }
  /* 从池里给某个词取一句原文；needCn=true 时只取带中文译文的（造句页题干要中文） */
  function poolPick(w, needCn) {
    if (!POOL_IDX) buildPoolIdx();
    var k = poolKey(w), i;
    var cands = POOL_IDX[k];
    if (!cands || !cands.length) return null;
    var fk = poolForms(k), good = [], seenId = {};
    for (i = 0; i < cands.length; i++) {
      var rec = cands[i];
      /* 20261222：中文以前是硬门槛，childhood / stomach / truck 这些词池里明明有真题句，
         只是那句没译文，整个词就被判空。改成软筛：有译文的优先，实在没有也给句。 */
      if (!rec.t || rec.t.length < 2) continue;
      if (!zkRecOk(rec, k)) continue;   /* 20261221：考法 / 考点 / 文化词三道筛 */
      if (seenId[rec.e]) continue;
      seenId[rec.e] = 1;
      good.push(rec);
    }
    if (!good.length) return null;
    /* 20261223：needCn 改成「优先」而不是「硬门槛」——有译文的句子排在前面先挑，
       这个词实在一句译文都没有时才沿用旧行为，词不空着。 */
    if (needCn) {
      var withCn = [];
      for (i = 0; i < good.length; i++) if (good[i].hasCn) withCn.push(good[i]);
      if (withCn.length) good = withCn;
    }
    /* 20261221：难度三档＝句长三档（基础 ≤10 / 中档 11–16 / 偏难 ≥17）。
       本档有句就只出本档；本档真没有，才退到离本档最近的句子顶上，宁可出近档也不空题。 */
    var rg = LEN_RANGE[diffIdx()] || LEN_RANGE[0];
    /* 高考版 20261225：档位单位改成句子字符数，跟 lenBand 口径一致 */
    var _charLen = function (r) {
      if (typeof r.e === "string" && r.e) return r.e.length;
      if (typeof r.en === "string" && r.en) return r.en.length;
      return (r.t && r.t.length) ? String(r.t.join(" ")).length : 0;
    };
    var distOf = function (r) {
      var c = _charLen(r);
      if (c < rg[0]) return rg[0] - c;
      if (c > rg[1]) return c - rg[1];
      return 0;
    };
    var inBand = [], rest = [];
    for (i = 0; i < good.length; i++) {
      if (distOf(good[i]) === 0) inBand.push(good[i]); else rest.push(good[i]);
    }
    inBand.sort(function (a, b) {
      /* 20261226 第一档：句式简单的先出，长度作次要条件 */
      if (diffIdx() === 0) {
        var r = easyRank(easyText(a)) - easyRank(easyText(b));
        if (r) return r;
      }
      return _charLen(a) - _charLen(b);
    });
    rest.sort(function (a, b) { return distOf(a) - distOf(b) || _charLen(a) - _charLen(b); });
    /* 20261222：本档内的句子若全都过不了闸（比如那句本身缺主谓），
       以前整个词就空着；现在退到最近的档再兜一遍，池里有能用的句子就一定用上。 */
    var rot = POOL_ROT[k] || 0, tried = 0, S = null;
    POOL_ROT[k] = rot + 1;
    var n0 = inBand.length;
    for (tried = 0; tried < n0; tried++) {
      S = poolMakeS(inBand[(rot + tried) % n0], k);
      if (S && poolGate(S, k)) return S;
    }
    var cap = Math.min(rest.length, 24);
    for (tried = 0; tried < cap; tried++) {
      S = poolMakeS(rest[tried], k);
      if (S && poolGate(S, k)) return S;
    }
    return null;
  }

  /* 20261218：造句页取句总入口 —— 只从原文池拿，池里没有就不出题。旧的现场拼模板全部停用 */
  function ownTplOne(w, idx) {
    var S = null;
    try { S = poolPick(w, true); } catch (e) { S = null; }
    return (S && poolGate(S, w)) ? S : null;
  }
  /* 20261218：自己投喂的词也必须出对句子 —— 词性查不到、释义念不通、句子站不住的，这条就不出题 */
  function ownSentOk(S, k) {
    if (!S || !S.ans || S.ans.length < 3 || S.ans.length > 6) return false;
    var cn = String(cnOf(S) || "");
    if (!cn) return false;
    if (/[「」]|。。|的的|，。|的。$/.test(cn)) return false;
    if (/[A-Za-z]{2,}/.test(cn)) return false;
    var prev = "", got = false;
    for (var i = 0; i < S.ans.length; i++) {
      var w = String((S.ans[i] || {}).w || "").trim();
      if (!w || w.indexOf(" ") >= 0) return false;
      if (i < S.ans.length - 1 && /[.?!,;:]$/.test(w)) return false;
      if (i > 0 && w.toLowerCase() === prev) return false;
      if (i === 0 && !/^[A-Z]/.test(w)) return false;
      if (w.toLowerCase() === String(k).toLowerCase()) got = true;
      prev = w.toLowerCase();
    }
    return got;
  }
  /* 20261218：旧的现场拼句模板，只留档不调用（保留以便回滚） */
  function ownTplOneTpl(w, idx) {
    var k = String(w).toLowerCase(), cn = wordCnOf(k), pos = posNorm(k);
    /* 20261218：词性查不到、释义是占位符或长到不像一个词，就不给它造 —— 宁可这组少几题 */
    if (!pos) return null;
    if (!cn || /[「」]/.test(cn)) return null;
    if (cn.length > 12) return null;
    /* 20261218：单字释义（叶/盒/刀）套进模板会出「这是我的叶。」这种别扭中文，干脆不造 */
    if (cn.length < 2) return null;
    if (ownNegNeed(k) && !ownHasNeg(cn)) return null;
    if (/[，、。；：…\(\)（）]/.test(cn)) return null;
    var id = "own-" + k + "-" + idx, point = "这句用上你喂的词：" + w, S = null;
    var plural = false;
    try { plural = (typeof svIsPlural === "function" && svIsPlural(k)); } catch (e) { plural = false; }
    var ownCn = cn.replace(/的$/, "");
    if (!ownCn) return null;
    if (pos === "形容词") {
      /* 形容词释义正常是「…的」，去掉「的」才是「它很X」 */
      if (!/的$/.test(cn)) return null;
      if (!OWN_ADJ_SET[ownCn]) return null;
      S = { id: id, lv: tv.lv, pat: "主系表", cn: "它很" + ownCn + "。",
        point: point, kp: tv.kp, ans: [
          { w: "It", r: "S" }, { w: "is", r: "V" },
          { w: "very", r: "Adv" }, { w: w, r: "P", b: k }] };
      return ownSentOk(S, k) ? S : null;
    }
    /* 动词：词表里没有及物性数据，「我每天邀请。」这种必然缺宾语，一律不造 */
    if (pos === "动词") return null;
    if (SUBJ_PRON[k]) {
      var third = (k === "he" || k === "she" || k === "it");
      if (/的$/.test(cn)) return null;
      S = { id: id, lv: tv.lv, pat: "主谓宾", cn: cn + "喜欢这本书。",
        point: point, kp: tv.kp, ans: [
          { w: w, r: "S", b: k }, { w: third ? "likes" : "like", r: "V", b: "like", fm: "s3" },
          { w: "this", r: "Det" }, { w: "book", r: "O" }] };
      return ownSentOk(S, k) ? S : null;
    }
    if (OBJ_PRON[k]) {
      if (/的$/.test(cn)) {
        /* 物主代词：我的 / 你的 → 「我的书很好看」 */
        S = { id: id, lv: tv.lv, pat: "主系表", cn: cn + "书很好看。",
          point: point, kp: tv.kp, ans: [
            { w: w.charAt(0).toUpperCase() + w.slice(1), r: "Det", b: k },
            { w: "book", r: "S" }, { w: "is", r: "V" }, { w: "nice", r: "P" }] };
      } else {
        S = { id: id, lv: tv.lv, pat: "主谓宾", cn: "我喜欢" + cn + "。",
          point: point, kp: tv.kp, ans: [
            { w: "I", r: "S" }, { w: "like", r: "V" }, { w: w, r: "O", b: k }] };
      }
      return ownSentOk(S, k) ? S : null;
    }
    if (pos === "代词" || pos === "副词" || pos === "介词" || pos === "连词" || pos === "限定词" ||
        pos === "数词" || pos === "情态动词" || pos === "感叹词" || pos === "冠词" || pos === "缩写") return null;
    /* 名词位：释义带「的」说明是形容词那套，不往名词位硬塞 */
    if (/的$/.test(cn)) return null;
    /* 20261218：不可数、抽象后缀、过长释义不进「这是我的X」。宁可少出题，不掉一个错句 */
    if (SV_UNCOUNT[k]) return null;
    if (OWN_ABS.test(k)) return null;
    if (cn.length > 6) return null;
    var sgBad = OWN_SG_BAD.test(cn);
    if (sgBad && !plural) return null;
    if (!OWN_NOUN_SET[k]) return null;
    var tpl = idx % 3;
    if (plural) {
      if (tpl === 0) S = { id: id, lv: tv.lv, pat: "主系表", cn: "这些是我的" + cn + "。",
        point: point, kp: tv.kp, ans: [
          { w: "These", r: "S" }, { w: "are", r: "V" },
          { w: "my", r: "Det" }, { w: w, r: "P", b: k, nu: "pl" }] };
      else if (tpl === 1) S = { id: id, lv: tv.lv, pat: "主谓宾", cn: "我喜欢这些" + cn + "。",
        point: point, kp: tv.kp, ans: [
          { w: "I", r: "S" }, { w: "like", r: "V" },
          { w: "these", r: "Det" }, { w: w, r: "O", b: k, nu: "pl" }] };
      else S = { id: id, lv: tv.lv, pat: "主系表", cn: "这些" + cn + "很好。",
        point: point, kp: tv.kp, ans: [
          { w: "These", r: "Det" }, { w: w, r: "S", b: k, nu: "pl" },
          { w: "are", r: "V" }, { w: "nice", r: "P" }] };
      return ownSentOk(S, k) ? S : null;
    }
    if (tpl === 0) S = { id: id, lv: tv.lv, pat: "主系表", cn: "这是我的" + cn + "。",
      point: point, kp: tv.kp, ans: [
        { w: "This", r: "S" }, { w: "is", r: "V" },
        { w: "my", r: "Det" }, { w: w, r: "P", b: k, nu: "sg" }] };
    else if (tpl === 1) S = { id: id, lv: tv.lv, pat: "主谓宾", cn: "我喜欢这个" + cn + "。",
      point: point, kp: tv.kp, ans: [
        { w: "I", r: "S" }, { w: "like", r: "V" },
        { w: "this", r: "Det" }, { w: w, r: "O", b: k, nu: "sg" }] };
    else S = { id: id, lv: tv.lv, pat: "主系表", cn: "这个" + cn + "不错。",
      point: point, kp: tv.kp, ans: [
        { w: "The", r: "Det" }, { w: w, r: "S", b: k, nu: "sg" },
        { w: "is", r: "V" }, { w: "nice", r: "P" }] };
    return ownSentOk(S, k) ? S : null;
  }
  /* 一组里用你的词造的句子：前两句固定保留，剩下的留给后面随机出现 */
  function ownTplList(max) {
    max = max || 4;
    /* 不卡词性：只要喂过、有中文释义，就试着给它造一句（apple 这类词库里查不到词性） */
    var ws = [], seen = {};
    (st.fedList || []).forEach(function (w) {
      if (typeof w !== "string" || w.length < 2) return;
      if (!/^[a-zA-Z'-]+$/.test(w)) return;
      var k = w.toLowerCase();
      if (seen[k]) return; seen[k] = 1;
      ws.push(w);
    });
    if (!ws.length) return [];
    var rot = OWNT_ROT % ws.length; OWNT_ROT++;
    ws = ws.slice(rot).concat(ws.slice(0, rot));
    /* v32：委托卡上还没用上的词先占前两句 —— 卡上写的词，句子就必须用它 */
    var qLeft = {};
    try {
      var qp = questProg();
      (qp.rows || qp.left || []).forEach(function (w) { qLeft[String(w).toLowerCase()] = 1; });
    } catch (e) { qLeft = {}; }
    ws.sort(function (a, b) {
      var qa = qLeft[String(a).toLowerCase()] ? 0 : 1, qb = qLeft[String(b).toLowerCase()] ? 0 : 1;
      if (qa !== qb) return qa - qb;
      /* v24：词库有释义的排前面，查不到释义的靠后兜底 */
      var na = wordCnOf(a.toLowerCase()) ? 0 : 1, nb = wordCnOf(b.toLowerCase()) ? 0 : 1;
      if (na !== nb) return na - nb;
      var ra = RECENT_OWN.indexOf(a.toLowerCase()) < 0 ? 0 : 1;
      var rb = RECENT_OWN.indexOf(b.toLowerCase()) < 0 ? 0 : 1;
      return ra - rb;
    });
    var out = [];
    for (var i = 0; i < ws.length && out.length < max; i++) {
      var S = ownTplOne(ws[i], out.length);
      if (S) out.push(S);
    }
    /* v20 阶段5：只有一个投喂词时，换个模板再补一句，保证前两句一定有你的词 */
    if (out.length < 2 && ws.length) {
      for (var t = 0; t < 3 && out.length < 2; t++) {
        var S2 = ownTplOne(ws[0], t);
        if (S2 && !out.some(function (x) { return x.id === S2.id; })) out.push(S2);
      }
    }
    return out;
  }



  /* v24：刚投喂完 / 刚改完配比，立刻把前两句换成用新词造的句子（正在答前两句就不打断） */
  function refreshOwnHead(priorNew) {
    if (!tv || !tv.list || !tv.list.length) return;
    /* 只有在投喂页喂完词（priorNew）才打断前面两句，其余情况不打断正在答的题 */
    if (!priorNew && tv.i < (tv.ownNeed || 0)) return;
    var base = tv.list.filter(function (s) { return String(s.id || "").indexOf("own-") !== 0; });
    var head = [];
    /* 刚喂进来的词优先占到前两句 */
    if (priorNew) {
      /* v32：委托卡上还没勾掉的词排最前 —— 卡上写什么词，前两句就用什么词 */
      var want = [];
      try { want = questProg().left || []; } catch (e) { want = []; }
      var last = want.map(function (w) { return String(w).toLowerCase(); })
        .concat((st.fedList || []).slice(-4).slice().reverse());
      for (var i = 0; i < last.length && head.length < 2; i++) {
        var S1 = ownTplOne(last[i], head.length);
        if (S1 && !head.some(function (x) { return x.id === S1.id; })) head.push(S1);
      }
    }
    if (head.length < 2) {
      var more = ownTplList(4);
      for (var j = 0; j < more.length && head.length < 2; j++) {
        if (!head.some(function (x) { return x.id === more[j].id; })) head.push(more[j]);
      }
    }
    tv.list = head.concat(base);
    tv.ownNeed = head.length;
  }

  /* ===========================================================
     v36 图一修复：一句一源
     以前委托卡换成新词（cat→man）时，只有卡换了，前两句还是按老词造的，
     于是上面写着「用 man」，底下练的却是 cat 的句子。
     现在三件事一起做：卡换词 → 前两句按新词重造 → 回到第 1 句重画。
  =========================================================== */
  function headWordList() {
    var out = [];
    (tv && tv.list ? tv.list.slice(0, tv.ownNeed || 0) : []).forEach(function (S) {
      var m = String((S && S.id) || "").match(/^own-([a-zA-Z'-]+)-\d+$/);
      if (m) out.push(m[1].toLowerCase());
    });
    return out;
  }
  function headStale() {
    var q;
    try { q = questProg(); } catch (e) { return false; }
    if (!q || !q.left || !q.left.length) return false;
    var hw = headWordList();
    if (!hw.length) return false;
    return q.left.every(function (w) { return hw.indexOf(String(w).toLowerCase()) < 0; });
  }
  function isOwnS(S) { var i0 = String((S && S.id) || ""); return i0.indexOf("own-") === 0 || i0.indexOf("pool-") === 0; }
  /* v40：只造「你的词」那两句，不改 tv —— 供换委托词时局部替换用 */
  function makeHeadPair() {
    var head = [], want = [];
    try { want = questProg().left || []; } catch (e) { want = []; }
    var last = want.map(function (w) { return String(w).toLowerCase(); })
      .concat((st.fedList || []).slice(-4).slice().reverse());
    for (var i = 0; i < last.length && head.length < 2; i++) {
      var S1 = ownTplOne(last[i], head.length);
      if (S1 && !head.some(function (x) { return x.id === S1.id; })) head.push(S1);
    }
    if (head.length < 2) {
      var more = ownTplList(4);
      for (var j = 0; j < more.length && head.length < 2; j++) {
        if (!head.some(function (x) { return x.id === more[j].id; })) head.push(more[j]);
      }
    }
    return head;
  }
  /* v40：换委托词时只把还没练过的新句排到下一句后面，当前句不动、进度不退 */
  function applyHeadSoft() {
    if (!tv || !tv.list || !tv.list.length) return false;
    var head;
    try { head = makeHeadPair(); } catch (e) { return false; }
    if (!head.length) return false;
    var seen = {};
    tv.list.forEach(function (s) { seen[String((s && s.id) || "")] = 1; });
    head = head.filter(function (s) { return !seen[String(s.id || "")]; });
    if (!head.length) return false;
    if (!tv.i) {
      var base0 = tv.list.filter(function (s) { return !isOwnS(s); });
      tv.list = head.concat(base0).slice(0, Math.max(tv.list.length, head.length + 1));
      tv.ownNeed = head.length;
      loadQ();
      return true;
    }
    var keep = tv.list.slice(0, tv.i + 1);                     /* 已答 + 当前这句，原样不动 */
    var rest = tv.list.slice(tv.i + 1).filter(function (s) { return !isOwnS(s); });
    var merged = keep.concat(head, rest);
    if (merged.length > tv.list.length) merged = merged.slice(0, tv.list.length);
    tv.list = merged;
    loadQ();
    return true;
  }
  function resyncHead() {
    if (!tv || !tv.list || !tv.list.length) return false;
    if (tv.i > 0) return applyHeadSoft();
    try {
      var head = makeHeadPair();
      if (head.length) {
        var base = tv.list.filter(function (s) { return !isOwnS(s); });
        tv.list = head.concat(base);
        tv.ownNeed = head.length;
      }
    } catch (e) { return false; }
    tv.i = 0; tv.picked = null;
    loadQ();
    return true;
  }

  /* v42 P1b：题型在这一层落地 —— 换着说换成变式题，其它题型仍用原句，只是格子多几个先给好的词 */
  function tyNow() { return TY_VAL || "natural"; }
  var vrIdx = null;                       /* 换着说时：变化条点过之后，钉住这一种变化（ty 名） */
  var VR_NAME = { subj: "换主语", tense: "换时态", neg: "改否定", morph: "换词形", long: "加长" };
  /* A方案 20261214：一组四句分别覆盖四个下拉知识点 —— 句式 / 时态语态 / 词法 / 加长 */
  var VR_DIM = { subj: "syn", neg: "syn", tense: "tense", morph: "morph", long: "long" };
  function vrPoolOf(dim) {
    var P = window.__variantPool || [], out = [], i;
    for (i = 0; i < P.length; i++) if ((VR_DIM[P[i].ty] || "") === dim) out.push(P[i]);
    return out;
  }
  function vrS(i, S) {
    var P = (window.__variantPool && window.__variantPool.length) ? window.__variantPool : null;
    if (!P) return S;
    var dim = MAIN_DIMS[(i || 0) % MAIN_DIMS.length];
    var pool = vrPoolOf(dim);
    if (!pool.length) { pool = P; dim = "syn"; }
    var q = null, j;
    if (vrIdx) {                            /* 手工钉住某一种变化：这一维里挑那一类 */
      for (j = 0; j < pool.length; j++) if (pool[j].ty === vrIdx) { q = pool[j]; break; }
    }
    if (!q) q = pool[Math.floor((i || 0) / MAIN_DIMS.length) % pool.length];
    if (!q) return S;
    var ex = (q.p || []).slice();
    var d = diffIdx();                    /* 难度也管变式题：挑战档多塞几个干扰词 */
    if (d > 0) {
      var cand = [], k;
      for (j = 0; j < P.length; j++) {
        if (P[j] === q) continue;
        for (k = 0; k < (P[j].p || []).length; k++) {
          var w = P[j].p[k];
          if (cand.indexOf(w) < 0 && (q.t || []).indexOf(w) < 0) cand.push(w);
        }
      }
      shuffleArr(cand);
      cand.slice(0, d).forEach(function (w) { ex.push(w); });
    }
    return {
      id: "vr-" + dim + "-" + q.ty + "-" + q.en,
      kp: "VR", lv: tv.lv,
      cn: q.cn, en: q.en, ask: q.ask, vrTy: q.ty, vrDim: dim,
      pat: "换着说 · " + (VR_NAME[q.ty] || "换一种说法") + "（" + (MAIN_DIM_CN[dim] || "") + "）",
      noLv: 1,
      point: "原句 " + q.en + ". 这句要改成：" + q.t.join(" ") + ".",
      ans: q.t.map(function (w) { return { w: w }; }),
      extraPool: ex
    };
  }
  function cur() {
    var S = tv.list[tv.i];
    if (!S) return S;
    if (tyNow() === "variant") return vrS(tv.i || 0, S);
    return S;
  }

  /* =======================================================
     v27 阶段6-2：松鼠翻未用的词，派一张委托卡
     它只派任务：不判卷、不给分。用上了打勾，全勾完再翻下一张。
  ======================================================= */
  function questTryWord(w) {
    /* 副词/介词这类造不进句子的词不派，免得任务永远完不成 */
    try { return !!(ownTplOne(w, 0) || ownTplOne(w, 1)); } catch (e) { return false; }
  }
  function questCoolSet() {
    var o = {};
    (st.questCool || []).slice(-8).forEach(function (w) { o[String(w).toLowerCase()] = 1; });
    return o;
  }
  function questPick() {
    var cool = questCoolSet(), cand = [], seen = {};
    (st.fedList || []).forEach(function (w) {
      if (typeof w !== "string" || w.length < 2) return;
      if (!/^[a-zA-Z'-]+$/.test(w)) return;
      var k = w.toLowerCase();
      if (seen[k] || cool[k]) return;
      seen[k] = 1;
      if (!questTryWord(w)) return;
      cand.push({ w: w, hit: hitOf(k) });
    });
    if (!cand.length) return [];
    /* 最久没用过的排前面：没被用对过的优先，其次是用得最少的 */
    cand.sort(function (a, b) { return a.hit - b.hit; });
    var out = [];
    cand.forEach(function (c) { if (c.hit === 0 && out.length < 2) out.push(c.w); });
    cand.forEach(function (c) { if (out.length < 2 && out.indexOf(c.w) < 0) out.push(c.w); });
    return out;
  }
  function questProg() {
    var q = st.quest;
    if (!q || !q.ws || !q.ws.length) return { n: 0, all: 0, left: [] };
    var n = 0, left = [];
    q.ws.forEach(function (w) { if (q.done[w]) n++; else left.push(w); });
    return { n: n, all: q.ws.length, left: left };
  }
  /* force=true：上一张全勾完了，把这批词压进冷却，重新翻一张 */
  function questEnsure(force) {
    var q = st.quest;
    if (q && !force) return q;
    if (q && q.ws && q.ws.length && q.ws.every(function (w) { return !!q.done[w]; })) {
      st.questCool = (st.questCool || [])
        .concat(q.ws.map(function (w) { return String(w).toLowerCase(); })).slice(-12);
    }
    var ws = questPick();
    st.quest = ws.length ? { ws: ws, done: {}, at: Date.now() } : null;
    persist();
    return st.quest;
  }
  function questBindBtns() {
    var r = $("questReroll");
    if (r) r.onclick = function () { try { sfx("flip"); } catch (e) {} questEnsure(true); paintQuest(); };
    var f = $("questGoFeed");
    if (f) f.onclick = function () { try { sfx("flip"); } catch (e) {} switchTab("feed"); };
  }
  function paintQuest() {
    var box = $("questCard"); if (!box) return;
    var q = st.quest, p = questProg();
    if (!q || !p.all) {
      /* A方案 20261214：委托卡改成固定入口 —— 没活派也不隐藏，写清为什么 */
      var fed = (st.fedList || []).length;
      box.className = "questCard empty";
      box.innerHTML =
        "<div class='qline'><span class='qttl'>松鼠的委托 · 今天没词可派</span>"
        + "<span class='qprog'>待办 0</span></div>"
        + "<div class='qbody'>"
        + (fed
          ? "窝里这 " + fed + " 个词，要么在冷却、要么还造不进句子，我翻不出活。<br>投喂两个新词，或者点「再翻一遍」。"
          : "窝里还没有词。<br>先去投喂几个词，我才派得出活。")
        + "</div>"
        + "<div class='qfoot'><button class='btn ghost small' id='questReroll'>再翻一遍</button>"
        + "<button class='btn ghost small' id='questGoFeed'>去投喂</button></div>";
      questBindBtns();
      return;
    }
    var done = p.n >= p.all;
    box.className = "questCard" + (done ? " cleared" : "");
    var chips = q.ws.map(function (w) {
      return "<span class='qchip" + (q.done[w] ? " ok" : "") + "'>" + (q.done[w] ? "✓ " : "") + w + "</span>";
    }).join("");
    box.innerHTML =
      "<div class='qline'><span class='qttl'>松鼠的委托 · 这组用上这几个词</span>" +
        "<span class='qprog'>完成度 " + p.n + "/" + p.all + "</span></div>" +
      "<div class='qbody'>" + chips + (done ? "<span style='color:#7f9a5c'>都收好了。</span>" : "") + "</div>" +
      "<i class='qbar'><b style='width:" + Math.round(p.n / p.all * 100) + "%'></b></i>" +
      "<div class='qfoot'><button class='btn ghost small' id='questReroll'>"
      + (done ? "换一批" : "卡住我了，换一批") + "</button></div>";
    questBindBtns();
  }
  /* 这句用上了委托里的词 → 打勾；返回它自己的一句反应（没有就空串） */
  function questHit(S) {
    var q = st.quest;
    if (!q || !q.ws || !q.ws.length) return "";
    var used = {};
    (S.ans || []).forEach(function (t) { var k = String(t.b || t.w || "").toLowerCase(); if (k) used[k] = 1; });
    var m = String(S.id || "").match(/^own-([a-zA-Z'-]+)-\d+$/);
    if (m) used[m[1].toLowerCase()] = 1;
    var got = [];
    q.ws.forEach(function (w) { if (!q.done[w] && used[String(w).toLowerCase()]) { q.done[w] = 1; got.push(w); } });
    if (!got.length) return "";
    persist(); paintQuest();
    var p = questProg();
    if (!p.left.length) return "（把 <b>" + got.join("、") + "</b> 从纸上划掉，纸都收了）";
    return "（在纸上划掉 <b>" + got.join("、") + "</b>，还剩 " + p.left.join("、") + "）";
  }
  /* 进造句页：先亮委托卡，再让它开口 */
  function questShow() {
    questEnsure(false); paintQuest();
    /* v36 图一：进页面先对一次账——卡上的词和前两句不是同一批，就重造 */
    if (headStale()) resyncHead();
    return questProg();
  }
  /* 隔一阵没人动：它翻词仓，念一个还没用上的词（不弹窗、不打断） */
  var qTalkT = 0;
  function questTalkIdle() {
    clearTimeout(qTalkT);
    qTalkT = setTimeout(function () {
      try {
        if (document.hidden || ACT.busy || sleeping || tab !== "train") { questTalkIdle(); return; }
        var p = questProg();
        if (!p.left.length) { questTalkIdle(); return; }
        var w = p.left[0];
        saySoft("（把词仓翻了一遍，抖出 <b>" + w + "</b>）这个你还没用上。<span class='sub'>不急，我搁这儿。</span>", true);
      } catch (e) {}
      questTalkIdle();
    }, 90000);
  }
  document.addEventListener("pointerdown", function () { questTalkIdle(); }, { passive: true });
  document.addEventListener("keydown", function () { questTalkIdle(); }, { passive: true });
  questTalkIdle();

  /* ============ v28 阶段6-3：离开-回来的招呼 / 隔天没来的轻话 ============
     1) 在场时每 30 秒盖一次时间戳（sq_away_at），切后台时再盖一次；
        回来时用「现在 - 最后一次在场」就是它以为你走了多久。
     2) 走得太短（<90 秒）不吭声，免得每切一下都说话；同一场里两次招呼至少隔 2 分钟。
     3) 隔天才打开：开机第一句就轻声提一句上次是哪天，不催不问。 */
  var AWAY_KEY = "sq_away_at", awayLast = 0, awaySaidT = 0;
  try { awayLast = parseInt(localStorage.getItem(AWAY_KEY) || "0", 10) || 0; } catch (e) {}
  function awayMark() { try { localStorage.setItem(AWAY_KEY, String(Date.now())); } catch (e) {} }
  function dayNo(ts) { var d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function daysAgo(ts) { return Math.round((dayNo(Date.now()) - dayNo(ts)) / 86400000); }
  function mdOf(ts) { var d = new Date(ts); return (d.getMonth() + 1) + "/" + d.getDate(); }
  function homeLongLine(ts) {
    var g = daysAgo(ts);
    if (g <= 1) return pickOne([
      "（听见门响就抬头）昨天一走就没回来。<span class='sub'>词仓我没乱动。</span>",
      "（从窝里探出脑袋）昨天没等到你。<span class='sub'>纸还压在窝边。</span>"
    ]);
    if (g <= 3) return pickOne([
      "（抬头）上次见你是 " + mdOf(ts) + "。<span class='sub'>" + g + " 天，我没催。</span>",
      "（抖了抖尾巴上的灰）" + mdOf(ts) + " 到今天了。<span class='sub'>窝还热着。</span>"
    ]);
    return pickOne([
      "（听见门响，慢慢爬起来）上回是 " + mdOf(ts) + "。<span class='sub'>好久。窝还在，词也还在。</span>",
      "（抬头看你半天）" + mdOf(ts) + " 之后你就没来。<span class='sub'>我不问，你来了就行。</span>"
    ]);
  }
  function backLine(ms) {
    var m = ms / 60000;
    if (m < 12) return pickOne([
      "（抬头）回来了。<span class='sub'>刚才这页我看着的。</span>",
      "（爪子扒了下窝边）回来了。<span class='sub'>词仓没动。</span>",
      "（抖了抖尾巴）回来了。<span class='sub'>我还在这儿。</span>"
    ]);
    if (m < 120) return pickOne([
      "（抬头看了看门口）出去了 " + Math.round(m) + " 分钟。<span class='sub'>我把窝顺了一遍。</span>",
      "（慢慢抬头）你走挺久的。<span class='sub'>我不问你干嘛去了。</span>"
    ]);
    return pickOne([
      "（趴在窝边）半天没听见你。<span class='sub'>词还搁在纸上。</span>",
      "（听见门响才坐起来）你这一走，窝都凉了。<span class='sub'>不怪你。</span>"
    ]);
  }
  function awaySay(txt) {
    if (!txt) return;
    if (ACT.busy) { setTimeout(function () { awaySay(txt); }, 1200); return; }
    saySoft(txt, true);
  }
  setInterval(function () { if (!document.hidden) awayMark(); }, 30000);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { awayMark(); awayLast = Date.now(); return; }
    var now = Date.now(), ms = awayLast ? now - awayLast : 0;
    awayLast = now; awayMark();
    paintSleepTimer(); questTalkIdle();
    if (ms < 90000) return;
    if (now - awaySaidT < 120000) return;
    awaySaidT = now;
    if (sleeping) { wake(); return; }
    awaySay(ms >= 86400000 ? homeLongLine(now - ms) : backLine(ms));
  });
  window.addEventListener("pagehide", function () { awayMark(); });

  /* v17 阶段3：出题就给形态 / 语法提示（提示方向，不直接报答案词） */
  function tipForms(S) {
    var out = [], seen = {};
    /* v32：自己造的极简句，词形已经摆在句子位置上，别再按词库瞎猜「复数或三单」 */
    var isOwn = String(S.id || "").indexOf("own-") === 0;
    var ownK = isOwn ? String(S.id).slice(4).replace(/-\d+$/, "") : "";
    (S.ans || []).forEach(function (t) {
      var base = t.b || t.w, fm = t.fm || "", nu = t.nu || "", r = t.r || "", txt = "";
      /* 20261215 句子收尾第3件：提示语改讲义口吻——先给能照做的动作（先说位置/条件），
         破折号后面补一句大白话；句子压到 25 字上下，不用问句、不用课堂腔 */
      if (fm === "s3") txt = "「" + base + "」带 s——主语是单数（I、you 除外）";
      else if (fm === "p") txt = "「" + base + "」用过去式——事情已经发生过";
      else if (fm === "pp") txt = "「" + base + "」用过去分词——have、has、be 后面都是它";
      else if (fm === "ing") txt = "「" + base + "」用 -ing——be 后面、介词后面都这么用";
      else if (nu === "pl") txt = "「" + base + "」变复数——具体数量有意义，做主语就得变";
      else if (nu === "unc") txt = "「" + base + "」不可数——具体数量没意义，永远当单数";
      else if (r === "Aux") txt = "先摆 be 或助动词，动词跟在后面";
      else if (r === "Neg") txt = "这句是否定，否定词别漏";
      else if (isOwn) {
        /* 只点明这句要用的那个词，不猜形态 */
        var tk = String(t.b || t.w || "").toLowerCase();
        if (tk && tk === ownK) {
          /* v36：顺手点明它排在第几个空，上面的中文句和下面的格子一眼能对上 */
          var slotNo = 0;
          (S.ans || []).forEach(function (x, xi) {
            if (!slotNo && String(x.b || x.w || "").toLowerCase() === tk) slotNo = xi + 1;
          });
          /* v44 P1d：搭好架子时这一格可能已经摆在架子上了，别再说"排在第几个空"让人去找 */
          var isLocked = slotNo && tv.lockIdx && tv.lockIdx.indexOf(slotNo - 1) >= 0;
          txt = "这句必须用上你给的「" + tk + "」" + (slotNo
            ? (isLocked ? "——它已经在第 " + slotNo + " 个格里摆好了，不用你动" : "——它排在第 " + slotNo + " 个空")
            : "");
        }
        if (txt && !seen[txt]) { seen[txt] = 1; out.push(txt); }
        return;
      }
      else {
        var m = (window.MORPH && MORPH[String(t.w).toLowerCase()]) || null;
        var f = m ? m.f : "";
        if (f === "comp") txt = "这里用比较级——两个在一块儿比";
        else if (f === "sup") txt = "这里用最高级——三个以上里挑一个";
        else if (f === "ed") txt = "这里用过去式或过去分词——已经发生过";
        else if (f === "s") txt = "这里用复数或三单——看主语是多数还是一个";
        else if (f === "ing") txt = "这里用 -ing——be 后面、介词后面都用它";
      }
      if (txt && !seen[txt]) { seen[txt] = 1; out.push(txt); }
    });
    return out;
  }

  function paintTip(S) {
    var box = $("qTip"); if (!box) return;
    var lv = diffIdx(), fm = tipForms(S);
    var point = (S.point || "").replace(/\s+/g, " ").trim();
    var order = (S.hint && (S.hint.order || S.hint.aux)) || "";
    var head = "", more = "";
    /* 20261215 第5件：任何难度都不超过 7 条（硬顶），并按分档控制。
       从句（kp 以 L4- 开头，提示池本来就长）：入门 头4条 + 点开2条 = 6；常练 3；挑战 2。
       其他句式：入门 头3条 + 点开2条 = 5；常练 2；挑战 1（沿用第3件的档位）。
       最后有一道兜底截断：任何路径拼出来超过 7 条，直接砍到 7 条。 */
    var isClause = /^L4-/.test(String((S && S.kp) || ""));
    var TIP_SHOW = isClause ? [4, 3, 2] : [3, 2, 1];
    var TIP_MAX = 7;
    var tipN = TIP_SHOW[lv];
    if (tipN == null) tipN = 1;
    var headList = fm.slice(0, tipN);
    if (lv === 0) {
      head = headList.length ? headList.join("；") : (order || point || "先找主语，再按顺序把词摆成一句话。");
      var ex = [];
      if (point && point !== head) ex.push(point);
      if (order && order !== head) ex.push(order);
      more = ex.join("；");
    } else if (lv === 1) {
      head = headList.length ? headList.join("；") : ("这句按「" + (S.pat || "学过的句式") + "」摆");
      more = "";
    } else {
      head = headList.length ? headList.join("；") : "这句考「" + (S.pat || point || "学过的句式") + "」";
      more = "";
    }
    /* 7 条硬顶：防止以后提示池变长把某条路径顶破 */
    var _splitT = function (t) {
      return String(t || "").split("；").map(function (x) { return x.trim(); }).filter(function (x) { return !!x; });
    };
    var _allT = _splitT(head).concat(_splitT(more));
    if (_allT.length > TIP_MAX) { head = _allT.slice(0, TIP_MAX).join("；"); more = ""; }
    /* v32：自己造的那类句子，提示已经把「要用上哪个词」说全了，别再折叠出重复的第二行 */
    if (String(S.id || "").indexOf("own-") === 0 && fm.length <= 1 && more && more.indexOf(point.slice(0, 6)) === 0) more = "";
    more = (more || "").trim();
    head = (head || "").trim();
    box.className = "qTip" + (head || more ? "" : " hide");
    box.innerHTML = "<i>提示</i>" + head +
      (more ? "<span class='tap'>（点开）</span><span class='more'>" + more + "</span>" : "");
    box.onclick = function () { if (more) box.classList.toggle("open"); };
    /* 只给验收用：记下这一句实际给出的提示条数，便于全库统计（不影响界面） */
    if (window.__SQ) window.__LASTTIP = { head: head, more: more, lv: lv, isClause: isClause, kp: String((S && S.kp) || "") };
  }

  /* =======================================================
     v42 P1b：搭好架子 —— 长句先给几个方向词
     连词（and/but/because…）先摆、介词短语整段摆、时间地点补够。
     锁住的格子点不掉，对应词块也不在池子里重复出现。
  ======================================================= */
  /* =======================================================
     v45 P1e：搭好架子 = 句子可以长，留给你的空按难度来
     ① 空数是「最多填几个空」，不是「句子最多几个词」
     ② 现在：入门 2 个 / 常练 5 个 / 挑战 9 个（20261215 第3件把档位反过来了，原先是 9/7/5）
     ③ 想少填也行：没填的格子由我按正确答案补上，自己至少填 1 个
  ======================================================= */
  /* A方案 20261214：搭架子的空数改成老板要的「我填几个词」—— 入门 9 / 常练 7 / 挑战 5 */
  /* 20261215 句子收尾第3件：上面这版是反的（难度越高、留给自己的空越少 = 先给好的词越多）。
     改成入门 2 / 常练 5 / 挑战 9：入门架子摆满只补 2 个，挑战几乎全靠自己摆。
     「至少留 1 个空」的兜底不动。 */
  /* 20261217 B方案（老板拍板）：只限「你自己填进架子的词」。
     入门：最多 7 个；难度升上去（常练/挑战）留的空不能少于 7 个。
     句子词数下限跟着空数走：要留 N 个空，句子至少 N+1 个词。 */
  var FRAME_MAXW = 7;                 /* 入门档上限：你自己填的空最多 7 个 */
  var FRAME_LEAVE_MAX = [7, 9, 11, 13];   /* 各档最多留几个空（难度越高留得越多） */
  var FRAME_LEAVE_MIN = [1, 5, 8, 10];    /* 各档最少留几个空（常练/挑战不少于 7） */
  function frameLockN(S) {
    var n = (S && S.ans ? S.ans.length : 0);
    if (n < 3) return 0;                        /* 太短，锁完就没空可填 */
    var dm = diffIdx() || 0;
    var dmax = FRAME_LEAVE_MAX[dm] || 7, dmin = FRAME_LEAVE_MIN[dm] || 1;
    var leave = Math.min(dmax, n - 1);          /* 至少留 1 个空让他自己动手 */
    if (leave < dmin) leave = Math.min(dmin, n - 1);
    if (leave < 1) leave = 1;
    return n - leave;                           /* 其余全是先给好的方向词 */
  }
  /* 这一档要留够空，句子最少得有几个词 */
  function frameMinWords() {
    var dm = diffIdx() || 0;
    return Math.max([11, 9, 10, 12][dm] || 8, (FRAME_LEAVE_MIN[dm] || 1) + 1);
  }

  var LOCK_CONJ = { and: 1, but: 1, because: 1, if: 1, when: 1, so: 1, or: 1, after: 1, before: 1, than: 1, that: 1, while: 1, until: 1 };
  var LOCK_PREP = { in: 1, on: 1, at: 1, with: 1, for: 1, of: 1, from: 1, under: 1, near: 1, by: 1, behind: 1, about: 1, into: 1, over: 1 };
  var LOCK_ADV = { today: 1, yesterday: 1, tomorrow: 1, now: 1, early: 1, late: 1, fast: 1, here: 1, there: 1, every: 1, always: 1, often: 1, usually: 1, sometimes: 1, tonight: 1, again: 1, together: 1 };
  var LOCK_DET = /^(the|a|an|his|her|my|our|their|your|its|this|that|these|those|all|some|many|much)$/i;

  function lockPlan(S) {
    var ans = S.ans || [], n = ans.length, take = [], mark = {}, i, j, w;
    /* v44 P1d：难度只管干扰词数量和知识点选型，不再决定锁几个词 */
    var isFrame = (tyNow() === "frame");
    var max;
    if (isFrame) {
      max = frameLockN(S);                      /* 搭好架子：按这句的中文字数给 */
    } else {
      if (n < 8) return take;                   /* 自然出句只对长句递方向词 */
      max = Math.min(2, n - 2);
    }
    if (max < 1) return take;
    var low = function (k) { return String(ans[k].w || "").toLowerCase(); };
    for (i = 1; i < n - 1 && take.length < max; i++) {        /* 一档：连词 */
      w = low(i);
      if (LOCK_CONJ[w] && !mark[i]) { mark[i] = 1; take.push(i); }
    }
    for (i = 1; i < n && take.length < max; i++) {            /* 二档：介词短语整段 */
      if (mark[i]) continue;
      w = low(i);
      if (!LOCK_PREP[w]) continue;
      var seg = [i], k = i + 1;
      if (k < n && LOCK_DET.test(String(ans[k].w || ""))) { seg.push(k); k++; }
      if (k < n) seg.push(k);
      for (j = 0; j < seg.length && take.length < max; j++) {
        if (!mark[seg[j]]) { mark[seg[j]] = 1; take.push(seg[j]); }
      }
      i = k - 1;
    }
    for (i = n - 1; i >= 1 && take.length < max; i--) {       /* 三档：时间/地点状语 */
      if (mark[i]) continue;
      if (LOCK_ADV[low(i)]) { mark[i] = 1; take.push(i); }
    }
    /* v44 P1d：短句里没有连词也没有介词短语，上面三档一个都挑不到 —— 那就按位置补，
       动词 / 表语 / 宾语 / 副词优先，保证架子上真的有词，不出现「选了搭架子却空着」 */
    if (isFrame && take.length < max) {
      var cand = [], role, sc;
      for (i = 1; i < n; i++) {
        if (mark[i]) continue;
        role = String((ans[i] && ans[i].r) || "");
        sc = (role === "V" || role === "P" || role === "O" || role === "Adv") ? 2
          : ((role === "S" || role === "Aux" || role === "Det") ? 0 : 1);
        cand.push({ i: i, s: sc, back: n - i });
      }
      cand.sort(function (a, b) { return (b.s - a.s) || (a.back - b.back); });
      for (j = 0; j < cand.length && take.length < max; j++) {
        mark[cand[j].i] = 1; take.push(cand[j].i);
      }
    }
    take.sort(function (a, b) { return a - b; });
    return take.slice(0, max);
  }

  function applyLock(S) {
    tv.lockIdx = [];
    if (!S || S.vrTy) return;                      /* 换着说本身只改一处，不再锁 */
    if (tyNow() !== "frame" && S.ans.length < 8) return;
    var plan = lockPlan(S);
    for (var k = 0; k < plan.length; k++) {
      var si = plan[k];
      for (var q = 0; q < tv.pool.length; q++) {
        if (!tv.pool[q].locked && !tv.pool[q].used && tv.pool[q].w === S.ans[si].w) {
          tv.pool[q].used = true; tv.pool[q].locked = true;
          tv.picked[si] = q; tv.lockIdx.push(si); break;
        }
      }
    }
  }

  function paintDir(S) {
    var bar = $("dirBar"); if (!bar) return;
    var ty = tyNow(), html = "";
    if (ty === "variant" && S && S.ask) {
      html = "<b>换着说</b>｜" + S.ask +
        "　<span class='orig'>原句：" + S.en + ".</span>";
    } else if (tv.lockIdx && tv.lockIdx.length) {
      var ws = tv.lockIdx.map(function (k) {
        var c = tv.pool[tv.picked[k]]; return "<b>" + (c ? c.w : "") + "</b>";
      });
      var empty = S.ans.length - tv.lockIdx.length;
      var head = (ty === "frame") ? "<b>搭好架子</b>｜" : "<b>这句偏长</b>｜";
      /* 20261215 第3件：讲义口吻——先说摆好了哪几个，再说剩几个空要自己填 */
      html = head + "已经摆好的词：" + ws.join("、") +
        "<span class='gave'>（不用你动）</span>，你补剩下 <b>" + empty + "</b> 个空。";
    }
    bar.className = "dirBar" + (html ? "" : " hide");
    bar.innerHTML = html;
  }

  function paintVar(S) {
    var box = $("varBar"); if (!box) return;
    if (tyNow() !== "variant" || !S || !S.vrTy) { box.className = "varBar hide"; box.innerHTML = ""; return; }
    box.innerHTML = [["subj", "换主语"], ["neg", "改否定"], ["tense", "换时态"], ["morph", "换词形"], ["long", "加长"]].map(function (it) {
      return "<span class='varChip" + (S.vrTy === it[0] ? " on" : "") + "' data-v='" + it[0] + "'>" + it[1] + "</span>";
    }).join("");
    box.className = "varBar";
  }

  /* v45 P1e：搭架子的备选池 —— 不再按词数筛句子（3 个词以上都能搭），
     先用当前知识点、再同级、最后全库，尽量别连着出同骨架的句子 */
var FRAME_GROUP = 10;
function frameShortPool(n) {
  n = n || FRAME_GROUP;
  var kp = tv.kp || "", lv = String(kp).slice(0, 2), all = ALL;
  var a = [], b = [], c = [];
  all.forEach(function (q) {
    if (!q || q.vrTy || (q.ans || []).length < 3) return;
    if (kp && q.kp === kp) a.push(q);
    else if (lv && String(q.kp || "").slice(0, 2) === lv) b.push(q);
    else c.push(q);
  });
  shuffleArr(a); shuffleArr(b); shuffleArr(c);
  /* 同一批里别连着出同骨架的句子（如「我/她/我们参观那所学校」），先每种一句，不够再放宽 */
  var pool = a.concat(b, c), out = [], taken = {};
  /* 20261222：真题句没有中文，骨架键改用英文前 3 个词，否则所有句子键都是空的，一批只出 1 句 */
  function keyOf(q) {
    var cn = String(q.cn || "").replace(/[^\u4e00-\u9fa5]/g, "");
    if (cn) return cn.slice(-5);
    var en = String(q.en || (q.ans || []).map(function (b) { return b.w; }).join(" "));
    return en.toLowerCase().replace(/[^a-z ]/g, "").split(/\s+/).slice(0, 3).join(" ");
  }
  [1, 2, 999].forEach(function (cap) {
    if (out.length >= n) return;
    var cnt = {};
    out.forEach(function (q) { var k = keyOf(q); cnt[k] = (cnt[k] || 0) + 1; });
    for (var i = 0; i < pool.length && out.length < n; i++) {
      var q = pool[i], k = keyOf(q);
      if (taken[k + "#" + i]) continue;
      if ((cnt[k] || 0) >= cap) continue;
      cnt[k] = (cnt[k] || 0) + 1;
      taken[k + "#" + i] = 1;
      out.push(q);
    }
  });
  return out;
}
function frameOwnHead(minW) {
  /* A方案：自有词造的句子本来就短，搭架子留 9/7/5 个空用不上它，够长才放 */
  var mw = minW || 0;
  var src = (tv.frameBak && tv.frameBak.list) || tv.list || [], out = [];
  src.forEach(function (q) {
    if (String(q.id || "").indexOf("own-") !== 0) return;
    if ((q.ans || []).length < mw) return;
    out.push(q);
  });
  return out.slice(0, 2);
}
function frameRebuild() {
  /* A方案：要留 9/7/5 个空，句子就得够长 —— 先算这一档最少要几个词 */
  var minW = frameMinWords();
  var hardLo = (FRAME_LEAVE_MIN[diffIdx() || 0] || 1) + 1;   /* 长度硬下限：不能短到空不够 */
  var own = frameOwnHead(minW);
  /* v45 P1e：先按上面四个下拉框组一组（每档保底 2 句），搭架子下也照样按四档出，
     不够再拿备选池按知识点补，缺口照实摆着，不跨档硬凑 */
  var grp = [];
  try { grp = gearGroup(paintGearInfo(), FRAME_GROUP) || []; } catch (e) { grp = []; }
  /* A方案：这一档够长的句子不够一组，就从全库里按四档轮流补够长的，别硬凑短句 */
  (function () {
    /* 20261221：搭架子照样保留，只是上限取消 —— 长句正是它的主场 */
    var okLen = function (q) { return q && !q.vrTy && (q.ans || []).length >= minW; };
    var got = grp.filter(okLen).length;
    if (got >= FRAME_GROUP) return;
    var have = {};
    grp.forEach(function (q) { have[String(q.id)] = 1; });
    var byDim = {};
    ALL.forEach(function (q) {
      if (!okLen(q)) return;
      if (have[String(q.id)]) return;
      var d = mainDim(q) || "other";
      (byDim[d] = byDim[d] || []).push(q);
    });
    MAIN_DIMS.forEach(function (d) { if (byDim[d]) shuffleArr(byDim[d]); });
    var round = 0, added = true;
    while (grp.length < FRAME_GROUP + 4 && added && round < 8) {
      added = false;
      MAIN_DIMS.forEach(function (d) {
        var arr = byDim[d] || [];
        if (arr.length > round) { grp.push(arr[round]); added = true; }
      });
      round++;
    }
  })();
  /* v45 P1e：难度越高越偏好长句。只在同一档内部把长句提前，不淘汰任何句子，
     这样四档每档 2–3 句的比例不会被长句筛选搞乱 */
  (function () {
    var pos = {};
    grp.forEach(function (q, i) { var d = mainDim(q) || "other"; (pos[d] = pos[d] || []).push(i); });
    Object.keys(pos).forEach(function (d) {
      var idxs = pos[d];
      var qs = idxs.map(function (i) { return grp[i]; });
      qs.sort(function (x, y) {
        var lx = ((x.ans || []).length >= minW) ? 0 : 1, ly = ((y.ans || []).length >= minW) ? 0 : 1;
        if (lx !== ly) return lx - ly;
        return (y.ans || []).length - (x.ans || []).length;
      });
      idxs.forEach(function (i, k) { grp[i] = qs[k]; });
    });
  })();
  /* A方案：入门留 9 空就得 10 词以上，常练 8 词，挑战 6 词；超过 13 词的怪句一律不要。
     某档够长的句子太少就放宽一档，绝不让题目空着 */
  var okAt = function (lo) {
    var lo2 = Math.max(lo, hardLo);            /* 放宽也不许短到「空不够」 */
    return function (q) { return q && !q.vrTy && (q.ans || []).length >= lo2; };   /* 20261221：长句照样搭架子 */
  };
  var pick = grp.filter(okAt(Math.max(3, minW - 1)));
  if (pick.length < 6) pick = grp.filter(okAt(Math.max(3, minW - 3)));
  if (pick.length < FRAME_GROUP) {
    var more = frameShortPool(FRAME_GROUP * 2).filter(function (q) {
      return okAt(Math.max(3, minW - 3))(q) && pick.indexOf(q) < 0;
    });
    pick = pick.concat(more.slice(0, FRAME_GROUP - pick.length));
  }
  tv.list = own.concat(pick);
  tv.ownNeed = own.length;
  tv.i = 0;
  loadQ();
}
function frameEnter() {
  tv.frameBak = { list: tv.list ? tv.list.slice() : null, i: tv.i || 0 };
  tv.frameMode = 1;
  frameRebuild();
}
function frameLeave() {
  if (!tv.frameMode) return;
  tv.frameMode = 0;
  /* 切回自然出句/换着说：把原来这一组的句子和进度还回去 */
  if (tv.frameBak && tv.frameBak.list && tv.frameBak.list.length) {
    tv.list = tv.frameBak.list;
    tv.i = Math.min(tv.frameBak.i || 0, Math.max(0, tv.list.length - 1));
  }
  tv.frameBak = null;
}
/* v45 P1e：搭架子不再挑短句 —— 3 个词以上都能搭，长句才用得上这个题型 */
function framePick() {
  var L = tv.list || [];
  for (var j = tv.i; j < L.length; j++) {
    var q = L[j];
    if (q && !q.vrTy && (q.ans || []).length >= 3) {
      if (j !== tv.i) { var t = L[tv.i]; L[tv.i] = L[j]; L[j] = t; }
      return true;
    }
  }
  return false;
}
function frameNoShort() {
  tv.picked = []; tv.pool = []; tv.lockIdx = [];
  $("cn").textContent = "这一组没有能搭架子的句子";
  $("pat").innerHTML = "";
  $("stepTxt").textContent = "第 " + ((tv.i || 0) + 1) + " / " + ((tv.list || []).length) + " 句 · 已练 " + (tv.done || 0) + " 句";
  $("slots").innerHTML = "";
  $("pool").innerHTML = "";
  var db = $("dirBar"); if (db) { db.className = "dirBar hide"; db.innerHTML = ""; }
  $("qTip").innerHTML = "搭好架子要 <b>3 个词以上</b> 的句子，这一组一句都没有。<br>" +
    "<span style='color:#a89684'>点下面「换一批」挑别的句子，或者把题型换回「自然出句」。</span>";
  var bc = $("btnCheck"); if (bc) bc.disabled = true;
  var bf = $("barFill"); if (bf) bf.style.width = "0%";
  var an = $("answer"); if (an) an.className = "answer";
}
function loadQ() {
    /* v45 P1e：搭好架子 —— 句子多长都行，只控制留几个空（最多 5 个） */
    if (tyNow() === "frame") {
      if (!tv.frameMode) { frameEnter(); return; }
      if (!framePick()) { frameNoShort(); return; }
    } else if (tv.frameMode) { frameLeave(); }
    var S = cur(); if (!S) return;
    /* B方案 20261215 兜底：候选阶段之外再拦一道，这一句过不了检查就往后顺延，坏句不上屏 */
    try {
      var qSkip = 0;
      var svOk = function (x) {                       /* 20261224：句式硬伤闸门（拼回原文/词块/语法铁错） */
        try { return !(window.SV && window.SV.gate) || window.SV.gate(x).ok; } catch (e) { return true; }
      };
      while (S && tv.i + 1 < tv.list.length && qSkip < 15 && (!qGate(S) || !svOk(S))) {
        qSkip++; tv.i++; S = tv.list[tv.i];
      }
    } catch (qErr) {}
    if (!S) return;
    tv.picked = new Array(S.ans.length).fill(null);
    tv.tries = 0;
    tv.slotFail = {};
    tv.autoIdx = []; tv.autoText = {}; tv.aim = null;   /* v45 P1e：换题别把上一题“自动补空”的标记带过来 */
    var pool = [];
    /* A线：词块带上册次，造句里也看得出来这个词来自哪一册 */
    var bkOf = function (w) { var b = BOOK_SET[String(w).toLowerCase()]; return b ? b.bk : ""; };
    S.ans.forEach(function (t) { pool.push({ w: t.w, own: st.fed[t.w.toLowerCase()] ? 1 : 0, bk: bkOf(t.b || t.w) }); });
    /* v42 P1b：换着说自己带候选词，不再拿主库干扰词拼 */
    var distr = (S.extraPool && S.extraPool.length) ? S.extraPool.slice() : buildDistract(S);
    distr.forEach(function (w) { pool.push({ w: w, own: st.fed[String(w).toLowerCase()] ? 1 : 0, bk: bkOf(w) }); });
    shuffleArr(pool);
    tv.pool = pool;
    applyLock(S);                                  /* 搭好架子：先把方向词摆进格子 */

    if (S.lv) tv.lv = S.lv;                       /* 四档混出：层级标签跟着这句本身的层级走 */
    /* 20261222 真题句没有中文译文：题面写清“暂无译文”，并把出处（年份）挂上去，每句都能看到来源 */
    $("cn").textContent = cnOf(S) || ("出处：" + (S.src || ""));
    /* 20261224：中文题面天生标不出句式（如中文“休息的次数要比你想象的多”对应的英文是祈使句），
       这里从标准答案反推「要造什么句子」，直接摆在中文下面，学生不用猜。 */
    (function () {
      var wb = $("wantBar"); if (!wb) return;
      var tg = (window.SV && window.SV.tagOf) ? window.SV.tagOf(S) : null;
      if (tg && tg.line) { wb.textContent = tg.line; wb.classList.remove("hide"); }
      else { wb.textContent = ""; wb.classList.add("hide"); }
    })();
    paintTip(S);
    var fedHit = bodyWords(S).filter(function (k) { return st.fed[k]; });
    fedHit.forEach(function (k) { gstat.own[k] = 1; });
    $("pat").innerHTML = "<span>" + (S.noLv ? "" : (LV_TAG4[tv.lv] || "")) + "</span><span>" + S.pat + "</span>" +
      "<span class='dimTag'>命中 " + dimTagOf(S) + "</span>" +
      (fedHit.length ? "<span class='fed'>🫘 " + fedHit.join(" ") + "</span>"
        : (String(S.id || "").indexOf("own-") === 0
          ? "<span class='fed'>🫘 " + (String(S.id).split("-")[1] || "") + "</span>" : ""));
    var _cum = (st.prog && parseInt(st.prog.total, 10)) || 0;
    $("stepTxt").textContent = "第 " + (tv.i + 1) + " / " + tv.list.length + " 句 · 已练 " + tv.done + " 句" +
      (_cum ? " · 累计 " + _cum + " 句" : "") +
      (String(S.id || "").indexOf("own-") === 0 ? " · 🎯 这句用上了你喂的词" : "");
    $("barFill").style.width = (tv.list.length ? (tv.i / tv.list.length * 100) : 0) + "%";
    $("answer").classList.remove("show");
    $("slots").className = "slots";
    var bc = $("btnCheck");
    bc.textContent = "对一下"; bc.className = "btn main"; bc.disabled = false; bc.onclick = judge;
    $("btnReset").disabled = false;
    paintDir(S); paintVar(S);
    /* 20261220 P4：这一句连同整组 id 落盘，下次进同一个地址就能接着来 */
    progSave(tv.i, S.id, tv.list.map(function (x) { return x.id; }));
    renderSlots(); renderPool();
  }

  function renderSlots() {
    var box = $("slots"); box.innerHTML = "";
    tv.picked.forEach(function (pi, idx) {
      var d = document.createElement("div");
      if (pi === null) {
        var at = (tv.autoText || {})[idx];
        if (at) {
          /* v45 P1e：池子里没有这个词可调，直接按答案把字摆进来 */
          d.className = "slot filled auto";
          d.textContent = at; d.dataset.w = at;
          d.title = "这个空你没填，我按答案补的";
          d.onclick = function () {
            delete tv.autoText[idx];
            tv.autoIdx = (tv.autoIdx || []).filter(function (k) { return k !== idx; });
            sfx("pop"); renderSlots(); renderPool();
          };
        } else {
          /* 20261218：空格能点 —— 先点这个空，再点下面的词，词就填到这儿 */
          d.className = "slot empty" + ((tv.aim === idx) ? " aim" : "");
          d.title = "先点这个空，再点下面的词块，就填到这个空里";
          d.onclick = function () {
            tv.aim = (tv.aim === idx) ? null : idx;
            sfx("pop"); renderSlots();
          };
        }
      }
      else if ((tv.lockIdx || []).indexOf(idx) >= 0) {
        /* v42 P1b：先给好的方向词，灰底虚线，点不掉 */
        d.className = "slot filled locked"; d.textContent = tv.pool[pi].w;
        d.dataset.w = tv.pool[pi].w;   /* P1c：格子里摆着的词也能长按收 */
        d.title = "先给好的方向词，不用你动；长按可收进词库";
        d.onclick = function () { say("这个方向词已经摆好了，不用动它。"); };
      }
      else {
        d.className = "slot filled" + (((tv.autoIdx || []).indexOf(idx) >= 0) ? " auto" : "");
        d.textContent = tv.pool[pi].w;
        d.dataset.w = tv.pool[pi].w;
        if ((tv.autoIdx || []).indexOf(idx) >= 0) d.title = "这个空你没填，我按答案补的";
        d.onclick = function () {
          tv.picked[idx] = null; tv.pool[pi].used = false;
          tv.autoIdx = (tv.autoIdx || []).filter(function (k) { return k !== idx; });
          sfx("pop"); renderSlots(); renderPool();
        };
      }
      box.appendChild(d);
    });
  }
  function renderPool() {
    var box = $("pool"); box.innerHTML = "";
    tv.pool.forEach(function (c, idx) {
      var d = document.createElement("div");
      d.className = "chunk" + (c.used ? " used" : "") + (c.locked ? " locked" : "");
      d.dataset.w = c.w;   /* P1c：长按这个词块就把它收进词库 */
      d.textContent = c.w;
      if (c.own) {
        var ow = document.createElement("i");
        ow.className = "myw"; ow.textContent = "🫘";
        ow.title = "你投喂过的词";
        d.appendChild(ow);
      }
      if (c.bk) {
        var bt = document.createElement("i");
        bt.className = "bk";
        bt.textContent = c.bk;
        bt.title = (BOOK_META[c.bk] || c.bk) + " 分册词";
        d.appendChild(bt);
      }
      d.onclick = function () {
        if (c.locked) { say("这个方向词已经摆在格子里了，不用你动。"); return; }
        if (c.used) return;
        /* 20261218：点过空位就填那个空；没点过就补第一个空 */
        var e = -1;
        if (tv.aim != null && tv.picked[tv.aim] === null && (tv.lockIdx || []).indexOf(tv.aim) < 0) e = tv.aim;
        if (e < 0) e = tv.picked.indexOf(null);
        if (e < 0) { say("格子满了，先点上面的词块撤一个下来。"); return; }
        tv.picked[e] = idx; c.used = true; tv.aim = null;
        sfx("pop");
        $("slots").className = "slots";
        renderSlots(); renderPool();
      };
      box.appendChild(d);
    });
  }

  function judge() {
    var S = cur();
    if (tv.picked.indexOf(null) >= 0 && tyNow() === "frame") {
      /* v45 P1e：搭架子允许少填 —— 空着的格子我按正确答案补上，至少自己填 1 个 */
      /* 只算真正自己填的格：先给好的方向词不算你的功劳 */
      var filled = 0, autos = [];
      for (var i2 = 0; i2 < tv.picked.length; i2++) {
        if (tv.picked[i2] !== null) {
          if ((tv.lockIdx || []).indexOf(i2) < 0) filled++;
          continue;
        }
        var want = String(S.ans[i2].w).toLowerCase(), got = -1, gotLoose = -1;
        for (var q2 = 0; q2 < tv.pool.length; q2++) {
          var c2 = tv.pool[q2];
          if (c2.used) continue;
          if (c2.w === S.ans[i2].w) { got = q2; break; }
          if (gotLoose < 0 && String(c2.w).toLowerCase() === want) gotLoose = q2;
        }
        if (got < 0) got = gotLoose;
        if (got >= 0) { tv.pool[got].used = true; tv.picked[i2] = got; autos.push(i2); }
        else { tv.autoText[i2] = S.ans[i2].w; autos.push(i2); }
      }
      if (filled === 0) { say("一个空都没填。至少自己填一个词，再对一下。"); return; }
      tv.autoIdx = autos; tv.selfN = filled;
      renderSlots(); renderPool();
    }
    if (tv.picked.indexOf(null) >= 0 && tyNow() !== "frame") { say("还有格子空着，先把它填上。"); return; }
    /* v45 P1e：没填的格按正确答案算，只判你自己填过的 */
    var pick = tv.picked.map(function (pi, i3) { return (pi === null) ? { w: S.ans[i3].w } : tv.pool[pi]; });
    /* 20261218：判题不看大小写 —— 句首大写、专名大写一律不算错，只把要大写的那个词说一句 */
    var sameIgn = function (a, b) { return String(a == null ? "" : a).toLowerCase() === String(b == null ? "" : b).toLowerCase(); };
    if (pick.every(function (c, i) { return sameIgn(c.w, S.ans[i].w); })) {
      var caseAt = -1;
      for (var ca = 0; ca < pick.length; ca++) { if (pick[ca].w !== S.ans[ca].w) { caseAt = ca; break; } }
      win(S);
      if (caseAt >= 0) setTimeout(function () { say("对。这儿要大写：<b>" + S.ans[caseAt].w + "</b>。"); }, 700);
      return;
    }
    /* 20261215：整句只有 is / was 一处不同，其余完全一致 —— 两个说法语法上都成立（强调句 It is/was ... that），判过 */
    var dif = [], di;
    for (di = 0; di < pick.length; di++) if (!sameIgn(pick[di].w, S.ans[di].w)) dif.push(di);
    var beFlip = dif.length === 1 && (function () {
      var a = String(pick[dif[0]].w).toLowerCase(), b = String(S.ans[dif[0]].w).toLowerCase();
      return (a === "is" && b === "was") || (a === "was" && b === "is");
    })();
    if (beFlip) {
      win(S);
      setTimeout(function () { say("这题 is / was 都成立，你拼的不算错。标准写法是 <b>" + S.ans[dif[0]].w + "</b>，记一下就行。"); }, 620);
      return;
    }
    lose(S, pick);
  }

  /* ---------- v9 时态 ↔ 汉语对照（只说人话，不讲术语） ---------- */
  var TZ_RULE = {
    "L2-1": "英语靠动词本身（第三人称单数加 -s），汉语动词一个字不动，时间靠「每天、总是」这类词。",
    "L2-2": "汉语动词不变，加个「了」，再靠「昨天、上周」这类词把时间钉住。",
    "L2-3": "这个过去式是背下来的形态，汉语还是那个「了」。",
    "L2-4": "英语用 will + 原形，汉语说「会 / 要」。",
    "L2-5": "英语 be going to + 原形，说的是打算；汉语说「打算 / 要」。",
    "L2-6": "英语 be + -ing，汉语在动词前加「正在」。",
    "L2-7": "汉语靠「过」或「已经…了」。「买过」是有过这回事，「买了」只是过去某一次——完成时更像「买过」。"
  };
  function tzOf(S) {
    var r = TZ_RULE[S.kp] || "";
    if (!r) return "";
    var parts = [];
    (S.ans || []).forEach(function (t) {
      if (t.b && t.w && t.b.toLowerCase() !== t.w.toLowerCase() && parts.length < 2) parts.push(t.b + "→" + t.w);
    });
    return (parts.length ? "<b>" + parts.join("</b>、<b>") + "</b>，" : "") + r;
  }
  var TZ_STYLE = "color:#8a7a68";

  /* v14 P2：判对 → 格子依次点亮 + 场上同名词块就地升级 */
  function litSlots() {
    var ss = document.querySelectorAll("#slots .slot");
    for (var i = 0; i < ss.length; i++) (function (el, i) {
      setTimeout(function () {
        el.classList.remove("lit");
        void el.offsetWidth;
        el.classList.add("lit");
      }, i * 90);
    })(ss[i], i);
  }
  function refreshChips(popMap) {
    var cs = document.querySelectorAll(".chip[data-w]");
    for (var i = 0; i < cs.length; i++) {
      var el = cs[i], w = String(el.getAttribute("data-w")).toLowerCase();
      if (!popMap || popMap[w] == null) continue;
      var n = popMap[w];
      var tier = coneTier(n);
      el.classList.remove("cone-raw", "cone-ripe", "cone-gold");
      el.classList.add(tier);
      el.setAttribute("data-hit", String(n));
      var ic = el.querySelector(".cone");
      if (ic) ic.title = "用对过 " + n + " 次";
      el.classList.remove("cone-pop", "cone-flip");
      void el.offsetWidth;
      /* 刚变熟：翻个面；刚变金：亮一下 */
      var anim = tier === "cone-gold" ? "cone-pop" : (tier === "cone-ripe" ? "cone-flip" : "cone-pop");
      el.classList.add(anim);
      setTimeout(function (e, a) { return function () { e.classList.remove(a); }; }(el, anim), 520);
    }
  }

  function win(S) {
    var xwWas = !!tv.xwNudged; tv.xwNudged = 0;
    var popMap = {};
    var grew = hitUp(S.ans, popMap);
    var goldNew = 0;
    Object.keys(popMap).forEach(function (k) { if (popMap[k] === GOLD_AT) goldNew++; });
    st.energy += 3; persist(); tv.done++;
    progDone(S.id);   /* 20261220 P4：练成一句就记一笔，换地址/关页面都不丢 */
    gstat.ok++; if (tv.tries === 0) gstat.okFirst++;
    /* 20261224 光辉岁月：造对一句就记进句迹 */
    try { if (window.GLORY) window.GLORY.onWin(S); } catch (e) {}
    litSlots(); refreshChips(popMap);
    $("slots").className = "slots ok";
    /* 20261224 甲方案：松鼠自己挪回去过关的，别把“站位跟真题不一样”的红标留在屏幕上 */
    if (xwWas) { try { var _qt = $("qTip"); if (_qt) { _qt.className = "qTip"; _qt.innerHTML = ""; _qt.onclick = null; } } catch (e) {} }
    combo.n++;
    var head = (tv.tries === 0) ? pickOne(WIN_CLEAN) : (xwWas ? pickOne(XW_WIN) : pickOne(WIN_AGAIN));
    var bonus = "", sname = "ok";
    if (combo.n === 3) { bonus = "<br>" + pickOne(WIN_COMBO3); starRain(10); sname = "ok3"; }
    else if (combo.n >= 5 && combo.n % 5 === 0) { bonus = "<br>" + pickOne(WIN_COMBO5).replace("{n}", combo.n); starRain(16); actPlay("spin", 860); sname = "great"; }
    var tz = (tv.lv === 2 && tv.i % 3 === 0) ? tzOf(S) : "";
    var ripeTip = coneTipHtml(grew, goldNew);
    /* v27 阶段6-2：这句正好用上了委托里的词，就地划掉 */
    var qline = "";
    try { qline = questHit(S); } catch (e) { qline = ""; }
    var fillNote = (tv.autoIdx && tv.autoIdx.length)
      ? "<br><span style='color:#8a7a68'>这题你自己填了 " + (tv.selfN || 0) +
        " 个，另外 " + tv.autoIdx.length + " 个我按答案补上了。想多练就多留几个空给自己。</span>" : "";
    saySoft("<b>" + head + "</b> " + S.point + ripeTip + (qline ? "<br>" + qline : "") + fillNote +
      (tz ? "<br><span style='" + TZ_STYLE + "'><b>时态</b>｜" + tz + "</span>" : "") + bonus, true,
      "praise", head + (bonus ? "。" + bonus.replace(/<[^>]+>/g, "") : ""));
    sfx(sname);
    if (combo.n !== 3 && !(combo.n >= 5 && combo.n % 5 === 0)) { elBody.setAttribute("class", "happy"); resetMood(1600); }
    var bc = $("btnCheck");
    bc.textContent = "下一句 →"; bc.className = "btn next"; bc.onclick = next;
    $("btnReset").disabled = true;
  }

  function lose(S, pick) {
    tv.tries++; st.energy += 1; persist();
    combo.n = 0;
    $("slots").className = "slots bad";
    sfx("soft");
    tilt("L", 1800);

    /* v20 阶段5：所有不对的位置一次算清，不再只盯第一格 */
    var wrongs = [], wi;
    for (wi = 0; wi < S.ans.length; wi++) { if (!pick[wi] || pick[wi].w !== S.ans[wi].w) wrongs.push(wi); }
    var diff = wrongs.length ? wrongs[0] : 0;
    /* 20261224 光辉岁月：造错一句就记进句迹，并带上「该填什么 / 填成了什么」用来归因 */
    try {
      if (window.GLORY) {
        window.GLORY.onLose(S, wrongs.map(function (i) {
          return { i: i, want: (S.ans[i] && S.ans[i].w) || "", got: (pick[i] && pick[i].w) || "" };
        }));
      }
    } catch (e) {}
    var A = S.ans[diff], U = pick[diff], msg = "", tag = "";
    /* 20261224 甲：词全挑对、只是站位不一样 —— 这条路不写“坑在”，也不判对 */
    var oo = xwOrderOnly(S, pick);
    var ca = {}, cu = {};
    S.ans.forEach(function (t) { ca[t.w] = (ca[t.w] || 0) + 1; });
    pick.forEach(function (t) { cu[t.w] = (cu[t.w] || 0) + 1; });
    var sameOrder = Object.keys(ca).every(function (k) { return ca[k] === cu[k]; });
    /* v23：自己词造的句子没有 hint 字段，统一兜底，避免判题时报错 */
    var H = S.hint || {};

    /* v23：错两处以上且词都选对 → 先讲整体顺序，不再只盯某一格 */
    if (wrongs.length >= 2 && sameOrder) {
      tag = "L" + tv.lv;
      msg = (H.order ? H.order + " " : "") + "第 " + wrongs.map(function (i) { return i + 1; }).join("、") + " 格位置不对，整句重排。先说谁，再说做什么，最后说对象，这样就可以了。";
    }

    if (!msg && A.b && U.w.toLowerCase().indexOf(A.b.toLowerCase().slice(0, 3)) === 0) {
      if (A.r === "V" || A.r === "Aux") { tag = "L" + tv.lv; msg = H.fm || H.s3 || H.past || H.pp || H.ing || H.be || H.base || ""; }
      else { tag = "L3"; msg = A.nu === "pl" ? (H.pl || "") : (A.nu === "unc" ? (H.unc || "") : ""); }
    }
    if (!msg && (A.r === "V" || A.r === "Aux")) { tag = "L" + tv.lv; msg = H.be || H.s3 || H.past || H.pp || H.ing || H.aux || H.base || H.modal || ""; }
    if (!msg && (A.r === "S" || A.r === "O" || A.r === "A")) {
      if (A.nu === "pl") { tag = "L3"; msg = H.pl || ""; }
      else if (A.nu === "unc") { tag = "L3"; msg = H.unc || ""; }
    }
    if (!msg && A.r === "Det")  { tag = "L3"; msg = H.art || H.det || H.the || H.qty || ""; }
    if (!msg && A.r === "Q")    { tag = "L1"; msg = H.q || H.order || ""; }
    if (!msg && A.r === "Neg")  { tag = "L1"; msg = H.neg || ""; }
    if (!msg && A.r === "T")    { tag = "L1"; msg = H.there || ""; }
    if (!msg && A.r === "Conj") { tag = "L" + tv.lv; msg = H.order || H.conj || ""; }
    if (!msg && A.r === "Adv")  { tag = "L1"; msg = H.imp || ""; }
    /* v20 阶段5：错两处以上且词都对 → 直接按整体顺序讲，不再一格一格挤牙膏 */
    if (!msg && wrongs.length >= 2 && sameOrder) {
      tag = "L" + tv.lv;
      msg = (H.order ? H.order + " " : "") + "第 " + wrongs.map(function (i) { return i + 1; }).join("、") + " 格位置不对，整句重排。先说谁，再说做什么，最后说对象，这样就可以了。";
    }
    if (!msg) {
      tag = "L" + tv.lv;
      msg = sameOrder ? (H.order || "词都选对了，是摆放的顺序不对。主语先站，其余的跟着它排。") : "这一格该放另一个词块。先定主干，再放剩下的。";
    }
    if (!msg) msg = S.point;

    /* v12 P1：同一格连错几次 → 三档反应；换了格子就重新计 */
    if (!tv.slotFail) tv.slotFail = {};
    Object.keys(tv.slotFail).forEach(function (k) { if (+k !== diff) tv.slotFail[k] = 0; });
    var sn = (tv.slotFail[diff] || 0) + 1;
    tv.slotFail[diff] = sn;
    var left = 3 - tv.tries;
    var tier = sn >= 3 ? 3 : (sn === 2 ? 2 : 1);
    var outOfTries = (left <= 0);
    if (outOfTries) tier = 3;
    /* 20261220 P4：红标那块直接写「错在哪」—— 三档都给，讲义口吻 */
    var _sw = S.ans.map(function (t) { return t.w; });
    if (oo && !outOfTries) {
      paintTell(oo.pair
        ? "词你都挑对了，是 <b>" + oo.word + "</b> 和 <b>" + oo.other + "</b> 的先后跟真题对调了。"
        : "词你都挑对了，只是 <b>" + oo.word + "</b> 站的先后跟真题不一样。");
    } else {
      paintWrong((outOfTries || tier >= 3)
        ? xwFill(XW_WHY.STRUCT, 0, xwStruct(_sw))
        : lightHint(diff, A, sameOrder, wrongs, isImpS(S)));
    }

    /* 先让那一格自己动一下，再让松鼠跑过去指；v20 起所有错格都标出来 */
    wrongs.forEach(function (wj) {
      var c2 = $("slots").children[wj];
      if (!c2) return;
      var main = (wj === diff);
      c2.classList.remove("err", "soft", "shake", "pushback", "dropback");
      c2.classList.add(main ? (tier >= 3 ? "err" : "soft") : "soft");
      void c2.offsetWidth;
      c2.classList.add(main ? (tier >= 2 ? "pushback" : "shake") : "shake");
      if (main && PB_MODE === 0 && tier < 3) c2.classList.add("dropback");
    });
    window.SQCREW && window.SQCREW.fly((wrongs && wrongs.length ? wrongs : [diff]).slice(0, 3), tier);
    /* B 版：动画播完后把错词块真的收回词池 */
    if (PB_MODE === 1 && tier < 3 && !oo) setTimeout(function () { pushBackSlot(diff); }, 480);

    /* v9：先指出真做对的地方，不对的地方再给针对性解释；没做对就不硬夸 */
    /* v45 P1e：只报你自己填的那几格，锁定的和自动补的不掺进来 */
    var okWords = [], n = 0, _skip = {};
    (tv.lockIdx || []).forEach(function (k) { _skip[k] = 1; });
    (tv.autoIdx || []).forEach(function (k) { _skip[k] = 1; });
    for (var j = 0; j < S.ans.length; j++) {
      if (_skip[j]) continue;
      n++;
      if (pick[j].w === S.ans[j].w) okWords.push(pick[j].w);
    }
    if (!n) { n = S.ans.length; for (var j2 = 0; j2 < n; j2++) { if (pick[j2].w === S.ans[j2].w) okWords.push(pick[j2].w); } }
    var r = okWords.length;
    var good = "";
    if (r > 0) {
      good = "<br><span style='color:#4f8a4a'>✔ 对了 " + r + "/" + n + " 个" +
        (r <= 3 ? "（" + okWords.slice(0, 3).join(" ") + "）" : "") +
        (wrongs.length >= 2 ? "，还有 <b>" + wrongs.length + "</b> 处位置要调。"
          : (r === n - 1 ? "，就差 <b>" + S.ans[diff].w + "</b> 这一格。" : "。")) + "</span>";
    }
    var tz = (tv.lv === 2) ? tzOf(S) : "";

    if (outOfTries) {
      var t3 = pickOne(LOSE_T3);
      $("ansEn").textContent = S.ans.map(function (t) { return t.w; }).join(" ").replace(/^./, function (c) { return c.toUpperCase(); }) + (S.end || ".");
      $("ansPt").textContent = S.point;
      $("answer").classList.add("show");
      say("<b>" + t3 + "</b><br>这句是 —— <b>" + $("ansEn").textContent + "</b>" + good +
        (tz ? "<br><span style='" + TZ_STYLE + "'>时态｜" + tz + "</span>" : ""), "sad", false,
        "comfort", t3 + "这句是 " + $("ansEn").textContent + "。");
      var bc = $("btnCheck");
      bc.textContent = "下一句 →"; bc.className = "btn next"; bc.onclick = next;
      $("btnReset").disabled = true;
    } else if (tier === 1 && oo && xwCanMove(oo)) {
      /* 20261224 甲：词全挑对、只是站位不一样 —— 只说真题怎么摆，挪回去让他自己再对一下 */
      sfx("tick");
      resetMood(1400);
      say("<b>词你都挑对了。</b><br>" +
        (oo.pair
          ? "真题这句里，<b>" + oo.word + "</b> 跟 <b>" + oo.other + "</b> 的先后是反的。"
          : "真题这句里，<b>" + oo.word + "</b> " + xwWhere(S, oo) + "。") +
        "<br>我先挪回去，你再点一下「对一下」。", null, false);
      setTimeout(function () {
        if (xwNudge(oo)) say("挪好了。再点一下「对一下」。", null, false);
      }, 1000);
    } else {
      /* 二档：还是这一格 —— 松鼠自己出声，把原因说短一点 */
      var t2 = pickOne(LOSE_T2);
      say("<b>" + t2 + "</b><br><span style='color:#8a7663'>【" + (LV_TAG[tag] || "") + "】" + lightHint(diff, A, sameOrder, wrongs, isImpS(S)) + "</span>" + good +
        "<br><span style='color:#a89684'>还有 " + left + " 次机会。</span>", null, false,
        "anim", t2);
      resetMood(1800);
    }
  }

  function gstatHtml() {
    var n = tv.list.length, ok = gstat.ok, first = gstat.okFirst;
    var own = Object.keys(gstat.own);
    var l1 = "这一组 <b>" + n + "</b> 句走完了";
    var l2;
    if (ok === n && first === n) l2 = "每一句都是一次就摆对的。";
    else if (ok === n) l2 = "全摆对了，有几句子多试了两遍，值得。";
    else if (first > 0) l2 = "一次就摆对 <b>" + first + "</b> 句，另外 <b>" + (n - first) + "</b> 句多磨了几下，也是学会了。";
    else l2 = "这几句磨得久一点，回头再走一遍会顺很多。";
    var l3 = own.length ? ("用上了你的词：<b>" + own.join("</b>、<b>") + "</b>") : "";
    return l1 + "<br>" + l2 + (l3 ? "<br><span style='color:#8a7a68'>" + l3 + "</span>" : "");
  }

  function next() {
    tv.i++;
    if (tv.i >= tv.list.length) {
      var sumHtml = gstatHtml();
      /* 20261224 光辉岁月：一轮走完，记一份草稿等老板决定存不存 */
      try { if (window.GLORY) window.GLORY.onRoundEnd(gstat.ok, gstat.okFirst, tv.list.length); } catch (e) {}
      tv.i = 0;
      /* v40：一组走完就换新的一组句子，不再原地重放同一批 */
      try { buildGear(paintGearInfo(), true); } catch (e) { loadQ(); }
      say(sumHtml + "<br><span style='color:#a89684'>下面这一组是新的句子。</span>" +
        "<br><span style='color:#a89684'>刚才练的是：" + gearDesc() + "</span>", "happy");
      resetMood(1800);
      return;
    }
    /* v27 阶段6-2：上一张委托全勾完了 → 它翻下一张；词仓翻不出新的，就把这张留着 */
    var qpOld = questProg();
    if (qpOld.all && !qpOld.left.length) {
      var qPrev = st.quest;
      questEnsure(true);
      var qpNew = questProg();
      if (!qpNew.all) { st.quest = qPrev; persist(); }
      paintQuest();
      /* v36 图一：新委托派下来 → 前两句当场按新词重造，别让卡上和练习句各说各话 */
      if (!qpNew.all || !applyHeadSoft()) loadQ();
      say("下一句。");
      setTimeout(function () {
        if (qpNew.all) say("（又翻出 " + qpNew.left.join("、") + "）这张也搁这儿了。");
        else say("词仓里的我都划完一轮了。<span class='sub'>再喂几个词，我接着翻。</span>");
      }, 1400);
    } else {
      loadQ(); say("下一句。");
    }
  }

  $("btnCheck").onclick = judge;
  $("btnReset").onclick = function () {
    var S0 = cur();
    tv.picked = new Array(S0.ans.length).fill(null);
    tv.pool.forEach(function (c) { c.used = false; c.locked = false; });
    applyLock(S0);                       /* v42 P1b：撤回不清方向词，照样先摆好 */
    $("slots").className = "slots";
    paintDir(S0);
    renderSlots(); renderPool(); say("都撤回来了，重新摆。");
  };

  /* v42 P1b：换着说的方向条 —— 点一下就换一处，题目跟着主区变，全程不跳页 */
  (function () {
    var vb = $("varBar");
    if (!vb) return;
    vb.addEventListener("click", function (e) {
      var el = e.target;
      while (el && el !== vb && !el.getAttribute("data-v")) el = el.parentNode;
      if (!el || el === vb) return;
      var v = el.getAttribute("data-v");
      vrIdx = v || null;
      loadQ();
      var bar = $("dirBar");
      if (bar) {
        bar.className = bar.className.replace(/\s*flash/g, "") + " flash";
        setTimeout(function () { bar.className = bar.className.replace(/\s*flash/g, ""); }, 620);
      }
    });
  })();

  $("btnShuffle").onclick = function () {
    if (tyNow() === "frame" && tv.frameMode) {
      sfx("tick");
      var L0 = tv.list || [], nx = -1;
      for (var j0 = (tv.i || 0) + 1; j0 < L0.length; j0++) {
        if (L0[j0] && !L0[j0].vrTy && (L0[j0].ans || []).length >= 3) { nx = j0; break; }
      }
      if (nx < 0) { frameRebuild(); say("这一批过完了，换了一批新句子。"); return; }
      tv.i = nx; loadQ();
      return;
    }
    /* v24：换顺序时前两句（你的词）钉在原位，只洗后面的 */
    var head = tv.list.slice(0, tv.ownNeed || 0), rest = tv.list.slice(head.length);
    for (var i = rest.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
    for (var h = head.length - 1; h > 0; h--) { var q = Math.floor(Math.random() * (h + 1)); var tt = head[h]; head[h] = head[q]; head[q] = tt; }
    tv.list = head.concat(rest);
    tv.i = 0; loadQ();
    say("顺序换了（前两句还是用你的词），这 <b>" + tv.list.length + "</b> 句再来一遍。");
  };


  /* ---------- 20261221 高考版：考法 / 考点 两张卡片 ---------- */
  /* 20261225 高考版：句子不带题型标记，考法卡改成按卷别筛（八项不变） */
  var ZK_Q_OPT = [["a", "不限"], ["q1", "新高考Ⅰ"], ["q2", "新高考Ⅱ"], ["qn", "全国卷"],
    ["qbj", "北京"], ["qtj", "天津"], ["qsh", "上海"], ["qzj", "浙江"]];
  var ZK_P_OPT = [["", "不限"], ["语法功能词", "语法功能词"], ["题干指令词", "题干指令词"],
    ["听力场景词", "听力场景词"], ["写作常用词", "写作常用词"], ["阅读常考词", "阅读常考词"],
    ["高频实词", "高频实词"]];
  function zkQCount() {
    /* 20261225 高考版：卷别数字 = 这一档里真能出题的句子数（有中文译文才出得了题） */
    var c = {}, arr = (typeof ALL !== "undefined" && ALL) ? ALL : [], i;
    for (i = 0; i < arr.length; i++) {
      var q = String(arr[i].q || "u");
      c[q] = (c[q] || 0) + 1;
    }
    c._all = arr.length;
    return c;
  }
  function zkPCount() {
    var c = {}, cls = ((window.ZK_EXAM_SIX || {}).cls) || {}, k;
    for (k in cls) c[cls[k]] = (c[cls[k]] || 0) + 1;
    return c;
  }
  function paintZkCap() {
    var boxQ = $("zkQRow"), boxP = $("zkPRow"), qc = zkQCount(), pc = zkPCount();
    if (boxQ) {
      boxQ.innerHTML = "";
      ZK_Q_OPT.forEach(function (o) {
        var n = (o[0] === "a") ? (qc._all || 0) : (qc[o[0]] || 0);
        var el = document.createElement("span");
        el.className = "tyChip" + (ZK_Q === o[0] ? " on" : "");
        el.textContent = o[1] + " " + n;
        if (!n) { el.style.opacity = ".38"; el.style.textDecoration = "line-through"; }
        el.onclick = function () {
          if (!n) { say("「<b>" + o[1] + "</b>」这一档真题里没有可用句子，换一档。"); return; }
          ZK_Q = o[0];
          try { localStorage.setItem("zk_q", ZK_Q); } catch (e) {}
          paintZkCap(); zkRefresh();
          say("卷别换成 <b>" + o[1] + "</b>：这组题按 <b>" + n + "</b> 句里挑。");
        };
        boxQ.appendChild(el);
      });
    }
    if (boxP) {
      boxP.innerHTML = "";
      ZK_P_OPT.forEach(function (o) {
        var n = o[0] === "" ? Object.keys(pc).reduce(function (a, k) { return a + pc[k]; }, 0) : (pc[o[0]] || 0);
        var el = document.createElement("span");
        el.className = "tyChip" + (ZK_PC === o[0] ? " on" : "");
        el.textContent = o[1] + " " + n;
        if (!n) { el.style.opacity = ".38"; el.style.textDecoration = "line-through"; }
        el.onclick = function () {
          if (!n) return;
          ZK_PC = o[0];
          try { localStorage.setItem("zk_pc", ZK_PC); } catch (e) {}
          paintZkCap(); zkRefresh();
          say("考点换成 <b>" + o[1] + "</b>：只出这一类词的题。");
        };
        boxP.appendChild(el);
      });
    }
    var qn = ZK_Q_OPT.filter(function (o) { return o[0] === ZK_Q; })[0];
    if ($("mixSum")) $("mixSum").textContent = "卷别·" + (qn ? qn[1] : "不限");
    if ($("gearSum")) $("gearSum").textContent = ZK_PC ? ("考点·" + ZK_PC) : "考点·不限";
  }
  /* 换考法 / 考点后立刻换一批题，不能让标签变了题没变 */
  /* ===========================================================
     20261223 P1：老板投喂的词、选的考法、选的考点，必须在第 1 题就看见 ——
     单独开一条组题通道，不再借四维档位那套组题（那套根本不看考法/考点）。
     =========================================================== */
  function zkWsOf(S) {
    var out = [];
    ((S && S.ans) || []).forEach(function (c) {
      var k = String((c && c.w) || "").toLowerCase().replace(/[^a-z'\-]/g, "");
      if (k) out.push(k);
    });
    return out;
  }
  function zkTypeOk(S) {
    if (!S) return false;
    if (ZK_Q === "a") return true;
    var q = String(S.q || "");
    if (ZK_Q === "r") return (q === "r" || q === "x");   /* 阅读也收 x 题 */
    return q === ZK_Q;
  }
  function zkPointOk(S) {
    if (!ZK_PC) return true;
    var cls = ((window.ZK_EXAM_SIX || {}).cls || {}), ws = zkWsOf(S), i;
    for (i = 0; i < ws.length; i++) if (cls[ws[i]] === ZK_PC) return true;
    return false;
  }
  function zkCand(needType, needPoint) {
    var out = [], i;
    for (i = 0; i < ALL.length; i++) {
      var S = ALL[i];
      if (!S || !S.ans || !S.ans.length) continue;
      if (needType && !zkTypeOk(S)) continue;
      if (needPoint && !zkPointOk(S)) continue;
      out.push(S);
    }
    return out;
  }
  function zkRebuild() {
    var n = (typeof GEAR_GROUP === "number" && GEAR_GROUP > 0) ? GEAR_GROUP : 10;
    var grp = [], used = {}, fed = [], i, j, t;
    /* 1) 投喂词先占第一句：优先真题原句，其次库里任意一句带这个词的 */
    var feeds = [];
    try { feeds = (st.fedList || []).slice(); } catch (e) { feeds = []; }
    feeds = feeds.filter(function (w) { return typeof w === "string" && w.length >= 2; }).reverse();
    for (i = 0; i < feeds.length && grp.length < 2; i++) {
      var S = null;
      try { S = ownTplOne(feeds[i], 0); } catch (e) { S = null; }
      if (!S) { try { S = ownTplOne(feeds[i], 1); } catch (e) { S = null; } }
      if (S && !used[String(S.id)]) { used[String(S.id)] = 1; grp.push(S); fed.push(feeds[i]); }
    }
    /* 2) 按考法 / 考点补满；句数不够再逐级放宽，绝不静默留着旧题组 */
    var tries = [[1, 1], [1, 0], [0, 0]];
    for (t = 0; t < tries.length && grp.length < n; t++) {
      var cand = zkCand(!!tries[t][0], !!tries[t][1]).filter(function (x) { return !used[String(x.id)]; });
      if (!cand.length) continue;
      var fresh = cand.filter(function (x) { return gearRecent.indexOf(String(x.id)) < 0; });
      var src = (fresh.length >= (n - grp.length)) ? fresh.slice() : cand.slice();
      shuffleArr(src);
      for (j = 0; j < src.length && grp.length < n; j++) {
        var s2 = src[j];
        if (used[String(s2.id)]) continue;
        used[String(s2.id)] = 1;
        grp.push(s2);
      }
    }
    if (!grp.length) return false;
    /* 3) 从第 1 句重新开始 */
    tv.list = grp; tv.i = 0; tv.done = 0;
    tv.kp = null; tv.tag = null; tv.frameMode = 0; tv.frameBak = null;
    tv.ownNeed = fed.length;
    gstatReset();
    gearRecent = grp.map(function (x) { return String(x.id); }).concat(gearRecent).slice(0, 80);
    try { gearCover = coverOf(grp); paintCover(gearCover); } catch (e) {}
    try { tv.picked = null; } catch (e) {}
    try { loadQ(); } catch (e) { return false; }
    return true;
  }
  function zkRefresh() {
    try {
      if (tv.frameMode) { frameRebuild(); return; }
      /* 20261223 P1：换考法 / 考点一律按新口径重出一组，第 1 题就对得上 */
      if (zkRebuild()) return;
      if (tv.list && tv.list.length) { refreshOwnHead(); buildGear(paintGearInfo()); return; }
      loadQ();
    } catch (e) {}
  }

  /* ---------- 配比交互 ---------- */
  if ($("gearHead")) {
    $("gearHead").onclick = function () {
      var c = $("gearCard");
      if (!c) return;
      c.classList.toggle("open");
    };
  }
  $("mixHead").onclick = function () {
    var c = $("mixCard");
    var open = !c.classList.contains("open");
    c.classList.toggle("open", open);
    mixAuto = open;
  };
  try { paintZkCap(); } catch (e) {}
  if ($("mixRange")) {
    $("mixRange").oninput = function () {
      mix.v = Math.max(0, Math.min(100, parseInt(this.value, 10) || 0));
      paintMix();
    };
    $("mixRange").onchange = function () {
      try { localStorage.setItem("sq_mix", String(mix.v)); } catch (e) {}
      paintMix();
      if (tv.list && tv.list.length) { loadQ(); }
      var d = DIF[diffIdx()];
      say("配比调好了：<b>" + d.name + "</b>，每题 " + d.dis + " 个多余词。");
    };
  }
  if ($("mixReset")) $("mixReset").onclick = function (ev) { ev.stopPropagation(); mixResetAll(); };



  /* v24b：雷达图直接拖拽调节（五段长条已下线） */
  (function bindRadarDrag() {
    var box = $("mixRadar");
    if (!box) return;
    var curK = null;
    function geom(ev) {
      var r = box.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      var px = (ev.touches && ev.touches.length) ? ev.touches[0].clientX
             : (ev.changedTouches && ev.changedTouches.length) ? ev.changedTouches[0].clientX
             : ev.clientX;
      var py = (ev.touches && ev.touches.length) ? ev.touches[0].clientY
             : (ev.changedTouches && ev.changedTouches.length) ? ev.changedTouches[0].clientY
             : ev.clientY;
      if (px === undefined || py === undefined) return null;
      var vx = (px - r.left) * (RADAR_G.W / r.width) - RADAR_G.cx;
      var vy = (py - r.top) * (RADAR_G.H / r.height) - RADAR_G.cy;
      return { vx: vx, vy: vy, d: Math.sqrt(vx * vx + vy * vy) };
    }
    function axisOf(g) {
      var n = RADAR_AX.length, ang = Math.atan2(g.vy, g.vx), best = 0, bd = 9, i;
      for (i = 0; i < n; i++) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / n;
        var dd = Math.abs(((ang - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (dd < bd) { bd = dd; best = i; }
      }
      return RADAR_AX[best].k;
    }
    function apply(ev) {
      var g = geom(ev);
      if (!g || !curK) return;
      setMixShare(curK, g.d / RADAR_G.R * 100);
    }
    function down(ev) {
      var g = geom(ev);
      if (!g) return;
      if (g.d > RADAR_G.R * 1.28) return;      /* 点在坐标轴外沿的标签区，不接管 */
      if (g.d < RADAR_G.R * 0.18) return;      /* 中心小圈不接管，防误触 */
      curK = axisOf(g);
      document.body.classList.add("mixDragging");
      if (ev.cancelable) ev.preventDefault();
      apply(ev);
    }
    function move(ev) {
      if (!curK) return;
      if (ev.cancelable) ev.preventDefault();
      apply(ev);
    }
    function end() {
      if (!curK) return;
      curK = null;
      document.body.classList.remove("mixDragging");
      try {
        localStorage.setItem("sq_mix_sh", JSON.stringify(mix.sh));
        localStorage.setItem("sq_mix", String(mix.v));
      } catch (e) {}
      if (tv.list && tv.list.length) { refreshOwnHead(); loadQ(); }
      var d = DIF[diffIdx()];
      say("配比调好了：<b>" + d.name + "</b>，每题 " + d.dis + " 个多余词。");
    }
    box.addEventListener("mousedown", down);
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", end);
    box.addEventListener("touchstart", down, { passive: false });
    document.addEventListener("touchmove", move, { passive: false });
    document.addEventListener("touchend", end);
    document.addEventListener("touchcancel", end);
  })();

  /* ---------- 启动 ---------- */
  migrateStore();
  loadStore();
  /* 之前就已吃空的类别不再重复放大鼓舞，只在其后新吃空时才庆祝 */
  CORE_G.forEach(function (g) {
    if (g.ws.length && g.ws.filter(function (w) { return st.fed[w]; }).length === g.ws.length) catDoneMemo[g.name] = 1;
  });
  paintMeta();

  paintFeedStat();
paintVault();
  paintPaste();
  paintSel("station");
  buildGear();
  todoBind(); todoSync(); paintTodo();
  bootTalk();

  /* v43 P1c：词库入口第一次露脸，提醒一回就够，之后不再打扰 */
  (function () {
    var seen = "";
    try { seen = localStorage.getItem("sq_vtip") || ""; } catch (e) {}
    if (seen) return;
    setTimeout(function () {
      if (!elEnergy) return;
      elEnergy.classList.add("tipOn");
      setTimeout(function () { elEnergy.classList.remove("tipOn"); }, 2600);
      say("右上角的 <b>🌰 词库</b> 现在能点开了。<br><span style='color:#a89684'>点它看全部词、一键复制；造句或复习时按住任意单词 0.6 秒，就收进词库。</span>");
      try { localStorage.setItem("sq_vtip", "1"); } catch (e) {}
    }, 1500);
  })();

/* 品牌位：把上面 HTML 里「崛起中的学渣 整理」「微信：__」两处文字改成自己的，
   并给 data-wx 属性填入纯微信号（不带"微信："），学生点一下即可复制 */
(function () {
  var wx = document.getElementById("brandWx");
  if (!wx) return;
  var hit = function () {
    var raw = (wx.getAttribute("data-wx") || "").trim();
    if (!raw) return;
    var done = false;
    try {
      var ta = document.createElement("textarea");
      ta.value = raw;
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      done = document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (e) {}
    if (!done && navigator.clipboard) { try { navigator.clipboard.writeText(raw); done = true; } catch (e) {} }
    var old = wx.textContent;
    if (done) wx.textContent = "微信号已复制";
    wx.classList.add("tap");
    setTimeout(function () { wx.textContent = old; wx.classList.remove("tap"); }, 1400);
  };
  wx.addEventListener("click", hit);
  wx.addEventListener("touchstart", hit);
})();

  /* 只在 ?sqdebug=1 时开一个调试口子，方便自动化验收；正常打开完全不存在 */
  try {
    if (/[?&]sqdebug=1/.test(location.search)) {
      window.__SQ = {
        formsOf: formsOf, autoForms: autoForms, layerRows: layerRows, extRows: extRows,
        headStale: headStale, resyncHead: resyncHead, questShow: questShow, loadQ: loadQ,
        refreshOwnHead: refreshOwnHead, delCount: delCount, paintTip: paintTip,
        qGate: qGate, poolPick: poolPick, gearGroup: gearGroup, buildGear: buildGear, lightHint: lightHint,
        get st() { return st; },
        /* 20261222 调试口：临时设定难度值（0-100），仅用于自测对档，界面操作照旧 */
        setMix: function (v) { mix.v = Math.max(0, Math.min(100, +v || 0)); return mix.v; },
        get ALL() { return ALL; },
        get tv() { return tv; },
        get sel() { return sel; },
        get FEEDLEN() { return layerRows("all").length; },
        /* 20261221 调试口：查某个词在原文池里为什么取不到句（只读，不改任何状态） */
        poolMakeS: poolMakeS, poolGate: poolGate, poolForms: poolForms,
        poolCands: function (w) { if (!POOL_IDX) buildPoolIdx(); return POOL_IDX[poolKey(w)] || []; },
        zkRecOk: zkRecOk, zkQ: function () { return ZK_Q; }, zkPC: function () { return ZK_PC; },
        poolIdxOf: function (w) { if (!POOL_IDX) buildPoolIdx(); return (POOL_IDX[poolKey(w)] || []).slice(0, 20); },
        poolDbg: function (w) {
          if (!POOL_IDX) buildPoolIdx();
          var k = String(w || "").toLowerCase();
          var cands = POOL_IDX[k] || [], o = {
            key: k, cands: cands.length,
            poolex: (POOL && POOL.ex ? POOL.ex.length : -1),
            same: (POOL === window.SENT_POOL), rot: POOL_ROT[k] || 0,
            noCn: 0, short: 0, zk: 0, dup: 0, gateFail: 0, lens: []
          };
          var seen = {}, i;
          for (i = 0; i < cands.length; i++) {
            var rec = cands[i];
            if (!rec.hasCn) o.noCn++;
            if (!rec.t || rec.t.length < 2) { o.short++; continue; }
            if (!zkRecOk(rec, k)) { o.zk++; continue; }
            if (seen[rec.e]) { o.dup++; continue; }
            seen[rec.e] = 1;
            o.lens.push(rec.t.length);
            if (!poolGate(poolMakeS(rec, k), k)) o.gateFail++;
          }
          return o;
        }
      };
    }
  } catch (e) {}

  /* ===== v42 P1：题型状态 + 难度档位（对外暴露，给「题型 · 难度」面板用） ===== */
  /* 题型只在本次打开内有效：刷新后回到自然出句，避免按钮显示与实际玩法不一致 */
  var TY_VAL = "natural";
  window.__getType = function () { return TY_VAL; };
  window.__setType = function (t) {
    if (t !== "natural" && t !== "frame" && t !== "variant") return TY_VAL;
    TY_VAL = t;
    return TY_VAL;
  };
  /* v42 P1b：换题型当场作用在主答题区，不再另开页面 */
  window.__applyType = function (t) {
    var v = window.__setType(t);
    vrIdx = null;
    if (tv.list && tv.list.length) { try { refreshOwnHead(); } catch (e) {} loadQ(); }
    try { if (window.__syncTypeBtn) window.__syncTypeBtn(); } catch (e) {}
    return v;
  };
  /* 难度不另造一套：直接落到词源配比的 mix.v（0-34 入门 / 35-64 常练 / 65+ 挑战） */
  window.__setDiffLevel = function (i) {
    var v = (i === 3) ? 88 : ((i === 2) ? 70 : ((i === 1) ? 50 : 30));
    mix.sh = null;
    mix.v = v;
    try { localStorage.removeItem("sq_mix_sh"); localStorage.setItem("sq_mix", String(v)); } catch (e) {}
    paintMix();
    /* v45 P1e：搭架子下换难度，这一组按新档位重排四档，空数也跟着变 */
    if (tv.frameMode) { try { frameRebuild(); } catch (e) {} }
    else if (tv.list && tv.list.length) {
      /* A方案：切难度要当场换一批句子，不能只改标签 */
      try { refreshOwnHead(); } catch (e) {}
      try { buildGear(); } catch (e) { loadQ(); }
    }
    try { if (window.__syncTypeBtn) window.__syncTypeBtn(); } catch (e) {}
    return { idx: diffIdx(), name: DIF[diffIdx()].name, v: v };
  };

  /* =======================================================
     20261224 光辉岁月：给 app/glory.js 的桥（只读状态 + 三个动作）
     · 句子本回炉 / 抽考：把指定的几句直接摆进造句页当这一组
     · 战报点薄弱词：把那个词塞进复习队列最前，并落到词火第一关
  ======================================================= */
  window.__ZW = {
    switchTab: switchTab,
    rvEnter: rvEnter,
    setRVGuan: setRVGuan,
    get st() { return st; },
    get tab() { return tab; },
    kv: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    sentenceById: function (id) {
      var A = window.ZK_SENT_ALL || [], i;
      for (i = 0; i < A.length; i++) { if (A[i] && A[i].id === id) return A[i]; }
      return null;
    },
    requeue: function (ids) {
      var arr = [], i;
      for (i = 0; i < (ids || []).length; i++) {
        var s = window.__ZW.sentenceById(ids[i]);
        if (s) arr.push(s);
      }
      if (!arr.length) return 0;
      switchTab("train");                 /* 先进造句页，让它把旧组那两句换词的事干完 */
      try { window.__setType("natural"); } catch (e) {}
      tv.list = arr; tv.i = 0; tv.done = 0; tv.tries = 0; tv.picked = null;
      try { gstatReset(); } catch (e) {}
      try { loadQ(); } catch (e) {}
      return arr.length;
    },
    wordFocus: function (w) {
      w = String(w || "").toLowerCase();
      if (!w) return;
      st.impQ = [w];
      try { localStorage.setItem("sq_impq", JSON.stringify(st.impQ)); } catch (e) {}
      switchTab("glory");
      try { window.GLORY.openWord(); } catch (e) {}
      if (typeof setRVGuan === "function") setRVGuan(1);
    }
  };

  /* ================= 20261228 v49：四个互动（手拂 / 抛松果 / 教说话 / 打盹）+ 经验等级 + 松果商店 ================= */
  var SQ_SHOP_KEY = "sq_shop";
  var LV_NEED = [0, 20, 50, 100, 180, 300];
  var SHOP_ITEMS = [
    { id: "scarf", nm: "红围巾", pz: 10 },
    { id: "hat", nm: "小草帽", pz: 15 },
    { id: "collar", nm: "星星项圈", pz: 25 },
    { id: "nest", nm: "软草窝", pz: 30 },
    { id: "rug", nm: "花地毯", pz: 40 }
  ];
  var SQH = { exp: 0, lv: 1, coin: 3, own: [], wear: {}, baseW: -1, baseS: -1, coinBase: -1 };
  (function () {
    try {
      var raw = localStorage.getItem(SQ_SHOP_KEY);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (!o || typeof o !== "object") return;
      if (typeof o.exp === "number") SQH.exp = Math.max(0, Math.floor(o.exp));
      if (typeof o.lv === "number") SQH.lv = Math.max(1, Math.min(6, Math.floor(o.lv)));
      if (typeof o.coin === "number") SQH.coin = Math.max(0, Math.floor(o.coin));
      if (o.own && o.own.length) SQH.own = o.own.slice(0, 8);
      if (o.wear && typeof o.wear === "object") SQH.wear = o.wear;
      if (typeof o.baseW === "number") SQH.baseW = o.baseW;
      if (typeof o.baseS === "number") SQH.baseS = o.baseS;
      if (typeof o.coinBase === "number") SQH.coinBase = o.coinBase;
    } catch (e) {}
  })();
  function sqhSave() {
    try {
      localStorage.setItem(SQ_SHOP_KEY, JSON.stringify({
        exp: SQH.exp, lv: SQH.lv, coin: SQH.coin, own: SQH.own, wear: SQH.wear,
        baseW: SQH.baseW, baseS: SQH.baseS, coinBase: SQH.coinBase
      }));
    } catch (e) {}
  }
  function hasItem(id) { return SQH.own.indexOf(id) >= 0; }
  function wearing(id) { return !!SQH.wear[id]; }
  function shopItem(id) { for (var i = 0; i < SHOP_ITEMS.length; i++) { if (SHOP_ITEMS[i].id === id) return SHOP_ITEMS[i]; } return null; }

  /* ---- 1. 手拂：点它身上，眯眼蹭一下、冒一颗心，心情 +2 ---- */
  var rufT = 0;
  function petRuffle(cx, cy) {
    var now = Date.now();
    if (now - rufT < 380) return;
    rufT = now;
    PET.mood = Math.min(100, (PET.mood | 0) + 2);
    try { petSave(); petPaint(); } catch (e) {}
    var h = document.createElement("div");
    h.className = "sqHeart";
    h.textContent = pickOne(["♥", "♥", "♡"]);
    h.style.left = (cx - 7) + "px";
    h.style.top = (cy - 14) + "px";
    document.body.appendChild(h);
    setTimeout(function () { h.style.transform = "translateY(-38px) scale(1.3)"; h.style.opacity = "0"; }, 30);
    setTimeout(function () { try { h.remove(); } catch (e) {} }, 1250);
  }

  /* ---- 2. 抛松果：点舞台空地，松果抛物线飞过去，它一步一顿追上去吃，花 1 枚币 ---- */
  function sqhThrow(px) {
    if (sleeping) return false;
    if (typeof ACT !== "undefined" && ACT.busy) return false;
    if (SQH.coin <= 0) return false;
    if (!SQW.el || !SQW.walk) return false;
    SQH.coin--;
    paintLv(); paintShop(); sqhSave();
    var target = Math.max(8, Math.min(sqwMax(), px - sqwPetW() / 2));
    var x0 = SQW.x + sqwPetW() / 2;
    var y0 = 16;
    var y1 = 30;
    var dx = px - x0;
    var dur = Math.min(620, Math.max(380, Math.abs(dx) * 2.2));
    var el = document.createElement("div");
    el.className = "sqAcornFly";
    el.textContent = "🌰";
    el.style.left = x0 + "px";
    el.style.top = y0 + "px";
    SQW.walk.appendChild(el);
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    var fly = function () {
      var now = (window.performance && performance.now) ? performance.now() : Date.now();
      var k = Math.min(1, (now - t0) / dur);
      el.style.left = (x0 + dx * k).toFixed(1) + "px";
      el.style.top = (y0 + (y1 - y0) * k - Math.sin(Math.PI * k) * 46).toFixed(1) + "px";
      if (k < 1) { requestAnimationFrame(fly); return; }
      try { el.remove(); } catch (e) {}
      sqwWalkTo(target, true);
      if (!SQW.walking) sqhEat();
      else SQW.onArrive = function () { setTimeout(sqhEat, 120); };
    };
    requestAnimationFrame(fly);
    sfx("soft");
    return true;
  }
  function sqhEat() {
    PET.energy = Math.min(100, (PET.energy | 0) + 3);
    PET.mood = Math.min(100, (PET.mood | 0) + 2);
    try { petSave(); petPaint(); } catch (e) {}
    if (typeof actPlay === "function") actPlay("chewing", 1720);
    setTimeout(function () { starRain(3); }, 260);
    saySoft(pickOne(["捡到了。", "这颗熟。", "还有没有？"]), true, "anim");
    sfx("pop");
  }

  /* ---- 3. 教说话：点头顶小灯泡，念一个你刚背过的词（中文释义一起念出来） ---- */
  var teachT = 0;
  function teachPool() {
    var pool = [];
    try {
      var m = st.mastered || {};
      for (var k in m) { if (m[k]) pool.push(k); }
    } catch (e) {}
    if (pool.length) return pool;
    try { pool = (st.fedList || []).slice(-40); } catch (e) { pool = []; }
    return pool;
  }
  function paintLamp() {
    var lamp = $("sqLamp");
    if (!lamp) return;
    lamp.className = "sqLamp" + (teachPool().length ? "" : " off");
  }
  function sqhTeach() {
    var pool = teachPool();
    if (!pool.length) { paintLamp(); saySoft("先背两个词，我才有得学。", true, "anim"); return; }
    if (Date.now() - teachT < 900) return;
    teachT = Date.now();
    var w = String(pickOne(pool));
    var cn = "";
    try { cn = (typeof wcnOf === "function") ? (wcnOf(w) || "") : ""; } catch (e) {}
    if (typeof actPlay === "function") actPlay("happy", 900);
    tilt("R", 900);
    var txt = cn ? ("跟我念：" + w + "，" + cn) : ("跟我念：" + w);
    saySoft(txt, true, "anim", txt);
    PET.mood = Math.min(100, (PET.mood | 0) + 1);
    try { petSave(); petPaint(); } catch (e) {}
    starRain(3);
  }

  /* ---- 4. 打盹：睡之前先一步一顿挪到最近的舞台边，再趴下冒 Z ---- */
  var napPending = 0;
  function sqwNapEdge() {
    if (!SQW.el || RM) return false;
    if (napPending) { napPending = 0; return false; }
    var max = sqwMax();
    if (max < 30) return false;
    var target = (Math.abs(SQW.x - 8) <= Math.abs(SQW.x - max)) ? 8 : max;
    if (Math.abs(target - SQW.x) < 24) return false;
    napPending = 1;
    SQW.onArrive = function () { napPending = 0; sleepNow(); };
    sqwWalkTo(target, true);
    if (!SQW.walking) { napPending = 0; return false; }
    return true;
  }

  /* ---- 5. 经验 / 等级 / 解锁 ---- */
  var LV_LINE = {
    2: "尾巴甩起来了，看见没。",
    3: "给你打个滚。",
    4: "转个圈，一圈，两圈。",
    5: "帽子上头，像个样了。",
    6: "围巾系好，出门。"
  };
  function paintLv() {
    var n = $("petLvNum"), f = $("petExpFill"), c = $("petCoinNum");
    if (n) n.textContent = SQH.lv;
    if (f) {
      var lo = LV_NEED[SQH.lv - 1] || 0;
      var hi = LV_NEED[SQH.lv] || LV_NEED[LV_NEED.length - 1];
      var p = (SQH.lv >= 6) ? 100 : Math.max(0, Math.min(100, (SQH.exp - lo) / Math.max(1, hi - lo) * 100));
      f.style.width = p.toFixed(1) + "%";
    }
    if (c) c.textContent = SQH.coin;
  }
  function addExp(n) {
    if (!n) return;
    SQH.exp += n;
    var up = 0;
    while (SQH.lv < 6 && SQH.exp >= LV_NEED[SQH.lv]) { SQH.lv++; up++; }
    if (up) {
      paintDeco();
      if (SQW.el) {
        SQW.el.classList.add("levelup");
        setTimeout(function () { if (SQW.el) SQW.el.classList.remove("levelup"); }, 1600);
      }
      starRain(8);
      sfx("ding");
      if (typeof actPlay === "function") actPlay("happy", 900);
      saySoft(LV_LINE[SQH.lv] || "升级了。", true, "anim");
    }
    paintLv(); sqhSave();
  }
  function learnCount() { try { var m = st.mastered || {}, n = 0; for (var k in m) { if (m[k]) n++; } return n; } catch (e) { return 0; } }
  function sentCount() { try { return ((st.prog && st.prog.done) | 0); } catch (e) { return 0; } }
  function expTick() {
    var w = learnCount(), s = sentCount();
    if (SQH.baseW < 0) {
      SQH.baseW = w; SQH.baseS = s; SQH.coinBase = Math.floor(w / 5);
      paintLv(); paintShop(); paintLamp(); sqhSave();
      return;
    }
    var dw = w - SQH.baseW, ds = s - SQH.baseS;
    if (dw < 0) dw = 0;
    if (ds < 0) ds = 0;
    if (dw || ds) {
      SQH.baseW = w; SQH.baseS = s;
      addExp(dw * 1 + ds * 2);   /* 背会 1 个词 +1，造句正确 +2 */
    }
    var gain = Math.floor(w / 5) - (SQH.coinBase < 0 ? 0 : SQH.coinBase);
    if (gain > 0) {
      SQH.coinBase = Math.floor(w / 5);
      SQH.coin += gain;
      paintLv(); paintShop(); sqhSave();
      if (elBubble) { elBubble.innerHTML = "又背会几个，松果币 +" + gain + "。"; bubbleShow(1500); }
    } else if (SQH.coinBase < 0) {
      SQH.coinBase = Math.floor(w / 5); sqhSave();
    }
    paintLamp();
  }

  /* ---- 6. 商店：只有看得见的样子，买了立刻穿上或铺上 ---- */
  function paintDeco() {
    var hat = $("dcHat"), sc = $("dcScarf"), co = $("dcCollar");
    if (hat) {
      var hatShop = hasItem("hat") && wearing("hat");
      var hatOn = hatShop || SQH.lv >= 5;
      hat.className = "dcHat" + (hatOn ? " on" : "") + (hatShop ? " shop" : " plain");
    }
    if (sc) {
      var scShop = hasItem("scarf") && wearing("scarf");
      var scOn = scShop || SQH.lv >= 6;
      sc.className = "dcScarf" + (scOn ? " on" : "") + (scShop ? " shop" : " plain");
    }
    if (co) co.className = "dcCollar" + ((hasItem("collar") && wearing("collar")) ? " on" : "");
    var rug = $("sqRug");
    if (rug) rug.classList.toggle("on", hasItem("rug") && wearing("rug"));
    var walk = $("sqWalk");
    if (walk) walk.classList.toggle("nestSoft", hasItem("nest") && wearing("nest"));
  }
  function paintShop() {
    var rows = document.querySelectorAll("#sqShop .shRow");
    for (var i = 0; i < rows.length; i++) {
      var id = rows[i].getAttribute("data-id");
      var btn = rows[i].querySelector(".shBtn");
      if (!id || !btn) continue;
      btn.removeAttribute("disabled");
      if (hasItem(id)) {
        var on = wearing(id);
        var flat = (id === "rug" || id === "nest");
        btn.textContent = on ? (flat ? "收起" : "脱下") : (flat ? "铺上" : "穿上");
        btn.className = "shBtn " + (on ? "onbody" : "own");
      } else {
        var it = shopItem(id);
        btn.textContent = "买";
        btn.className = "shBtn";
        if (it && SQH.coin < it.pz) btn.setAttribute("disabled", "disabled");
      }
    }
  }
  function buyItem(id) {
    var it = shopItem(id);
    if (!it) return;
    if (hasItem(id)) {
      SQH.wear[id] = !wearing(id);
      paintDeco(); paintShop(); sqhSave();
      saySoft(SQH.wear[id] ? ("" + it.nm + "，弄好了。") : ("先" + (id === "rug" || id === "nest" ? "收起来。" : "脱下来。")), true, "anim");
      return;
    }
    if (SQH.coin < it.pz) {
      saySoft("还差 " + (it.pz - SQH.coin) + " 枚松果币。", true, "anim");
      return;
    }
    SQH.coin -= it.pz;
    SQH.own.push(id);
    SQH.wear[id] = true;
    paintDeco(); paintLv(); paintShop(); sqhSave();
    sfx("ding");
    starRain(5);
    saySoft("买到了，" + it.nm + "。", true, "anim");
  }

  /* ---- 7. 收尾：绑事件、起巡检、按等级偶尔露一手 ---- */
  (function () {
    var lamp = $("sqLamp");
    if (lamp) lamp.addEventListener("click", function (ev) {
      if (ev) { ev.stopPropagation(); if (ev.preventDefault) ev.preventDefault(); }
      sqhTeach();
    });
    var shopBtn = $("petActShop"), shop = $("sqShop");
    if (shopBtn && shop) shopBtn.addEventListener("click", function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      shop.classList.toggle("on");
      paintShop();
    });
    if (shop) shop.addEventListener("click", function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var b = (ev.target && ev.target.closest) ? ev.target.closest("[data-buy]") : null;
      if (!b) return;
      buyItem(b.getAttribute("data-buy"));
    });
    paintDeco(); paintLv(); paintShop();
    expTick();
    setInterval(expTick, 2500);
    setInterval(function () {
      if (sleeping || SQW.walking) return;
      if (typeof ACT !== "undefined" && ACT.busy) return;
      if (SQH.lv < 2 || Math.random() > 0.4) return;
      if (SQH.lv >= 4) { if (typeof actPlay === "function") actPlay("spin", 860); }
      else if (SQH.lv >= 3) { if (typeof actPlay === "function") actPlay("flipBelly", 760); }
      else { if (typeof actPlay === "function") actPlay("happy", 900); }
    }, 26000);
  })();

})();
