// 小松鼠 · 补给站（最小起步集）
// 共 157 词，喂完可解锁 repo 内 29/40 句的造句
window.CORE_GROUPS = [
  { name: "人称代词", ws: ["i", "you", "he", "she", "it", "we", "they", "me", "him", "her", "us", "them", "my", "your", "his", "its", "our", "their", "this", "that", "these", "those"] },
  { name: "疑问词", ws: ["what", "when", "where", "who", "why", "how", "which", "whose", "whom"] },
  { name: "be · 有 · 做", ws: ["be", "have", "do"] },
  { name: "基础动词", ws: ["go", "come", "get", "make", "take", "see", "know", "like", "want", "need", "work", "study", "read", "write", "speak", "eat", "drink", "live", "think", "say", "tell", "give", "find", "help", "look", "watch", "open", "close", "buy", "sell", "run", "walk", "sit", "stand", "love", "hate", "start", "stop", "try", "use", "put", "keep", "become", "feel", "learn", "teach", "ask", "answer"] },
  { name: "基础名词", ws: ["water", "book", "food", "time", "day", "year", "people", "friend", "family", "school", "home", "city", "car", "house", "room", "student", "teacher", "money", "hand", "english", "bag", "tv", "door", "desk", "classroom"] },
  { name: "基础形容词", ws: ["good", "bad", "big", "small", "new", "old", "hot", "cold", "happy", "busy", "easy", "hard", "long", "short", "young"] },
  { name: "数量词", ws: ["much", "many", "some", "any", "few", "little", "all", "every"] },
  { name: "副词", ws: ["not", "very", "too", "also", "here", "there", "now", "then", "always", "often", "never"] },
  { name: "介词", ws: ["in", "on", "at", "to", "for", "with", "from", "by", "about", "of"] },
  { name: "连词", ws: ["and", "but", "or", "because", "if", "so"] },
];
window.CORE_WORDS = window.CORE_GROUPS.reduce(function(a,g){return a.concat(g.ws)}, []);

/* 补给站小松果词中文释义（阶段1 补齐：全部 157 词） */
window.CORE_CN = {
  "i": "我",
  "you": "你；你们",
  "he": "他",
  "she": "她",
  "it": "它",
  "we": "我们",
  "they": "他们；她们；它们",
  "me": "我（宾格）",
  "him": "他（宾格）",
  "her": "她（宾格）；她的",
  "us": "我们（宾格）",
  "them": "他们（宾格）",
  "my": "我的",
  "your": "你的；你们的",
  "his": "他的",
  "its": "它的",
  "our": "我们的",
  "their": "他们的",
  "this": "这个",
  "that": "那个",
  "these": "这些",
  "those": "那些",
  "what": "什么",
  "when": "什么时候",
  "where": "在哪里；到哪里",
  "who": "谁",
  "why": "为什么",
  "how": "怎样；如何",
  "which": "哪一个",
  "whose": "谁的",
  "whom": "谁（宾格）",
  "be": "是；成为",
  "have": "有；吃",
  "do": "做；干",
  "go": "去",
  "come": "来",
  "get": "得到；变得",
  "make": "制作；使……",
  "take": "拿；带走",
  "see": "看见",
  "know": "知道；认识",
  "like": "喜欢",
  "want": "想要",
  "need": "需要",
  "work": "工作；起作用",
  "study": "学习；研究",
  "read": "读；阅读",
  "write": "写；书写",
  "speak": "说；讲",
  "eat": "吃",
  "drink": "喝",
  "live": "居住；生活",
  "think": "想；认为",
  "say": "说",
  "tell": "告诉；讲述",
  "give": "给；递给",
  "find": "找到；发现",
  "help": "帮助",
  "look": "看；看起来",
  "watch": "观看；注视",
  "open": "打开",
  "close": "关；关上",
  "buy": "买",
  "sell": "卖；售卖",
  "run": "跑；经营",
  "walk": "走；步行",
  "sit": "坐",
  "stand": "站；站立",
  "love": "爱；喜爱",
  "hate": "讨厌；恨",
  "start": "开始；出发",
  "stop": "停止；停下来",
  "try": "尝试；努力",
  "use": "使用",
  "put": "放；摆",
  "keep": "保持；保存",
  "become": "变成；成为",
  "feel": "感觉；觉得",
  "learn": "学习；学会",
  "teach": "教；讲授",
  "ask": "问；请求",
  "answer": "回答；答案",
  "water": "水",
  "book": "书",
  "food": "食物",
  "time": "时间；次数",
  "day": "天；白天",
  "year": "年",
  "people": "人们；人民",
  "friend": "朋友",
  "family": "家庭",
  "school": "学校",
  "home": "家",
  "city": "城市",
  "car": "小汽车",
  "house": "房子",
  "room": "房间",
  "student": "学生",
  "teacher": "老师",
  "money": "钱",
  "hand": "手",
  "english": "英语",
  "bag": "包；书包",
  "tv": "电视",
  "door": "门",
  "desk": "书桌；课桌",
  "classroom": "教室",
  "good": "好的",
  "bad": "坏的；差的",
  "big": "大的",
  "small": "小的",
  "new": "新的",
  "old": "老的；旧的",
  "hot": "热的",
  "cold": "冷的；寒冷的",
  "happy": "快乐的；高兴的",
  "busy": "忙的；繁忙的",
  "easy": "容易的",
  "hard": "难的；努力地",
  "long": "长的；久的",
  "short": "短的；矮的",
  "young": "年轻的",
  "much": "许多的；非常",
  "many": "许多的",
  "some": "一些",
  "any": "任何；一些（疑问、否定句）",
  "few": "很少的；几个",
  "little": "少的；小的",
  "all": "所有的；全部",
  "every": "每一个",
  "not": "不；没有",
  "very": "很；非常",
  "too": "太；也",
  "also": "也；同样",
  "here": "这里",
  "there": "那里",
  "now": "现在",
  "then": "然后；那时",
  "always": "总是",
  "often": "经常",
  "never": "从不",
  "in": "在……里面",
  "on": "在……上面",
  "at": "在（某处、某时）",
  "to": "到；向",
  "for": "为了；给",
  "with": "和……一起；用",
  "from": "从；来自",
  "by": "乘（车）；通过",
  "about": "关于；大约",
  "of": "……的",
  "and": "和；又",
  "but": "但是",
  "or": "或者",
  "because": "因为",
  "if": "如果",
  "so": "所以；那么",
};

