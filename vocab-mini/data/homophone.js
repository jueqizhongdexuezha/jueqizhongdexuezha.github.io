/* 音素气泡数据：每个音素两组——「同音词」和「读音不同，但都有这个音」。
   ⚠️ 口径（2026-12-03 v2.2.1）
   1. 同音判定：去掉重音符号 ˈ ˌ 之后整条音标完全一致，绝不近似、绝不凑。例：heard /hɝd/ = herd /hɝd/
   2. 允许使用高考真题词表（data/base.js 1043 词）之外的初中级常见词，标准是学生一眼认识、拼写短、优先单音节
   3. 每条必须有中文（cn）和音标（ipa），音标用美式写法
   4. 两组各 2 条；英语里确实配不出同音对的（ɔɪ / ə / ʒ）homo 留空，用 hn 写清原因
   5. 页面上点一下整行就出声：优先 audio/w 真人录音，没录音走系统朗读兜底
*/
window.HOMO_DATA = {
 "version": "2.2.1",
 "updated": "2026-12-03",
 "srcName": {
  "zt": "初中级常见同音词（含高考真题词表之外）"
 },
 "items": {
  "aɪ": {
   "homo": [
    {
     "w": "right",
     "cn": "右边；正确的",
     "ipa": "raɪt"
    },
    {
     "w": "write",
     "cn": "写",
     "ipa": "raɪt"
    }
   ],
   "diff": [
    {
     "w": "like",
     "cn": "喜欢",
     "ipa": "laɪk"
    },
    {
     "w": "time",
     "cn": "时间",
     "ipa": "taɪm"
    }
   ]
  },
  "aʊ": {
   "homo": [
    {
     "w": "hour",
     "cn": "小时",
     "ipa": "ˈaʊɚ"
    },
    {
     "w": "our",
     "cn": "我们的",
     "ipa": "ˈaʊɚ"
    }
   ],
   "diff": [
    {
     "w": "now",
     "cn": "现在",
     "ipa": "naʊ"
    },
    {
     "w": "out",
     "cn": "外面",
     "ipa": "aʊt"
    }
   ]
  },
  "b": {
   "homo": [
    {
     "w": "by",
     "cn": "由；通过",
     "ipa": "baɪ"
    },
    {
     "w": "buy",
     "cn": "买",
     "ipa": "baɪ"
    }
   ],
   "diff": [
    {
     "w": "bad",
     "cn": "坏的",
     "ipa": "bæd"
    },
    {
     "w": "big",
     "cn": "大的",
     "ipa": "bɪg"
    }
   ]
  },
  "d": {
   "homo": [
    {
     "w": "do",
     "cn": "做",
     "ipa": "du"
    },
    {
     "w": "due",
     "cn": "到期的",
     "ipa": "du"
    }
   ],
   "diff": [
    {
     "w": "day",
     "cn": "天；白天",
     "ipa": "deɪ"
    },
    {
     "w": "bad",
     "cn": "坏的",
     "ipa": "bæd"
    }
   ]
  },
  "dʒ": {
   "homo": [
    {
     "w": "jeans",
     "cn": "牛仔裤",
     "ipa": "dʒinz"
    },
    {
     "w": "genes",
     "cn": "基因",
     "ipa": "dʒinz"
    }
   ],
   "diff": [
    {
     "w": "job",
     "cn": "工作",
     "ipa": "dʒɑb"
    },
    {
     "w": "just",
     "cn": "只是；刚刚",
     "ipa": "dʒʌst"
    }
   ]
  },
  "eɪ": {
   "homo": [
    {
     "w": "mail",
     "cn": "邮件",
     "ipa": "meɪl"
    },
    {
     "w": "male",
     "cn": "男性的",
     "ipa": "meɪl"
    }
   ],
   "diff": [
    {
     "w": "day",
     "cn": "天；白天",
     "ipa": "deɪ"
    },
    {
     "w": "make",
     "cn": "做；制造",
     "ipa": "meɪk"
    }
   ]
  },
  "f": {
   "homo": [
    {
     "w": "fair",
     "cn": "集市；公平的",
     "ipa": "fɛr"
    },
    {
     "w": "fare",
     "cn": "车费",
     "ipa": "fɛr"
    }
   ],
   "diff": [
    {
     "w": "if",
     "cn": "如果",
     "ipa": "ɪf"
    },
    {
     "w": "off",
     "cn": "关掉；离开",
     "ipa": "ɔf"
    }
   ]
  },
  "g": {
   "homo": [
    {
     "w": "grown",
     "cn": "长大了的",
     "ipa": "groʊn"
    },
    {
     "w": "groan",
     "cn": "呻吟",
     "ipa": "groʊn"
    }
   ],
   "diff": [
    {
     "w": "big",
     "cn": "大的",
     "ipa": "bɪg"
    },
    {
     "w": "go",
     "cn": "去",
     "ipa": "goʊ"
    }
   ]
  },
  "h": {
   "homo": [
    {
     "w": "here",
     "cn": "这里",
     "ipa": "hir"
    },
    {
     "w": "hear",
     "cn": "听见",
     "ipa": "hir"
    }
   ],
   "diff": [
    {
     "w": "hot",
     "cn": "热的",
     "ipa": "hɑt"
    },
    {
     "w": "hand",
     "cn": "手",
     "ipa": "hænd"
    }
   ]
  },
  "i": {
   "homo": [
    {
     "w": "sea",
     "cn": "海",
     "ipa": "si"
    },
    {
     "w": "see",
     "cn": "看见",
     "ipa": "si"
    }
   ],
   "diff": [
    {
     "w": "each",
     "cn": "每个",
     "ipa": "itʃ"
    },
    {
     "w": "need",
     "cn": "需要",
     "ipa": "nid"
    }
   ]
  },
  "j": {
   "homo": [
    {
     "w": "your",
     "cn": "你的",
     "ipa": "jʊr"
    },
    {
     "w": "you're",
     "cn": "你是（you are）",
     "ipa": "jʊr"
    }
   ],
   "diff": [
    {
     "w": "year",
     "cn": "年",
     "ipa": "jɪr"
    },
    {
     "w": "you",
     "cn": "你",
     "ipa": "ju"
    }
   ]
  },
  "k": {
   "homo": [
    {
     "w": "week",
     "cn": "星期",
     "ipa": "wik"
    },
    {
     "w": "weak",
     "cn": "弱的",
     "ipa": "wik"
    }
   ],
   "diff": [
    {
     "w": "car",
     "cn": "汽车",
     "ipa": "kɑr"
    },
    {
     "w": "cold",
     "cn": "冷的",
     "ipa": "koʊld"
    }
   ]
  },
  "l": {
   "homo": [
    {
     "w": "loan",
     "cn": "借款",
     "ipa": "loʊn"
    },
    {
     "w": "lone",
     "cn": "独自的",
     "ipa": "loʊn"
    }
   ],
   "diff": [
    {
     "w": "late",
     "cn": "迟的",
     "ipa": "leɪt"
    },
    {
     "w": "like",
     "cn": "喜欢",
     "ipa": "laɪk"
    }
   ]
  },
  "m": {
   "homo": [
    {
     "w": "meet",
     "cn": "遇见",
     "ipa": "mit"
    },
    {
     "w": "meat",
     "cn": "肉",
     "ipa": "mit"
    }
   ],
   "diff": [
    {
     "w": "make",
     "cn": "做；制造",
     "ipa": "meɪk"
    },
    {
     "w": "many",
     "cn": "许多",
     "ipa": "ˈmɛni"
    }
   ]
  },
  "n": {
   "homo": [
    {
     "w": "no",
     "cn": "不；没有",
     "ipa": "noʊ"
    },
    {
     "w": "know",
     "cn": "知道",
     "ipa": "noʊ"
    }
   ],
   "diff": [
    {
     "w": "in",
     "cn": "里面",
     "ipa": "ɪn"
    },
    {
     "w": "sun",
     "cn": "太阳",
     "ipa": "sʌn"
    }
   ]
  },
  "oʊ": {
   "homo": [
    {
     "w": "no",
     "cn": "不；没有",
     "ipa": "noʊ"
    },
    {
     "w": "know",
     "cn": "知道",
     "ipa": "noʊ"
    }
   ],
   "diff": [
    {
     "w": "cold",
     "cn": "冷的",
     "ipa": "koʊld"
    },
    {
     "w": "most",
     "cn": "大多数",
     "ipa": "moʊst"
    }
   ]
  },
  "p": {
   "homo": [
    {
     "w": "pair",
     "cn": "一双",
     "ipa": "pɛr"
    },
    {
     "w": "pear",
     "cn": "梨",
     "ipa": "pɛr"
    }
   ],
   "diff": [
    {
     "w": "park",
     "cn": "公园",
     "ipa": "pɑrk"
    },
    {
     "w": "up",
     "cn": "向上",
     "ipa": "ʌp"
    }
   ]
  },
  "r": {
   "homo": [
    {
     "w": "red",
     "cn": "红的",
     "ipa": "rɛd"
    },
    {
     "w": "read",
     "cn": "读（过去式）",
     "ipa": "rɛd"
    }
   ],
   "diff": [
    {
     "w": "road",
     "cn": "路",
     "ipa": "roʊd"
    },
    {
     "w": "car",
     "cn": "汽车",
     "ipa": "kɑr"
    }
   ]
  },
  "s": {
   "homo": [
    {
     "w": "sea",
     "cn": "海",
     "ipa": "si"
    },
    {
     "w": "see",
     "cn": "看见",
     "ipa": "si"
    }
   ],
   "diff": [
    {
     "w": "sit",
     "cn": "坐",
     "ipa": "sɪt"
    },
    {
     "w": "sun",
     "cn": "太阳",
     "ipa": "sʌn"
    }
   ]
  },
  "t": {
   "homo": [
    {
     "w": "to",
     "cn": "到；向",
     "ipa": "tu"
    },
    {
     "w": "too",
     "cn": "也；太",
     "ipa": "tu"
    }
   ],
   "diff": [
    {
     "w": "at",
     "cn": "在",
     "ipa": "æt"
    },
    {
     "w": "time",
     "cn": "时间",
     "ipa": "taɪm"
    }
   ]
  },
  "tʃ": {
   "homo": [
    {
     "w": "which",
     "cn": "哪一个",
     "ipa": "wɪtʃ"
    },
    {
     "w": "witch",
     "cn": "女巫",
     "ipa": "wɪtʃ"
    }
   ],
   "diff": [
    {
     "w": "each",
     "cn": "每个",
     "ipa": "itʃ"
    },
    {
     "w": "much",
     "cn": "很多",
     "ipa": "mʌtʃ"
    }
   ]
  },
  "u": {
   "homo": [
    {
     "w": "do",
     "cn": "做",
     "ipa": "du"
    },
    {
     "w": "due",
     "cn": "到期的",
     "ipa": "du"
    }
   ],
   "diff": [
    {
     "w": "too",
     "cn": "也；太",
     "ipa": "tu"
    },
    {
     "w": "food",
     "cn": "食物",
     "ipa": "fud"
    }
   ]
  },
  "v": {
   "homo": [
    {
     "w": "vain",
     "cn": "徒劳的",
     "ipa": "veɪn"
    },
    {
     "w": "vein",
     "cn": "血管",
     "ipa": "veɪn"
    }
   ],
   "diff": [
    {
     "w": "of",
     "cn": "…的",
     "ipa": "ʌv"
    },
    {
     "w": "very",
     "cn": "非常",
     "ipa": "ˈvɛri"
    }
   ]
  },
  "w": {
   "homo": [
    {
     "w": "week",
     "cn": "星期",
     "ipa": "wik"
    },
    {
     "w": "weak",
     "cn": "弱的",
     "ipa": "wik"
    }
   ],
   "diff": [
    {
     "w": "walk",
     "cn": "走",
     "ipa": "wɔk"
    },
    {
     "w": "want",
     "cn": "想要",
     "ipa": "wɑnt"
    }
   ]
  },
  "z": {
   "homo": [
    {
     "w": "rose",
     "cn": "玫瑰",
     "ipa": "roʊz"
    },
    {
     "w": "rows",
     "cn": "一排排",
     "ipa": "roʊz"
    }
   ],
   "diff": [
    {
     "w": "rise",
     "cn": "上升",
     "ipa": "raɪz"
    },
    {
     "w": "his",
     "cn": "他的",
     "ipa": "hɪz"
    }
   ]
  },
  "æ": {
   "homo": [
    {
     "w": "ad",
     "cn": "广告",
     "ipa": "æd"
    },
    {
     "w": "add",
     "cn": "加",
     "ipa": "æd"
    }
   ],
   "diff": [
    {
     "w": "at",
     "cn": "在",
     "ipa": "æt"
    },
    {
     "w": "bad",
     "cn": "坏的",
     "ipa": "bæd"
    }
   ]
  },
  "ð": {
   "homo": [
    {
     "w": "there",
     "cn": "那里",
     "ipa": "ðɛr"
    },
    {
     "w": "their",
     "cn": "他们的",
     "ipa": "ðɛr"
    }
   ],
   "diff": [
    {
     "w": "they",
     "cn": "他们",
     "ipa": "ðeɪ"
    },
    {
     "w": "this",
     "cn": "这个",
     "ipa": "ðɪs"
    }
   ]
  },
  "ŋ": {
   "homo": [
    {
     "w": "ring",
     "cn": "戒指；响",
     "ipa": "rɪŋ"
    },
    {
     "w": "wring",
     "cn": "拧干",
     "ipa": "rɪŋ"
    }
   ],
   "diff": [
    {
     "w": "long",
     "cn": "长的",
     "ipa": "lɔŋ"
    },
    {
     "w": "think",
     "cn": "想；认为",
     "ipa": "θɪŋk"
    }
   ]
  },
  "ɑ": {
   "homo": [
    {
     "w": "not",
     "cn": "不",
     "ipa": "nɑt"
    },
    {
     "w": "knot",
     "cn": "结",
     "ipa": "nɑt"
    }
   ],
   "diff": [
    {
     "w": "car",
     "cn": "汽车",
     "ipa": "kɑr"
    },
    {
     "w": "hot",
     "cn": "热的",
     "ipa": "hɑt"
    }
   ]
  },
  "ɔ": {
   "homo": [
    {
     "w": "for",
     "cn": "为了",
     "ipa": "fɔr"
    },
    {
     "w": "four",
     "cn": "四",
     "ipa": "fɔr"
    }
   ],
   "diff": [
    {
     "w": "walk",
     "cn": "走",
     "ipa": "wɔk"
    },
    {
     "w": "short",
     "cn": "短的",
     "ipa": "ʃɔrt"
    }
   ]
  },
  "ɔɪ": {
   "homo": [],
   "diff": [
    {
     "w": "choice",
     "cn": "选择",
     "ipa": "tʃɔɪs"
    },
    {
     "w": "enjoy",
     "cn": "享受",
     "ipa": "ɛnˈdʒɔɪ"
    }
   ],
   "hn": "读 /ɔɪ/ 的词全是 oi、oy 拼法，一个音只对应一种拼写；剩下的同音只有人名地名（Roy/Troy、Boyd），不算常用词。"
  },
  "ə": {
   "homo": [],
   "diff": [
    {
     "w": "about",
     "cn": "关于",
     "ipa": "əˈbaʊt"
    },
    {
     "w": "away",
     "cn": "离开",
     "ipa": "əˈweɪ"
    }
   ],
   "hn": "/ə/ 只出现在非重读音节，而英语同音词靠重读音节相同；两个词读音全同又都含 /ə/ 的常用对不存在。"
  },
  "ɚ": {
   "homo": [
    {
     "w": "hour",
     "cn": "小时",
     "ipa": "ˈaʊɚ"
    },
    {
     "w": "our",
     "cn": "我们的",
     "ipa": "ˈaʊɚ"
    }
   ],
   "diff": [
    {
     "w": "enter",
     "cn": "进入",
     "ipa": "ˈɛntɚ"
    },
    {
     "w": "over",
     "cn": "在…上方；结束",
     "ipa": "ˈoʊvɚ"
    }
   ]
  },
  "ɛ": {
   "homo": [
    {
     "w": "red",
     "cn": "红的",
     "ipa": "rɛd"
    },
    {
     "w": "read",
     "cn": "读（过去式）",
     "ipa": "rɛd"
    }
   ],
   "diff": [
    {
     "w": "many",
     "cn": "许多",
     "ipa": "ˈmɛni"
    },
    {
     "w": "when",
     "cn": "什么时候",
     "ipa": "wɛn"
    }
   ]
  },
  "ɝ": {
   "homo": [
    {
     "w": "heard",
     "cn": "听见了",
     "ipa": "hɝd"
    },
    {
     "w": "herd",
     "cn": "兽群",
     "ipa": "hɝd"
    }
   ],
   "diff": [
    {
     "w": "her",
     "cn": "她的",
     "ipa": "hɝ"
    },
    {
     "w": "work",
     "cn": "工作",
     "ipa": "wɝk"
    }
   ]
  },
  "ɪ": {
   "homo": [
    {
     "w": "in",
     "cn": "在…里",
     "ipa": "ɪn"
    },
    {
     "w": "inn",
     "cn": "小旅馆",
     "ipa": "ɪn"
    }
   ],
   "diff": [
    {
     "w": "big",
     "cn": "大的",
     "ipa": "bɪg"
    },
    {
     "w": "sit",
     "cn": "坐",
     "ipa": "sɪt"
    }
   ]
  },
  "ʃ": {
   "homo": [
    {
     "w": "shoe",
     "cn": "鞋",
     "ipa": "ʃu"
    },
    {
     "w": "shoo",
     "cn": "嘘（赶走）",
     "ipa": "ʃu"
    }
   ],
   "diff": [
    {
     "w": "she",
     "cn": "她",
     "ipa": "ʃi"
    },
    {
     "w": "wash",
     "cn": "洗",
     "ipa": "wɑʃ"
    }
   ]
  },
  "ʊ": {
   "homo": [
    {
     "w": "wood",
     "cn": "木头",
     "ipa": "wʊd"
    },
    {
     "w": "would",
     "cn": "将会",
     "ipa": "wʊd"
    }
   ],
   "diff": [
    {
     "w": "book",
     "cn": "书",
     "ipa": "bʊk"
    },
    {
     "w": "foot",
     "cn": "脚",
     "ipa": "fʊt"
    }
   ]
  },
  "ʌ": {
   "homo": [
    {
     "w": "sun",
     "cn": "太阳",
     "ipa": "sʌn"
    },
    {
     "w": "son",
     "cn": "儿子",
     "ipa": "sʌn"
    }
   ],
   "diff": [
    {
     "w": "bus",
     "cn": "公交车",
     "ipa": "bʌs"
    },
    {
     "w": "cut",
     "cn": "切",
     "ipa": "kʌt"
    }
   ]
  },
  "ʒ": {
   "homo": [],
   "diff": [
    {
     "w": "measure",
     "cn": "测量",
     "ipa": "ˈmɛʒɚ"
    },
    {
     "w": "visual",
     "cn": "视觉的",
     "ipa": "ˈvɪʒəwəl"
    }
   ],
   "hn": "/ʒ/ 在 measure、visual、garage 这类词里都不重读，彼此读音全不相同，找不到两个读音完全一致的常用词。"
  },
  "θ": {
   "homo": [
    {
     "w": "threw",
     "cn": "扔了（throw 过去式）",
     "ipa": "θru"
    },
    {
     "w": "through",
     "cn": "穿过",
     "ipa": "θru"
    }
   ],
   "diff": [
    {
     "w": "think",
     "cn": "想；认为",
     "ipa": "θɪŋk"
    },
    {
     "w": "month",
     "cn": "月份",
     "ipa": "mʌnθ"
    }
   ]
  }
 }
};
