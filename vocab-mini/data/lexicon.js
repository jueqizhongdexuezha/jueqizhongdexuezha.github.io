/* ============================================================
 * vocab-mini 词库分片 01  |  第一组正式 32 词
 * ------------------------------------------------------------
 * 本批 32 词按词性分组入库：名词 10、动词/动词性分词 10、
 * 形容词/副词 5、介词/连词/限定词/冠词 7。
 * 文案为初稿：每条独立完整，不写「见上文」这类依赖上下文的表述。
 * 词形按语篇实际形态入库：games、indicated、nearest 保留原形态，
 * 并在 cn 里注明原形，避免与原形混淆。
 *
 * 字段说明：
 *   w      单词
 *   pos    词性
 *   cn     核心中文义（含语篇用法提示）
 *   ipa    音标（界面里切成一个个音素，逐个可点）
 *   syl    音节切分
 *   read   中文近音 + 场景钩子（第一眼看到的大字）
 *   struct 构件，每项 { t:片段, g:含义, k:"r"真词源 / "m"助记 / "w"我写的 }
 *   literal 字面义 → 引申义 的推导
 *   memo   收口句，目标 12–18 字，上限 20，允许自嘲吐槽
 *   etym   true = 构件全部可查证；false = 含助记/字母物象
 *   eg     例句
 *   fam    同族词，括号内是拆解式释义
 * ============================================================ */
window.LEXICON_PARTS = window.LEXICON_PARTS || [];

