/* ============================================================
   data/morph.js —— 词素构件表（规则外置，随便加，主文件不用动）
   ------------------------------------------------------------
   这张表就是「拆词素材库」。页面运行时会读它，按类型在词首 / 词尾 /
   词内找字母串，命中的构件记进本机的词素账本（localStorage: vm.morph.v1）。
   以后想加新构件：往 items 里再塞一条就行，index.html 一个字都不用改。

   一条构件的字段（一条 = 一个对象）：
     key   必填  唯一标识，账本按它累计。同一个词根的不同写法共用一条
     kind  必填  'source' = 真词源（查得到词源书、语料）
                 'self'   = 自己造的串（成串出现但没词源依据，两栏永不合账）
     type  必填  prefix(前缀) / suffix(后缀) / root(词根) / letter(字母物象) / family(自造家族)
     forms 必填  实际去匹配的字母串数组，可以多个写法：[con, com, cor]
                 前缀看词首、后缀看词尾、词根与家族看词内；同一词可命中多个
     gloss 建议  一句人话，卡片上直接显示
     tier  可选  'core' = 卡片主位置直接露（默认）；'more' = 收进「更多构件」，
                 学生点开才看。口径：主位置只放最常考、一眼能懂的。
     scope 可选  强制匹配位置：start / end / in / none
                 不写就按 type 推：prefix→start，suffix→end，root/family/letter→in
                 none = 只当参考资料登记，不自动匹配（歧义太大，宁可不上账）
     why   可选  scope: none 时写清为什么不自动匹配
     note  可选  备注

   2026-12-03 全表重写口径（用户定的，79 条全部过一遍）：
     · 只写「一个读音 / 一个画面 + 一句人话」，像 most 里的 o ——「哦，这就是我能
       挣到的最多的钱吗」，看完就记住，不写词源、不写术语、不写拉丁语怎么演变的；
     · 每条只留一个记忆点，不贪多；同一个构件不再附带第二层解释；
     · 变体写法只在 forms 里留着，note 里只写「跟谁容易混」，不写语源。
============================================================ */
window.MORPH_DATA = {
  version: '1.3.0',
  updated: '2026-12-03',

  /* 类型的中文标签，卡片上显示用（自造件一律换成「自造」，不出现「根」字） */
  types: {
    prefix: { label: '前缀' },
    suffix: { label: '后缀' },
    root:   { label: '词根' },
    letter: { label: '字母组合' },
    family: { label: '家族' }
  },

  /* 权重口径：只吃真实背记数据，系数放这儿，改数字就行，主文件不用动。
     seen  = 三档复习里点过的次数
     box   = 现在的复习档位（0 不认识 / 1 模糊 / 2-3 认识，越高越熟）
     wrong = 听写里打错的次数
     构件权重 = 用到它的所有词的 (seen*seen系数 + box*box系数 + wrong*wrong系数) 之和 */
  weights: { seen: 3, box: 4, wrong: 5 },

  items: [
    /* ================= 一、字母串 =================
       单字母不占位置（几乎词词都有），只作读音锚点：看到这个字母，心里先出那个音。 */
    { key: 'b',  kind: 'source', type: 'letter', forms: ['b'],  gloss: '读「拨」——ball 一拨就滚了', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'd',  kind: 'source', type: 'letter', forms: ['d'],  gloss: '读「得」——door 一推，得开', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'n',  kind: 'source', type: 'letter', forms: ['n'],  gloss: '读「嗯」——no 一声嗯，就是不行', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'c',  kind: 'source', type: 'letter', forms: ['c'],  gloss: '读「克」——cat 一开口就是克', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'f',  kind: 'source', type: 'letter', forms: ['f'],  gloss: '读「夫」——five 一吹气就成夫', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'h',  kind: 'source', type: 'letter', forms: ['h'],  gloss: '读「喝」——hot 哈一口气就是喝', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    /* o：用户点名要的那句，按这个写法当样板 */
    { key: 'o',  kind: 'source', type: 'letter', forms: ['o'],  gloss: '读「哦」——哦，这就是我能挣到的最多的钱吗（most 里的 o 就这一声）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 's',  kind: 'source', type: 'letter', forms: ['s'],  gloss: '读「丝」——six 一出声就是丝', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'm',  kind: 'source', type: 'letter', forms: ['m'],  gloss: '闭上嘴的「嗯」——mom 一闭嘴就出来了', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'r',  kind: 'source', type: 'letter', forms: ['r'],  gloss: '读「若」——red 舌尖一卷就是若', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'l',  kind: 'source', type: 'letter', forms: ['l'],  gloss: '读「了」——look 舌头顶上去就是了', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'v',  kind: 'source', type: 'letter', forms: ['v'],  gloss: '咬住下唇的「乌」——very 一咬唇就出来', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'p',  kind: 'source', type: 'letter', forms: ['p'],  gloss: '读「泼」——pen 一喷气就是泼', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'g',  kind: 'source', type: 'letter', forms: ['g'],  gloss: '读「格」——go 一张口就是格', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'ar', kind: 'source', type: 'letter', forms: ['ar'], gloss: '一个「啊」带卷舌——car、park、star，都是这一声' },
    { key: 'ow', kind: 'source', type: 'letter', forms: ['ow'], gloss: '两种读法：know 里读「欧」，now 里读「奥」——看后头有没有 k', tier: 'more' },

    /* ================= 二、前缀 =================
       主位置只留 6 个最常考、一眼能对上已会词的；其余收进「更多构件」。 */
    { key: 'con',   kind: 'source', type: 'prefix', forms: ['con', 'com', 'cor', 'col'], gloss: '一起——connect 连在一起、combine 合成一个',
      note: 'com- / cor- / col- 是同一个「一起」，换个字母而已' },
    { key: 're',    kind: 'source', type: 'prefix', forms: ['re'],   gloss: '再来一次——return 回来、review 再看一遍' },
    { key: 'pre',   kind: 'source', type: 'prefix', forms: ['pre'],  gloss: '提前——prepare 先准备好、predict 提前说' },
    { key: 'ex',    kind: 'source', type: 'prefix', forms: ['ex', 'ec', 'ef', 'e'], gloss: '往外——exit 出口、export 运出去',
      note: 'ec- / ef- / e- 也都是「往外」' },
    { key: 'in',    kind: 'source', type: 'prefix', forms: ['in', 'im', 'il', 'ir'], gloss: '往里；也常是「不」——include 装进去、impossible 不行',
      note: 'im- / il- / ir- 换个字母，意思不变' },
    { key: 'dis',   kind: 'source', type: 'prefix', forms: ['dis', 'di', 'dif'], gloss: '分开、不——disagree 不同意、disappear 不见了' },
    { key: 'pro',   kind: 'source', type: 'prefix', forms: ['pro'],  gloss: '往前——progress 往前走、promote 往前推', tier: 'more',
      note: '容易跟 pre-（提前）混，看后面是「往前」还是「提前」' },
    { key: 'de',    kind: 'source', type: 'prefix', forms: ['de'],   gloss: '往下、去掉——decrease 变少、destroy 弄没了', tier: 'more' },
    { key: 'ad',    kind: 'source', type: 'prefix', forms: ['ad', 'at', 'ap'], gloss: '朝着——adapt 朝着它改', tier: 'more',
      note: '别跟 ob-（挡住）混' },
    { key: 'sub',   kind: 'source', type: 'prefix', forms: ['sub', 'suc', 'suf', 'sup', 'sus'], gloss: '在下面——subway 地下铁、submarine 水下的', tier: 'more' },
    { key: 'trans', kind: 'source', type: 'prefix', forms: ['trans', 'tran'], gloss: '从这边到那边——transport 运过去', tier: 'more' },
    { key: 'inter', kind: 'source', type: 'prefix', forms: ['inter', 'intel'], gloss: '在中间——international 国家之间的', tier: 'more' },
    { key: 'auto',  kind: 'source', type: 'prefix', forms: ['auto'], gloss: '自己——automatic 自己会动', tier: 'more' },
    { key: 'sym',   kind: 'source', type: 'prefix', forms: ['sym', 'syn'], gloss: '一块儿——sympathy 一块儿感受', tier: 'more' },
    { key: 'sur',   kind: 'source', type: 'prefix', forms: ['sur'],  gloss: '在上面——surface 表面', tier: 'more' },
    { key: 'per',   kind: 'source', type: 'prefix', forms: ['per'],  gloss: '做到最底——perfect 做到最底了', tier: 'more' },

    /* ================= 三、后缀 =================
       主位置只留 5 个：看到就知道是「一件事 / 什么什么的样子 / 能……的 / ……地」。 */
    { key: 'tion',   kind: 'source', type: 'suffix', forms: ['ation', 'ition', 'ction', 'tion', 'sion'], gloss: '变成了「一件事」——educate 教 → education 教育这件事',
      note: '-sion 也是同一件事，只是写法不同' },
    { key: 'ment',   kind: 'source', type: 'suffix', forms: ['ment'], gloss: '做出来的结果——develop 发展 → development 发展出来的成果' },
    { key: 'ness',   kind: 'source', type: 'suffix', forms: ['ness'], gloss: '什么什么的样子——happy 高兴 → happiness 高兴这种样子' },
    { key: 'able',   kind: 'source', type: 'suffix', forms: ['able', 'ible'], gloss: '能……的——read → readable 读得下去' },
    { key: 'ly',     kind: 'source', type: 'suffix', forms: ['ly'],   gloss: '……地——quick 快 → quickly 快快地' },
    { key: 'ity',    kind: 'source', type: 'suffix', forms: ['ity'],  gloss: '……这种性质——able → ability 有本事这件事', tier: 'more' },
    { key: 'ive',    kind: 'source', type: 'suffix', forms: ['ive'],  gloss: '爱……的——act 做 → active 爱动的', tier: 'more' },
    { key: 'ous',    kind: 'source', type: 'suffix', forms: ['ous'],  gloss: '满身都是……——danger → dangerous 到处是危险', tier: 'more' },
    { key: 'antent', kind: 'source', type: 'suffix', forms: ['ant', 'ent'], gloss: '……的（也可以是干这事的人）——differ → different 不一样的', tier: 'more' },
    { key: 'al',     kind: 'source', type: 'suffix', forms: ['al'],   gloss: '……的——nation 国家 → national 国家的', tier: 'more' },
    { key: 'ify',    kind: 'source', type: 'suffix', forms: ['ify'],  gloss: '弄成……——simple 简单 → simplify 弄简单', tier: 'more' },
    { key: 'ure',    kind: 'source', type: 'suffix', forms: ['ure'],  gloss: '……这件事——fail 失败 → failure 失败这件事', tier: 'more' },
    { key: 'er',     kind: 'source', type: 'suffix', forms: ['er'],   gloss: '干这事的「人」——teach 教 → teacher 教的人', tier: 'more', scope: 'none', why: '不是所有 -er 都指人（wander 就不是），自动匹配会误报，留人工判断' },
    { key: 'ion',    kind: 'source', type: 'suffix', forms: ['ion'],  gloss: '一件事、一个结果——act 做 → action 动作', tier: 'more',
      note: '跟 -tion 是一家人，看到读「神」就对了' },
    { key: 'ate',    kind: 'source', type: 'suffix', forms: ['ate'],  gloss: '弄成……——active 活的 → activate 弄活', tier: 'more',
      note: '读「诶特」，别跟名词尾 -tion 混' },

    /* ================= 四、核心词根 =================
       主位置只留 7 条，每条一句人话，用已经会的词锚定。 */
    { key: 'spect', kind: 'source', type: 'root', forms: ['spect'], gloss: '看——inspect 往里看、expect 往外看着等' },
    { key: 'port',  kind: 'source', type: 'root', forms: ['port'],  gloss: '搬、运——export 运出去、airport 是运人上飞机的地方' },
    { key: 'ject',  kind: 'source', type: 'root', forms: ['ject'],  gloss: '扔——reject 扔回去、project 往前扔出去' },
    { key: 'tract', kind: 'source', type: 'root', forms: ['tract'], gloss: '拉——attract 拉过来、tractor 拖拉机' },
    { key: 'dic',   kind: 'source', type: 'root', forms: ['dic'],   gloss: '说——dictionary 是说话的书、predict 提前说' },
    { key: 'form',  kind: 'source', type: 'root', forms: ['form'],  gloss: '形状——uniform 一个样子、information 有了形状的东西' },
    { key: 'vers',  kind: 'source', type: 'root', forms: ['vers', 'vert'], gloss: '转——reverse 转回来、convert 转过去' },
    { key: 'cept',  kind: 'source', type: 'root', forms: ['cept'],  gloss: '拿——accept 拿过来', tier: 'more' },
    { key: 'st',    kind: 'source', type: 'root', forms: ['st', 'sta', 'stit'], gloss: '站——station 站着等车的地方、stadium 站着看比赛的地方' },
    { key: 'miss',  kind: 'source', type: 'root', forms: ['miss', 'mit'], gloss: '送——submit 送上去、mission 派出去办的事', tier: 'more' },
    { key: 'quire', kind: 'source', type: 'root', forms: ['quire'], gloss: '要——require 要、inquire 打听（想要知道）', tier: 'more' },
    { key: 'tect',  kind: 'source', type: 'root', forms: ['tect'],  gloss: '盖——protect 在前面盖住、detect 把盖子揭开', tier: 'more' },
    { key: 'cis',   kind: 'source', type: 'root', forms: ['cis'],   gloss: '切——decide 切一刀定下来、precise 切得正好', tier: 'more' },
    { key: 'nom',   kind: 'source', type: 'root', forms: ['nom'],   gloss: '名字——name 换了个写法，economy 是管家记账那摊事', tier: 'more' },

    /* ============ 五、词根补充（碰上再查，全部收进「更多构件」） ============ */
    { key: 'sour',  kind: 'source', type: 'root', forms: ['sour'],  gloss: '冒出来——source 水冒出来的那个地方', tier: 'more' },
    { key: 'wand',  kind: 'source', type: 'root', forms: ['wand'],  gloss: '到处走——wander 就是乱逛', tier: 'more' },
    { key: 'bend',  kind: 'source', type: 'root', forms: ['bend'],  gloss: '弯——bend 本身就是弯', tier: 'more' },
    { key: 'funct', kind: 'source', type: 'root', forms: ['funct'], gloss: '干活——function 就是它干的活', tier: 'more' },
    { key: 'flict', kind: 'source', type: 'root', forms: ['flict'], gloss: '撞——conflict 撞到一块儿，就吵起来了', tier: 'more' },
    { key: 'nerv',  kind: 'source', type: 'root', forms: ['nerv'],  gloss: '神经——nervous 是神经绷着', tier: 'more' },
    { key: 'memor', kind: 'source', type: 'root', forms: ['memor'], gloss: '记——memory 就是记住的东西', tier: 'more' },
    { key: 'prais', kind: 'source', type: 'root', forms: ['prais'], gloss: '夸——praise 一句好话', tier: 'more' },
    { key: 'cess',  kind: 'source', type: 'root', forms: ['cess', 'ced'], gloss: '走——process 往前走、succeed 走到最后就成', tier: 'more' },
    { key: 'pend',  kind: 'source', type: 'root', forms: ['pend', 'pens'], gloss: '挂着——depend 挂在别人身上', tier: 'more' },
    { key: 'text',  kind: 'source', type: 'root', forms: ['text'],  gloss: '编出来——text 是编出来的东西，一段文章', tier: 'more' },
    { key: 'vit',   kind: 'source', type: 'root', forms: ['vit', 'viv'], gloss: '活着——vitamin 是让人活着的那点东西', tier: 'more' },
    { key: 'spir',  kind: 'source', type: 'root', forms: ['spir', 'spira', 'spire'], gloss: '喘气——inspire 是往你心里吹一口气', tier: 'more',
      note: '跟 spirit（精神）一起记' },
    { key: 'mir',   kind: 'source', type: 'root', forms: ['mir', 'mira', 'mire'], gloss: '看愣住——admire 看着发愣、mirror 天天对着看', tier: 'more',
      note: '跟 miracle（奇事）一起记' },
    { key: 'chase', kind: 'source', type: 'root', forms: ['chase'], gloss: '追——purchase 追着去拿到手，就是买', tier: 'more',
      note: 'chase 本身就是追' },

    /* ================= 六、自建家族（成串出现，继续扩） =================
       这一类是自己攒的，查不到依据，账本单独记在 self 栏，
       卡片上一律标「自造」，措辞里也不许出现「根」字。 */
    { key: 'ire', kind: 'self', type: 'family', forms: ['ire'], gloss: 'fire、hire、tire 这一串里都有的 ire', tier: 'more' },
    { key: 'ash', kind: 'self', type: 'family', forms: ['ash'], gloss: 'crash、flash、wash 这一串里都有的 ash', tier: 'more' },
    { key: 'ave', kind: 'self', type: 'family', forms: ['ave'], gloss: 'wave、cave、save 这一串里都有的 ave', tier: 'more' }
  ]
};
