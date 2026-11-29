/* ============================================================
 * 核心逻辑：患者 / 访视 / 评分 / 汇总 / 严重程度 / 安全提示
 * 不依赖 DOM，可在浏览器与 Node 中复用。
 * ============================================================ */
(function (global) {
  'use strict';

  const SCALES = global.SCALES;
  const SCALE_ORDER = global.SCALE_ORDER;
  const ITEM_INDEX = global.ITEM_INDEX;
  const VISITS = global.VISITS;
  const VISIT_ORDER = global.VISIT_ORDER;
  const CLUSTERS = global.CLUSTERS;
  const APP_INFO = global.APP_INFO;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function nowISO() { return new Date().toISOString(); }
  function todayISO() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function nowTime() {
    const d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function getScale(id) { return SCALES[id] || null; }
  function getVisit(no) { return VISITS[no] || null; }

  function createEmptyVisit() {
    return {
      date: '',
      answers: {},
      methods: {},
      completedAt: null,
      updatedAt: null,
      currentPage: 1
    };
  }

  function createPatient(opts) {
    opts = opts || {};
    const t = nowISO();
    const visits = {};
    VISIT_ORDER.forEach(function (no) {
      visits[no] = createEmptyVisit();
      VISITS[no].scaleIds.forEach(function (sid) {
        visits[no].answers[sid] = {};
        visits[no].methods[sid] = {};
      });
    });
    return {
      id: uid('p'),
      code: (opts.code || '').trim(),
      name: (opts.name || '').trim(),
      gender: opts.gender || '',
      age: opts.age === 0 || opts.age ? String(opts.age) : '',
      assessor: (opts.assessor || '').trim(),
      visits: visits,
      notes: '',
      createdAt: t,
      updatedAt: t
    };
  }

  function ensurePatient(patient) {
    if (!patient.visits) patient.visits = {};
    VISIT_ORDER.forEach(function (no) {
      if (!patient.visits[no]) patient.visits[no] = createEmptyVisit();
      const v = patient.visits[no];
      if (!v.answers) v.answers = {};
      if (!v.methods) v.methods = {};
      VISITS[no].scaleIds.forEach(function (sid) {
        if (!v.answers[sid]) v.answers[sid] = {};
        if (!v.methods[sid]) v.methods[sid] = {};
      });
      if (v.completedAt === undefined) v.completedAt = null;
      if (!v.currentPage) v.currentPage = 1;
    });
    if (!patient.notes) patient.notes = '';
    return patient;
  }

  function findPatient(patients, id) {
    if (!patients) return null;
    for (let i = 0; i < patients.length; i++) {
      if (patients[i].id === id) return patients[i];
    }
    return null;
  }

  function getVisitData(patient, visitNo) {
    ensurePatient(patient);
    return patient.visits[visitNo];
  }

  function itemApplicable(patient, item) {
    if (!item.sex) return true;
    const gender = patient.gender || '';
    if (item.sex === 'male') return gender !== '女';
    if (item.sex === 'female') return gender !== '男';
    return true;
  }

  function applicableItems(patient, scaleId) {
    const scale = SCALES[scaleId];
    if (!scale) return [];
    return scale.items.filter(function (item) { return itemApplicable(patient, item); });
  }

  function visitItems(patient, visitNo) {
    const visit = VISITS[visitNo];
    if (!visit) return [];
    const out = [];
    visit.scaleIds.forEach(function (sid) {
      applicableItems(patient, sid).forEach(function (item) {
        out.push({ scaleId: sid, item: item });
      });
    });
    return out;
  }

  function visitItemCount(patient, visitNo) {
    return visitItems(patient, visitNo).length;
  }

  function splitScript(text) {
    const lines = [];
    let buf = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text.charAt(i);
      buf += ch;
      if (ch === '？' || ch === '?' || ch === '！' || ch === '!' || ch === '。') {
        const line = buf.trim();
        if (line) lines.push(line);
        buf = '';
      }
    }
    if (buf.trim()) lines.push(buf.trim());
    return lines;
  }

  function visitPages(patient, visitNo) {
    const visit = VISITS[visitNo];
    if (!visit) return [];
    const allowed = {};
    visitItems(patient, visitNo).forEach(function (ref) { allowed[ref.item.code] = ref; });
    const pages = [];
    CLUSTERS.forEach(function (cluster) {
      const segments = [];
      const items = [];
      const lines = [];
      const seen = {};
      cluster.segments.forEach(function (seg) {
        const included = seg.items.filter(function (code) { return !!allowed[code]; });
        if (!included.length) return;
        segments.push({ items: included, text: seg.text });
        splitScript(seg.text).forEach(function (line) { lines.push(line); });
        included.forEach(function (code) {
          if (seen[code]) return;
          seen[code] = true;
          items.push(allowed[code]);
        });
      });
      if (!items.length) return;
      pages.push({
        clusterId: cluster.id,
        title: cluster.title,
        lines: lines,
        lead: '',
        script: lines.join(' '),
        items: items,
        observed: !!cluster.observed,
        clinical: !!cluster.clinical,
        hints: cluster.hints || []
      });
    });
    const lead = visitNo === 1
      ? '您好，我是本次研究的评估医生，今天先做基线评估（访视1）。'
      : '您好，咱们今天做第' + visitNo + '次随访评估（访视' + visitNo + '）。';
    if (pages.length) {
      pages[0].lead = lead;
      pages[0].script = lead + ' ' + pages[0].lines.join(' ');
    }
    pages.forEach(function (page, i) {
      page.no = i + 1;
      page.totalPages = pages.length;
      page.itemCodes = page.items.map(function (ref) { return ref.item.code; });
    });
    return pages;
  }

  function pageOfItem(patient, visitNo, code) {
    const pages = visitPages(patient, visitNo);
    for (let i = 0; i < pages.length; i++) {
      if (pages[i].itemCodes.indexOf(code) !== -1) return pages[i].no;
    }
    return null;
  }

  function firstIncompletePage(patient, visitNo) {
    const pages = visitPages(patient, visitNo);
    for (let i = 0; i < pages.length; i++) {
      for (let j = 0; j < pages[i].items.length; j++) {
        const ref = pages[i].items[j];
        if (answerOf(patient, visitNo, ref.scaleId, ref.item.code) === null) return pages[i].no;
      }
    }
    return pages.length;
  }

  function answerOf(patient, visitNo, scaleId, code) {
    const v = getVisitData(patient, visitNo);
    const ans = v.answers[scaleId] || {};
    const value = ans[code];
    return (value === undefined || value === null || value === '') ? null : value;
  }

  function methodOf(patient, visitNo, scaleId, code) {
    const v = getVisitData(patient, visitNo);
    const methods = v.methods[scaleId] || {};
    return methods[code] || '';
  }

  function setAnswer(patient, visitNo, scaleId, code, value, method) {
    ensurePatient(patient);
    const v = patient.visits[visitNo];
    if (value === null || value === undefined || value === '') {
      delete v.answers[scaleId][code];
    } else {
      v.answers[scaleId][code] = value;
    }
    if (method) v.methods[scaleId][code] = method;
    v.updatedAt = nowISO();
    patient.updatedAt = nowISO();
    return patient;
  }

  function optionOf(scaleId, code, value, method) {
    const meta = ITEM_INDEX[code];
    if (!meta) return null;
    const item = meta.item;
    if (value === 'NA') {
      return (item.options || []).filter(function (o) { return o.v === 'NA'; })[0] || null;
    }
    if (item.kind === 'weight') {
      const group = item.methods[method || 'A'];
      if (!group) return null;
      return group.options.filter(function (o) { return o.v === value; })[0] || null;
    }
    return (item.options || []).filter(function (o) { return o.v === value; })[0] || null;
  }

  function answerLabel(scaleId, code, value, method) {
    if (value === null || value === undefined) return '';
    const opt = optionOf(scaleId, code, value, method);
    return opt ? opt.t : '';
  }

  function severityOf(scaleId, total) {
    if (scaleId === 'HAMD17') {
      if (total <= 7) return { label: '无抑郁症状', tone: 'ok' };
      if (total <= 16) return { label: '可能有轻度抑郁', tone: 'mild' };
      if (total <= 23) return { label: '可能有中度抑郁', tone: 'mod' };
      return { label: '严重抑郁', tone: 'severe' };
    }
    if (scaleId === 'HAMA') {
      if (total >= 29) return { label: '可能为严重焦虑', tone: 'severe' };
      if (total >= 21) return { label: '肯定有明显焦虑', tone: 'mod' };
      if (total >= 14) return { label: '肯定有焦虑', tone: 'mild' };
      if (total >= 7) return { label: '可能有焦虑', tone: 'watch' };
      return { label: '没有焦虑症状', tone: 'ok' };
    }
    if (scaleId === 'MADRS') {
      if (total >= 35) return { label: '极度抑郁', tone: 'severe' };
      if (total >= 30) return { label: '重度抑郁', tone: 'severe' };
      if (total >= 22) return { label: '中度抑郁', tone: 'mod' };
      if (total >= 12) return { label: '轻度抑郁', tone: 'mild' };
      return { label: '缓解期', tone: 'ok' };
    }
    return null;
  }

  /* ---------------- PSQI 计分 ---------------- */
  function parseClock(value) {
    if (typeof value !== 'string') return null;
    const m = value.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = Number(m[1]);
    const mi = Number(m[2]);
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }

  function psqiLatencyScore(minutes) {
    if (typeof minutes !== 'number' || minutes < 0) return null;
    if (minutes <= 15) return 0;
    if (minutes <= 30) return 1;
    if (minutes <= 60) return 2;
    return 3;
  }

  function psqiDurationScore(hours) {
    if (typeof hours !== 'number' || hours < 0) return null;
    if (hours > 7) return 0;
    if (hours >= 6) return 1;
    if (hours >= 5) return 2;
    return 3;
  }

  function psqiMap2(sum) {
    if (sum === 0) return 0;
    if (sum <= 2) return 1;
    if (sum <= 4) return 2;
    return 3;
  }
  function psqiMap5(sum) {
    if (sum === 0) return 0;
    if (sum <= 9) return 1;
    if (sum <= 18) return 2;
    return 3;
  }
  function psqiMap7(sum) {
    if (sum === 0) return 0;
    if (sum <= 2) return 1;
    if (sum <= 4) return 2;
    return 3;
  }

  function psqiItemScore(item, value) {
    if (item.code === 'PS2') return psqiLatencyScore(value);
    if (item.code === 'PS4') return psqiDurationScore(value);
    if (item.kind === 'number' || item.kind === 'time') return null;
    return typeof value === 'number' ? value : null;
  }

  function computePSQI(answers) {
    const num = function (code) {
      const v = answers[code];
      return typeof v === 'number' ? v : null;
    };
    const scores = {};
    SCALES.PSQI.items.forEach(function (item) {
      scores[item.code] = psqiItemScore(item, answers[item.code]);
    });
    const c1 = scores.PS6;
    const c2 = (scores.PS2 !== null && scores.PS5A !== null) ? psqiMap2(scores.PS2 + scores.PS5A) : null;
    const c3 = scores.PS4;
    const bed = parseClock(answers.PS1);
    const wake = parseClock(answers.PS3);
    const hours = num('PS4');
    let efficiency = null;
    if (bed !== null && wake !== null && hours !== null && hours > 0) {
      let tib = wake - bed;
      if (tib <= 0) tib += 1440;
      if (tib > 0) efficiency = Math.min(100, (hours * 60 / tib) * 100);
    }
    let c4 = null;
    if (efficiency !== null) {
      if (efficiency > 85) c4 = 0;
      else if (efficiency >= 75) c4 = 1;
      else if (efficiency >= 65) c4 = 2;
      else c4 = 3;
    }
    let disturbance = 0;
    let disturbanceOk = true;
    ['PS5B', 'PS5C', 'PS5D', 'PS5E', 'PS5F', 'PS5G', 'PS5H', 'PS5I', 'PS5J'].forEach(function (code) {
      if (scores[code] === null) disturbanceOk = false;
      else disturbance += scores[code];
    });
    const c5 = disturbanceOk ? psqiMap5(disturbance) : null;
    const c6 = scores.PS7;
    const c7 = (scores.PS8 !== null && scores.PS9 !== null) ? psqiMap7(scores.PS8 + scores.PS9) : null;
    const components = [c1, c2, c3, c4, c5, c6, c7];
    const total = components.every(function (x) { return x !== null; })
      ? components.reduce(function (s, x) { return s + x; }, 0)
      : null;
    return {
      itemScores: scores,
      components: { c1: c1, c2: c2, c3: c3, c4: c4, c5: c5, c6: c6, c7: c7 },
      total: total,
      efficiency: efficiency
    };
  }

  function answerDisplay(scaleId, code, value, method) {
    if (value === null || value === undefined) return '';
    const meta = ITEM_INDEX[code];
    if (!meta) return '';
    const item = meta.item;
    if (item.kind === 'time') return value;
    if (item.kind === 'number') {
      let text = value + (item.unit ? ' ' + item.unit : '');
      if (scaleId === 'PSQI') {
        const sc = psqiItemScore(item, value);
        if (sc !== null) text += '（' + sc + ' 分）';
      }
      return text;
    }
    return answerLabel(scaleId, code, value, method);
  }

  /* ---------------- 基线筛选标准 ---------------- */
  function criteriaStatus(patient) {
    const hamd = scaleStats(patient, 1, 'HAMD17');
    const hama = scaleStats(patient, 1, 'HAMA');
    const h1 = answerOf(patient, 1, 'HAMD17', 'H1');
    const h3 = answerOf(patient, 1, 'HAMD17', 'H3');
    const a1 = answerOf(patient, 1, 'HAMA', 'A1');
    const a6 = answerOf(patient, 1, 'HAMA', 'A6');

    const inc3Pending = !hamd.complete || typeof h1 !== 'number';
    let inc3Met = false;
    if (!inc3Pending) inc3Met = hamd.total >= 18 && hamd.total <= 24 && h1 >= 2;
    const inc3 = {
      id: 'inc3', kind: 'inclusion', label: '纳入标准（3）',
      text: '筛选期和基线期 HAMD-17 总分 18—24 分，且第 1 项（抑郁情绪）≥2 分。',
      itemCodes: ['H1'],
      status: inc3Pending ? 'pending' : (inc3Met ? 'met' : 'not_met'),
      reason: '基线 HAMD-17 总分 ' + (hamd.complete ? hamd.total : '待评') + ' 分；第1项 ' + (typeof h1 === 'number' ? h1 + ' 分' : '待评')
    };

    const inc4Pending = !hama.complete || typeof a1 !== 'number' || typeof a6 !== 'number';
    let inc4Met = false;
    if (!inc4Pending) inc4Met = hama.total <= 14 && a1 < 3 && a6 >= 2;
    const inc4 = {
      id: 'inc4', kind: 'inclusion', label: '纳入标准（4）',
      text: '基线期 HAMA 总分 ≤14 分，且第 1 项（焦虑症状）<3 分、第 6 项（抑郁心境）≥2 分。',
      itemCodes: ['A1', 'A6'],
      status: inc4Pending ? 'pending' : (inc4Met ? 'met' : 'not_met'),
      reason: '基线 HAMA 总分 ' + (hama.complete ? hama.total : '待评') + ' 分；第1项 ' + (typeof a1 === 'number' ? a1 + ' 分' : '待评') + '，第6项 ' + (typeof a6 === 'number' ? a6 + ' 分' : '待评')
    };

    const excl2Pending = typeof h3 !== 'number';
    const excl2Met = !excl2Pending && h3 >= 3;
    const excl2 = {
      id: 'excl2', kind: 'exclusion', label: '排除标准（2）',
      text: '有自杀风险，或 HAMD-17 第 3 条（自杀）≥3 分［3 分为消极观念（自杀念头），4 分为严重自杀行为］。',
      itemCodes: ['H3'],
      status: excl2Pending ? 'pending' : (excl2Met ? 'met' : 'not_met'),
      reason: '基线 HAMD-17 第3条 ' + (typeof h3 === 'number' ? h3 + ' 分' : '待评')
    };

    const inclusionItems = [inc3, inc4];
    let overallInclusion = 'pending';
    if (inclusionItems.every(function (x) { return x.status === 'met'; })) overallInclusion = 'met';
    else if (inclusionItems.some(function (x) { return x.status === 'not_met'; })) overallInclusion = 'not_met';
    const overallExclusion = excl2.status === 'met' ? 'met' : (excl2.status === 'pending' ? 'pending' : 'not_met');

    return {
      items: [inc3, inc4, excl2],
      inclusion: overallInclusion,
      exclusion: overallExclusion,
      allMet: overallInclusion === 'met' && overallExclusion === 'not_met'
    };
  }

  function criteriaForItem(patient, code) {
    const result = criteriaStatus(patient);
    return result.items.filter(function (c) { return c.itemCodes.indexOf(code) !== -1; });
  }

  function scaleStats(patient, visitNo, scaleId) {
    const scale = SCALES[scaleId];
    const visit = getVisitData(patient, visitNo);
    const items = applicableItems(patient, scaleId);
    const ans = visit.answers[scaleId] || {};
    const isPSQI = scaleId === 'PSQI';
    let total = 0;
    let answered = 0;
    let maxScore = 0;
    const hasTotal = scale.totalType !== 'none';
    const missing = [];
    const naCodes = [];
    items.forEach(function (item) {
      const value = ans[item.code];
      if (value === 'NA') {
        answered += 1;
        naCodes.push(item.code);
        return;
      }
      let valid = false;
      if (item.kind === 'time') {
        valid = parseClock(value) !== null;
      } else if (item.kind === 'number') {
        const min = item.min !== undefined ? item.min : 0;
        valid = typeof value === 'number' && !isNaN(value) && value >= min && value <= item.max;
      } else if (item.kind === 'weight') {
        valid = typeof value === 'number' && value >= 0 && value <= item.max;
      } else {
        valid = (item.options || []).some(function (o) { return o.v === value; });
      }
      if (!valid) {
        if (value !== undefined && value !== null && value !== '') missing.push(item);
        else missing.push(item);
        return;
      }
      answered += 1;
      if (!isPSQI && scale.totalType !== 'single' && item.kind !== 'time') {
        total += value;
        maxScore += item.max || 0;
      } else if (!isPSQI && scale.totalType === 'single') {
        total += value;
        maxScore += item.max || 0;
      }
    });
    const complete = missing.length === 0;
    let severity = null;
    let finalTotal = hasTotal ? total : null;
    let psqi = null;
    if (isPSQI) {
      psqi = computePSQI(ans);
      finalTotal = psqi.total;
      maxScore = 21;
    } else if (scale.totalType === 'single') {
      const item = items[0];
      const value = item ? ans[item.code] : null;
      finalTotal = (typeof value === 'number') ? value : null;
      if (complete && value !== null) {
        const opt = optionOf(scaleId, item.code, value);
        severity = { label: opt ? (opt.short || opt.t) : String(value), tone: 'single' };
      }
    } else if (complete && scaleId !== 'WHOQOL' && scaleId !== 'TCM') {
      severity = severityOf(scaleId, total);
    }
    return {
      scaleId: scaleId,
      total: finalTotal,
      totalLabel: scale.totalLabel || '总分',
      answered: answered,
      totalItems: items.length,
      missing: missing,
      naCodes: naCodes,
      complete: complete,
      maxScore: scale.totalType === 'none' ? null : maxScore,
      min: scale.totalType === 'single' ? 1 : 0,
      severity: severity,
      psqi: psqi
    };
  }

  function visitStats(patient, visitNo) {
    const visit = VISITS[visitNo];
    if (!visit) return null;
    const scales = {};
    let totalItems = 0;
    let answered = 0;
    const missing = [];
    visit.scaleIds.forEach(function (sid) {
      const st = scaleStats(patient, visitNo, sid);
      scales[sid] = st;
      totalItems += st.totalItems;
      answered += st.answered;
      st.missing.forEach(function (item) {
        missing.push({ scaleId: sid, item: item, page: pageOfItem(patient, visitNo, item.code) });
      });
    });
    return {
      visitNo: visitNo,
      scales: scales,
      totalItems: totalItems,
      answered: answered,
      missing: missing,
      complete: missing.length === 0,
      percent: totalItems ? Math.round((answered / totalItems) * 100) : 0,
      date: getVisitData(patient, visitNo).date || '',
      completedAt: getVisitData(patient, visitNo).completedAt || null,
      status: visitStatus(patient, visitNo)
    };
  }

  function visitStatus(patient, visitNo) {
    const v = getVisitData(patient, visitNo);
    if (v.completedAt) return 'completed';
    const stats = visitStatsLite(patient, visitNo);
    return stats.answered > 0 ? 'in_progress' : 'not_started';
  }

  function visitStatsLite(patient, visitNo) {
    const items = visitItems(patient, visitNo);
    let answered = 0;
    items.forEach(function (ref) {
      if (answerOf(patient, visitNo, ref.scaleId, ref.item.code) !== null) answered += 1;
    });
    return { answered: answered, totalItems: items.length };
  }

  function patientProgress(patient) {
    let completedVisits = 0;
    let answered = 0;
    let totalItems = 0;
    VISIT_ORDER.forEach(function (no) {
      const v = getVisitData(patient, no);
      if (v.completedAt) completedVisits += 1;
      const stats = visitStatsLite(patient, no);
      answered += stats.answered;
      totalItems += stats.totalItems;
    });
    return {
      completedVisits: completedVisits,
      answered: answered,
      totalItems: totalItems,
      percent: totalItems ? Math.round((answered / totalItems) * 100) : 0
    };
  }

  function visitCompleted(patient, visitNo) {
    return !!getVisitData(patient, visitNo).completedAt;
  }

  function markVisitComplete(patient, visitNo) {
    const v = getVisitData(patient, visitNo);
    v.completedAt = nowISO();
    v.updatedAt = nowISO();
    patient.updatedAt = nowISO();
    return v;
  }

  function safetyWarnings(patient, visitNo) {
    const visit = VISITS[visitNo];
    if (!visit) return [];
    const out = [];
    if (visit.scaleIds.indexOf('HAMD17') !== -1) {
      const v = answerOf(patient, visitNo, 'HAMD17', 'H3');
      if (typeof v === 'number' && v >= 1) {
        out.push('访视' + visitNo + ' HAMD-17 第3项“自杀”评分为 ' + v + ' 分，请立即进行安全评估并记录处置。');
      }
    }
    if (visit.scaleIds.indexOf('MADRS') !== -1) {
      const v = answerOf(patient, visitNo, 'MADRS', 'M10');
      if (typeof v === 'number' && v >= 1) {
        out.push('访视' + visitNo + ' MADRS 第10项“自杀观念”评分为 ' + v + ' 分，请立即进行安全评估并记录处置。');
      }
    }
    return out;
  }

  function visitPatientWarnings(patient) {
    const out = [];
    VISIT_ORDER.forEach(function (no) {
      safetyWarnings(patient, no).forEach(function (w) { out.push(w); });
    });
    return out;
  }

  function visitScaleShortList(visitNo) {
    const visit = VISITS[visitNo];
    if (!visit) return [];
    return visit.scaleIds.map(function (sid) { return SCALES[sid].short; });
  }

  function scaleTotalLabel(scaleId) {
    const scale = SCALES[scaleId];
    if (!scale) return '总分';
    if (scale.totalType === 'none') return '不计算总分';
    if (scale.totalType === 'single') return '评分';
    return scale.totalLabel || '总分';
  }

  function displayName(patient) {
    return patient.name || patient.code || '未命名';
  }

  const Core = {
    nowISO: nowISO,
    todayISO: todayISO,
    nowTime: nowTime,
    uid: uid,
    getScale: getScale,
    getVisit: getVisit,
    createPatient: createPatient,
    ensurePatient: ensurePatient,
    findPatient: findPatient,
    getVisitData: getVisitData,
    itemApplicable: itemApplicable,
    applicableItems: applicableItems,
    visitItems: visitItems,
    visitItemCount: visitItemCount,
    visitPages: visitPages,
    pageOfItem: pageOfItem,
    firstIncompletePage: firstIncompletePage,
    answerOf: answerOf,
    methodOf: methodOf,
    setAnswer: setAnswer,
    optionOf: optionOf,
    answerLabel: answerLabel,
    answerDisplay: answerDisplay,
    severityOf: severityOf,
    criteriaStatus: criteriaStatus,
    criteriaForItem: criteriaForItem,
    psqiItemScore: psqiItemScore,
    scaleStats: scaleStats,
    visitStats: visitStats,
    visitStatsLite: visitStatsLite,
    visitStatus: visitStatus,
    patientProgress: patientProgress,
    visitCompleted: visitCompleted,
    markVisitComplete: markVisitComplete,
    safetyWarnings: safetyWarnings,
    visitPatientWarnings: visitPatientWarnings,
    visitScaleShortList: visitScaleShortList,
    scaleTotalLabel: scaleTotalLabel,
    displayName: displayName,
    visitScaleIds: function (visitNo) { return (VISITS[visitNo] || {}).scaleIds || []; }
  };

  global.Core = Core;
  if (typeof module !== 'undefined' && module.exports) module.exports = Core;
})(typeof window !== 'undefined' ? window : globalThis);
