/* ============================================================
 * 导出层：患者 × 访视 × 7 个评分表的逐项评分
 * 依赖 data.js、core.js（通过 global 访问）
 * ============================================================ */
(function (global) {
  'use strict';

  const SCALES = global.SCALES;
  const SCALE_ORDER = global.SCALE_ORDER;
  const VISITS = global.VISITS;
  const VISIT_ORDER = global.VISIT_ORDER;
  const Core = global.Core;

  function statusText(status) {
    if (status === 'completed') return '已完成';
    if (status === 'in_progress') return '进行中';
    return '未开始';
  }

  function visitLabel(no) { return '访视' + no; }

  function progressText(stats) {
    return stats.answered + '/' + stats.totalItems + '（' + stats.percent + '%）';
  }

  function scaleShort(scaleId) { return SCALES[scaleId].short; }

  function scheduledVisits(scaleId) {
    return VISIT_ORDER.filter(function (no) {
      return VISITS[no].scaleIds.indexOf(scaleId) !== -1;
    });
  }

  function activeVisits(patient, scaleId) {
    return scheduledVisits(scaleId).filter(function (no) {
      return Core.visitStatus(patient, no) !== 'not_started';
    });
  }

  function methodNote(patient, no, scaleId, code) {
    return Core.methodOf(patient, no, scaleId, code);
  }

  function scaleNotes(patient, no, scaleId, stats) {
    const notes = [];
    if (stats.naCodes.length) notes.push(stats.naCodes.join('、') + ' 不计入总分');
    stats.missing.forEach(function (item) {
      const method = methodNote(patient, no, scaleId, item.code);
      if (method) notes.push(item.code + ' 按 ' + method + ' 评定');
    });
    SCALES[scaleId].items.forEach(function (item) {
      const method = methodNote(patient, no, scaleId, item.code);
      if (method && notes.indexOf(item.code + ' 按 ' + method + ' 评定') === -1) {
        notes.push(item.code + ' 按 ' + method + ' 评定');
      }
    });
    if (stats.missing.length) notes.push('未评：' + stats.missing.map(function (i) { return i.code; }).join('、'));
    return notes.join('；');
  }

  function itemScoreCell(patient, no, scaleId, item) {
    if (!Core.itemApplicable(patient, item)) return '不适用';
    const value = Core.answerOf(patient, no, scaleId, item.code);
    if (value === null) return '';
    if (value === 'NA') return '不计入';
    return value;
  }

  /* ---------------- 汇总 ---------------- */
  function summarySheet(patients) {
    const header = [
      '序号', '患者编号', '姓名', '性别', '年龄', '评估者',
      '访视', '访视日期', '访视状态', '完成度',
      'HAMD-17 总分', 'HAMD-17 分级',
      'HAMA 总分', 'HAMA 分级',
      'MADRS 总分', 'MADRS 分级',
      'CGI-S 评分', 'CGI-S 分级',
      'CGI-I 评分', 'CGI-I 分级',
      'WHOQOL 已评',
      '中医证候积分（参考）', '中医证候已评',
      'PSQI 总分', 'PSQI 已评',
      '安全提示', '备注'
    ];
    const rows = [header];
    patients.forEach(function (p, index) {
      VISIT_ORDER.forEach(function (no) {
        const stats = Core.visitStats(p, no);
        const row = [
          index + 1, p.code, p.name, p.gender, p.age, p.assessor,
          visitLabel(no), stats.date, statusText(stats.status), progressText(stats)
        ];
        const add = function (scaleId) {
          if (VISITS[no].scaleIds.indexOf(scaleId) === -1) {
            if (scaleId === 'WHOQOL') row.push('');
            else if (scaleId === 'TCM' || scaleId === 'PSQI') row.push('', '');
            else row.push('', '');
            return;
          }
          const st = stats.scales[scaleId];
          if (scaleId === 'WHOQOL') {
            row.push(st.answered + '/' + st.totalItems);
          } else if (scaleId === 'TCM') {
            row.push(st.complete ? st.total : '', st.answered + '/' + st.totalItems);
          } else if (scaleId === 'PSQI') {
            row.push(st.total !== null ? st.total : '', st.answered + '/' + st.totalItems);
          } else {
            const value = st.complete ? st.total : '';
            const sev = st.complete && st.severity ? st.severity.label : '';
            row.push(value, sev);
          }
        };
        ['HAMD17', 'HAMA', 'MADRS', 'CGIS', 'CGII', 'WHOQOL', 'TCM', 'PSQI'].forEach(add);
        const warnings = Core.safetyWarnings(p, no);
        row.push(warnings.length ? warnings.join('；') : '无', p.notes || '');
        rows.push(row);
      });
    });
    return {
      name: '汇总',
      rows: rows,
      widths: [6, 12, 10, 6, 6, 12, 8, 12, 10, 12, 10, 16, 8, 14, 8, 12, 8, 10, 8, 10, 14, 18, 16, 10, 10, 46, 24],
      filter: true
    };
  }

  /* ---------------- 单表明细 ---------------- */
  function scaleSheet(patients, scaleId) {
    const scale = SCALES[scaleId];
    const items = scale.items;
    const itemHeader1 = items.map(function (item) { return item.code; });
    const itemHeader2 = items.map(function (item) { return item.name; });
    const hasSum = scale.totalType === 'sum';
    const hasSingle = scale.totalType === 'single';
    const base = ['患者编号', '姓名', '性别', '年龄', '访视', '访视日期', '访视状态', '已评'];
    const tail = hasSum ? ['总分', '分级/说明', '备注'] : (hasSingle ? ['分级/说明', '备注'] : ['备注']);
    const header1 = base.concat(itemHeader1).concat(tail);
    const header2 = ['', '', '', '', '', '', '', ''].concat(itemHeader2).concat(tail.map(function () { return ''; }));
    const rows = [header1, header2];

    patients.forEach(function (p) {
      activeVisits(p, scaleId).forEach(function (no) {
        const stats = Core.scaleStats(p, no, scaleId);
        const row = [
          p.code, p.name, p.gender, p.age,
          visitLabel(no), Core.getVisitData(p, no).date || '',
          statusText(Core.visitStatus(p, no)),
          stats.answered + '/' + stats.totalItems
        ];
        items.forEach(function (item) {
          row.push(itemScoreCell(p, no, scaleId, item));
        });
        if (hasSum) row.push(stats.complete ? stats.total : '', stats.complete && stats.severity ? stats.severity.label : '');
        else if (hasSingle) row.push(stats.severity ? stats.severity.label : '');
        row.push(scaleNotes(p, no, scaleId, stats));
        rows.push(row);
      });
    });
    return {
      name: scaleShort(scaleId) + ' 明细',
      rows: rows,
      headerRows: 2,
      filter: true
    };
  }

  /* ---------------- 逐项长表 ---------------- */
  function longSheet(patients) {
    const header = ['患者编号', '姓名', '性别', '年龄', '访视', '访视日期', '访视状态', '量表', '量表全称', '条目编码', '条目名称', '评分', '评分说明', '观察/备注'];
    const rows = [header];
    patients.forEach(function (p) {
      VISIT_ORDER.forEach(function (no) {
        if (Core.visitStatus(p, no) === 'not_started') return;
        VISITS[no].scaleIds.forEach(function (scaleId) {
          const scale = SCALES[scaleId];
          const stats = Core.scaleStats(p, no, scaleId);
          scale.items.forEach(function (item) {
            if (!Core.itemApplicable(p, item)) return;
            const value = Core.answerOf(p, no, scaleId, item.code);
            const method = methodNote(p, no, scaleId, item.code);
            let score = '';
            let label = '';
            if (value === 'NA') {
              score = '不计入';
              label = Core.answerLabel(scaleId, item.code, 'NA');
            } else if (value !== null) {
              if (scaleId === 'PSQI' && item.kind === 'number') {
                const sc = stats.psqi && stats.psqi.itemScores ? stats.psqi.itemScores[item.code] : null;
                score = sc === null || sc === undefined ? '' : sc;
                label = '原值 ' + value + (item.unit ? ' ' + item.unit : '');
              } else if (scaleId === 'PSQI' && item.kind === 'time') {
                score = value;
                label = item.code === 'PS1' ? '上床时间' : '起床时间';
              } else {
                score = value;
                label = Core.answerDisplay(scaleId, item.code, value, method);
                if (method) label = '按 ' + method + ' 评定：' + label;
              }
            }
            rows.push([
              p.code, p.name, p.gender, p.age, visitLabel(no),
              Core.getVisitData(p, no).date || '',
              statusText(Core.visitStatus(p, no)),
              scale.short, scale.fullName, item.code, item.name,
              score, label, item.observed ? '观察' : ''
            ]);
          });
        });
      });
    });
    return {
      name: '逐项明细-长表',
      rows: rows,
      widths: [12, 10, 6, 6, 8, 12, 10, 14, 30, 8, 26, 8, 46, 8],
      filter: true
    };
  }

  /* ---------------- PSQI 明细 ---------------- */
  function psqiSheet(patients) {
    const items = SCALES.PSQI.items;
    const base = ['患者编号', '姓名', '性别', '年龄', '访视', '访视日期', '访视状态', '已评'];
    const header = base.concat([
      'PS1 上床时间', 'PS2 入睡分钟', 'PS2 评分', 'PS3 起床时间', 'PS4 睡眠小时', 'PS4 评分',
      'PS5A 入睡困难', 'PS5B 夜间易醒或早醒', 'PS5C 夜间去厕所', 'PS5D 呼吸不畅', 'PS5E 咳嗽或鼾声高',
      'PS5F 感觉冷', 'PS5G 感觉热', 'PS5H 做噩梦', 'PS5I 疼痛不适', 'PS5J 其它',
      'PS6 睡眠质量', 'PS7 催眠药物', 'PS8 困倦', 'PS9 精力不足',
      'C1 睡眠质量', 'C2 入睡时间', 'C3 睡眠时间', 'C4 睡眠效率', 'C5 睡眠障碍', 'C6 催眠药物', 'C7 日间功能',
      'PSQI 总分', '备注'
    ]);
    const rows = [header];
    patients.forEach(function (p) {
      activeVisits(p, 'PSQI').forEach(function (no) {
        const st = Core.scaleStats(p, no, 'PSQI');
        const ps = st.psqi || { itemScores: {}, components: {} };
        const item = function (code) {
          const value = Core.answerOf(p, no, 'PSQI', code);
          return value === null ? '' : value;
        };
        const component = function (key) {
          const v = ps.components ? ps.components[key] : null;
          return v === null || v === undefined ? '' : v;
        };
        const notes = [];
        if (st.missing.length) notes.push('未评：' + st.missing.map(function (i) { return i.code; }).join('、'));
        const row = [
          p.code, p.name, p.gender, p.age, visitLabel(no),
          Core.getVisitData(p, no).date || '',
          statusText(Core.visitStatus(p, no)),
          st.answered + '/' + st.totalItems,
          item('PS1'), item('PS2'), ps.itemScores.PS2 === null || ps.itemScores.PS2 === undefined ? '' : ps.itemScores.PS2,
          item('PS3'), item('PS4'), ps.itemScores.PS4 === null || ps.itemScores.PS4 === undefined ? '' : ps.itemScores.PS4,
          item('PS5A'), item('PS5B'), item('PS5C'), item('PS5D'), item('PS5E'),
          item('PS5F'), item('PS5G'), item('PS5H'), item('PS5I'), item('PS5J'),
          item('PS6'), item('PS7'), item('PS8'), item('PS9'),
          component('c1'), component('c2'), component('c3'), component('c4'), component('c5'), component('c6'), component('c7'),
          st.total === null ? '' : st.total,
          notes.join('；')
        ];
        rows.push(row);
      });
    });
    return { name: 'PSQI 明细', rows: rows, widths: [12, 10, 6, 6, 8, 12, 10, 10].concat(new Array(29).fill(11)), filter: true };
  }

  /* ---------------- 筛选标准核对 ---------------- */
  function criteriaSheet(patients) {
    const header = ['患者编号', '姓名', '性别', '年龄', '访视1日期', '纳入标准（3）', '纳入标准（3）说明', '纳入标准（4）', '纳入标准（4）说明', '排除标准（2）', '排除标准（2）说明', '总体提示'];
    const rows = [header];
    patients.forEach(function (p) {
      const cs = Core.criteriaStatus(p);
      const inc = function (c) {
        if (c.status === 'met') return '符合';
        if (c.status === 'not_met') return '不符合';
        return '待评';
      };
      const exc = cs.items[2];
      let overall = '待核对';
      if (cs.exclusion === 'met') overall = '符合排除标准（2），建议排除';
      else if (cs.inclusion === 'not_met') overall = '存在不符合的纳入标准';
      else if (cs.allMet) overall = '已录入标准均符合';
      rows.push([
        p.code, p.name, p.gender, p.age, Core.getVisitData(p, 1).date || '',
        inc(cs.items[0]), cs.items[0].reason,
        inc(cs.items[1]), cs.items[1].reason,
        exc.status === 'met' ? '符合排除' : (exc.status === 'not_met' ? '未达排除' : '待评'), exc.reason,
        overall
      ]);
    });
    return { name: '筛选标准核对', rows: rows, widths: [12, 10, 6, 6, 12, 14, 40, 14, 40, 14, 40, 30], filter: true };
  }

  function buildSheets(patients) {
    if (!patients || !patients.length) return [];
    return [
      summarySheet(patients),
      scaleSheet(patients, 'HAMD17'),
      scaleSheet(patients, 'HAMA'),
      scaleSheet(patients, 'MADRS'),
      scaleSheet(patients, 'CGIS'),
      scaleSheet(patients, 'CGII'),
      scaleSheet(patients, 'WHOQOL'),
      scaleSheet(patients, 'TCM'),
      psqiSheet(patients),
      criteriaSheet(patients),
      longSheet(patients)
    ];
  }

  function csvEscape(value) {
    const s = value === null || value === undefined ? '' : String(value);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function buildLongCsv(patients) {
    const sheet = longSheet(patients);
    return '\uFEFF' + sheet.rows.map(function (row) {
      return row.map(csvEscape).join(',');
    }).join('\r\n');
  }

  function fileName(patients, ext) {
    const today = Core.todayISO();
    if (patients.length === 1) {
      const safe = (patients[0].name || patients[0].code || '患者').replace(/[\\/:*?"<>|]/g, '_');
      return '颐脑解郁RCT量表评估_' + safe + '_' + today + '.' + ext;
    }
    return '颐脑解郁RCT量表评估_全部患者_' + today + '.' + ext;
  }

  global.Exporter = {
    buildSheets: buildSheets,
    buildLongCsv: buildLongCsv,
    fileName: fileName,
    statusText: statusText,
    scheduledVisits: scheduledVisits
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.Exporter;
})(typeof window !== 'undefined' ? window : globalThis);