/* ==== SILENT-WORD-BEGIN ==== */
/* 屯词层（静默词源）：课本正文词与句子内容词的中文兜底。
   只在查不到中文时补位，不覆盖既有释义，不产生卡片/入口/文案。 */
(function () {
  var S = {
    "clean": "打扫；弄干净",
    "yesterday": "昨天",
    "sister": "姐姐；妹妹",
    "heavy": "重的；沉重的",
    "brother": "哥哥；弟弟",
    "students": "学生（复数）",
    "father": "爸爸；父亲",
    "tom": "汤姆（人名）",
    "tall": "高的",
    "tomorrow": "明天",
    "park": "公园",
    "station": "车站；站",
    "word": "单词；话",
    "letter": "信；字母",
    "please": "请",
    "pen": "钢笔",
    "apple": "苹果",
    "carry": "搬；携带；拿",
    "books": "书（复数）",
    "name": "名字；命名",
    "cleaned": "clean 的过去式：打扫",
    "cake": "蛋糕",
    "tea": "茶",
    "carried": "carry 的过去式：搬；携带",
    "milk": "牛奶",
    "words": "单词（复数）",
    "remember": "记得；想起",
    "key": "钥匙；关键的",
    "mother": "妈妈；母亲",
    "newspaper": "报纸",
    "remembered": "remember 的过去式：记得",
    "egg": "蛋；鸡蛋",
    "is": "be 的第三人称单数：是",
    "museum": "博物馆",
    "rice": "米饭；大米",
    "today": "今天",
    "bread": "面包",
    "boy": "男孩",
    "cleaning": "clean 的现在分词：打扫",
    "are": "be 的复数形式：是",
    "remembering": "remember 的现在分词：记得",
    "cleans": "clean 的第三人称单数：打扫",
    "carrying": "carry 的现在分词：搬；携带",
    "garden": "花园",
    "already": "已经",
    "carries": "carry 的第三人称单数：搬；携带",
    "window": "窗户",
    "morning": "早晨；上午",
    "girl": "女孩",
    "kitchen": "厨房",
    "office": "办公室",
    "river": "河；江",
    "finished": "finish 的过去式：完成",
    "remembers": "remember 的第三人称单数：记得",
    "computer": "电脑",
    "dirty": "脏的",
    "right": "对的；右边",
    "don't": "不（do not 的缩写）",
    "smart": "聪明的；漂亮的",
    "doctor": "医生",
    "computers": "电脑（复数）",
    "ugly": "丑的",
    "trees": "树（复数）",
    "weather": "天气",
    "last": "上一个的；最后的",
    "next": "下一个的",
    "idea": "主意；想法",
    "sick": "生病的",
    "problem": "问题；难题",
    "finish": "完成；结束",
    "picture": "图画；照片",
    "boys": "男孩（复数）",
    "girls": "女孩（复数）",
    "tree": "树",
    "night": "夜晚",
    "up": "向上",
    "wash": "洗",
    "playing": "play 的现在分词：玩；打（球）",
    "air": "空气",
    "question": "问题",
    "fact": "事实",
    "rains": "rain 的第三人称单数：下雨",
    "light": "光；灯；轻的",
    "letters": "信；字母（复数）",
    "questions": "问题（复数）",
    "down": "向下",
    "road": "路；马路",
    "clothes": "衣服",
    "rain": "下雨；雨",
    "just": "刚才；只是",
    "yet": "还；已经（用于否定和疑问）",
    "has": "have 的第三人称单数：有",
    "fresh": "新鲜的",
    "valuable": "宝贵的；有价值的",
    "sun": "太阳",
    "taller": "tall 的比较级：更高的",
    "cleaner": "clean 的比较级：更干净的；清洁工",
    "class": "班级；课",
    "together": "一起",
    "chair": "椅子",
    "reason": "原因；理由",
    "trouble": "麻烦；烦恼",
    "planted": "plant 的过去式：种植",
    "kind": "友善的；种类",
    "rest": "休息",
    "sad": "难过的",
    "library": "图书馆",
    "dream": "梦；梦想",
    "star": "星星；明星",
    "moon": "月亮",
    "cloud": "云",
    "bed": "床",
    "play": "玩；打球；演奏",
  };
  window.CORE_CN = window.CORE_CN || {};
  for (var k in S) { if (!window.CORE_CN[k]) window.CORE_CN[k] = S[k]; }
})();
/* ==== SILENT-WORD-END ==== */