window.LEXICON_PARTS.push({
  "version": "1.0.0",
  "label": "第一组正式 32 词（名词10 · 动词10 · 形副5 · 介连限冠7）",
  "updated": "2026-11-29",
  "words": [
    {
        "w": "stadium",
        "pos": "n.",
        "cn": "体育场（看台围着一圈跑道）",
        "ipa": "/ˈsteɪdiəm/",
        "syl": "sta·di·um",
        "read": "「斯泰-迪-厄姆」站着看一圈跑道",
        "struct": [
            {
                "t": "sta",
                "g": "站（stand / stay 同源）",
                "k": "r"
            },
            {
                "t": "dium",
                "g": "古希腊量跑道的单位 stadion",
                "k": "r"
            }
        ],
        "literal": "一圈跑道站满人 → 体育场",
        "memo": "跑道围一圈，人站着看——体育场",
        "etym": true,
        "eg": "The new stadium holds sixty thousand people.（新体育场能容纳六万人。）",
        "fam": [
            "studio 站着干活的地方——工作室",
            "station 站着等的地方——车站"
        ]
    },
    {
        "w": "month",
        "pos": "n.",
        "cn": "月；一个月",
        "ipa": "/mʌnθ/",
        "syl": "month",
        "read": "「曼-θ」月亮圆一轮",
        "struct": [
            {
                "t": "mon",
                "g": "moon 月亮（少一个 o）",
                "k": "r"
            },
            {
                "t": "th",
                "g": "名词后缀，表一段周期",
                "k": "r"
            }
        ],
        "literal": "月亮走完一轮 → 一个月",
        "memo": "月亮圆缺一圈，正好一个月",
        "etym": true,
        "eg": "The rent is paid at the end of each month.（房租每月底交。）",
        "fam": [
            "moon 月亮"
        ]
    },
    {
        "w": "heart",
        "pos": "n.",
        "cn": "心脏；核心",
        "ipa": "/hɑːrt/",
        "syl": "heart",
        "read": "「哈特」胸膛里那面鼓",
        "struct": [
            {
                "t": "hear",
                "g": "听（hear）",
                "k": "m"
            },
            {
                "t": "t",
                "g": "一件顶在胸口的东西",
                "k": "m"
            }
        ],
        "literal": "躺下能听见它敲鼓 → 心脏 → 事情的核心",
        "memo": "躺平能听见它敲鼓——那就是心",
        "etym": false,
        "eg": "The main function of the heart is to pump blood.（心脏的主要功能是泵血。）",
        "fam": [
            "hearty 心里热乎的——热情的"
        ]
    },
    {
        "w": "hotel",
        "pos": "n.",
        "cn": "旅馆；酒店",
        "ipa": "/hoʊˈtel/",
        "syl": "ho·tel",
        "read": "「后-泰尔」先报房号的房子",
        "struct": [
            {
                "t": "ho",
                "g": "house 房子（省掉 use）",
                "k": "m"
            },
            {
                "t": "tel",
                "g": "tell 说出——报房号",
                "k": "m"
            }
        ],
        "literal": "报出房号的房子 → 旅馆",
        "memo": "进门先报个房号——那栋是旅馆",
        "etym": false,
        "eg": "We booked a hotel near the station.（我们在车站附近订了家旅馆。）",
        "fam": [
            "hospital 客人躺着养病的地方——医院",
            "hostel 便宜版旅馆——青年旅舍"
        ]
    },
    {
        "w": "zone",
        "pos": "n.",
        "cn": "区域；地带",
        "ipa": "/zoʊn/",
        "syl": "zone",
        "read": "「奏恩」腰上系一圈",
        "struct": [
            {
                "t": "zon",
                "g": "腰带、绕一圈",
                "k": "r"
            },
            {
                "t": "e",
                "g": "词尾",
                "k": "m"
            }
        ],
        "literal": "腰上绕一圈 → 划出来的一块地",
        "memo": "腰上系一圈，圈里那片就叫区",
        "etym": true,
        "eg": "Cars are not allowed in this zone.（这个区域不许汽车通行。）",
        "fam": [
            "zoned 划成区的——分区的"
        ]
    },
    {
        "w": "parking",
        "pos": "n.",
        "cn": "停车；停车场（原形 park）",
        "ipa": "/ˈpɑːrkɪŋ/",
        "syl": "park·ing",
        "read": "「帕-king」把车圈进场里",
        "struct": [
            {
                "t": "park",
                "g": "围起来的场地",
                "k": "r"
            },
            {
                "t": "-ing",
                "g": "动名词后缀，把动作变成事",
                "k": "r"
            }
        ],
        "literal": "把车圈进那片场地 → 停车这件事、停车的地方",
        "memo": "车也有自己的园子，进去就叫停车",
        "etym": true,
        "eg": "Parking is free on Sundays.（周日停车免费。）",
        "fam": [
            "park 围起来的园子——公园；停放",
            "parked 已经停好的"
        ]
    },
    {
        "w": "pass",
        "pos": "v./n.",
        "cn": "通过；通行；传",
        "ipa": "/pæs/",
        "syl": "pass",
        "read": "「帕斯」迈一步就过去",
        "struct": [
            {
                "t": "pass",
                "g": "步（pace / 拉丁 passus）",
                "k": "r"
            }
        ],
        "literal": "迈一步过去 → 通过；递过去 → 传",
        "memo": "一步迈过去，关卡就懒得拦你",
        "etym": true,
        "eg": "You need a card to pass the gate.（过这道门需要刷卡。）",
        "fam": [
            "passage 一步步走过的地方——通道",
            "passenger 走过去的人——乘客",
            "password 放行的那句话——密码"
        ]
    },
    {
        "w": "fee",
        "pos": "n.",
        "cn": "费用；手续费",
        "ipa": "/fiː/",
        "syl": "fee",
        "read": "「菲」先掏钱再办事",
        "struct": [
            {
                "t": "fee",
                "g": "古英语 feoh：牛羊、财产",
                "k": "r"
            }
        ],
        "literal": "从前拿牛羊抵账 → 现在拿钱 → 费用",
        "memo": "早先用牛羊抵，现在直接掏钱",
        "etym": true,
        "eg": "There is a small fee for the service.（这项服务收一点手续费。）",
        "fam": [
            "fief 给了地就得交的——封地",
            "fellow 一起凑钱的人——伙伴",
            "feeless 不用掏钱的——免费"
        ]
    },
    {
        "w": "team",
        "pos": "n.",
        "cn": "队；团队",
        "ipa": "/tiːm/",
        "syl": "team",
        "read": "「提姆」一根绳上的几头",
        "struct": [
            {
                "t": "tea",
                "g": "同一根绳",
                "k": "m"
            },
            {
                "t": "m",
                "g": "muster 集合",
                "k": "m"
            }
        ],
        "literal": "古英语里是一群拉车的牲口 → 一队人",
        "memo": "一根绳上拴几头，劲儿才往一处使",
        "etym": false,
        "eg": "Our team won the match by two goals.（我们队以两球取胜。）",
        "fam": [
            "teamwork 一队人一起使劲——协作"
        ]
    },
    {
        "w": "games",
        "pos": "n.",
        "cn": "比赛项目；运动会（原形 game，此处为复数）",
        "ipa": "/ɡeɪmz/",
        "syl": "games",
        "read": "「给姆兹」一场接一场地玩",
        "struct": [
            {
                "t": "game",
                "g": "古英语 gamen：一起取乐",
                "k": "r"
            },
            {
                "t": "-s",
                "g": "复数，指一整批赛事",
                "k": "r"
            }
        ],
        "literal": "多场取乐的事凑在一起 → 比赛项目、运动会",
        "memo": "一场叫 game，凑一片就是运动会",
        "etym": true,
        "eg": "She won three gold medals at the games.（她在运动会上拿了三块金牌。）",
        "fam": [
            "game 一场游戏——比赛",
            "gaming 玩这件事——游戏业"
        ]
    },
    {
        "w": "park",
        "pos": "v./n.",
        "cn": "停放（车）；公园",
        "ipa": "/pɑːrk/",
        "syl": "park",
        "read": "「帕克」车回自己的园子",
        "struct": [
            {
                "t": "park",
                "g": "围起来的场地",
                "k": "r"
            }
        ],
        "literal": "把车放进围场 → 停放；围场本身 → 公园",
        "memo": "车也有园子，晚上回去歇着",
        "etym": true,
        "eg": "You can park behind the building.（你可以把车停在大楼后面。）",
        "fam": [
            "parking 停车；停车场",
            "parked 停着的"
        ]
    },
    {
        "w": "want",
        "pos": "v.",
        "cn": "想要；缺少",
        "ipa": "/wɑːnt/",
        "syl": "want",
        "read": "「旺特」缺了才想要",
        "struct": [
            {
                "t": "want",
                "g": "古诺斯语 vanta：缺少",
                "k": "r"
            }
        ],
        "literal": "缺什么就惦记什么 → 想要",
        "memo": "缺着，才惦记——想要就是这么来的",
        "etym": true,
        "eg": "I want a cup of hot tea.（我想要一杯热茶。）",
        "fam": [
            "wanted 被想要的——受通缉的"
        ]
    },
    {
        "w": "need",
        "pos": "v./n.",
        "cn": "需要；必要",
        "ipa": "/niːd/",
        "syl": "need",
        "read": "「尼德」逼到眼前的那个",
        "struct": [
            {
                "t": "need",
                "g": "古英语 nēod：逼迫、非办不可",
                "k": "r"
            }
        ],
        "literal": "逼到眼前非办不可 → 需要",
        "memo": "逼到眼前躲不开的，才叫需要",
        "etym": true,
        "eg": "You need to show your ID at the desk.（你需要在柜台出示证件。）",
        "fam": [
            "needy 老是缺的——贫困的"
        ]
    },
    {
        "w": "require",
        "pos": "v.",
        "cn": "需要；要求",
        "ipa": "/rɪˈkwaɪr/",
        "syl": "re·quire",
        "read": "「瑞-夸伊尔」反复去求",
        "struct": [
            {
                "t": "re-",
                "g": "再次、反复",
                "k": "r"
            },
            {
                "t": "quire",
                "g": "寻求（拉丁 quaerere）",
                "k": "r"
            }
        ],
        "literal": "一次次寻求 → 要求；非要不可 → 需要",
        "memo": "一次次地求人——这就是要求",
        "etym": true,
        "eg": "This job requires patience.（这份工作需要耐心。）",
        "fam": [
            "request 一再求——请求",
            "inquire 往里问——询问"
        ]
    },
    {
        "w": "enter",
        "pos": "v.",
        "cn": "进入；输入",
        "ipa": "/ˈentər/",
        "syl": "en·ter",
        "read": "「恩-特尔」往里迈一步",
        "struct": [
            {
                "t": "en-",
                "g": "往里（拉丁 in）",
                "k": "r"
            },
            {
                "t": "-ter",
                "g": "比较级词尾的残留（inter 一族）",
                "k": "m"
            }
        ],
        "literal": "走到里面去 → 进入；把字送进去 → 输入",
        "memo": "往里迈一步，人就进到里面了",
        "etym": true,
        "eg": "Please enter the room quietly.（请安静地进房间。）",
        "fam": [
            "entry 进去的那一下——入口，条目",
            "entrance 入口"
        ]
    },
    {
        "w": "make",
        "pos": "v.",
        "cn": "制作；使得",
        "ipa": "/meɪk/",
        "syl": "make",
        "read": "「美克」揉一揉就成形",
        "struct": [
            {
                "t": "make",
                "g": "古英语 macian：揉捏、建造",
                "k": "r"
            }
        ],
        "literal": "把材料揉成形 → 做出来；把状态弄成 → 使得",
        "memo": "揉一揉捏出个东西——这就是做",
        "etym": true,
        "eg": "They make bread in this small shop.（他们在这小店里做面包。）",
        "fam": [
            "maker 做的人——制造者",
            "makeup 做上去的东西——化妆，构成"
        ]
    },
    {
        "w": "indicated",
        "pos": "v.",
        "cn": "表明；指示（原形 indicate，此处为过去式 / 过去分词）",
        "ipa": "/ˈɪndɪkeɪtɪd/",
        "syl": "in·di·cat·ed",
        "read": "「因-迪-凯特-的」朝里指了一下",
        "struct": [
            {
                "t": "in-",
                "g": "朝里、向内",
                "k": "r"
            },
            {
                "t": "dic",
                "g": "说（dict 一族）",
                "k": "r"
            },
            {
                "t": "-ate",
                "g": "动词后缀",
                "k": "r"
            },
            {
                "t": "-d",
                "g": "过去 / 过去分词，表示已经发生",
                "k": "r"
            }
        ],
        "literal": "往里说了一句 → 指给人看 → 表明；加了 -d 就是「已经表明」",
        "memo": "指了一下，话就算说明白了",
        "etym": true,
        "eg": "The survey indicated strong support for the plan.（调查表明这项计划得到强力支持。）",
        "fam": [
            "indicate 原形——表明",
            "indication 说出来的信号——迹象",
            "index 用来指路的东西——索引"
        ]
    },
    {
        "w": "download",
        "pos": "v./n.",
        "cn": "下载",
        "ipa": "/ˈdaʊnloʊd/",
        "syl": "down·load",
        "read": "「当-漏德」往自己这边装一车",
        "struct": [
            {
                "t": "down",
                "g": "向下，往自己这边",
                "k": "r"
            },
            {
                "t": "load",
                "g": "装货",
                "k": "r"
            }
        ],
        "literal": "把东西往下装 → 下到自己机器里",
        "memo": "往自己这边装一车——这就是下载",
        "etym": true,
        "eg": "You can download the file for free.（这个文件可以免费下载。）",
        "fam": [
            "upload 往上装——上传",
            "load 装货",
            "payload 要装的那部分——有效载荷"
        ]
    },
    {
        "w": "call",
        "pos": "v./n.",
        "cn": "叫；打电话；称呼",
        "ipa": "/kɔːl/",
        "syl": "call",
        "read": "「考」嗓门一亮",
        "struct": [
            {
                "t": "call",
                "g": "古诺斯语 kalla：大声喊",
                "k": "r"
            }
        ],
        "literal": "喊一声 → 叫；隔空喊 → 打电话",
        "memo": "嗓门一亮，人就顺着声音过来",
        "etym": true,
        "eg": "Call me when you get home.（到家给我打个电话。）",
        "fam": [
            "recall 再喊回来——回忆，召回",
            "caller 喊的人——来电者"
        ]
    },
    {
        "w": "play",
        "pos": "v./n.",
        "cn": "玩；播放；比赛",
        "ipa": "/pleɪ/",
        "syl": "play",
        "read": "「普雷」手脚动起来",
        "struct": [
            {
                "t": "play",
                "g": "古英语 plegan：活动、操练",
                "k": "r"
            }
        ],
        "literal": "手脚动起来 → 玩；让机器动起来 → 播放",
        "memo": "人动起来是玩，机器动起来是放",
        "etym": true,
        "eg": "The children play in the yard after school.（孩子们放学后在院子里玩。）",
        "fam": [
            "player 动的那个人——选手，播放器",
            "playground 动的场地——操场"
        ]
    },
    {
        "w": "strictly",
        "pos": "adv.",
        "cn": "严格地；完全地",
        "ipa": "/ˈstrɪktli/",
        "syl": "strict·ly",
        "read": "「斯特里克特-利」线绷得没一点松",
        "struct": [
            {
                "t": "strict",
                "g": "拉紧（拉丁 stringere）",
                "k": "r"
            },
            {
                "t": "-ly",
                "g": "副词后缀",
                "k": "r"
            }
        ],
        "literal": "把线拉到最紧 → 严格地；一点不含糊 → 完全地",
        "memo": "线绷到一点余地都没有——严格",
        "etym": true,
        "eg": "Smoking is strictly forbidden here.（这里严禁吸烟。）",
        "fam": [
            "strict 拉紧的——严格的",
            "restrict 往回拉紧——限制",
            "district 拉出来的一块地——区域"
        ]
    },
    {
        "w": "most",
        "pos": "adj./adv.",
        "cn": "最多的；最",
        "ipa": "/moʊst/",
        "syl": "most",
        "read": "「牟斯特」比更多还多一点",
        "struct": [
            {
                "t": "mo",
                "g": "mā：更多（more）",
                "k": "r"
            },
            {
                "t": "-st",
                "g": "最高级词尾",
                "k": "r"
            }
        ],
        "literal": "比「更多」再进一步 → 最",
        "memo": "比更多再进一步，那就是最",
        "etym": true,
        "eg": "This is the most useful app I have.（这是我用过最有用的应用。）",
        "fam": [
            "more 更多",
            "almost 差一点就到最——几乎",
            "mostly 大部分情况下——主要地"
        ]
    },
    {
        "w": "nearest",
        "pos": "adj.",
        "cn": "最近的（原形 near，此处为最高级）",
        "ipa": "/ˈnɪrɪst/",
        "syl": "near·est",
        "read": "「尼尔-瑞斯特」一圈比下来最近的那个",
        "struct": [
            {
                "t": "near",
                "g": "近（古英语 nēah）",
                "k": "r"
            },
            {
                "t": "-est",
                "g": "最高级词尾",
                "k": "r"
            }
        ],
        "literal": "近到不能再近 → 最近的",
        "memo": "一圈比下来，就它离得最近",
        "etym": true,
        "eg": "The nearest bank is two blocks away.（最近的银行隔两条街。）",
        "fam": [
            "near 近",
            "nearly 差不多到了——几乎",
            "nearby 就在旁边"
        ]
    },
    {
        "w": "right",
        "pos": "adj./adv./n.",
        "cn": "正确的；右边的；权利",
        "ipa": "/raɪt/",
        "syl": "right",
        "read": "「瑞特」拉直不歪",
        "struct": [
            {
                "t": "right",
                "g": "古英语 riht：直的",
                "k": "r"
            }
        ],
        "literal": "拉直不歪 → 对的；右手那条 → 右边；该得的那份 → 权利",
        "memo": "直的就是对的，歪的自然不对",
        "etym": true,
        "eg": "You are right about the time.（时间上你说得对。）",
        "fam": [
            "rightly 正当地",
            "upright 站得直——正直的"
        ]
    },
    {
        "w": "sure",
        "pos": "adj.",
        "cn": "确信的；一定的",
        "ipa": "/ʃʊr/",
        "syl": "sure",
        "read": "「舒尔」心里不打鼓",
        "struct": [
            {
                "t": "sure",
                "g": "拉丁 securus：无忧（secure 的缩略）",
                "k": "r"
            }
        ],
        "literal": "心里一点不担心 → 确信",
        "memo": "心里不打鼓，那就是确定了",
        "etym": true,
        "eg": "I am sure he will come on time.（我确定他会准时到。）",
        "fam": [
            "secure 不用操心——安全的",
            "ensure 使之确定——确保",
            "insure 上个保险——投保"
        ]
    },
    {
        "w": "if",
        "pos": "conj.",
        "cn": "如果；是否",
        "ipa": "/ɪf/",
        "syl": "if",
        "read": "「伊夫」话先留个口子",
        "struct": [
            {
                "t": "if",
                "g": "古英语 gif：假如",
                "k": "r"
            }
        ],
        "literal": "先摆一个条件 → 如果；把话留个空 → 是否",
        "memo": "话先留个口子，成不成看那边",
        "etym": true,
        "eg": "If it rains, we will stay inside.（如果下雨，我们就待在屋里。）",
        "fam": [
            "iff 数学里的「当且仅当」",
            "as if 好像——先把假设摆上",
            "ifs and buts 各种「如果」——借口"
        ]
    },
    {
        "w": "in",
        "pos": "prep./adv.",
        "cn": "在……里；进入",
        "ipa": "/ɪn/",
        "syl": "in",
        "read": "「因」一脚踏进圈里",
        "struct": [
            {
                "t": "in",
                "g": "里面（古英语同形）",
                "k": "r"
            }
        ],
        "literal": "装在框里 → 在……里；往里走 → 进入",
        "memo": "一脚踏进圈里，就是在里面",
        "etym": true,
        "eg": "The keys are in my bag.（钥匙在我包里。）",
        "fam": [
            "into 往里到——进入",
            "inner 更里面的",
            "inside 里面那侧"
        ]
    },
    {
        "w": "when",
        "pos": "conj./adv.",
        "cn": "当……时；什么时候",
        "ipa": "/wen/",
        "syl": "when",
        "read": "「温」问一句哪会儿",
        "struct": [
            {
                "t": "wh",
                "g": "疑问词干 hwa：何、谁",
                "k": "r"
            },
            {
                "t": "en",
                "g": "时间词尾（与 then 同理）",
                "k": "m"
            }
        ],
        "literal": "问哪一刻 → 什么时候；把那一刻连起来 → 当……时",
        "memo": "问一句「哪会儿」，答案就是当",
        "etym": true,
        "eg": "Call me when you arrive.（你到了就打电话给我。）",
        "fam": [
            "whenever 随便哪会儿——每当",
            "while 一段时间——当……期间"
        ]
    },
    {
        "w": "this",
        "pos": "det./pron.",
        "cn": "这个",
        "ipa": "/ðɪs/",
        "syl": "this",
        "read": "「迪斯」手指头点的最近那个",
        "struct": [
            {
                "t": "th",
                "g": "指（that / the 同一个 th）",
                "k": "r"
            },
            {
                "t": "is",
                "g": "就在眼前这一个（古英语 þes 的残留）",
                "k": "m"
            }
        ],
        "literal": "手指点到最近那一个 → 这个",
        "memo": "手指头一点，指的就是这个",
        "etym": true,
        "eg": "This book is easier than that one.（这本书比那本容易。）",
        "fam": [
            "these 这些",
            "that 那个",
            "the 那个（双方都知道的）"
        ]
    },
    {
        "w": "the",
        "pos": "art.",
        "cn": "这个 / 那个（定冠词，指双方都知道的）",
        "ipa": "/ðə/",
        "syl": "the",
        "read": "「惹」说的那个你也知道",
        "struct": [
            {
                "t": "the",
                "g": "古英语 se 的变形：指已知的那个",
                "k": "r"
            }
        ],
        "literal": "双方都清楚的那一个 → 定冠词",
        "memo": "你说的那个我也知道——才敢用 the",
        "etym": true,
        "eg": "The man at the door is my uncle.（门口那个人是我叔叔。）",
        "fam": [
            "this 这个",
            "that 那个",
            "these 这些"
        ]
    },
    {
        "w": "each",
        "pos": "det./pron.",
        "cn": "每个；各自",
        "ipa": "/iːtʃ/",
        "syl": "each",
        "read": "「伊奇」一个个点名，一个不落",
        "struct": [
            {
                "t": "ea",
                "g": "古英语 ǣ：永远、每一个",
                "k": "r"
            },
            {
                "t": "ch",
                "g": "alike 相似（lic 的残留）",
                "k": "m"
            }
        ],
        "literal": "一个个都同样对待 → 每个；分开看 → 各自",
        "memo": "点名点过去，一个都不落下",
        "etym": true,
        "eg": "Each student has a locker.（每个学生都有一个储物柜。）",
        "fam": [
            "every 每一个（强调整体）",
            "each other 彼此"
        ]
    },
    {
        "w": "across",
        "pos": "prep./adv.",
        "cn": "穿过；横过；在……对面",
        "ipa": "/əˈkrɔːs/",
        "syl": "a·cross",
        "read": "「厄-克罗斯」从十字这头到那头",
        "struct": [
            {
                "t": "a-",
                "g": "在……上（古英语前缀）",
                "k": "r"
            },
            {
                "t": "cross",
                "g": "十字、交叉",
                "k": "r"
            }
        ],
        "literal": "在十字上横过去 → 穿过；到了那边 → 在对面",
        "memo": "从十字这头走到那头——穿过",
        "etym": true,
        "eg": "She walked across the bridge.（她走过了那座桥。）",
        "fam": [
            "cross 十字——穿过",
            "crossing 过街的地方——路口",
            "crossroads 十字路口"
        ]
    }
]
});
