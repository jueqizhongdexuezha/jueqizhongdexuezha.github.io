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

   2026-12-02 全表整改口径（用户定的）：
     · 一个构件要能用学生已经会的词一眼锚定，不为记一个词再记一套东西；
     · 需要额外记古写法、拉丁词源、或解释本身还要再解释的 → tier: more，收进次要位置；
     · 变体写法只在 forms 里保留最常见的，其余写进 note，不进学生的记忆负担。
============================================================ */
window.MORPH_DATA = {
  version: '1.2.0',
  updated: '2026-12-02',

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
    /* ================= 一、字母串（原「字母物象」） =================
       单字母物象要额外记 14 个「b 是房子、d 是大门……」，本身不是词素，
       考试也不考，全部降级到次要位置，只作参考。
       ar 是学生已经在 are / art 里认识的串，零负担，留在主位置。 */
    { key: 'b',  kind: 'source', type: 'letter', forms: ['b'],  gloss: '房子（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'd',  kind: 'source', type: 'letter', forms: ['d'],  gloss: '大门（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'n',  kind: 'source', type: 'letter', forms: ['n'],  gloss: '小门（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'c',  kind: 'source', type: 'letter', forms: ['c'],  gloss: '嘴（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'f',  kind: 'source', type: 'letter', forms: ['f'],  gloss: '手（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'h',  kind: 'source', type: 'letter', forms: ['h'],  gloss: '高（high 的第一个字母）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'o',  kind: 'source', type: 'letter', forms: ['o'],  gloss: '圈（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 's',  kind: 'source', type: 'letter', forms: ['s'],  gloss: '蛇（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'm',  kind: 'source', type: 'letter', forms: ['m'],  gloss: '山（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'r',  kind: 'source', type: 'letter', forms: ['r'],  gloss: '苗（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'l',  kind: 'source', type: 'letter', forms: ['l'],  gloss: '棍（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'v',  kind: 'source', type: 'letter', forms: ['v'],  gloss: '剪刀（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'p',  kind: 'source', type: 'letter', forms: ['p'],  gloss: '平面（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    { key: 'g',  kind: 'source', type: 'letter', forms: ['g'],  gloss: '哥（联想用，不考）', tier: 'more', scope: 'none', why: '单字母几乎词词都有，记账没有信号量' },
    /* ar：不再讲「变成……的人」，直接用学生已经会的 are / art 锚定 */
    { key: 'ar', kind: 'source', type: 'letter', forms: ['ar'], gloss: 'are、art 里都有的那串 ar（car、park、star 也是它）', note: '旧写法「……样的人（liar、scholar）」要另外记一层，已改掉' },
    /* ow：不再讲抽象的「到处」，改讲 know / now 里这串字母的两种读音 */
    { key: 'ow', kind: 'source', type: 'letter', forms: ['ow'], gloss: 'know 里读「欧」，now 里读「奥」——同一串 ow 两个读法', tier: 'more' },

    /* ================= 二、前缀（rules.md 第九节） =================
       主位置只留 6 个：re / pre / con / ex / in / dis —— 都是学生一眼能对上已会词的。 */
    { key: 'con',   kind: 'source', type: 'prefix', forms: ['con', 'com', 'cor', 'col'], gloss: '一起（connect 连在一起、combine 合到一起）',
      note: 'cor-/col- 只是 con- 后面跟 r/l 时的写法，同一个意思，先不用记' },
    { key: 're',    kind: 'source', type: 'prefix', forms: ['re'],   gloss: '再来一次、往回（return 回来、review 再看一遍）' },
    { key: 'pre',   kind: 'source', type: 'prefix', forms: ['pre'],  gloss: '提前、在前面（prepare 提前准备、predict 提前说）' },
    { key: 'ex',    kind: 'source', type: 'prefix', forms: ['ex', 'ec', 'ef', 'e'], gloss: '出来、往外（exit 出口、export 运出去）',
      note: 'ec-/ef-/e- 是同一个「往外」，看到先按 ex 理解' },
    { key: 'in',    kind: 'source', type: 'prefix', forms: ['in', 'im', 'il', 'ir'], gloss: '往里；也常表示「不」（include 装进去、impossible 不可能）',
      note: 'im-/il-/ir- 是 in- 的写法变化，意思不变' },
    { key: 'dis',   kind: 'source', type: 'prefix', forms: ['dis', 'di', 'dif'], gloss: '分开、不（disagree 不同意、disappear 不见）' },
    /* 以下降到次要位置：要么两个前缀长得像容易混，要么古写法要额外记 */
    { key: 'pro',   kind: 'source', type: 'prefix', forms: ['pro'],  gloss: '往前（progress 往前走、promote 往前推）', tier: 'more',
      note: '和 pre- 长得像，两个一起记容易混，先放这儿' },
    { key: 'de',    kind: 'source', type: 'prefix', forms: ['de'],   gloss: '往下、去掉（decrease 变少、destroy 毁掉）', tier: 'more' },
    { key: 'ad',    kind: 'source', type: 'prefix', forms: ['ad', 'at', 'ap'], gloss: '朝向、加强（adapt 朝着……改）', tier: 'more',
      note: '旧版把 ob- 也混进这条，ob- 其实是「挡住」，已拆开' },
    { key: 'sub',   kind: 'source', type: 'prefix', forms: ['sub', 'suc', 'suf', 'sup', 'sus'], gloss: '在下面（subway 地下铁、submarine 水下的）', tier: 'more' },
    { key: 'trans', kind: 'source', type: 'prefix', forms: ['trans', 'tran'], gloss: '穿过、从这边到那边（transport 运过去）', tier: 'more' },
    { key: 'inter', kind: 'source', type: 'prefix', forms: ['inter', 'intel'], gloss: '在……之间（international 国家之间的）', tier: 'more' },
    { key: 'auto',  kind: 'source', type: 'prefix', forms: ['auto'], gloss: '自己（automatic 自动的）', tier: 'more' },
    { key: 'sym',   kind: 'source', type: 'prefix', forms: ['sym', 'syn'], gloss: '一起（sympathy 同感）', tier: 'more' },
    { key: 'sur',   kind: 'source', type: 'prefix', forms: ['sur'],  gloss: '在上面、超出（surface 表面）', tier: 'more' },
    { key: 'per',   kind: 'source', type: 'prefix', forms: ['per'],  gloss: '穿过、到底（perfect 做到底）', tier: 'more' },
    /* pur 旧版写「pro- 的古写法」，要额外记一层古写法，而且 purchase 已归到 chase 那条，删掉不重复 */

    /* ================= 三、后缀（rules.md 第九节） =================
       主位置只留 5 个：-tion / -ment / -ness / -able / -ly，都是「看到就知道词性」的。 */
    { key: 'tion',   kind: 'source', type: 'suffix', forms: ['ation', 'ition', 'ction', 'tion', 'sion'], gloss: '名词尾：把动词变成事（educate → education、invent → invention）',
      note: '-sion 是同一件事的另一种写法' },
    { key: 'ment',   kind: 'source', type: 'suffix', forms: ['ment'], gloss: '名词尾：动作或结果（develop → development）' },
    { key: 'ness',   kind: 'source', type: 'suffix', forms: ['ness'], gloss: '名词尾：……的状态（happy → happiness）' },
    { key: 'able',   kind: 'source', type: 'suffix', forms: ['able', 'ible'], gloss: '能……的（read → readable、possible）' },
    { key: 'ly',     kind: 'source', type: 'suffix', forms: ['ly'],   gloss: '副词尾：……地（quick → quickly）' },
    { key: 'ity',    kind: 'source', type: 'suffix', forms: ['ity'],  gloss: '名词尾：性质（able → ability）', tier: 'more' },
    { key: 'ive',    kind: 'source', type: 'suffix', forms: ['ive'],  gloss: '形容词尾（act → active）', tier: 'more' },
    { key: 'ous',    kind: 'source', type: 'suffix', forms: ['ous'],  gloss: '形容词尾：多……的（danger → dangerous）', tier: 'more' },
    { key: 'antent', kind: 'source', type: 'suffix', forms: ['ant', 'ent'], gloss: '形容词／名词尾（differ → different）', tier: 'more' },
    { key: 'al',     kind: 'source', type: 'suffix', forms: ['al'],   gloss: '形容词尾（nation → national）', tier: 'more' },
    { key: 'ify',    kind: 'source', type: 'suffix', forms: ['ify'],  gloss: '使……（simple → simplify）', tier: 'more' },
    { key: 'ure',    kind: 'source', type: 'suffix', forms: ['ure'],  gloss: '名词尾（fail → failure）', tier: 'more' },
    { key: 'er',     kind: 'source', type: 'suffix', forms: ['er'],   gloss: '……的人（teach → teacher）', tier: 'more', scope: 'none', why: '不是所有 -er 都指人（wander 就不是），自动匹配会误报，留人工判断' },
    { key: 'ion',    kind: 'source', type: 'suffix', forms: ['ion'], gloss: '名词尾：动作或结果（act → action）', tier: 'more',
      note: '拉丁 -io/-ionis 经法语 -ion 进英语（function、exception）' },
    { key: 'ate',    kind: 'source', type: 'suffix', forms: ['ate'], gloss: '动词尾：使……（active → activate）', tier: 'more',
      note: '拉丁 -atus 过去分词尾 → 英语动词 -ate（indicate、create）' },

    /* ================= 四、核心词根 =================
       主位置只留 7 条，每条都用学生已经会的词锚定，一句话讲完。 */
    { key: 'spect', kind: 'source', type: 'root', forms: ['spect'], gloss: '看（inspect 往里面看、expect 往外看等着）' },
    { key: 'port',  kind: 'source', type: 'root', forms: ['port'],  gloss: '搬、运（export 运出去、airport 运人的地方）' },
    { key: 'ject',  kind: 'source', type: 'root', forms: ['ject'],  gloss: '扔（reject 扔回去、project 往前扔出去）' },
    { key: 'tract', kind: 'source', type: 'root', forms: ['tract'], gloss: '拉（attract 拉过来、tractor 拖拉机）' },
    { key: 'dic',   kind: 'source', type: 'root', forms: ['dic'],   gloss: '说（dictionary 说话的书、predict 提前说）' },
    { key: 'form',  kind: 'source', type: 'root', forms: ['form'],  gloss: '形状（uniform 一个样子、information 形状→信息）' },
    { key: 'vers',  kind: 'source', type: 'root', forms: ['vers', 'vert'], gloss: '转（turn）：reverse 转回来、convert 转过去' },
    /* 以下词根仍然真实可查，但要先记一层才能用，降到次要位置 */
    { key: 'cept',  kind: 'source', type: 'root', forms: ['cept'],  gloss: '拿（accept 拿过来、receive 拿到）', tier: 'more' },
    { key: 'st',    kind: 'source', type: 'root', forms: ['st', 'sta', 'stit'], gloss: 'stand 里那串 st：站着的地方（station 等车的地方、stadium 看比赛的地方）' },
    { key: 'miss',  kind: 'source', type: 'root', forms: ['miss', 'mit'], gloss: '送（submit 送上去、mission 派出去的事）', tier: 'more' },
    { key: 'quire', kind: 'source', type: 'root', forms: ['quire'], gloss: '寻求（require 要求、inquire 打听）', tier: 'more' },
    { key: 'tect',  kind: 'source', type: 'root', forms: ['tect'],  gloss: '盖住（protect 在前面盖住、detect 揭开盖子）', tier: 'more' },
    { key: 'cis',   kind: 'source', type: 'root', forms: ['cis'],   gloss: '切（decide 切开→定下来、precise 切得准）', tier: 'more' },
    { key: 'nom',   kind: 'source', type: 'root', forms: ['nom'],   gloss: '名字（name 的亲戚：economy 管家的名字→经济）', tier: 'more' },

    /* ============ 五、词根补充（碰上再查，全部收进次要位置，不占主位置） ============ */
    { key: 'sour',  kind: 'source', type: 'root', forms: ['sour'],  gloss: '涌出、升起（source 涌出来的源头）', tier: 'more' },
    { key: 'wand',  kind: 'source', type: 'root', forms: ['wand'],  gloss: '漫游（wander 到处走）', tier: 'more' },
    { key: 'bend',  kind: 'source', type: 'root', forms: ['bend'],  gloss: '弯（bend 本身就是这个词）', tier: 'more' },
    { key: 'funct', kind: 'source', type: 'root', forms: ['funct'], gloss: '履行、起作用（function）', tier: 'more' },
    { key: 'flict', kind: 'source', type: 'root', forms: ['flict'], gloss: '打、撞（conflict 撞在一起→冲突）', tier: 'more' },
    { key: 'nerv',  kind: 'source', type: 'root', forms: ['nerv'],  gloss: '神经（nerve、nervous）', tier: 'more' },
    { key: 'memor', kind: 'source', type: 'root', forms: ['memor'], gloss: '记得（memory 本身就是这个词）', tier: 'more' },
    { key: 'prais', kind: 'source', type: 'root', forms: ['prais'], gloss: '估价→后来变成「夸」（praise）', tier: 'more' },
    { key: 'cess',  kind: 'source', type: 'root', forms: ['cess', 'ced'], gloss: '走、让（process 往前走、succeed 走到后面→成功）', tier: 'more' },
    { key: 'pend',  kind: 'source', type: 'root', forms: ['pend', 'pens'], gloss: '挂着（depend 挂着别人→依赖）', tier: 'more' },
    { key: 'text',  kind: 'source', type: 'root', forms: ['text'],  gloss: '编织（text 编出来的东西→文本）', tier: 'more' },
    { key: 'vit',   kind: 'source', type: 'root', forms: ['vit', 'viv'], gloss: '生命（vitamin 生命需要的东西）', tier: 'more' },
    { key: 'spir',  kind: 'source', type: 'root', forms: ['spir', 'spira', 'spire'], gloss: '呼吸（inspire 吹口气进去→启发）', tier: 'more',
      note: '拉丁 spirare「呼吸」→ inspire / spirit / respiration' },
    { key: 'mir',   kind: 'source', type: 'root', forms: ['mir', 'mira', 'mire'], gloss: '惊奇、望（mirror 对着看的东西、admire 看着惊叹）', tier: 'more',
      note: '拉丁 mirari「惊奇」→ admire / miracle / mirror' },
    { key: 'chase', kind: 'source', type: 'root', forms: ['chase'], gloss: '追、抓（purchase 追着去拿→购买）', tier: 'more',
      note: '拉丁 captiare → 古法语 chacier「追猎」' },

    /* ================= 六、自建家族（rules.md 第九节末尾，成串出现，继续扩） =================
       这一类是我自己攒的，查不到词源依据，账本单独记在 self 栏，
       卡片上一律标「自造」，措辞里也不许出现「根」字。 */
    { key: 'ire', kind: 'self', type: 'family', forms: ['ire'], gloss: 'fire、hire 那条线上成串出现的一串', tier: 'more' },
    { key: 'ash', kind: 'self', type: 'family', forms: ['ash'], gloss: 'crash、flash 那条线上成串出现的一串', tier: 'more' },
    { key: 'ave', kind: 'self', type: 'family', forms: ['ave'], gloss: 'wave、cave 那条线上成串出现的一串', tier: 'more' }
  ]
};