/* ==== WAREHOUSE-BEGIN ==== */
/* 我的词仓（底层统一仓）：把 投喂(feed) / 已结果(pinecone) / 教材(book) / 自备(manual)
   四路词源归一到同一种记录，字段统一为 { w, cn, pos, ipa, src, lv, last }。
   只提供数据，不产生任何界面元素；查询时才现算。 */
window.WAREHOUSE = (function () {
  function ls(k, d) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
  }
  function ipaOf(w) {
    var I = window.IPA || {};
    return I[w] || I[String(w).toLowerCase()] || "";
  }
  function cnOf(w, pos) {
    var CC = window.CORE_CN || {}, WS = window.WORD_SET || {}, W = String(w).toLowerCase();
    if (WS[w] && WS[w].cn) return WS[w].cn;
    if (CC[W]) return CC[W];
    var BK = window.BOOK_WORDS || [];
    for (var i = 0; i < BK.length; i++) {
      if (String(BK[i].w).toLowerCase() === W && BK[i].cn) return BK[i].cn;
    }
    return "";
  }
  function build() {
    var out = {}, order = [];
    var hit = ls("sq_hit", {}), rv = ls("sq_rv", {});
    function put(w, src, pos) {
      if (!w) return;
      var k = String(w);
      var key = k.toLowerCase();
      if (key.length < 1) return;
      if (!out[key]) {
        out[key] = { w: k, cn: cnOf(k, pos), pos: pos || "", ipa: ipaOf(k), src: [src], lv: hit[k] || hit[key] || 0, last: (rv && rv[k]) || 0 };
        order.push(key);
      } else if (out[key].src.indexOf(src) < 0) {
        out[key].src.push(src);
      }
    }
    (ls("sq_fed", []) || []).forEach(function (w) { put(w, "feed", ""); });
    (ls("sq_ext", []) || []).forEach(function (w) {
      var pos = "";
      if (w && typeof w === "object") { pos = w.pos || ""; put(w.w, "manual", pos); return; }
      put(w, "manual", "");
    });
    var BK = window.BOOK_WORDS || [];
    BK.forEach(function (x) { put(x.w, "book", x.p || ""); });
    /* 已结果的词：每 10 个投喂词结 1 颗，取对应段内的词 */
    var fed = ls("sq_fed", []) || [], used = ls("sq_fruit", 0) || 0;
    var grown = Math.min(fed.length, used * 10);
    for (var i = 0; i < grown; i++) put(fed[i], "pinecone", "");
    return order.map(function (k) { return out[k]; });
  }
  /* 清理提示：太久没碰 / 反复错的词，给后面的界面一个可查的名单，不自动删任何东西 */
  function due(opt) {
    opt = opt || {};
    var list = build(), now = Date.now(), day = 86400000;
    var stale = opt.staleDays || 30, weak = opt.minHits || 0;
    return list.filter(function (r) {
      var old = r.last ? (now - r.last > stale * day) : true;
      var bad = r.lv <= weak;
      return old && bad;
    });
  }
  return { build: build, due: due };
})();
/* ==== WAREHOUSE-END ==== */
