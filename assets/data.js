/* ============================================================
 * 数据层：颐脑解郁 RCT-CRF 的 7 个评分表、5 次访视与访谈话术
 * 依据：《颐脑解郁RCT-crf表.docx》《研究流程（量表.xlsx》
 * 本文件不依赖 DOM，可在浏览器与 Node 中复用。
 * ============================================================ */
(function (global) {
  'use strict';

  /* ---------------- 通用选项工具 ---------------- */
  function opts(values) {
    return values.map(function (v, i) { return { v: i + 1, t: v }; });
  }
  function tcmMain(o2, o4, o6) {
    return [
      { v: 0, t: '无' },
      { v: 2, t: '轻：' + o2 },
      { v: 4, t: '中：' + o4 },
      { v: 6, t: '重：' + o6 }
    ];
  }
  function tcmSecondary(o1, o2, o3) {
    return [
      { v: 0, t: '无' },
      { v: 1, t: '轻：' + o1 },
      { v: 2, t: '中：' + o2 },
      { v: 3, t: '重：' + o3 }
    ];
  }
  function tcmBinary() {
    return [{ v: 0, t: '无' }, { v: 1, t: '有' }];
  }

  /* ---------------- HAMD-17 ---------------- */
  const HAMD17_ITEMS = [
    {
      code: 'H1', no: 1, name: '抑郁情绪', max: 4,
      options: [
        { v: 0, t: '未出现' },
        { v: 1, t: '只在问到时才诉述' },
        { v: 2, t: '在访谈中自发地描述' },
        { v: 3, t: '不用言语也可以从表情、姿势、声音或欲哭中流露出这种情绪' },
        { v: 4, t: '病人的自发言语和非语言表达（表情、动作）几乎完全表现为这种情绪' }
      ]
    },
    {
      code: 'H2', no: 2, name: '有罪感', max: 4,
      options: [
        { v: 0, t: '未出现' },
        { v: 1, t: '责备自己，感到自己已连累他人' },
        { v: 2, t: '认为自己犯了罪，或反复思考以往的过失和错误' },
        { v: 3, t: '认为疾病是对自己错误的惩罚，或有罪恶妄想' },
        { v: 4, t: '罪恶妄想伴有指责或威胁性幻想' }
      ]
    },
    {
      code: 'H3', no: 3, name: '自杀', max: 4,
      options: [
        { v: 0, t: '未出现' },
        { v: 1, t: '觉得活着没有意义' },
        { v: 2, t: '希望自己已经死去，或常想与死亡有关的事' },
        { v: 3, t: '消极观念（自杀念头）' },
        { v: 4, t: '有严重自杀行为' }
      ]
    },
    {
      code: 'H4', no: 4, name: '入睡困难', max: 2,
      options: [
        { v: 0, t: '入睡无困难' },
        { v: 1, t: '主诉入睡困难，上床半小时后仍不能入睡（要注意平时病人入睡的时间）' },
        { v: 2, t: '主诉每晚均有入睡困难' }
      ]
    },
    {
      code: 'H5', no: 5, name: '睡眠不深', max: 2,
      options: [
        { v: 0, t: '未出现' },
        { v: 1, t: '睡眠浅多恶梦' },
        { v: 2, t: '半夜（晚12点钟以前）曾醒来（不包括上厕所）' }
      ]
    },
    {
      code: 'H6', no: 6, name: '早醒', max: 2,
      options: [
        { v: 0, t: '未出现' },
        { v: 1, t: '有早醒，比平时早醒1小时，但能重新入睡' },
        { v: 2, t: '早醒后无法重新入睡' }
      ]
    },
    {
      code: 'H7', no: 7, name: '工作和兴趣', max: 4,
      options: [
        { v: 0, t: '未出现' },
        { v: 1, t: '提问时才诉说' },
        { v: 2, t: '自发地直接或间接表达对活动、工作或学习失去兴趣，如感到没精打彩，犹豫不决，不能坚持或需强迫自己去工作或劳动' },
        { v: 3, t: '病室劳动或娱乐不满3小时' },
        { v: 4, t: '因疾病而停止工作，住院病者不参加任何活动或者没有他人帮助便不能完成病室日常事务' }
      ]
    },
    {
      code: 'H8', no: 8, name: '迟缓', max: 4, observed: true,
      options: [
        { v: 0, t: '思维和语言正常' },
        { v: 1, t: '精神检查中发现轻度迟缓' },
        { v: 2, t: '精神检查中发现明显迟缓' },
        { v: 3, t: '精神检查进行困难' },
        { v: 4, t: '完全不能回答问题（木僵）' }
      ]
    },
    {
      code: 'H9', no: 9, name: '激越', max: 4, observed: true,
      options: [
        { v: 0, t: '未出现异常' },
        { v: 1, t: '检查时有些心神不定' },
        { v: 2, t: '明显心神不定或小动作多' },
        { v: 3, t: '不能静坐，检查中曾起立' },
        { v: 4, t: '搓手、咬手指、头发、咬嘴唇' }
      ]
    },
    {
      code: 'H10', no: 10, name: '精神焦虑', max: 4,
      options: [
        { v: 0, t: '无异常' },
        { v: 1, t: '问及时诉说' },
        { v: 2, t: '自发地表达' },
        { v: 3, t: '表情和言谈流露出明显忧虑' },
        { v: 4, t: '明显惊恐' }
      ]
    },
    {
      code: 'H11', no: 11, name: '躯体性焦虑', max: 4,
      desc: '指焦虑的生理症状，包括口干、腹胀、腹泻、打呃、腹绞痛、心悸、头痛、过度换气和叹息、以及尿频和出汗等。',
      options: [
        { v: 0, t: '未出现' },
        { v: 1, t: '轻度' },
        { v: 2, t: '中度，有肯定的上述症状' },
        { v: 3, t: '重度，上述症状严重，影响生活或需要处理' },
        { v: 4, t: '严重影响生活和活动' }
      ]
    },
    {
      code: 'H12', no: 12, name: '胃肠道症状', max: 2,
      options: [
        { v: 0, t: '未出现' },
        { v: 1, t: '食欲减退，但不需他人鼓励便自行进食' },
        { v: 2, t: '进食需他人催促或请求和需要应用泻药或助消化药' }
      ]
    },
    {
      code: 'H13', no: 13, name: '全身症状', max: 2,
      options: [
        { v: 0, t: '未出现' },
        { v: 1, t: '四肢、背部或颈部沉重感，背痛、头痛、肌肉疼痛、全身乏力或疲倦' },
        { v: 2, t: '症状明显' }
      ]
    },
    {
      code: 'H14', no: 14, name: '性症状', max: 2,
      desc: '指性欲减退、月经紊乱等。不能肯定或该项对被评者不适合时不计入总分。',
      options: [
        { v: 0, t: '无异常' },
        { v: 1, t: '轻度' },
        { v: 2, t: '重度' },
        { v: 'NA', t: '不能肯定，或该项对被评者不适合时不计入总分' }
      ]
    },
    {
      code: 'H15', no: 15, name: '疑病', max: 4,
      options: [
        { v: 0, t: '未出现' },
        { v: 1, t: '对身体过分关注' },
        { v: 2, t: '反复考虑健康问题' },
        { v: 3, t: '有疑病妄想，并常因疑病而去就诊' },
        { v: 4, t: '伴幻觉的疑病妄想' }
      ]
    },
    {
      code: 'H16', no: 16, name: '体重减轻', max: 2, kind: 'weight',
      desc: '按 A（病史）或 B（体重记录）评定，二选一。',
      methods: {
        A: {
          label: 'A、按病史评定',
          options: [
            { v: 0, t: '不减轻' },
            { v: 1, t: '患者述可能有体重减轻' },
            { v: 2, t: '肯定体重减轻' }
          ]
        },
        B: {
          label: 'B、按体重记录评定',
          options: [
            { v: 0, t: '一周内体重减轻1斤以内' },
            { v: 1, t: '一周内体重减轻超过0.5kg' },
            { v: 2, t: '一周内体重减轻超过1kg' }
          ]
        }
      }
    },
    {
      code: 'H17', no: 17, name: '自知力', max: 2,
      options: [
        { v: 0, t: '知道自己有病，表现为忧郁' },
        { v: 1, t: '知道自己有病，但归咎伙食太差、环境问题、工作过忙、病毒感染或需要休息' },
        { v: 2, t: '完全否认有病' }
      ]
    }
  ];

  /* ---------------- HAMA ---------------- */
  const HAMA_OPTS = [
    { v: 0, t: '无' }, { v: 1, t: '轻' }, { v: 2, t: '中' }, { v: 3, t: '重' }, { v: 4, t: '极重' }
  ];
  const HAMA_DEFS = [
    ['A1', '焦虑症状', '担心、担忧，感到有最坏的事情将要发生，容易激惹。'],
    ['A2', '紧张', '紧张感、易疲劳、不能放松，情绪反应，易哭、颤抖、感到不安。'],
    ['A3', '害怕', '害怕黑暗、陌生人、一人独处、动物、乘车或旅行及人多的场合。'],
    ['A4', '失眠', '难以入睡、易醒、睡得不深、多梦、梦魇、夜惊、醒后感疲倦。'],
    ['A5', '认知功能', '注意力不能集中，记忆力差。'],
    ['A6', '抑郁心境', '丧失兴趣、对以往爱好缺乏快感、忧郁、早醒、昼重夜轻。'],
    ['A7', '肌肉系统症状', '肌肉酸痛、活动不灵活、肌肉抽动、肢体抽动、牙齿打颤、声音发抖。'],
    ['A8', '感觉系统症状', '视物模糊、发冷发热、软弱无力感、浑身刺痛。'],
    ['A9', '心血管系统症状', '心动过速、心悸、胸痛、血管跳动感、昏倒感、心搏脱漏。'],
    ['A10', '呼吸系统症状', '胸闷、窒息感、叹息、呼吸困难。'],
    ['A11', '胃肠道症状', '吞咽困难、嗳气、消化不良（进食后腹痛、胃部烧灼痛、腹胀、恶心、胃部饱感）、肠蠕动感、肠鸣、腹泻、体重减轻、便秘。'],
    ['A12', '生殖泌尿系统症状', '尿意频数、尿急、停经、性冷淡、过早射精、勃起不能、阳萎。'],
    ['A13', '植物神经系统症状', '口干、潮红、苍白、易出汗、易起“鸡皮疙瘩”、紧张性头痛、毛发竖起。'],
    ['A14', '会谈时行为表现', '（1）一般表现：紧张、不能松弛、忐忑不安、咬手指、紧紧握拳、摸弄手帕、面肌抽动、不停顿足、手发抖、皱眉、表情僵硬、肌张力高、叹息样式呼吸、面色苍白；（2）生理表现：吞咽、打呃、安静时心率快、呼吸快（20次/分以上）、腱反射亢进震颤、瞳孔放大、眼睑跳动、易出汗、眼球突出。']
  ];
  const HAMA_ITEMS = HAMA_DEFS.map(function (d, i) {
    return { code: d[0], no: i + 1, name: d[1], desc: d[2], max: 4, observed: d[0] === 'A14', options: HAMA_OPTS };
  });

  /* ---------------- MADRS ---------------- */
  function madrsOptions(anchors) {
    const out = [];
    for (let v = 0; v <= 6; v++) {
      if (v % 2 === 0) out.push({ v: v, t: anchors[v] });
      else out.push({ v: v, t: '介于 ' + (v - 1) + ' 分与 ' + (v + 1) + ' 分之间', inter: true });
    }
    return out;
  }
  const MADRS_DEFS = [
    {
      code: 'M1', name: '观察到的抑郁', observed: true,
      anchors: { 0: '无', 2: '看起来悲伤的，但能使之高兴一些', 4: '突出的悲伤忧郁，但其情绪可受外界环境影响', 6: '整天抑郁，极度严重' }
    },
    {
      code: 'M2', name: '抑郁主诉',
      anchors: { 0: '在日常心境中偶有抑郁', 2: '有抑郁或情绪低沉，但可使之愉快些', 4: '沉湎于抑郁沮丧心境，但环境仍可对心境有些影响', 6: '持久不断地深度抑郁沮丧' }
    },
    {
      code: 'M3', name: '内心紧张',
      anchors: { 0: '平静，有瞬间的紧张', 2: '偶有紧张不安及难以言明的不舒服感', 4: '持久的内心紧张，或间歇呈现的恐惧状态，要花费相当的努力方能克制', 6: '持续的恐惧和苦恼，极度惊恐' }
    },
    {
      code: 'M4', name: '睡眠减少',
      anchors: { 0: '睡眠如常', 2: '轻度入睡困难，或睡眠较浅，或时睡时醒', 4: '睡眠减少或睡眠中断2小时以上', 6: '每天睡眠总时间不超过2-3小时' }
    },
    {
      code: 'M5', name: '食欲减退',
      anchors: { 0: '食欲正常或增进', 2: '轻度食欲减退', 4: '没有食欲，食而无味', 6: '不愿进食，需他人帮助' }
    },
    {
      code: 'M6', name: '注意集中困难',
      anchors: { 0: '无', 2: '偶有思想集中困难', 4: '思想难以集中，以致干扰阅读或交谈', 6: '完全不能集中思想，无法阅读' }
    },
    {
      code: 'M7', name: '懒散',
      anchors: { 0: '活动发动并无困难，动作不慢', 2: '有始动困难', 4: '即使简单日常活动也难以发动，需花很大努力', 6: '完全呈懒散状态，无人帮助什么也干不了' }
    },
    {
      code: 'M8', name: '感受不能',
      anchors: { 0: '对周围的人和事物的兴趣正常', 2: '对日常趣事的享受减退', 4: '对周围不感兴趣，对朋友和熟人缺乏感情', 6: '呈情感麻木状态，不能体验愤怒、悲痛和愉快，对亲友全无感情' }
    },
    {
      code: 'M9', name: '悲观思想',
      anchors: { 0: '无', 2: '时有时无的失败，自责和自卑感', 4: '持久的自责或肯定的但尚近情理的自罪，对前途悲观', 6: '自我毁灭、自我悔恨或感罪恶深重的妄想，荒谬绝伦、难以动摇的自我谴责' }
    },
    {
      code: 'M10', name: '自杀观念',
      anchors: { 0: '无', 2: '对生活厌倦，偶有转瞬即逝的自杀念头', 4: '感到不如死了的好，常有自杀念头，认为自杀是一种可能的自我解决的方法，但尚无切实的自杀计划', 6: '已拟适合时机的自杀计划，并积极准备' }
    }
  ];
  const MADRS_ITEMS = MADRS_DEFS.map(function (d, i) {
    return { code: d.code, no: i + 1, name: d.name, max: 6, observed: !!d.observed, options: madrsOptions(d.anchors) };
  });

  /* ---------------- CGI ---------------- */
  const CGIS_OPTIONS = [
    { v: 1, t: '正常，完全无病：无抑郁症状，情绪、兴趣、精力均正常，社会功能完好。', short: '正常' },
    { v: 2, t: '边缘性精神病：可能存在极轻微的、周期性的情绪低落，但不足以诊断为疾病，不影响生活。', short: '边缘性' },
    { v: 3, t: '轻度有病：符合轻度抑郁发作诊断标准。有明确的核心症状（如情绪低落），但通常能继续工作和社交，虽有吃力感。', short: '轻度有病' },
    { v: 4, t: '中度有病：症状数量、频率或严重度已达到中度水平。日常工作、社交或家务活动有相当程度的困难。', short: '中度有病' },
    { v: 5, t: '显著有病：症状严重且持续。社会或职业功能明显受损（如无法工作、回避社交）。可能存在自杀念头。', short: '显著有病' },
    { v: 6, t: '重度有病：症状非常严重，功能严重受损。通常需要强化治疗（如住院），以应对强烈的痛苦或自杀风险。', short: '重度有病' },
    { v: 7, t: '最严重的患者：属于最严重的患者。可能表现为木僵、拒绝进食、有迫切的自杀计划或行为，需要紧急医疗干预。', short: '最严重' }
  ];
  const CGII_OPTIONS = [
    { v: 1, t: '显著改善：抑郁情绪几乎消失，对未来保持乐观态度。精力、睡眠、食欲明显改善，无明显躯体不适。完全恢复病前社会与职业功能，能正常应对压力。', short: '显著改善' },
    { v: 2, t: '改善很大：抑郁情绪大部分时间缓解，但仍有短暂情绪低落。精力、睡眠、食欲有很大好转，躯体不适很少。社会与职业功能基本恢复，效率接近病前水平。', short: '改善很大' },
    { v: 3, t: '轻微改善：抑郁情绪有减轻，但仍频繁感到情绪低落或兴趣下降。精力、睡眠、食欲有部分好转，但仍受一些躯体症状困扰。能进行部分社会或工作活动，但效率仍低于病前。', short: '轻微改善' },
    { v: 4, t: '无变化：抑郁情绪、兴趣缺乏等症状与基线相比无有意义的变化。精力、睡眠、食欲及躯体症状与基线相比无明显变化。社会与职业功能水平与基线相比无明显变化。', short: '无变化' },
    { v: 5, t: '轻微恶化：抑郁情绪较基线更频繁或更重，或出现新的负面想法。精力更差，睡眠、食欲问题或躯体不适较基线加重。社会或职业活动较基线时进一步减少或更吃力。', short: '轻微恶化' },
    { v: 6, t: '恶化很多：抑郁情绪持续且严重，可能伴有强烈的无助感或无价值感。明显的嗜睡或失眠、食欲严重改变，躯体症状严重影响生活。几乎无法进行正常的社会交往或工作，常请假或回避。', short: '恶化很多' },
    { v: 7, t: '严重恶化：抑郁情绪极度严重，可能伴有自杀意念或精神性病状。严重的躯体症状（如麻木僵硬），或出现新的严重症状（如自杀倾向）。社会与职业功能完全丧失，需要持续监护或住院。', short: '严重恶化' }
  ];
  const CGIS_ITEM = {
    code: 'CGIS', no: 1, name: '病情严重程度', max: 7, min: 1,
    desc: '根据本次访谈与观察，整体判断患者目前病情的严重程度。',
    options: CGIS_OPTIONS, single: true
  };
  const CGII_ITEM = {
    code: 'CGII', no: 1, name: '总体改善程度', max: 7, min: 1,
    desc: '与基线（访视1）比较，整体判断患者目前的改善程度。',
    options: CGII_OPTIONS, single: true
  };

  /* ---------------- WHOQOL-BREF ---------------- */
  function whoOptions(labels) {
    return labels.map(function (t, i) { return { v: i + 1, t: t }; });
  }
  const WHOQOL_ITEMS = [
    { code: 'W1', no: 1, name: '您怎样评价您的生存质量？', options: whoOptions(['很差', '差', '不好也不差', '好', '很好']) },
    { code: 'W2', no: 2, name: '您对自己的健康状态满意吗？', options: whoOptions(['很差', '差', '不好也不差', '好', '很好']) },
    { code: 'W3', no: 3, name: '您觉得疼痛妨碍您去做自己需要做的事情吗？', options: whoOptions(['根本不妨碍', '很少妨碍', '有妨碍（一般）', '比较妨碍', '极妨碍']) },
    { code: 'W4', no: 4, name: '您需要依靠医疗的帮助进行日常生活吗？', options: whoOptions(['根本不需要', '很少需要', '需要（一般）', '比较需要', '极需要']) },
    { code: 'W5', no: 5, name: '您觉得生活有乐趣吗？', options: whoOptions(['根本没乐趣', '很少有乐趣', '有乐趣（一般）', '比较有乐趣', '极有乐趣']) },
    { code: 'W6', no: 6, name: '您觉得自己的生活有意义吗？', options: whoOptions(['根本没意义', '很少有意义', '有意义（一般）', '比较有意义', '极有意义']) },
    { code: 'W7', no: 7, name: '您能集中注意力吗？', options: whoOptions(['根本不能', '很少能', '能（一般）', '比较能', '极能']) },
    { code: 'W8', no: 8, name: '日常生活中您感觉安全吗？', options: whoOptions(['根本不安全', '很少安全', '安全（一般）', '比较安全', '极安全']) },
    { code: 'W9', no: 9, name: '您的生活环境对健康好吗？', options: whoOptions(['根本不好', '很少好', '好（一般）', '比较好', '极好']) },
    { code: 'W10', no: 10, name: '您有充沛的精力去应付日常生活吗？', options: whoOptions(['根本没精力', '很少有精力', '有精力（一般）', '多数有精力', '完全有精力']) },
    { code: 'W11', no: 11, name: '您认为自己的外形过得去吗？', options: whoOptions(['根本过不去', '很少过得去', '过得去（一般）', '多数过得去', '完全过得去']) },
    { code: 'W12', no: 12, name: '您的钱够用吗？', options: whoOptions(['根本不够用', '很少够用', '够用（一般）', '多数够用', '完全够用']) },
    { code: 'W13', no: 13, name: '您有机会进行休闲活动吗？', options: whoOptions(['根本没有机会', '很少有机会', '有机会（一般）', '多数有机会', '完全有机会']) },
    { code: 'W14', no: 14, name: '您行动的能力如何？', options: whoOptions(['很差', '差', '不好也不差', '好', '很好']) },
    { code: 'W15', no: 15, name: '您对自己的睡眠情况满意吗？', options: whoOptions(['很不满意', '不满意', '既非满意也非不满意', '满意', '很满意']) },
    { code: 'W16', no: 16, name: '您对自己做日常生活的事情的能力满意吗？', options: whoOptions(['很不满意', '不满意', '既非满意也非不满意', '满意', '很满意']) },
    { code: 'W17', no: 17, name: '您对自己的工作能力满意吗？', options: whoOptions(['很不满意', '不满意', '既非满意也非不满意', '满意', '很满意']) },
    { code: 'W18', no: 18, name: '您对自己满意吗？', options: whoOptions(['很不满意', '不满意', '既非满意也非不满意', '满意', '很满意']) },
    { code: 'W19', no: 19, name: '您对自己的人际关系满意吗？', options: whoOptions(['很不满意', '不满意', '既非满意也非不满意', '满意', '很满意']) },
    { code: 'W20', no: 20, name: '您对自己的性生活满意吗？', options: whoOptions(['很不满意', '不满意', '既非满意也非不满意', '满意', '很满意']) },
    { code: 'W21', no: 21, name: '您对自己从朋友那里得到的支持满意吗？', options: whoOptions(['很不满意', '不满意', '既非满意也非不满意', '满意', '很满意']) },
    { code: 'W22', no: 22, name: '您对自己居住地的条件满意吗？', options: whoOptions(['很不满意', '不满意', '既非满意也非不满意', '满意', '很满意']) },
    { code: 'W23', no: 23, name: '您对得到卫生保健服务的方便程度满意吗？', options: whoOptions(['很不满意', '不满意', '既非满意也非不满意', '满意', '很满意']) },
    { code: 'W24', no: 24, name: '您对自己的交通情况满意吗？', options: whoOptions(['很不满意', '不满意', '既非满意也非不满意', '满意', '很满意']) },
    { code: 'W25', no: 25, name: '您有消极感受吗？（如情绪低落、绝望、焦虑、忧郁）', options: whoOptions(['没有消极感受', '偶尔有消极感受', '时有时无', '经常有消极感受', '总是有消极感受']) },
    { code: 'W26', no: 26, name: '家庭摩擦影响您的生活吗？', options: whoOptions(['根本不影响', '很少影响', '影响（一般）', '有比较大影响', '有极大影响']) },
    { code: 'W27', no: 27, name: '您的食欲怎么样？', options: whoOptions(['很差', '差', '不好也不差', '好', '很好']) },
    { code: 'W28', no: 28, name: '如果让您综合以上各方面给自己的生存质量打一个总分，您打多少分？（满分100分）', kind: 'number', min: 0, max: 100, unit: '分', desc: '请输入 0—100 的整数。' }
  ];
  WHOQOL_ITEMS.forEach(function (item) {
    if (item.kind !== 'number') item.max = 5;
  });

  /* ---------------- 中医证候评定表（肾虚肝郁型） ---------------- */
  const TCM_ITEMS = [
    {
      code: 'T1', no: 1, name: '神情抑郁', max: 6, group: '主症',
      options: tcmMain('偶尔感到不愉快', '常常出现', '整日不愉快')
    },
    {
      code: 'T2', no: 2, name: '烦躁', max: 6, group: '主症',
      options: tcmMain('偶见发烦，日见三五次，烦时或有呻吟，肢体微有扰动', '时见发烦，日见七八次，烦时呻吟，肢体扰动明显', '发烦不绝，每小时见多次，烦时如狂，肢体扰动不息')
    },
    {
      code: 'T3', no: 3, name: '思维迟缓', max: 6, group: '主症',
      options: tcmMain('偶尔觉得自己脑子笨，反应较以往缓慢', '思考问题困难，处理日常事务经常出错', '不能处理自己的任何日常事务')
    },
    {
      code: 'T4', no: 4, name: '疲乏无力', max: 6, group: '主症',
      options: tcmMain('偶感疲乏，程度轻微，不耐劳力，可坚持轻体力劳力', '一般活动即感疲乏，间歇出现，勉强支持日常活动', '休息亦感疲乏，持续出现，不能坚持轻体力劳力')
    },
    {
      code: 'T5', no: 5, name: '兴趣索然', max: 6, group: '主症',
      options: tcmMain('兴趣降低，影响工作及生活，但可坚持', '兴趣丧失，无法工作，但不需有人照料生活', '兴趣丧失，无法继续工作，需有人照料生活')
    },
    {
      code: 'T6', no: 6, name: '健忘', max: 6, group: '主症',
      options: tcmMain('偶见忘事，尚可记起', '时见忘事，不易想起', '转瞬即忘，不能回忆')
    },
    {
      code: 'T7', no: 7, name: '性欲减退', max: 6, group: '主症',
      options: tcmMain('性欲降低', '偶有性要求', '性欲全无')
    },
    {
      code: 'T8', no: 8, name: '腰膝酸软', max: 6, group: '主症',
      options: tcmMain('偶尔出现', '经常出现，时有时无', '持续出现')
    },
    {
      code: 'T9', no: 9, name: '失眠', max: 6, group: '主症',
      options: tcmMain('睡眠时常觉醒或睡而不稳，晨起过早，但不影响工作', '睡眠不足4小时，但尚能坚持工作', '彻夜不眠，不能坚持正常工作')
    },
    {
      code: 'T10', no: 10, name: '食欲下降', max: 6, group: '主症',
      options: tcmMain('食欲欠佳，口味不香', '食欲不振，口味不香', '食欲甚差，无饥饿感')
    },
    {
      code: 'T11', no: 11, name: '短气', max: 3, group: '次症',
      options: tcmSecondary('偶尔出现', '经常出现，时有时无', '持续出现')
    },
    {
      code: 'T12', no: 12, name: '胸胁胀满', max: 3, group: '次症',
      options: tcmSecondary('轻微胀满，时作时止，不影响工作及休息', '胀满明显但可忍受，时有发作，影响工作及休息', '胀满难忍，持续不止，常需服理气消导药缓解')
    },
    {
      code: 'T13', no: 13, name: '太息', max: 3, group: '次症',
      options: tcmSecondary('偶尔发生', '间断出现，时轻时重', '反复发作，持续时间长')
    },
    {
      code: 'T14', no: 14, name: '胸闷', max: 3, group: '次症',
      options: tcmSecondary('轻微胸闷', '胸闷明显，时有叹息样呼吸', '胸闷如窒，叹息不至')
    },
    {
      code: 'T15', no: 15, name: '嗜睡', max: 3, group: '次症',
      options: tcmSecondary('白天有睡意', '时时欲睡', '睡意极浓')
    },
    {
      code: 'T16', no: 16, name: '畏寒', max: 3, group: '次症',
      options: tcmSecondary('手足有时怕冷，不影响衣着，遇风出现', '经常四肢怕冷，比一般人明显', '全身明显怕冷，着装较常人多')
    },
    {
      code: 'T17', no: 17, name: '小便清长', max: 3, group: '次症',
      options: tcmSecondary('偶尔出现，尿色似有浅黄', '时有时无，尿色清淡、似无黄色，尿量偏多', '持续出现，尿清似水，尿量偏多')
    },
    {
      code: 'T18', no: 18, name: '阳痿', max: 3, group: '次症', sex: 'male',
      options: tcmSecondary('性交勉强', '性交困难', '无法性交')
    },
    {
      code: 'T19', no: 19, name: '月经不调', max: 1, group: '次症', sex: 'female',
      options: tcmBinary()
    },
    {
      code: 'T20', no: 20, name: '面色晦暗', max: 1, group: '次症', observed: true,
      options: tcmBinary()
    },
    {
      code: 'T21', no: 21, name: '舌质淡或暗', max: 1, group: '舌象/脉象', observed: true,
      options: tcmBinary()
    },
    {
      code: 'T22', no: 22, name: '脉沉细或沉弦', max: 1, group: '舌象/脉象', observed: true,
      options: tcmBinary()
    }
  ];

  /* ---------------- 匹兹堡睡眠质量指数（PSQI，睡眠补充量表） ---------------- */
  const PSQI_FREQ = [
    { v: 0, t: '无' },
    { v: 1, t: '＜1次/周' },
    { v: 2, t: '1—2次/周' },
    { v: 3, t: '≥3次/周' }
  ];
  const PSQI_ITEMS = [
    {
      code: 'PS1', no: 1, name: '近1个月，晚上上床睡觉通常在几点钟？',
      kind: 'time', desc: '请填写通常上床时间。'
    },
    {
      code: 'PS2', no: 2, name: '近1个月，从上床到入睡通常需要多少分钟？',
      kind: 'number', unit: 'min', min: 0, max: 1440, step: 1,
      desc: '按实际分钟数填写，系统自动折算 0—3 分。'
    },
    {
      code: 'PS3', no: 3, name: '近1个月，通常早上几点起床？',
      kind: 'time', desc: '请填写通常起床时间。'
    },
    {
      code: 'PS4', no: 4, name: '近1个月，每夜通常实际睡眠多少小时？（不等于卧床时间）',
      kind: 'number', unit: 'h', min: 0, max: 24, step: 0.5,
      desc: '按实际睡眠小时数填写，系统自动折算 0—3 分。'
    },
    { code: 'PS5A', no: 5, name: '入睡困难（30分钟内不能入睡）', options: PSQI_FREQ },
    { code: 'PS5B', no: 5, name: '夜间易醒或早醒', options: PSQI_FREQ },
    { code: 'PS5C', no: 5, name: '夜间去厕所', options: PSQI_FREQ },
    { code: 'PS5D', no: 5, name: '呼吸不畅', options: PSQI_FREQ },
    { code: 'PS5E', no: 5, name: '咳嗽或鼾声高', options: PSQI_FREQ },
    { code: 'PS5F', no: 5, name: '感觉冷', options: PSQI_FREQ },
    { code: 'PS5G', no: 5, name: '感觉热', options: PSQI_FREQ },
    { code: 'PS5H', no: 5, name: '做噩梦', options: PSQI_FREQ },
    { code: 'PS5I', no: 5, name: '疼痛不适', options: PSQI_FREQ },
    { code: 'PS5J', no: 5, name: '其它影响睡眠的事情（如有，请说明）', options: PSQI_FREQ },
    { code: 'PS6', no: 6, name: '近1个月，总的来说，您认为您的睡眠质量：', options: [
      { v: 0, t: '很好' }, { v: 1, t: '较好' }, { v: 2, t: '较差' }, { v: 3, t: '很差' }
    ] },
    { code: 'PS7', no: 7, name: '近1个月，您用药物催眠的情况：', options: PSQI_FREQ },
    { code: 'PS8', no: 8, name: '近1个月，您常感到困倦吗？', options: PSQI_FREQ },
    { code: 'PS9', no: 9, name: '近1个月，您做事情的精力不足吗？', options: [
      { v: 0, t: '没有' }, { v: 1, t: '偶尔有' }, { v: 2, t: '有时有' }, { v: 3, t: '经常有' }
    ] }
  ];

  /* ---------------- 量表定义 ---------------- */
  const SCALES = {
    HAMD17: {
      id: 'HAMD17', short: 'HAMD-17', name: '汉密尔顿抑郁量表', fullName: '汉密尔顿抑郁量表（HAMD-17）',
      accent: '#2563eb', items: HAMD17_ITEMS, totalMax: 52, totalType: 'sum', range: '0—4 / 0—2 分',
      instruction: '结合本次访谈的询问与观察，选择最符合的严重程度。',
      note: '总分≤7分：无抑郁症状；8—16分：可能有轻度抑郁；17—23分：可能有中度抑郁；≥24分：严重抑郁。'
    },
    HAMA: {
      id: 'HAMA', short: 'HAMA', name: '汉密尔顿焦虑量表', fullName: '汉密尔顿焦虑量表（HAMA）',
      accent: '#0f766e', items: HAMA_ITEMS, totalMax: 56, totalType: 'sum', range: '0—4 分',
      instruction: '按症状严重程度评分：0 无、1 轻、2 中、3 重、4 极重。',
      note: '总分≥29分：可能为严重焦虑；≥21分：肯定有明显焦虑；≥14分：肯定有焦虑；≥7分：可能有焦虑；<7分：没有焦虑症状。'
    },
    MADRS: {
      id: 'MADRS', short: 'MADRS', name: '蒙哥马利抑郁量表', fullName: '蒙哥马利抑郁量表（MADRS）',
      accent: '#7c3aed', items: MADRS_ITEMS, totalMax: 60, totalType: 'sum', range: '0—6 分',
      instruction: '按 0—6 分评分，1/3/5 分为介于相邻偶数分之间的过渡评分。',
      note: 'MADRS≥35：极度抑郁；30—34：重度抑郁；22—29：中度抑郁；12—21：轻度抑郁；<12：缓解期。'
    },
    CGIS: {
      id: 'CGIS', short: 'CGI-S', name: '临床总体印象-严重程度', fullName: '临床总体印象量表-严重程度（CGI-S）',
      accent: '#b45309', items: [CGIS_ITEM], totalMax: 7, totalType: 'single', range: '1—7 分',
      instruction: '由评估者根据本次全部信息整体判断。',
      note: '1 正常；2 边缘性；3 轻度有病；4 中度有病；5 显著有病；6 重度有病；7 最严重。'
    },
    CGII: {
      id: 'CGII', short: 'CGI-I', name: '临床总体印象-改善程度', fullName: '临床总体印象量表-改善程度（CGI-I）',
      accent: '#c2410c', items: [CGII_ITEM], totalMax: 7, totalType: 'single', range: '1—7 分',
      instruction: '与基线（访视1）比较，由评估者整体判断。',
      note: '1 显著改善；2 改善很大；3 轻微改善；4 无变化；5 轻微恶化；6 恶化很多；7 严重恶化。'
    },
    WHOQOL: {
      id: 'WHOQOL', short: 'WHOQOL-BREF', name: '生存质量测定量表简表', fullName: '生存质量测定量表简表（WHOQOL-BREF）',
      accent: '#0369a1', items: WHOQOL_ITEMS, totalMax: null, totalType: 'none', range: '1—5 / 0—100 分',
      instruction: '请患者根据最近两周的感觉选择最符合的答案。',
      note: '本工具导出各条目原始评分；WHOQOL-BREF 标准计分需按量表手册进行领域转换，不在此计算总分。'
    },
    TCM: {
      id: 'TCM', short: '中医证候', name: '抑郁症中医证候评定表', fullName: '抑郁症中医证候评定表（肾虚肝郁型）',
      accent: '#a16207', items: TCM_ITEMS, totalMax: null, totalType: 'sum', range: '主症 0/2/4/6；次症 0/1/2/3；舌脉 0/1', totalLabel: '证候积分（参考）',
      instruction: '主症按 0/2/4/6 分，次症按 0/1/2/3 分，舌象脉象按 0/1 分；不适用条目按性别自动排除。',
      note: '本表未给出统一分级标准，证候积分按各适用条目相加，仅供参考。'
    },
    PSQI: {
      id: 'PSQI', short: 'PSQI', name: '匹兹堡睡眠质量指数', fullName: '匹兹堡睡眠质量指数（PSQI）',
      accent: '#1d4ed8', items: PSQI_ITEMS, totalMax: 21, totalType: 'psqi', range: '0—21 分',
      instruction: 'PSQI 询问近1个月的睡眠情况，放在访视1睡眠相关问题之后完成。',
      note: 'PSQI 共 18 个条目，按 7 个成分计分，总分 0—21 分；分数越高睡眠质量越差。'
    }
  };

  const SCALE_ORDER = ['HAMD17', 'HAMA', 'MADRS', 'CGIS', 'CGII', 'WHOQOL', 'TCM'];
  const SUPPLEMENT_SCALE_ORDER = ['PSQI'];
  const ALL_SCALE_ORDER = SCALE_ORDER.concat(SUPPLEMENT_SCALE_ORDER);

  const ITEM_INDEX = {};
  ALL_SCALE_ORDER.forEach(function (sid) {
    SCALES[sid].items.forEach(function (item) {
      ITEM_INDEX[item.code] = { scaleId: sid, item: item };
    });
  });

  /* ---------------- 访视安排 ---------------- */
  const VISITS = {
    1: { no: 1, label: '访视1', phase: '基线（0周）', window: '-3 至 -1 天', scaleIds: ['HAMD17', 'HAMA', 'MADRS', 'CGIS', 'WHOQOL', 'TCM', 'PSQI'] },
    2: { no: 2, label: '访视2', phase: '干预期（2周）', window: '-3 至 -1 天', scaleIds: ['HAMD17', 'HAMA'] },
    3: { no: 3, label: '访视3', phase: '干预期（4周）', window: '-3 至 -1 天', scaleIds: ['HAMD17', 'HAMA', 'MADRS', 'CGIS', 'CGII', 'WHOQOL', 'TCM'] },
    4: { no: 4, label: '访视4', phase: '干预期（8周）', window: '-3 至 -1 天', scaleIds: ['HAMD17', 'HAMA', 'MADRS', 'CGIS', 'CGII', 'WHOQOL', 'TCM'] },
    5: { no: 5, label: '访视5', phase: '随访期（10周）', window: '-3 至 -1 天', scaleIds: ['HAMD17', 'HAMA', 'CGIS', 'CGII'] }
  };
  const VISIT_ORDER = [1, 2, 3, 4, 5];

  /* ---------------- 访谈页（话术 + 对应条目） ----------------
   * segments 中的 items 是“同一条对话可以一起评”的条目；
   * 实际某次访视只显示该访视应做的量表条目，话术按可见条目自动组合。
   */
  const CLUSTERS = [
    {
      id: 'opening',
      title: '开场与总体健康',
      segments: [
        { items: ['W1', 'W2'], text: '咱们今天先聊聊您最近两周的整体情况，像平时聊天一样，想到什么就说什么。先说说整体，您对最近的生活质量和自己的健康状况怎么评价？' },
        { items: ['W4'], text: '平时生活上需要依靠医疗帮助吗？' },
        { items: ['W28'], text: '如果让您综合以上各方面，给自己的生存质量打一个总分，满分100分，您会打多少分？' }
      ]
    },
    {
      id: 'mood',
      title: '情绪与心情',
      segments: [
        { items: ['H1', 'A6', 'M2', 'T1'], text: '最近两周心情怎么样？有没有觉得低落、难过、提不起劲，或者对什么都高兴不起来？' },
        { items: ['W5', 'W6'], text: '那这段时间，生活中还有让您觉得有乐趣、有意义的事情吗？' },
        { items: ['W25'], text: '有没有情绪低落、绝望、焦虑或者忧郁的时候？' }
      ]
    },
    {
      id: 'interest',
      title: '兴趣、精力与日常活动',
      segments: [
        { items: ['H7', 'M7', 'M8', 'T4', 'T5'], text: '以前喜欢做的事，现在还想做吗？工作、家务、出门活动能不能带动自己？会不会觉得特别累、没力气？对家人朋友还有兴趣、能感受到高兴或难过吗？' },
        { items: ['W10', 'W13', 'W14'], text: '精力够应付日常生活吗？有没有机会参加休闲活动？走路、活动身体方便吗？' }
      ]
    },
    {
      id: 'guilt',
      title: '自责、悲观与安全',
      segments: [
        { items: ['H2', 'M9'], text: '会不会自责、觉得自己拖累别人？对未来怎么看？' },
        { items: ['H3', 'M10'], text: '有没有觉得活着没意思，甚至不想活、想伤害自己？有没有具体想法或计划？' }
      ],
      hints: ['若自杀相关条目为阳性，请立即进行安全评估并记录处置。']
    },
    {
      id: 'anxiety',
      title: '焦虑、紧张与害怕',
      segments: [
        { items: ['H10', 'A1', 'A2', 'A3', 'M3'], text: '平时容易担心、紧张、放松不下来吗？有没有特别害怕的场合，比如独处、坐车、人多的地方？' },
        { items: ['T2'], text: '这段时间会不会容易烦躁、心里发烦？' },
        { items: ['W8'], text: '日常生活中您觉得安全吗？' }
      ]
    },
    {
      id: 'sleep',
      title: '睡眠',
      segments: [
        { items: ['H4', 'H5', 'H6', 'A4', 'M4', 'T9'], text: '晚上睡得怎么样？上床多久能睡着？夜里会醒吗？早上会不会早醒？总睡眠时间够吗？' },
        { items: ['W15'], text: '对自己的睡眠情况满意吗？' }
      ]
    },
    {
      id: 'psqi-habits',
      title: 'PSQI 睡眠习惯',
      segments: [
        { items: ['PS1', 'PS3'], text: '接下来再问一下您近1个月的睡眠习惯。晚上通常几点上床睡觉？早上通常几点起床？' },
        { items: ['PS2'], text: '从上床到入睡通常需要多少分钟？' },
        { items: ['PS4'], text: '每夜通常实际能睡多少小时？不等于卧床时间。' },
        { items: ['PS6'], text: '总的来说，您觉得近1个月的睡眠质量怎么样？' }
      ]
    },
    {
      id: 'psqi-disturbance',
      title: 'PSQI 睡眠困扰',
      segments: [
        { items: ['PS5A', 'PS5B', 'PS5C'], text: '近1个月，您有没有因为入睡困难、夜间易醒或早醒、夜间去厕所而影响睡眠？这些情况一周大概几次？' },
        { items: ['PS5D', 'PS5E', 'PS5F', 'PS5G', 'PS5H', 'PS5I', 'PS5J'], text: '还有没有呼吸不畅、咳嗽或鼾声高、感觉冷、感觉热、做噩梦、疼痛不适，或者其它影响睡眠的事情？' }
      ]
    },
    {
      id: 'psqi-daytime',
      title: 'PSQI 催眠药物与日间功能',
      segments: [
        { items: ['PS7'], text: '近1个月，您用药物催眠的情况多吗？' },
        { items: ['PS8'], text: '白天常感到困倦吗？' },
        { items: ['PS9'], text: '做事情的精力不足吗？' }
      ]
    },
    {
      id: 'appetite',
      title: '食欲、体重与消化',
      segments: [
        { items: ['H12', 'H16', 'A11', 'M5', 'T10'], text: '胃口、进食怎么样？体重有变化吗？有没有腹胀、便秘、腹泻这些情况？' },
        { items: ['W27'], text: '您的食欲怎么样？' }
      ]
    },
    {
      id: 'somatic',
      title: '躯体不适',
      segments: [
        { items: ['H11', 'A7', 'A8', 'A9', 'A10', 'A13', 'T11', 'T12', 'T13', 'T14'], text: '身体上有没有心慌、胸闷、气短、叹气、口干出汗、发冷发热、肌肉酸痛、手脚发麻这些不舒服？' },
        { items: ['W3'], text: '疼痛会妨碍您做日常需要做的事情吗？' }
      ]
    },
    {
      id: 'pain',
      title: '疼痛、乏力与怕冷',
      segments: [
        { items: ['H13', 'T8', 'T15', 'T16'], text: '有没有腰膝酸软、四肢沉重、背痛头痛、怕冷？白天会不会总想睡、没精神？' }
      ]
    },
    {
      id: 'sex',
      title: '性功能与泌尿',
      segments: [
        { items: ['H14', 'A12', 'T7', 'T18', 'W20'], text: '接下来问一个比较私密的问题：最近性欲有没有变化？性生活方面有没有困难或者不满意？不方便可以不说。' },
        { items: ['T19'], text: '月经最近规律吗？' },
        { items: ['T17'], text: '小便次数多吗？尿色清吗？' }
      ],
      hints: ['涉及隐私，患者不便回答时可说明情况；性别不适用的条目会自动排除。']
    },
    {
      id: 'cognition',
      title: '注意力与记忆',
      segments: [
        { items: ['A5', 'M6', 'T3', 'T6', 'W7'], text: '注意力、记性怎么样？思考问题、处理日常事情会不会变慢、容易出错？' }
      ]
    },
    {
      id: 'insight',
      title: '身体健康担忧与自知力',
      segments: [
        { items: ['H15'], text: '会不会老担心身体、反复想健康问题、反复检查？' },
        { items: ['H17'], text: '您觉得自己是生病了吗？还是主要因为劳累、环境、伙食这些原因？' }
      ]
    },
    {
      id: 'life',
      title: '生活条件与社会支持',
      segments: [
        { items: ['W9', 'W12', 'W21', 'W22', 'W23', 'W24', 'W26'], text: '居住条件、经济情况、交通和看病方便吗？家人朋友的支持够吗？家里有没有摩擦影响您的生活？' }
      ]
    },
    {
      id: 'self',
      title: '自我评价与日常能力',
      segments: [
        { items: ['W11', 'W16', 'W17', 'W18', 'W19'], text: '您对自己满意吗？做日常事情、工作的能力怎么样？和家人朋友的关系如何？外形方面过得去吗？' }
      ]
    },
    {
      id: 'observation',
      title: '观察记录',
      observed: true,
      segments: [
        { items: ['H8', 'H9', 'A14', 'M1'], text: '刚才谈话过程中，我注意到您的一些表现，简单记录一下，不需要特别回答。' },
        { items: ['T20', 'T21', 'T22'], text: '我再看一下您的面色、舌象和脉象。' }
      ],
      hints: ['本页为观察评分，不需逐条提问，结合整场会谈表现评定。']
    },
    {
      id: 'cgis',
      title: '总体严重程度',
      clinical: true,
      segments: [
        { items: ['CGIS'], text: '根据今天全部访谈和观察，请您整体判断一下患者目前病情的严重程度。' }
      ]
    },
    {
      id: 'cgii',
      title: '总体改善程度',
      clinical: true,
      segments: [
        { items: ['CGII'], text: '和基线访视相比，您觉得患者目前的整体改善程度如何？' }
      ]
    }
  ];
  const CLUSTER_ORDER = CLUSTERS.map(function (c) { return c.id; });

  const APP_INFO = {
    title: '颐脑解郁 RCT 量表评估',
    subtitle: '7 个量表 + PSQI · 5 次访视 · 医生端',
    version: '1.1.0',
    disclaimer: '本工具用于临床研究评估记录与结构化访谈辅助，评分结果不能替代临床诊断。涉及自杀风险条目为阳性时，请立即按研究方案与机构流程进行安全评估与处置。'
  };

  global.SCALES = SCALES;
  global.SCALE_ORDER = SCALE_ORDER;
  global.SUPPLEMENT_SCALE_ORDER = SUPPLEMENT_SCALE_ORDER;
  global.ALL_SCALE_ORDER = ALL_SCALE_ORDER;
  global.ITEM_INDEX = ITEM_INDEX;
  global.VISITS = VISITS;
  global.VISIT_ORDER = VISIT_ORDER;
  global.CLUSTERS = CLUSTERS;
  global.CLUSTER_ORDER = CLUSTER_ORDER;
  global.APP_INFO = APP_INFO;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      SCALES: SCALES, SCALE_ORDER: SCALE_ORDER, SUPPLEMENT_SCALE_ORDER: SUPPLEMENT_SCALE_ORDER,
      ALL_SCALE_ORDER: ALL_SCALE_ORDER, ITEM_INDEX: ITEM_INDEX,
      VISITS: VISITS, VISIT_ORDER: VISIT_ORDER, CLUSTERS: CLUSTERS,
      CLUSTER_ORDER: CLUSTER_ORDER, APP_INFO: APP_INFO
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
