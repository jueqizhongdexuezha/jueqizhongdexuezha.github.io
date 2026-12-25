/* app/svtag.js —— 20261224 高考版 第一件：造句页「要造什么句子」标签 + 硬伤闸门
   ------------------------------------------------------------------
   为什么要有这一层
     中文题面天生标不出句式。zk-7983：中文「休息的次数要比你想象的多。」是陈述，
     标准答案 Take breaks more often than you think. 是祈使句。学生按中文思路拼，
     永远拼不出唯一解 —— 不是学生笨，是题面没说清。
     改中文逐句成本高且仍可能猜错，所以从标准答案反推句式，摆在中文题面下面一行。
   不做什么
     · 不改题库原文一个字（ans / en 原样读）
     · 不套模板：每一行标签都由这一句的答案词现推
     · 判不准就不给主语，宁可只说句式
   暴露接口
     window.SV.tagOf(S)  -> {t, d, line} 或 null
     window.SV.gate(S)   -> {ok:true} 或 {ok:false, why}
     window.SV.verbForm(w) 等调试用
*/
(function () {
  var W = window;
  var FORMS = W.FORMS || {};
  var MORPH = W.MORPH || {};

  /* ---------------- 功能词表 ---------------- */
  var BE = { am: 1, is: 1, are: 1, was: 1, were: 1, be: 1, been: 1, being: 1 };
  var HAVE = { have: 1, has: 1, had: 1 };
  var DOV = { do: 1, does: 1, did: 1 };
  var MODAL = { can: 1, could: 1, must: 1, should: 1, may: 1, might: 1, will: 1, would: 1, shall: 1, ought: 1 };
  var SUBJ_PRON = { i: "I", you: "you", he: "he", she: "she", it: "it", we: "we", they: "they" };
  var DET = {
    the: 1, a: 1, an: 1, this: 1, that: 1, these: 1, those: 1, my: 1, your: 1, his: 1, her: 1, its: 1,
    our: 1, their: 1, some: 1, any: 1, no: 1, every: 1, each: 1, all: 1, both: 1, many: 1, much: 1,
    few: 1, several: 1, another: 1, other: 1, one: 1, two: 1, three: 1, four: 1, five: 1, six: 1,
    seven: 1, eight: 1, nine: 1, ten: 1, more: 1, most: 1, "lot": 1
  };
  var PREP = {
    in: 1, on: 1, at: 1, with: 1, for: 1, of: 1, from: 1, by: 1, about: 1, under: 1, over: 1, near: 1,
    behind: 1, between: 1, among: 1, into: 1, onto: 1, through: 1, during: 1, against: 1, around: 1,
    across: 1, along: 1, beside: 1, besides: 1, except: 1, inside: 1, outside: 1, without: 1,
    toward: 1, towards: 1, upon: 1, within: 1, off: 1, up: 1, down: 1, out: 1, per: 1, via: 1,
    like: 1, unlike: 1, despite: 1, throughout: 1
  };
  var WH = { what: 1, where: 1, when: 1, who: 1, whom: 1, whose: 1, why: 1, how: 1, which: 1 };
  /* 状语从句引导词（既能起头，也可能在句中） */
  var SUB = {
    because: 1, if: 1, when: 1, while: 1, although: 1, though: 1, unless: 1, until: 1, since: 1,
    after: 1, before: 1, whenever: 1, wherever: 1, however: 1, whoever: 1, whatever: 1
  };
  var CONJ = { and: 1, but: 1, or: 1, so: 1, yet: 1, nor: 1, than: 1, as: 1 };
  /* 检查动词用的高频动词原形（词表里没有时兜底，只用于「像不像动词」） */
  var VX = {};
  ("accept achieve add advise agree allow answer appear arrive ask become begin believe belong borrow break bring build buy call "
    + "carry catch cause change chat check choose climb close collect come communicate compare complete connect consider continue "
    + "cook cost cover create cross cry cut decide describe develop die discover discuss do draw dress drink drive drop dry "
    + "eat enjoy enter explain express fail fall feed feel fight fill find finish fit fix fly follow forget forgive get give "
    + "go grow guess hand happen hate have hear help hide hold hope hurry hurt improve include introduce invite join jump keep "
    + "kill know land last laugh learn leave lend let lie like listen live look lose love make manage mean meet mention mind "
    + "miss move need notice offer open order pass pay perform pick place plan plant play point practice prefer prepare "
    + "present protect provide pull push put race raise reach read realize receive recognize recommend record reduce refuse "
    + "regard relax remain remember remind rent repeat reply report require rest return ride ring rise run save say search "
    + "see seem sell send serve set shake share shine shop shout show shut sing sit sleep slow smell smile speak spend "
    + "stand start stay steal step stop study succeed suggest supply suppose surprise swim take talk taste teach tell thank "
    + "think throw tidy touch train travel treat try turn understand use visit wait wake walk want wash watch wear welcome "
    + "win wish wonder work worry write").split(" ").forEach(function (w) { if (w) VX[w] = 1; });

  /* ---------------- 缩写归一 ---------------- */
  var ABBR = {
    "don't": "do", "doesn't": "does", "didn't": "did", "isn't": "is", "aren't": "are", "wasn't": "was",
    "weren't": "were", "can't": "can", "cannot": "can", "couldn't": "could", "won't": "will",
    "wouldn't": "would", "shouldn't": "should", "mustn't": "must", "haven't": "have", "hasn't": "has",
    "hadn't": "had", "let's": "let", "it's": "it", "that's": "that", "there's": "there", "he's": "he",
    "she's": "she", "i'm": "i", "i've": "i", "we're": "we", "they're": "they", "you're": "you",
    "i'd": "i", "you'd": "you", "he'd": "he", "she'd": "she", "we'd": "we", "they'd": "they"
  };
  function base(w) { return ABBR[w] || w; }

  /* ---------------- 动词形态 ---------------- */
  /* 以 ed 结尾但不是过去式的词，别当动词形态用 */
  var NOT_ED = {
    need: 1, feed: 1, speed: 1, bleed: 1, succeed: 1, proceed: 1, seed: 1, reed: 1, shed: 1, bed: 1,
    red: 1, hundred: 1, wed: 1, greed: 1, weed: 1, deed: 1, breed: 1, plead: 1, embed: 1, sled: 1,
    bread: 1, head: 1, dead: 1, read: 1, spread: 1, instead: 1, ahead: 1, tread: 1, thread: 1
  };
  function verbForm(w) {
    var k = base(String(w || "").toLowerCase());
    if (!k) return "";
    if (MORPH[k] && MORPH[k].f) return MORPH[k].f;          /* ed / ing / s / pp / comp */
    if (FORMS[k]) return "base";
    if (VX[k]) return "base";
    if (MODAL[k] || BE[k] || DOV[k] || HAVE[k]) return "base";
    if (NOT_ED[k]) return "";
    /* 词表没收录的规则形态：liked / playing 这类，按词尾认 */
    if (/ed$/.test(k) && k.length > 3) return "ed";
    if (/ing$/.test(k) && k.length > 4) return "ing";
    /* 三单：allows / brings 这类词表没收的，去掉 s 再看词干 */
    if (/s$/.test(k) && !/ss$/.test(k) && k.length > 3) {
      var b3 = k.slice(0, -1);
      if (VX[b3] || FORMS[b3] || MORPH[b3]) return "s";
    }
    return "";
  }
  function isBe(w) { return !!(BE[base(w)]); }
  function isPastWord(w) {
    var k = base(String(w || "").toLowerCase());
    if (k === "was" || k === "were" || k === "did" || k === "had") return true;
    var f = verbForm(k);
    return f === "ed" || f === "pp";
  }
  var PP_IRR = { been: 1, gone: 1, done: 1, seen: 1, taken: 1, given: 1, made: 1, known: 1, shown: 1,
    written: 1, eaten: 1, drunk: 1, spoken: 1, broken: 1, chosen: 1, driven: 1, fallen: 1, grown: 1,
    begun: 1, became: 1, come: 1, run: 1, won: 1, sent: 1, spent: 1, built: 1, kept: 1, left: 1 };
  function isPP(w) {
    var k = base(String(w || "").toLowerCase());
    if (PP_IRR[k]) return true;
    var f = verbForm(w);
    return f === "pp" || f === "ed";
  }

  /* 祈使句首词白名单：初中真题里真正会出现在句首的动词原形。
     不用 verbForm 兜底判断 —— 那会把 last / late 这类词误当动词原形。 */
  var IMPV = {};
  ("take use make let keep put stop start read write listen look come go give get help turn open close " +
   "call bring buy eat drink wear clean wash finish practise practice learn study think tell ask find " +
   "choose follow join leave tidy prepare check plan care share spend save avoid protect recycle reuse " +
   "reduce celebrate thank welcome forget mind enjoy talk speak watch play do be have sit stand wait " +
   "work walk run swim dance sing draw cook fill pick hold carry show send pay sell meet ride drive " +
   "answer repeat review improve develop change grow build create design touch taste smell feel hear " +
   "see notice remember forget agree accept receive return borrow lend move travel visit relax exercise " +
   "smile laugh cry shout reply discuss describe explain express introduce offer provide support " +
   "encourage compare connect continue control cover decide depend describe discover discuss " +
   "allow believe belong breathe bring brush climb collect compete complete count cross delete " +
   "deliver depend describe dry empty enter exercise feed fight fill fix fly fold gather greet " +
   "hang happen hide hit hope hurry hurt include increase invent invite jump knock land " +
   "laugh lead lie lift light like live lock lose mark match measure miss mix nod note open order " +
   "pack paint park pass pick place plant point pour praise prefer press print produce promise " +
   "pull push raise reach receive record refuse relax remain remind remove repair replace report " +
   "respect rest ring rise roll rub sail satisfy search serve set shake shine shop shut sign " +
   "sink sit sleep slow smell snow solve sound spell spill spread stay steal stick stir store " +
   "study succeed suggest supply suppose surprise sweep swim switch taste teach tear test thank " +
   "throw tie touch train translate treat trust try turn type understand unite urge value view " +
   "vote wake want warm warn wash waste wave weigh welcome wish wonder worry wrap").split(" ")
    .forEach(function (w) { if (w) IMPV[w] = 1; });

  /* ---------------- 取词 ---------------- */
  function tokensOf(S) {
    var ans = (S && S.ans) || [], out = [], i;
    for (i = 0; i < ans.length; i++) {
      var raw = String((ans[i] && ans[i].w) || "");
      var low = raw.toLowerCase().replace(/[.,!?;:"'()]+$/g, "").replace(/^["'()]+/g, "").trim();
      if (!low) continue;                                   /* 纯标点块跳过 */
      out.push({ raw: raw, low: low, k: base(low) });
    }
    return out;
  }
  function endPunct(S) {
    var en = String((S && S.en) || "").replace(/\s+$/, "");
    if (/\?$/.test(en)) return "?";
    if (/!$/.test(en)) return "!";
    return ".";
  }

  /* ---------------- 主语 ---------------- */
  function clean(w) { return String(w || "").replace(/^["'()\s]+|["'()\s]+$/g, "").replace(/[.,!?;:]+$/g, ""); }
  function isAdv(w) { return /ly$/.test(base(w)); }
  /* 主语只报高确定的那种，判不准返回 null（宁可只说句式，不瞎指） */
  var PRON_TXT = { "i've": "I", "i'm": "I", "i'll": "I", "i'd": "I", "you're": "you", "you've": "you",
    "you'll": "you", "you'd": "you", "he's": "he", "she's": "she", "it's": "it", "we're": "we",
    "we've": "we", "we'll": "we", "we'd": "we", "they're": "they", "they've": "they", "they'll": "they",
    "they'd": "they", "there's": "there", "that's": "that" };
  function prTxt(raw) {
    var low = String(raw || "").toLowerCase().replace(/[.,!?;:"()]+$/g, "");
    return PRON_TXT[low] || clean(raw);
  }
  function subjOf(T) {
    var i, j, n = T.length, txt = [];
    /* ① 句首限定词起头：The dog's name / my uncle …（连续取到动词/介词/连词为止，最多 3 个） */
    if (n >= 2 && DET[T[0].k] && !verbForm(T[1].k)) {
      txt = [clean(T[0].raw)];
      for (j = 1; j < n && txt.length < 3; j++) {
        if (verbForm(T[j].k) || PREP[T[j].k] || CONJ[T[j].k] || SUB[T[j].k] || WH[T[j].k]) break;
        txt.push(clean(T[j].raw));
      }
      if (txt.length >= 2) return { i: 0, txt: txt.join(" ") };
    }
    /* ② 句首专有名词链：Poor Rex liked … */
    if (n >= 2 && /^[A-Z]/.test(String(T[0].raw || "")) && !DET[T[0].k] && !verbForm(T[0].k)
      && !WH[T[0].k] && !SUB[T[0].k] && !CONJ[T[0].k] && !PREP[T[0].k] && !isAdv(T[0].k)) {
      txt = [];
      for (j = 0; j < n && txt.length < 3; j++) {
        if (!/^[A-Z]/.test(String(T[j].raw || "")) || verbForm(T[j].k)) break;
        txt.push(clean(T[j].raw));
      }
      if (txt.length && j < n && verbForm(T[j].k)) return { i: 0, txt: txt.join(" ") };
    }
    /* ③ 主语代词：第一个不是被物主词或副词修饰的 */
    for (i = 0; i < n; i++) {
      if (!SUBJ_PRON[T[i].k]) continue;
      if (i > 0 && (DET[T[i - 1].k] || isAdv(T[i - 1].k))) continue;
      return { i: i, txt: prTxt(T[i].raw) };
    }
    return null;
  }

  /* ---------------- 时态 / 语态 ---------------- */
  function tenseOf(T) {
    var i, k, low = T.map(function (x) { return x.k; });
    /* 现在完成 / 过去完成：have/has/had + 过去分词 */
    for (i = 0; i < T.length; i++) {
      if (HAVE[low[i]]) {
        for (var j = i + 1; j < Math.min(T.length, i + 4); j++) {
          if (low[j] === "not" || /ly$/.test(low[j])) continue;
          if (isPP(low[j])) return low[i] === "had" ? "过去完成时" : "现在完成时";
          break;
        }
      }
    }
    /* have been doing：完成进行时，先认，否则会被下面的进行时抢走 */
    for (i = 0; i + 1 < low.length; i++) {
      if ((low[i] === "have" || low[i] === "has" || low[i] === "had") && base(low[i + 1]) === "been") {
        return low[i] === "had" ? "过去完成进行时" : "现在完成进行时";
      }
    }
    /* 进行时：be + 现在分词 */
    for (i = 0; i < T.length; i++) {
      if (BE[low[i]]) {
        for (var m = i + 1; m < Math.min(T.length, i + 4); m++) {
          if (low[m] === "not" || /ly$/.test(low[m])) continue;
          if (verbForm(low[m]) === "ing") return (low[i] === "was" || low[i] === "were") ? "过去进行时" : "现在进行时";
          break;
        }
      }
    }
    var t = " " + low.join(" ") + " ";
    if (/\b(will|shall)\b/.test(t) || /\b(going)\s+to\b/.test(t)) return "一般将来时";
    if (/\b(can|could|must|should|may|might|would)\b/.test(t)) return "情态动词句";
    for (i = 0; i < T.length; i++) if (isPastWord(low[i]) && !HAVE[low[i]]) return "一般过去时";
    /* 一般现在时最容易误判（began / put 这类不规则过去式不在词表里），
       只在「三单主语 + 三单动词」这种明确场合才说，其余一律不写时态。 */
    for (i = 0; i + 1 < low.length; i++) {
      if (low[i] === "he" || low[i] === "she" || low[i] === "it") {
        var mm = MORPH[low[i + 1]];
        if (mm && mm.f === "s") return "一般现在时（主语是 " + low[i] + "，动词要加 s）";
      }
    }
    return "";
  }
  function passiveOf(T) {
    for (var i = 0; i < T.length; i++) {
      if (!BE[T[i].k]) continue;
      for (var j = i + 1; j < Math.min(T.length, i + 4); j++) {
        if (T[j].k === "not" || /ly$/.test(T[j].k)) continue;
        if (verbForm(T[j].k) === "ing") return false;        /* is doing 是进行 */
        if (isPP(T[j].k)) return true;
        break;
      }
    }
    return false;
  }

  /* ---------------- 主判定 ---------------- */
  /* 句首连接词：剥掉再判，否则 But what ... 会被当成一般疑问句 */
  var LEAD = { but:1, and:1, so:1, or:1, also:1, however:1, then:1, instead:1, besides:1, still:1, yet:1, now:1, well:1, moreover:1, therefore:1 };
  /* 看着像连词、其实不是从句开头的短语：After all / Since then / As a result / Before long */
  var SUB_PHRASE2 = { all:1, then:1, a:1, usual:1, such:1, well:1, long:1, soon:1, far:1, much:1, many:1, result:1, before:1, after:1 };
  /* as ... as 里的固定搭配，不算同级比较 */
  var AS_FIX = { soon:1, far:1, well:1, result:1, long:1, usual:1, much:1, many:1, if:1, though:1 };
  /* more than just / more than ever 不是比较级 */
  var CMP_FIX = { just:1, ever:1, expected:1, usual:1, before:1, anything:1, that:1, this:1, enough:1 };
  var WHC = { what:1, where:1, when:1, who:1, whom:1, whose:1, why:1, how:1, which:1 };
  /* that / which 前面要是这些词，就不是定语从句（all of that / at that time / after that / tell him that） */
  var PRE_REL = { of:1, at:1, in:1, on:1, about:1, after:1, before:1, with:1, for:1, from:1, by:1, to:1,
    like:1, as:1, and:1, or:1, but:1, so:1, than:1, that:1, this:1, it:1, all:1, was:1, were:1, is:1, are:1,
    be:1, been:1, do:1, does:1, did:1, "if":1, when:1, while:1, because:1, though:1, although:1 };
  /* 这些形容词后面的 that 是宾语从句/主语从句，不是定语从句 */
  var ADJ_AFTER = { sure:1, certain:1, afraid:1, glad:1, happy:1, sorry:1, proud:1, aware:1, true:1,
    clear:1, possible:1, impossible:1, important:1, necessary:1, likely:1, worried:1, sad:1, angry:1, surprised:1 };
  var OBJ_PRON = { me:1, him:1, her:1, us:1, them:1, you:1, it:1, myself:1, himself:1, herself:1, ourselves:1, themselves:1 };

  /* 从标准答案反推「要造什么句子」。判不准就只说顺序，不硬写主语和时态——
     标签错了比没有标签更害人，这是 20261224 定下的规矩。 */
  function tagOf(S) {
    var T = tokensOf(S);
    if (!T || T.length < 2) return null;
    var low = T.map(function (x) { return x.k; });
    var end = endPunct(S), n = low.length, k = 0;
    while (k < 2 && LEAD[low[k]] && n - k > 3) k++;
    var h = low[k];
    var hasComma = false, commaAt = 99;
    for (var q = 0; q < T.length; q++) if (String(T[q].raw).indexOf(",") >= 0) { hasComma = true; commaAt = q; break; }

    /* 1) 问句：只分特殊疑问 / 一般疑问，不再单列选择疑问（or 出现在名词并列里会误判） */
    if (end === "?") {
      if (WHC[h]) return mk("特殊疑问句", "疑问词开头，后面把 be 或助动词提到主语前面");
      if (BE[h] || DOV[h] || MODAL[h] || HAVE[h]) return mk("一般疑问句", "把 be 动词、助动词或情态动词提到主语前面，句末问号");
      for (var z = k; z <= k + 4 && z < n; z++) if (WHC[low[z]]) return mk("特殊疑问句", "疑问词开头，后面把 be 或助动词提到主语前面");
      return mk("陈述句", "按主谓顺序往下摆，句末问号照抄");
    }
    /* 2) 感叹句 */
    if (end === "!" && (h === "what" || h === "how")) {
      return mk("感叹句", h === "what" ? "What + 名词，把重点甩到前面" : "How + 形容词/副词，把重点甩到前面");
    }
    /* 3) There be */
    if (h === "there" && low[k + 1] && BE[low[k + 1]]) return mk("There be 句型", "There + be + 名词，先说“有”再说有什么");
    /* 4) 祈使 */
    if (IMPV[h] && !SUBJ_PRON[low[k + 1]] && !BE[low[k + 1]] && !DOV[low[k + 1]] && !MODAL[low[k + 1]] && !HAVE[low[k + 1]]) {
      var dd = "不要主语，动词原形开头，直接叫人做事";
      if (low.indexOf("than") >= 0) dd += "；句里还带比较级（more/…er + than）";
      return mk("祈使句", dd);
    }
    /* 5) 被动：只看主干前 4 个词，不去后半句捞 be + 分词 */
    for (var pp = k; pp <= k + 3 && pp < n - 1; pp++) {
      if (BE[low[pp]] && verbForm(low[pp + 1]) === "pp") return mk("被动句", "be 动词 + 过去分词，主语是被做的事");
    }
    /* 6) 状语从句在前：真连词开头 + 句中确有逗号把两句切开 */
    if (SUB[h] && !SUB_PHRASE2[low[k + 1]] && hasComma && commaAt > k + 3 && verbForm(low[k + 1]) !== "ing") {
      return mk("状语从句在前", "前半截说条件/时间/原因，逗号后才是主句");
    }
    /* 7) as ... as 同级比较 */
    for (var a = 0; a < n; a++) {
      if (low[a] !== "as") continue;
      for (var w = 2; w <= 3; w++) {
        if (low[a + w] === "as" && !AS_FIX[low[a + 1]]) {
          return mk("同级比较 as…as", "as + 形容词/副词原级 + as，说“和……一样”");
        }
      }
    }
    /* 8) 比较级 than */
    var ti = low.indexOf("than");
    if (ti > 0 && !CMP_FIX[low[ti + 1]]) {
      var okCmp = false, kind = "more + 形容词";
      if (low[ti - 1] === "more" || low[ti - 1] === "less") { okCmp = false; }         /* more than half ≠ 比较级 */
      else if (verbForm(low[ti - 1]) === "comp" && low[ti - 1] !== "less") { okCmp = true; kind = "形容词/副词变比较级"; }
      else {
        for (var c = Math.max(0, ti - 4); c < ti - 1; c++) {
          if ((low[c] === "more" || low[c] === "less") && low[c + 1] !== "than") okCmp = true;
        }
      }
      if (okCmp) return mk("比较级句", kind + " + than + 被比的对象");
    }
    /* 9) 定语从句：which / who / whose / that 前是名词、后 1–3 词内有谓语 */
    for (var r = 1; r < n - 1; r++) {
      var rw = low[r];
      if (!(rw === "which" || rw === "who" || rw === "whose" || rw === "whom" || rw === "that")) continue;
      if (verbForm(low[r - 1]) && low[r - 1] !== "be") continue;   /* 前面是动词 → 交给宾语从句 */
      if (PRE_REL[low[r - 1]] || OBJ_PRON[low[r - 1]]) continue;    /* all of that / at that time / tell him that */
      var rp = low[r - 1];
      if (rp === "so" || rp === "such" || /(able|ible|ful|ous|ive|ent|ant|art|ary|ite|ish|less|ern|ic)$/.test(rp)) continue;   /* so smart that / it's unbelievable that */
      var hasSo = false;
      for (var q3 = Math.max(0, r - 3); q3 < r; q3++) if (low[q3] === "so" || low[q3] === "such") hasSo = true;
      if (hasSo) continue;                                            /* He is so smart that ... 是结果状语 */
      if (ADJ_AFTER[rp]) continue;                                    /* make sure that / be glad that 都是宾从 */
      var vF = false;
      for (var v = r + 1; v <= r + 3 && v < n; v++) if (verbForm(low[v])) { vF = true; break; }
      if (vF) return mk("含定语从句", rw + " 后面接谓语，修饰前面那个名词");
    }
    /* 10) 宾语从句：动词 + that/if/whether/疑问词 + 主语 + 谓语 */
    for (var b = 1; b < n - 1; b++) {
      var bw = low[b];
      /* when / where / who 引导的多半是状语从句、定语从句，不放进宾从 */
      if (!(bw === "that" || bw === "if" || bw === "whether" || bw === "what" || bw === "which" || bw === "how" || bw === "why")) continue;
      if (!verbForm(low[b - 1])) continue;
      /* so/such ... that 是结果状语从句，不是宾从 */
      var isRes = false;
      for (var q2 = Math.max(0, b - 4); q2 < b; q2++) if (low[q2] === "so" || low[q2] === "such") isRes = true;
      if (isRes) continue;
      var nx = low[b + 1];
      if (!nx) continue;
      var subjOK = !!SUBJ_PRON[nx] || !!DET[nx] || (!verbForm(nx) && !SUB[nx] && !BE[nx] && !DOV[nx] && !MODAL[nx]);
      if (!subjOK) continue;
      var v2 = false;
      for (var u = b + 2; u <= b + 4 && u < n; u++) if (verbForm(low[u])) { v2 = true; break; }
      if (v2) return mk("含宾语从句", "动词后面整段是“说的话/想的事”，从句用陈述语序");
    }
    /* 11) 陈述句：判不准就不写主语和时态 */
    var sj = subjOf(T), tn = tenseOf(T), parts = ["按主谓顺序往下摆"];
    if (sj && sj.txt) parts.unshift("主语是 " + sj.txt);
    if (tn) parts.unshift("前面用" + tn);
    return mk("陈述句", parts.join("，"));
  }

  function mk(t, d) {
    return { t: t, d: d, line: "要造：" + (d ? t + " · " + d : t) };
  }

  /* ---------------- 硬伤闸门 ---------------- */
  /* 只拦三条硬伤，不同型不再砍（不同型交给上面的标签说清）
     语法检查按词位判，不拿整句正则糊 —— 整句正则会把
     「Didn't she have anything else to do?」「the food is like a bridge」判成病句。 */
  var PL_SUBJ = { i: 1, we: 1, they: 1, you: 1 };
  var SG_SUBJ = { he: 1, she: 1, it: 1 };
  function thirdPerson(w) { var m = MORPH[w]; return !!(m && m.f === "s"); }
  function realBase(w) { return !!((VX[w] || FORMS[w]) && verbForm(w) === "base" && !PREP[w]); }
  function gramBad(T) {
    var low = T.map(function (x) { return x.k; }), i;
    for (i = 0; i + 1 < low.length; i++) {
      var a = low[i], b = low[i + 1];
      if ((a === "a" || a === "an" || a === "the") && (b === "a" || b === "an" || b === "the")) return "冠词连用：" + a + " " + b;
      if (a === "to" && b === "to") return "两个 to 叠在一起";
      if (BE[a] && BE[b] && b !== "being") return "两个 be 叠在一起：" + a + " " + b;   /* is being used 是合法的被动进行 */
      if (DOV[a] && DOV[b] && b !== "do") return "两个助动词叠在一起：" + a + " " + b;  /* didn't do 是合法的 */
    }
    return "";
  }
  function gate(S) {
    var ans = (S && S.ans) || [], i;
    /* ① ans 拼回去必须一字不差等于 en */
    var en = String((S && S.en) || "").replace(/\s+/g, " ").trim();
    var ws = ans.map(function (x) { return String((x && x.w) || ""); });
    var toks = ws.filter(function (w) { return w.trim() && w !== "," && w !== "." && w !== "!" && w !== "?" && w !== ";"; }).length;
    if (toks < 2) return { ok: false, why: "词太少" };
    if (ws.some(function (w) { return !w.trim(); })) return { ok: false, why: "空词块" };
    /* 两种拼法都试：单词自带标点（zk 原句）用空格连；独立标点块用贴合连 */
    var jA = ws.join(" ").replace(/\s+([.,!?;])/g, "$1").replace(/\s+/g, " ").trim();
    var jB = "", first = true;
    for (i = 0; i < ws.length; i++) {
      var w = ws[i], punc = /^[.,!?;]$/.test(w);
      if (punc) { jB += w; continue; }
      jB += (first ? "" : " ") + w; first = false;
    }
    jB = jB.replace(/\s+/g, " ").trim();
    if (en && jA !== en && jB !== en) return { ok: false, why: "答案拼回≠原文" };
    /* ② 每个答案词得能单独放进一个格子 */
    for (i = 0; i < ans.length; i++) {
      var t = String((ans[i] && ans[i].w) || "").trim();
      if (t && t !== "," && /\s/.test(t)) return { ok: false, why: "词块内含空格：" + t };
    }
    /* ③ 句子本身不能有病 */
    var bad = gramBad(tokensOf(S));
    if (bad) return { ok: false, why: "语法：" + bad };
    return { ok: true };
  }

  W.SV = { tagOf: tagOf, gate: gate, tokensOf: tokensOf, verbForm: verbForm, tenseOf: tenseOf, subjOf: subjOf };
})();
