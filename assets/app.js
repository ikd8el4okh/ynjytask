/* ============================================================
 * 医生端应用：患者 / 5 次访视 / 7 个评分表 / 导出
 * ============================================================ */
(function () {
  'use strict';

  const KEY = 'yinao-rct-workbench-v1';
  const SCALES = window.SCALES;
  const SCALE_ORDER = window.SCALE_ORDER;
  const ALL_SCALE_ORDER = window.ALL_SCALE_ORDER;
  const ITEM_INDEX = window.ITEM_INDEX;
  const VISITS = window.VISITS;
  const VISIT_ORDER = window.VISIT_ORDER;
  const Core = window.Core;
  const Exporter = window.Exporter;
  const XLSXWriter = window.XLSXWriter;
  const APP_INFO = window.APP_INFO;

  const AppState = {
    data: { version: 1, patients: [], settings: { assessor: '' } },
    search: '',
    storageAvailable: true,
    pendingImport: null,
    toastTimer: null
  };

  const VISIT_STATUS = {
    completed: { label: '已完成', cls: 'status-done' },
    in_progress: { label: '进行中', cls: 'status-progress' },
    not_started: { label: '未开始', cls: 'status-idle' }
  };

  const I = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h6"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>',
    chevronDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'
  };

  /* ---------------- 基础工具 ---------------- */
  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function $(sel) { return document.querySelector(sel); }
  function findPatient(id) { return Core.findPatient(AppState.data.patients, id); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDateTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtDate(value) { return value || ''; }

  function parseRoute() {
    const raw = (location.hash || '#/').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean);
    if (parts[0] === 'patient' && parts[1]) return { view: 'patient', id: parts[1] };
    if (parts[0] === 'assess' && parts[1] && parts[2]) {
      const v = parseInt(parts[2], 10);
      return { view: 'assess', id: parts[1], visit: isNaN(v) ? 1 : v, page: parts[3] || '1' };
    }
    if (parts[0] === 'report' && parts[1]) return { view: 'report', id: parts[1] };
    return { view: 'dashboard' };
  }

  function navigate(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function toast(message, tone) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.className = 'toast show' + (tone ? ' toast-' + tone : '');
    clearTimeout(AppState.toastTimer);
    AppState.toastTimer = setTimeout(function () { el.className = 'toast'; }, 2600);
  }

  /* ---------------- 存储 ---------------- */
  function probeStorage() {
    try {
      localStorage.setItem(KEY + '.probe', '1');
      localStorage.removeItem(KEY + '.probe');
      return true;
    } catch (e) { return false; }
  }
  function load() {
    AppState.storageAvailable = probeStorage();
    if (!AppState.storageAvailable) return;
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.patients)) AppState.data = parsed;
    } catch (e) { console.warn('读取本地数据失败', e); }
    if (!AppState.data.patients) AppState.data.patients = [];
    if (!AppState.data.settings) AppState.data.settings = { assessor: '' };
    AppState.data.patients.forEach(Core.ensurePatient);
  }
  function save() {
    AppState.data.updatedAt = Core.nowISO();
    if (!AppState.storageAvailable) return false;
    try {
      localStorage.setItem(KEY, JSON.stringify(AppState.data));
      return true;
    } catch (e) {
      AppState.storageAvailable = false;
      updateSaveState();
      return false;
    }
  }
  function updateSaveState() {
    const el = $('#save-state');
    if (!el) return;
    el.textContent = AppState.storageAvailable ? '已自动保存 ' + Core.nowTime() : '本地存储不可用';
    el.classList.toggle('save-error', !AppState.storageAvailable);
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }
  function exportPatients(patients, format) {
    if (!patients || !patients.length) { toast('没有可导出的患者数据', 'warn'); return; }
    if (format === 'csv') {
      const csv = Exporter.buildLongCsv(patients);
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), Exporter.fileName(patients, 'csv'));
      toast('CSV 长表已导出', 'success');
      return;
    }
    const sheets = Exporter.buildSheets(patients);
    const bytes = XLSXWriter.build(sheets);
    downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), Exporter.fileName(patients, 'xlsx'));
    toast('Excel 已导出（7 个评分表 + 汇总 + 长表）', 'success');
  }

  /* ---------------- 渲染入口 ---------------- */
  function render() {
    const route = parseRoute();
    if (route.view === 'patient') {
      const p = findPatient(route.id);
      if (!p) { navigate('#/'); return; }
      renderPatient(p);
    } else if (route.view === 'assess') {
      const p = findPatient(route.id);
      if (!p) { navigate('#/'); return; }
      renderAssess(p, route.visit, route.page);
    } else if (route.view === 'report') {
      const p = findPatient(route.id);
      if (!p) { navigate('#/'); return; }
      renderReport(p);
    } else {
      renderDashboard();
    }
    window.scrollTo(0, 0);
  }

  /* ---------------- 主页 ---------------- */
  function renderDashboard() {
    const patients = AppState.data.patients;
    let completedVisits = 0;
    let inProgressVisits = 0;
    patients.forEach(function (p) {
      VISIT_ORDER.forEach(function (no) {
        const status = Core.visitStatus(p, no);
        if (status === 'completed') completedVisits += 1;
        else if (status === 'in_progress') inProgressVisits += 1;
      });
    });

    $('#app').innerHTML =
      '<header class="topbar">' +
        '<div class="brand"><span class="brand-mark">颐</span><div class="brand-text"><h1>' + esc(APP_INFO.title) + '</h1><p>' + esc(APP_INFO.subtitle) + '</p></div></div>' +
        '<div class="topbar-actions">' +
          '<div class="menu-wrap"><button class="btn btn-ghost" data-action="toggle-menu">数据管理 ' + I.chevronDown + '</button>' +
            '<div class="menu" id="data-menu" hidden>' +
              '<button data-action="export-csv">' + I.download + '导出 CSV（长表）</button>' +
              '<button data-action="backup-json">' + I.doc + '备份数据（JSON）</button>' +
              '<button data-action="import-json">' + I.doc + '导入备份（JSON）</button>' +
              '<div class="menu-sep"></div>' +
              '<button data-action="load-demo">载入演示数据</button>' +
              '<button class="danger" data-action="clear-all">' + I.trash + '清空全部数据</button>' +
            '</div>' +
          '</div>' +
          '<button class="btn btn-primary" data-action="new-patient">' + I.plus + '新建患者</button>' +
        '</div>' +
      '</header>' +
      '<main class="page">' +
        '<section class="overview-stats">' +
          '<div class="stat"><b>' + patients.length + '</b><span>患者记录</span></div>' +
          '<div class="stat"><b>' + completedVisits + '</b><span>已完成访视</span></div>' +
          '<div class="stat"><b>' + inProgressVisits + '</b><span>进行中访视</span></div>' +
          '<div class="stat"><b>8</b><span>评测量表</span></div>' +
        '</section>' +
        (AppState.storageAvailable ? '' :
          '<div class="alert alert-warn storage-warning">' + I.alert + '<div><b>当前浏览器无法使用本地存储</b><span>刷新或关闭页面后数据会丢失，请及时导出 Excel 备份。</span></div></div>') +
        '<section class="records">' +
          '<div class="section-head records-head"><div><h2>患者记录</h2><p id="records-stats">' + recordsStatsText() + '</p></div>' +
            '<div class="search-box">' + I.search + '<input id="patient-search" type="search" placeholder="搜索姓名 / 编号 / 评估者" value="' + esc(AppState.search) + '" autocomplete="off"></div>' +
          '</div>' +
          '<div id="records-area">' + recordsAreaHtml() + '</div>' +
        '</section>' +
        '<p class="data-note">评分自动保存在本机浏览器，请定期导出 Excel 备份。</p>' +
      '</main>' +
      '<footer class="app-footer"><p>' + esc(APP_INFO.disclaimer) + '</p><p class="footer-meta">' + esc(APP_INFO.title) + ' v' + esc(APP_INFO.version) + '</p></footer>';
  }

  function recordsStatsText() {
    const patients = AppState.data.patients;
    let completed = 0;
    let inProgress = 0;
    patients.forEach(function (p) {
      VISIT_ORDER.forEach(function (no) {
        const s = Core.visitStatus(p, no);
        if (s === 'completed') completed += 1;
        else if (s === 'in_progress') inProgress += 1;
      });
    });
    return '共 ' + patients.length + ' 位患者 · 已完成 ' + completed + ' 次访视 · 进行中 ' + inProgress + ' 次';
  }

  function filteredPatients() {
    const q = AppState.search.trim().toLowerCase();
    const list = AppState.data.patients.slice().sort(function (a, b) {
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
    if (!q) return list;
    return list.filter(function (p) {
      return [p.name, p.code, p.assessor, p.gender].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function visitDotsHtml(p) {
    return '<div class="visit-dots">' + VISIT_ORDER.map(function (no) {
      const status = Core.visitStatus(p, no);
      return '<span class="visit-dot ' + status + '" title="访视' + no + '：' + VISIT_STATUS[status].label + '">' + no + '</span>';
    }).join('') + '</div>';
  }

  function recordsAreaHtml() {
    const list = filteredPatients();
    if (!AppState.data.patients.length) {
      return '<div class="empty-state"><div class="empty-icon">' + I.doc + '</div><h3>还没有患者记录</h3><p>点击“新建患者”，从访视1开始录入。</p>' +
        '<button class="btn btn-primary" data-action="new-patient" style="margin-top:16px">' + I.plus + '新建患者</button></div>';
    }
    if (!list.length) return '<div class="empty-state small"><h3>没有匹配的患者</h3><p>试试其他姓名、编号或评估者关键词。</p></div>';
    const rows = list.map(function (p) {
      const progress = Core.patientProgress(p);
      const avatar = (p.name || '患').slice(0, 1);
      const overallCls = progress.completedVisits >= 5 ? 'status-done' : (progress.answered > 0 ? 'status-progress' : 'status-idle');
      return '<tr>' +
        '<td><div class="patient-cell"><span class="avatar">' + esc(avatar) + '</span><div><b>' + esc(p.name || '未命名') + '</b><span>' + esc(p.code || '—') + ' · ' + esc(p.gender || '—') + (p.age ? ' · ' + esc(p.age) + ' 岁' : '') + '</span></div></div></td>' +
        '<td>' + visitDotsHtml(p) + '</td>' +
        '<td><div class="mini-progress"><span style="width:' + progress.percent + '%"></span></div><span class="mini-progress-text">' + progress.answered + '/' + progress.totalItems + '</span></td>' +
        '<td class="date-cell">' + esc(fmtDateTime(p.updatedAt)) + '</td>' +
        '<td><span class="status-badge ' + overallCls + '">已完成 ' + progress.completedVisits + '/5 访视</span></td>' +
        '<td><div class="row-actions">' +
          '<button class="icon-btn" title="进入患者" aria-label="进入患者" data-action="open-patient" data-id="' + p.id + '">' + I.right + '</button>' +
          '<button class="icon-btn" title="查看报告" aria-label="查看报告" data-action="report" data-id="' + p.id + '">' + I.doc + '</button>' +
          '<button class="icon-btn" title="导出该患者 Excel" aria-label="导出该患者 Excel" data-action="export-one" data-id="' + p.id + '">' + I.download + '</button>' +
          '<button class="icon-btn danger" title="删除患者" aria-label="删除患者" data-action="delete-patient" data-id="' + p.id + '">' + I.trash + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
    return '<div class="table-scroll"><table class="records-table"><thead><tr><th>患者</th><th>访视进度</th><th>总完成度</th><th>最近更新</th><th>状态</th><th class="actions-col">操作</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function updateRecordsTable() {
    const area = $('#records-area');
    if (area) area.innerHTML = recordsAreaHtml();
    const stats = $('#records-stats');
    if (stats) stats.textContent = recordsStatsText();
  }

  /* ---------------- 患者页 / 访视选择 ---------------- */
  function renderPatient(patient) {
    const progress = Core.patientProgress(patient);
    const avatar = (patient.name || '患').slice(0, 1);
    $('#app').innerHTML =
      '<header class="topbar compact">' +
        '<button class="btn btn-ghost back-btn" data-action="go-dashboard">' + I.back + '返回列表</button>' +
        '<div class="assess-info"><strong>' + esc(Core.displayName(patient)) + '</strong>' +
          (patient.code ? '<span class="pid">' + esc(patient.code) + '</span>' : '') +
          '<span class="assess-pkg">' + esc(patient.gender || '—') + (patient.age ? ' · ' + esc(patient.age) + ' 岁' : '') + (patient.assessor ? ' · 评估者 ' + esc(patient.assessor) : '') + '</span>' +
        '</div>' +
        '<div class="assess-tools">' +
          '<button class="btn btn-ghost" data-action="report">报告</button>' +
          '<button class="btn btn-primary" data-action="export-one">' + I.download + '导出 Excel</button>' +
        '</div>' +
      '</header>' +
      '<main class="page">' +
        '<section class="patient-hero">' +
          '<span class="patient-avatar">' + esc(avatar) + '</span>' +
          '<div class="patient-hero-main"><div class="section-head" style="margin:0"><div><h2>' + esc(Core.displayName(patient)) + '</h2>' +
            '<p>' + esc(patient.code || '—') + ' · ' + esc(patient.gender || '—') + (patient.age ? ' · ' + esc(patient.age) + ' 岁' : '') + '</p></div></div>' +
            '<div class="patient-progress"><span>已完成 <b>' + progress.completedVisits + '</b>/5 次访视</span><span>已评 <b>' + progress.answered + '</b>/' + progress.totalItems + ' 项</span></div>' +
          '</div>' +
        '</section>' +
        '<div class="section-head"><div><h2>访视记录</h2><p>按研究流程选择对应访视；每次访视独立保存。</p></div></div>' +
        '<div class="visit-grid">' + VISIT_ORDER.map(function (no) { return visitCardHtml(patient, no); }).join('') + '</div>' +
        '<p class="data-note">访视日期可修改；评分自动保存在本机浏览器。</p>' +
      '</main>' +
      '<footer class="app-footer"><p>' + esc(APP_INFO.disclaimer) + '</p></footer>';
  }

  function visitCardHtml(patient, no) {
    const visit = VISITS[no];
    const stats = Core.visitStats(patient, no);
    const status = stats.status;
    const statusMeta = VISIT_STATUS[status];
    const btnLabel = status === 'completed' ? '查看核对' : (status === 'in_progress' ? '继续评估' : '开始评估');
    const scales = visit.scaleIds.map(function (sid) {
      const s = SCALES[sid];
      return '<span class="chip scale-chip" style="--accent:' + s.accent + '">' + s.short + '</span>';
    }).join('');
    return '<article class="visit-card ' + status + '">' +
      '<div class="visit-top"><span class="visit-no">' + visit.label + '</span><span class="visit-phase">' + visit.phase + '</span></div>' +
      '<div class="visit-date-row"><label>访视日期</label><input type="date" class="visit-date-input" data-visit="' + no + '" value="' + esc(patient.visits[no].date || '') + '"></div>' +
      '<div class="visit-scales">' + scales + '</div>' +
      '<div class="visit-progress"><div class="progress-track slim"><span style="width:' + stats.percent + '%"></span></div><span>' + stats.answered + '/' + stats.totalItems + ' 项</span></div>' +
      '<div class="visit-bottom"><span class="status-badge ' + statusMeta.cls + '">' + statusMeta.label + '</span>' +
        '<button class="btn ' + (status === 'completed' ? 'btn-ghost' : 'btn-secondary') + '" data-action="open-visit" data-visit="' + no + '">' + btnLabel + '</button></div>' +
    '</article>';
  }

  function openVisit(patient, no) {
    const v = Core.getVisitData(patient, no);
    if (!v.date) { v.date = Core.todayISO(); v.updatedAt = Core.nowISO(); save(); }
    if (v.completedAt) {
      navigate('#/assess/' + patient.id + '/' + no + '/summary');
    } else {
      navigate('#/assess/' + patient.id + '/' + no + '/' + Core.firstIncompletePage(patient, no));
    }
  }

  /* ---------------- 评估页 ---------------- */
  function renderAssess(patient, visitNo, pageParam) {
    const visit = VISITS[visitNo];
    if (!visit) { navigate('#/patient/' + patient.id); return; }
    if (pageParam === 'summary') { renderVisitSummary(patient, visitNo); return; }
    const pages = Core.visitPages(patient, visitNo);
    if (!pages.length) { navigate('#/patient/' + patient.id); return; }
    let pageNo = parseInt(pageParam, 10);
    if (isNaN(pageNo) || pageNo < 1) pageNo = 1;
    if (pageNo > pages.length) { navigate('#/assess/' + patient.id + '/' + visitNo + '/summary'); return; }
    const page = pages[pageNo - 1];
    const stats = Core.visitStats(patient, visitNo);
    const v = Core.getVisitData(patient, visitNo);
    if (!v.date) { v.date = Core.todayISO(); save(); }
    if (v.currentPage !== pageNo) { v.currentPage = pageNo; save(); }

    $('#app').innerHTML =
      '<header class="topbar compact">' +
        '<button class="btn btn-ghost back-btn" data-action="go-patient">' + I.back + '访视列表</button>' +
        '<div class="assess-info"><span class="pkg-tag">' + visit.label + '</span><strong>' + esc(Core.displayName(patient)) + '</strong>' +
          (patient.code ? '<span class="pid">' + esc(patient.code) + '</span>' : '') +
          '<span class="assess-pkg">' + visit.phase + '</span></div>' +
        '<div class="assess-tools"><span class="save-state" id="save-state">' + (AppState.storageAvailable ? '已自动保存 ' + Core.nowTime() : '本地存储不可用') + '</span>' +
          '<button class="btn btn-ghost" data-action="visit-summary">核对</button></div>' +
      '</header>' +
      '<div class="assess-progress">' +
        '<div class="stepper" aria-label="评估页">' + stepperHtml(patient, visitNo, pages, pageNo) + '</div>' +
        '<div class="progress-row"><div class="progress-track"><span id="progress-fill" style="width:' + stats.percent + '%"></span></div>' +
          '<span class="progress-label" id="progress-text">已完成 <b>' + stats.answered + '</b>/' + stats.totalItems + ' 项 · 第 ' + pageNo + '/' + pages.length + ' 页</span></div>' +
      '</div>' +
      '<main class="assess-main">' +
        '<section class="script-panel">' +
          '<div class="panel-top"><span class="eyebrow">评估者自然话术</span><span class="round-chip">第 ' + pageNo + ' / ' + pages.length + ' 页</span></div>' +
          '<div class="page-topic">' + esc(page.title) + '</div>' +
          '<blockquote class="script">' +
            (page.lead ? '<p class="script-lead">' + esc(page.lead) + '</p>' : '') +
            page.lines.map(function (line) { return '<p class="script-line">' + esc(line) + '</p>'; }).join('') +
          '</blockquote>' +
          '<div class="coverage"><span class="coverage-label">覆盖条目</span><div class="chips">' + page.items.map(function (ref) {
            const s = SCALES[ref.scaleId];
            return '<span class="chip scale-chip" style="--accent:' + s.accent + '">' + ref.item.code + ' ' + esc(ref.item.name) + '</span>';
          }).join('') + '</div></div>' +
          (page.hints || []).map(function (hint) { return '<div class="hint">' + I.alert + '<span>' + esc(hint) + '</span></div>'; }).join('') +
        '</section>' +
        '<section class="items-panel">' +
          '<div class="items-head"><div><h2>对应条目与评分</h2><p>本页 ' + page.items.length + ' 项</p></div>' +
            (page.observed ? '<span class="obs-badge">观察评分页</span>' : '') + (page.clinical ? '<span class="obs-badge">评估者判断</span>' : '') + '</div>' +
          page.items.map(function (ref) { return itemCardHtml(patient, visitNo, ref.scaleId, ref.item); }).join('') +
        '</section>' +
      '</main>' +
      '<footer class="assess-footer">' +
        '<button class="btn btn-ghost" data-action="prev-page"' + (pageNo === 1 ? ' disabled' : '') + '>' + I.left + '上一页</button>' +
        '<div class="footer-center"><span>第 ' + pageNo + ' / ' + pages.length + ' 页</span><small>' + visit.label + ' · ' + visit.phase + '</small></div>' +
        '<button class="btn ' + (pageNo === pages.length ? 'btn-primary' : 'btn-secondary') + '" data-action="next-page">' +
          (pageNo === pages.length ? '核对与完成' : '下一页') + (pageNo === pages.length ? '' : I.right) + '</button>' +
      '</footer>';
  }

  function stepperHtml(patient, visitNo, pages, current) {
    return pages.map(function (page) {
      const done = page.items.every(function (ref) {
        return Core.answerOf(patient, visitNo, ref.scaleId, ref.item.code) !== null;
      });
      const cls = page.no === current ? 'current' : (done ? 'done' : '');
      return '<button class="step ' + cls + '" data-action="goto-page" data-page="' + page.no + '" title="第' + page.no + '页：' + esc(page.title) + '">' +
        (done && page.no !== current ? I.check : '<span>' + page.no + '</span>') + '</button>';
    }).join('');
  }

  function itemMaxLabel(item) {
    if (item.kind === 'time') return '时间';
    if (item.kind === 'number') {
      const min = item.min || 0;
      return min + '—' + item.max + (item.unit ? ' ' + item.unit : ' 分');
    }
    const values = (item.options || []).map(function (o) { return o.v; }).filter(function (v) { return typeof v === 'number'; });
    const first = values.length ? values[0] : 0;
    const min = item.min !== undefined ? item.min : first;
    const max = item.max !== undefined ? item.max : (values.length ? Math.max.apply(null, values) : 0);
    return min + '—' + max + ' 分';
  }

  function criterionNoteHtml(c) {
    const tone = c.kind === 'exclusion'
      ? (c.status === 'met' ? 'danger' : (c.status === 'pending' ? 'pending' : 'ok'))
      : (c.status === 'met' ? 'ok' : (c.status === 'not_met' ? 'danger' : 'pending'));
    let state = '待评';
    if (c.status === 'met') state = c.kind === 'exclusion' ? '符合排除' : '符合';
    else if (c.status === 'not_met') state = c.kind === 'exclusion' ? '未达排除' : '不符合';
    return '<div class="criterion-note tone-' + tone + '">' +
      '<div class="criterion-head"><span class="criterion-tag">' + esc(c.label) + '</span><span class="criterion-state">' + state + '</span></div>' +
      '<p class="criterion-text">' + esc(c.text) + '</p>' +
      '<p class="criterion-reason">当前：' + esc(c.reason) + '</p>' +
    '</div>';
  }

  function criterionStateText(c) {
    if (c.status === 'met') return c.kind === 'exclusion' ? '符合排除' : '符合';
    if (c.status === 'not_met') return c.kind === 'exclusion' ? '未达排除' : '不符合';
    return '待评';
  }

  function criteriaPanelHtml(patient) {
    const cs = Core.criteriaStatus(patient);
    let overallCls = 'pending';
    let overallText = '基线评分未完成，筛选标准待核对';
    if (cs.exclusion === 'met') {
      overallCls = 'danger';
      overallText = '符合排除标准（2），建议按方案排除并进行安全评估';
    } else if (cs.inclusion === 'not_met') {
      overallCls = 'warn';
      overallText = '存在不符合的纳入标准，请核对是否纳入';
    } else if (cs.allMet) {
      overallCls = 'ok';
      overallText = '已录入的纳入/排除标准均符合';
    }
    const items = cs.items.map(function (c) {
      const tone = c.kind === 'exclusion'
        ? (c.status === 'met' ? 'danger' : (c.status === 'pending' ? 'pending' : 'ok'))
        : (c.status === 'met' ? 'ok' : (c.status === 'not_met' ? 'danger' : 'pending'));
      return '<div class="criterion-item tone-' + tone + '">' +
        '<div class="criterion-head"><span class="criterion-tag">' + esc(c.label) + '</span><span class="criterion-state">' + criterionStateText(c) + '</span></div>' +
        '<p class="criterion-text">' + esc(c.text) + '</p>' +
        '<p class="criterion-reason">' + esc(c.reason) + '</p>' +
      '</div>';
    }).join('');
    return '<section class="criteria-panel tone-' + overallCls + '">' +
      '<div class="criteria-panel-head"><div><h3>筛选 / 基线标准核对</h3><p>基于访视1评分自动判断；未列出的其他入排标准请按研究方案核对。</p></div>' +
        '<span class="criterion-overall">' + esc(overallText) + '</span></div>' +
      '<div class="criteria-grid">' + items + '</div>' +
    '</section>';
  }

  function itemCardHtml(patient, visitNo, scaleId, item) {
    const scale = SCALES[scaleId];
    const value = Core.answerOf(patient, visitNo, scaleId, item.code);
    const method = Core.methodOf(patient, visitNo, scaleId, item.code);
    let options = '';
    if (item.kind === 'weight') {
      options = '<div class="options-wrap weight">' + Object.keys(item.methods).map(function (m) {
        const group = item.methods[m];
        const selectedMethod = method || 'A';
        return '<div class="weight-group"><div class="weight-label">' + esc(group.label) + '</div><div class="options">' +
          group.options.map(function (opt) {
            const selected = value === opt.v && selectedMethod === m;
            return optionBtn(visitNo, scaleId, item.code, opt, selected, m);
          }).join('') + '</div></div>';
      }).join('') + '</div>';
    } else if (item.kind === 'time') {
      options = '<div class="number-score"><input type="time" class="time-input" data-visit="' + visitNo + '" data-scale="' + scaleId + '" data-code="' + item.code + '" value="' + (value === null ? '' : esc(value)) + '">' +
        '<span>' + (item.code === 'PS1' ? '上床时间' : '起床时间') + '</span></div>';
    } else if (item.kind === 'number') {
      const step = item.step || 1;
      options = '<div class="number-score"><input type="number" class="number-input" data-visit="' + visitNo + '" data-scale="' + scaleId + '" data-code="' + item.code + '" min="' + (item.min || 0) + '" max="' + item.max + '" step="' + step + '" value="' + (value === null ? '' : value) + '" placeholder="' + (item.min || 0) + '—' + item.max + '">' +
        '<span>' + esc(item.unit || '分') + '</span></div>';
    } else {
      const compact = scaleId === 'HAMA' ? ' opts-compact' : '';
      options = '<div class="options' + compact + '" role="radiogroup" aria-label="' + esc(item.code + ' ' + item.name) + '">' +
        item.options.map(function (opt) { return optionBtn(visitNo, scaleId, item.code, opt, value === opt.v, ''); }).join('') + '</div>';
    }

    let current = '<span class="muted">尚未评分</span>';
    if (value === 'NA') {
      current = '<b>不计入总分</b><span class="muted"> · 不能肯定 / 不适用</span>';
    } else if (value !== null) {
      if (item.kind === 'time' || item.kind === 'number') {
        current = '当前 <b>' + esc(Core.answerDisplay(scaleId, item.code, value, method)) + '</b>';
      } else {
        let label = Core.answerLabel(scaleId, item.code, value, method);
        const opt = Core.optionOf(scaleId, item.code, value, method);
        if (opt && opt.short) label = opt.short;
        current = '当前 <b>' + value + ' 分</b>' + (label ? '<span class="muted"> · ' + esc(label) + '</span>' : '') +
          (method ? '<span class="method-tag">按 ' + esc(method) + ' 评定</span>' : '');
      }
    }

    const criteria = visitNo === 1 ? Core.criteriaForItem(patient, item.code) : [];
    return '<article class="item-card" data-code="' + item.code + '">' +
      '<div class="item-head">' +
        '<span class="code-chip" style="--accent:' + scale.accent + '">' + item.code + '</span>' +
        '<div class="item-title"><div class="item-name">' + esc(item.name) + '<span class="scale-label">' + scale.short + '</span>' +
          (item.observed ? '<span class="obs-badge">观察</span>' : '') + (item.sex ? '<span class="obs-badge">按性别</span>' : '') + '</div>' +
          (item.desc ? '<p class="item-desc">' + esc(item.desc) + '</p>' : '') + '</div>' +
        '<span class="item-max">' + itemMaxLabel(item) + '</span>' +
      '</div>' +
      criteria.map(criterionNoteHtml).join('') +
      options + '<div class="item-current">' + current + '</div></article>';
  }

  function optionBtn(visitNo, scaleId, code, opt, selected, method) {
    return '<button type="button" class="opt' + (selected ? ' selected' : '') + '" role="radio" aria-checked="' + selected + '"' +
      ' data-action="score" data-visit="' + visitNo + '" data-scale="' + scaleId + '" data-code="' + code + '" data-value="' + esc(String(opt.v)) + '"' +
      (method ? ' data-method="' + method + '"' : '') + '>' +
      '<span class="opt-num">' + (opt.v === 'NA' ? '—' : opt.v) + '</span><span class="opt-text">' + esc(opt.t) + '</span></button>';
  }

  function handleScore(btn) {
    const route = parseRoute();
    const patient = findPatient(route.id);
    if (!patient || route.view !== 'assess') return;
    const visitNo = Number(btn.dataset.visit || route.visit);
    const scaleId = btn.dataset.scale;
    const code = btn.dataset.code;
    const raw = btn.dataset.value;
    const method = btn.dataset.method || '';
    const value = raw === 'NA' ? 'NA' : Number(raw);
    Core.setAnswer(patient, visitNo, scaleId, code, value, method || null);
    save();
    const card = btn.closest('.item-card');
    if (card) card.outerHTML = itemCardHtml(patient, visitNo, scaleId, ITEM_INDEX[code].item);
    updateAssessProgress(patient, visitNo);
  }

  function handleNumberInput(input) {
    const route = parseRoute();
    const patient = findPatient(route.id);
    if (!patient || route.view !== 'assess') return;
    const visitNo = Number(input.dataset.visit || route.visit);
    const scaleId = input.dataset.scale;
    const code = input.dataset.code;
    const item = ITEM_INDEX[code].item;
    const min = item.min !== undefined ? item.min : 0;
    let value = input.value === '' ? null : Number(input.value);
    if (value !== null && (isNaN(value) || value < min || value > item.max)) {
      toast('请输入 ' + min + '—' + item.max + ' ' + (item.unit || '分'), 'warn');
      return;
    }
    Core.setAnswer(patient, visitNo, scaleId, code, value);
    save();
    const card = input.closest('.item-card');
    if (card) card.outerHTML = itemCardHtml(patient, visitNo, scaleId, item);
    updateAssessProgress(patient, visitNo);
  }

  function handleTimeInput(input) {
    const route = parseRoute();
    const patient = findPatient(route.id);
    if (!patient || route.view !== 'assess') return;
    const visitNo = Number(input.dataset.visit || route.visit);
    const scaleId = input.dataset.scale;
    const code = input.dataset.code;
    Core.setAnswer(patient, visitNo, scaleId, code, input.value || null);
    save();
    const card = input.closest('.item-card');
    if (card) card.outerHTML = itemCardHtml(patient, visitNo, scaleId, ITEM_INDEX[code].item);
    updateAssessProgress(patient, visitNo);
  }

  function updateAssessProgress(patient, visitNo) {
    const stats = Core.visitStats(patient, visitNo);
    const pages = Core.visitPages(patient, visitNo);
    const route = parseRoute();
    const current = parseInt(route.page, 10) || 1;
    const fill = $('#progress-fill');
    if (fill) fill.style.width = stats.percent + '%';
    const text = $('#progress-text');
    if (text) text.innerHTML = '已完成 <b>' + stats.answered + '</b>/' + stats.totalItems + ' 项 · 第 ' + current + '/' + pages.length + ' 页';
    document.querySelectorAll('.stepper .step').forEach(function (btn) {
      const page = pages[parseInt(btn.dataset.page, 10) - 1];
      if (!page) return;
      const done = page.items.every(function (ref) {
        return Core.answerOf(patient, visitNo, ref.scaleId, ref.item.code) !== null;
      });
      btn.classList.toggle('done', done && page.no !== current);
      btn.classList.toggle('current', page.no === current);
      btn.innerHTML = (done && page.no !== current) ? I.check : '<span>' + page.no + '</span>';
    });
    updateSaveState();
  }

  /* ---------------- 访视核对 ---------------- */
  function renderVisitSummary(patient, visitNo) {
    const visit = VISITS[visitNo];
    if (!visit) { navigate('#/patient/' + patient.id); return; }
    if (!Core.getVisitData(patient, visitNo).date) {
      Core.getVisitData(patient, visitNo).date = Core.todayISO();
      save();
    }
    const stats = Core.visitStats(patient, visitNo);
    const warnings = Core.safetyWarnings(patient, visitNo);
    const statusMeta = VISIT_STATUS[stats.status];

    const scaleBlocks = visit.scaleIds.map(function (sid) {
      const scale = SCALES[sid];
      const st = stats.scales[sid];
      const missing = st.missing.map(function (item) {
        const pageNo = Core.pageOfItem(patient, visitNo, item.code);
        return '<button class="chip chip-missing" data-action="goto-page" data-page="' + pageNo + '" title="前往第 ' + pageNo + ' 页补评">' + item.code + ' ' + esc(item.name) + '</button>';
      }).join('');
      let result = '';
      if (scale.totalType === 'none') {
        result = '<span class="summary-total">已评 ' + st.answered + '/' + st.totalItems + '</span>';
      } else if (sid === 'PSQI') {
        if (st.total !== null) {
          result = '<span class="summary-total">' + st.total + ' <small>/ ' + st.maxScore + '</small></span>';
        } else {
          result = '<span class="summary-total">已评 ' + st.answered + '/' + st.totalItems + '</span><span class="severity-badge tone-idle">待计分</span>';
        }
      } else if (st.complete) {
        result = '<span class="summary-total">' + st.total + ' <small>/ ' + st.maxScore + '</small></span>' +
          (st.severity ? '<span class="severity-badge tone-' + st.severity.tone + '">' + esc(st.severity.label) + '</span>' : '');
      } else {
        result = '<span class="summary-total">' + st.answered + '/' + st.totalItems + '</span><span class="severity-badge tone-idle">待完成</span>';
      }
      let psqiLine = '';
      if (sid === 'PSQI' && st.psqi && st.psqi.total !== null) {
        const c = st.psqi.components;
        psqiLine = '<div class="psqi-components">睡眠质量 ' + c.c1 + ' · 入睡时间 ' + c.c2 + ' · 睡眠时间 ' + c.c3 + ' · 睡眠效率 ' + c.c4 + ' · 睡眠障碍 ' + c.c5 + ' · 催眠药物 ' + c.c6 + ' · 日间功能 ' + c.c7 + '</div>';
      }
      return '<div class="summary-scale">' +
        '<div class="summary-scale-head"><span class="scale-dot" style="background:' + scale.accent + '"></span><b>' + scale.short + '</b>' +
          '<span class="summary-scale-name">' + esc(scale.name) + '</span>' + result + '</div>' +
        '<div class="progress-track slim"><span style="width:' + Math.round((st.answered / st.totalItems) * 100) + '%"></span></div>' +
        '<div class="summary-scale-meta">已评 ' + st.answered + '/' + st.totalItems + ' 项' + (st.naCodes.length ? ' · ' + st.naCodes.join('、') + ' 不计入' : '') + '</div>' +
        psqiLine +
        (missing ? '<div class="missing-row"><span>未评：</span>' + missing + '</div>' : '') +
      '</div>';
    }).join('');

    $('#app').innerHTML =
      '<header class="topbar compact">' +
        '<button class="btn btn-ghost back-btn" data-action="go-patient">' + I.back + '访视列表</button>' +
        '<div class="assess-info"><span class="pkg-tag">' + visit.label + '</span><strong>' + esc(Core.displayName(patient)) + '</strong>' +
          (patient.code ? '<span class="pid">' + esc(patient.code) + '</span>' : '') +
          '<span class="assess-pkg">' + visit.phase + '</span></div>' +
        '<div class="assess-tools"><span class="status-badge ' + statusMeta.cls + '">' + statusMeta.label + '</span>' +
          '<button class="btn btn-primary" data-action="export-one">' + I.download + '导出 Excel</button></div>' +
      '</header>' +
      '<main class="page">' +
        '<section class="visit-summary-head">' +
          '<div><div class="eyebrow">' + visit.label + ' · ' + visit.phase + '</div><h1>核对本访视完成情况</h1>' +
            '<p>访视日期：' + esc(stats.date || '未填写') + ' · 已完成 ' + stats.answered + '/' + stats.totalItems + ' 项（' + stats.percent + '%）</p></div>' +
          '<div class="visit-summary-actions">' +
            (stats.complete && !stats.completedAt ? '<button class="btn btn-primary" data-action="complete-visit">' + I.check + '完成本访视</button>' : '') +
            (stats.completedAt ? '<span class="status-badge status-done">已完成于 ' + esc(fmtDateTime(stats.completedAt)) + '</span>' : '') +
            '<button class="btn btn-ghost" data-action="report">查看患者报告</button>' +
          '</div>' +
        '</section>' +
        (warnings.length ? '<div class="alert alert-danger">' + I.alert + '<div>' + warnings.map(function (w) { return '<p>' + esc(w) + '</p>'; }).join('') + '</div></div>' : '') +
        (visitNo === 1 ? criteriaPanelHtml(patient) : '') +
        '<section class="summary-panel">' + scaleBlocks + '</section>' +
        '<div class="visit-summary-actions" style="margin-top:20px">' +
          '<button class="btn btn-primary" data-action="continue-visit">继续修改评分</button>' +
          '<button class="btn btn-ghost" data-action="go-patient">返回访视列表</button>' +
        '</div>' +
      '</main>' +
      '<footer class="app-footer"><p>' + esc(APP_INFO.disclaimer) + '</p></footer>';
  }

  /* ---------------- 患者报告 ---------------- */
  function matrixCell(patient, visitNo, scaleId) {
    if (VISITS[visitNo].scaleIds.indexOf(scaleId) === -1) return '<span class="matrix-empty">—</span>';
    const st = Core.scaleStats(patient, visitNo, scaleId);
    if (st.complete) {
      if (SCALES[scaleId].totalType === 'none') return '<span class="matrix-value">已评 ' + st.answered + '/' + st.totalItems + '</span>';
      if (st.total === null) return '<span class="matrix-value">已评 ' + st.answered + '/' + st.totalItems + '</span>';
      let html = '<span class="matrix-value">' + st.total + '</span>';
      if (st.severity) html += '<span class="matrix-label">' + esc(st.severity.label) + '</span>';
      return html;
    }
    if (st.answered > 0) return '<span class="matrix-progress">' + st.answered + '/' + st.totalItems + '</span>';
    return '<span class="matrix-empty">未评</span>';
  }

  function renderReport(patient) {
    const route = parseRoute();
    const progress = Core.patientProgress(patient);
    const warnings = Core.visitPatientWarnings(patient);
    const matrixScales = ALL_SCALE_ORDER;
    const matrixRows = VISIT_ORDER.map(function (no) {
      const stats = Core.visitStats(patient, no);
      const statusMeta = VISIT_STATUS[stats.status];
      return '<tr><td><b>' + VISITS[no].label + '</b><span class="matrix-sub">' + esc(stats.date || '—') + '</span></td>' +
        '<td><span class="status-badge ' + statusMeta.cls + '">' + statusMeta.label + '</span></td>' +
        matrixScales.map(function (sid) { return '<td>' + matrixCell(patient, no, sid) + '</td>'; }).join('') +
      '</tr>';
    }).join('');

    const visitDetails = VISIT_ORDER.filter(function (no) { return Core.visitStatus(patient, no) !== 'not_started'; }).map(function (no) {
      const stats = Core.visitStats(patient, no);
      const scaleCards = VISITS[no].scaleIds.map(function (sid) {
        const st = stats.scales[sid];
        let value = '';
        if (SCALES[sid].totalType === 'none') value = '已评 ' + st.answered + '/' + st.totalItems;
        else if (st.total !== null) value = st.total + ' 分';
        else value = '已评 ' + st.answered + '/' + st.totalItems;
        return '<div class="report-scale-card"><span>' + SCALES[sid].short + '</span><b>' + value + '</b>' +
          (st.severity ? '<small>' + esc(st.severity.label) + '</small>' : '') + '</div>';
      }).join('');
      const tables = VISITS[no].scaleIds.map(function (sid) {
        if (Core.scaleStats(patient, no, sid).answered === 0) return '';
        return reportScaleTable(patient, no, sid);
      }).join('');
      return '<section class="report-visit">' +
        '<div class="report-visit-head"><div><h3>' + VISITS[no].label + ' · ' + VISITS[no].phase + '</h3><p>访视日期：' + esc(stats.date || '—') + ' · 状态：' + VISIT_STATUS[stats.status].label + '</p></div>' +
          '<span class="visit-progress-text">' + stats.answered + '/' + stats.totalItems + ' 项</span></div>' +
        '<div class="report-scale-cards">' + scaleCards + '</div>' +
        (tables ? '<details class="visit-items"><summary>查看本访视逐项评分</summary>' + tables + '</details>' : '') +
      '</section>';
    }).join('');

    $('#app').innerHTML =
      '<header class="topbar compact no-print">' +
        '<button class="btn btn-ghost back-btn" data-action="go-patient">' + I.back + '访视列表</button>' +
        '<div class="assess-info"><strong>' + esc(Core.displayName(patient)) + '</strong>' +
          (patient.code ? '<span class="pid">' + esc(patient.code) + '</span>' : '') +
          '<span class="assess-pkg">患者报告</span></div>' +
        '<div class="assess-tools"><button class="btn btn-ghost" data-action="print-report">' + I.print + '打印</button>' +
          '<button class="btn btn-primary" data-action="export-one">' + I.download + '导出 Excel</button></div>' +
      '</header>' +
      '<main class="page report-page">' +
        (warnings.length ? '<div class="alert alert-danger no-print">' + I.alert + '<div>' + warnings.map(function (w) { return '<p>' + esc(w) + '</p>'; }).join('') + '</div></div>' : '') +
        '<article class="report" id="print-report">' +
          '<header class="report-head">' +
            '<div class="report-brand">' + esc(APP_INFO.title) + ' · 患者评估报告</div>' +
            '<div class="report-name-row"><h1>' + esc(Core.displayName(patient)) + '</h1></div>' +
            '<div class="report-meta">' +
              '<span><em>患者编号</em>' + esc(patient.code || '—') + '</span>' +
              '<span><em>性别</em>' + esc(patient.gender || '—') + '</span>' +
              '<span><em>年龄</em>' + (patient.age ? esc(patient.age) + ' 岁' : '—') + '</span>' +
              '<span><em>评估者</em>' + esc(patient.assessor || '—') + '</span>' +
              '<span><em>已完成访视</em>' + progress.completedVisits + ' / 5</span>' +
              '<span><em>总体完成度</em>' + progress.answered + '/' + progress.totalItems + ' 项</span>' +
            '</div>' +
          '</header>' +
          (warnings.length ? '<div class="alert alert-danger report-safety">' + I.alert + '<div>' + warnings.map(function (w) { return '<p>' + esc(w) + '</p>'; }).join('') + '</div></div>' : '') +
          '<section class="report-matrix"><h3>各访视评分总览</h3><div class="table-scroll"><table class="matrix-table">' +
            '<thead><tr><th>访视</th><th>状态</th>' + matrixScales.map(function (sid) { return '<th>' + SCALES[sid].short + '</th>'; }).join('') + '</tr></thead>' +
            '<tbody>' + matrixRows + '</tbody></table></div>' +
            '<p class="scale-note">CGI-S / CGI-I 为 1—7 分；WHOQOL-BREF 只展示已评条目数（不计算总分）；中医证候积分为各适用条目相加，仅供参考；PSQI 为 0—21 分（仅基线访视1），分数越高睡眠质量越差。</p></section>' +
          criteriaPanelHtml(patient) +
          '<section class="report-details">' + (visitDetails || '<div class="empty-state small"><h3>还没有访视评分</h3><p>请先进入访视完成评分。</p></div>') + '</section>' +
          '<footer class="report-foot"><p class="disclaimer">' + esc(APP_INFO.disclaimer) + '</p>' +
            '<div class="report-sign"><span>报告生成时间：' + Core.nowISO().slice(0, 16).replace('T', ' ') + '</span><span>工具版本：v' + esc(APP_INFO.version) + '</span></div></footer>' +
        '</article>' +
        '<div class="report-actions no-print"><button class="btn btn-ghost" data-action="print-report">' + I.print + '打印报告</button>' +
          '<button class="btn btn-ghost" data-action="go-patient">返回访视列表</button></div>' +
      '</main>';
  }

  function reportScaleTable(patient, visitNo, scaleId) {
    const scale = SCALES[scaleId];
    const st = Core.scaleStats(patient, visitNo, scaleId);
    const isPSQI = scaleId === 'PSQI';
    const rows = scale.items.filter(function (item) {
      return Core.itemApplicable(patient, item);
    }).map(function (item) {
      const value = Core.answerOf(patient, visitNo, scaleId, item.code);
      const method = Core.methodOf(patient, visitNo, scaleId, item.code);
      let scoreCell = '';
      let labelCell = '';
      if (value === 'NA') {
        scoreCell = '<span class="score-na">不计入</span>';
        labelCell = '不能肯定 / 不适用';
      } else if (value === null) {
        scoreCell = '<span class="score-missing">未评</span>';
        labelCell = '—';
      } else if (isPSQI && item.kind === 'number') {
        const sc = st.psqi && st.psqi.itemScores ? st.psqi.itemScores[item.code] : null;
        scoreCell = '<b>' + (sc === null ? '—' : sc) + '</b>';
        labelCell = Core.answerDisplay(scaleId, item.code, value, method);
      } else if (isPSQI && item.kind === 'time') {
        scoreCell = '<span class="score-na">—</span>';
        labelCell = (item.code === 'PS1' ? '上床时间 ' : '起床时间 ') + value;
      } else {
        scoreCell = '<b>' + value + '</b>';
        labelCell = Core.answerDisplay(scaleId, item.code, value, method);
      }
      return '<tr><td><span class="code-inline">' + item.code + '</span>' + esc(item.name) + (item.observed ? '<span class="obs-inline">观察</span>' : '') + '</td>' +
        '<td class="score-cell">' + scoreCell + '</td><td class="label-cell">' + esc(labelCell) + '</td></tr>';
    }).join('');
    let psqiLine = '';
    if (isPSQI && st.psqi && st.psqi.total !== null) {
      const c = st.psqi.components;
      psqiLine = '<p class="psqi-components">睡眠质量 ' + c.c1 + ' · 入睡时间 ' + c.c2 + ' · 睡眠时间 ' + c.c3 + ' · 睡眠效率 ' + c.c4 + ' · 睡眠障碍 ' + c.c5 + ' · 催眠药物 ' + c.c6 + ' · 日间功能 ' + c.c7 + '</p>';
    }
    return '<div class="report-scale"><div class="report-scale-head"><div class="scale-title"><span class="scale-dot" style="background:' + scale.accent + '"></span><h4>' + scale.short + '</h4></div>' +
      '<div class="scale-result"><span class="scale-total">' + (SCALES[scaleId].totalType === 'none' ? '已评 ' + st.answered + '/' + st.totalItems : (st.total !== null ? st.total : '已评 ' + st.answered + '/' + st.totalItems)) + '</span>' +
      (st.complete && st.severity ? '<span class="severity-badge tone-' + st.severity.tone + '">' + esc(st.severity.label) + '</span>' : '') + '</div></div>' +
      '<table class="score-table"><thead><tr><th>条目</th><th class="score-col">评分</th><th>评分说明</th></tr></thead><tbody>' + rows + '</tbody></table>' + psqiLine + '</div>';
  }

  /* ---------------- 弹窗 ---------------- */
  function openModal(html) {
    $('#modal-root').innerHTML = '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
    document.body.classList.add('modal-open');
    const first = $('#modal-root input, #modal-root select, #modal-root button');
    if (first) setTimeout(function () { first.focus(); }, 30);
  }
  function closeModal() {
    const root = $('#modal-root');
    if (!root.innerHTML) return;
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
  }
  function openNewPatient() {
    openModal(
      '<div class="modal-head"><div><h3>新建患者</h3><p>创建后可按访视1—5逐次评估，7 个量表自动按研究流程安排。</p></div><button class="icon-btn" data-action="close-modal" aria-label="关闭">' + I.x + '</button></div>' +
      '<form id="new-patient-form"><div class="modal-body"><div class="form-grid">' +
        '<label class="field"><span>患者姓名 <i>*</i></span><input name="name" required placeholder="请输入姓名" maxlength="30"></label>' +
        '<label class="field"><span>患者编号</span><input name="code" placeholder="留空自动生成" maxlength="30"></label>' +
        '<label class="field"><span>性别 <i>*</i></span><select name="gender" required><option value="">请选择</option><option>男</option><option>女</option></select></label>' +
        '<label class="field"><span>年龄</span><input name="age" type="number" min="0" max="120" placeholder="岁"></label>' +
        '<label class="field"><span>评估者</span><input name="assessor" placeholder="医生 / 评估员姓名" maxlength="30" value="' + esc(AppState.data.settings.assessor || '') + '"></label>' +
      '</div><p class="form-note">' + I.info + '<span>评分与进度自动保存在本机浏览器。</span></p></div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">创建患者</button></div></form>'
    );
  }
  function openConfirm(opts) {
    openModal('<div class="modal-head"><div><h3>' + esc(opts.title) + '</h3></div><button class="icon-btn" data-action="close-modal" aria-label="关闭">' + I.x + '</button></div>' +
      '<div class="modal-body"><p class="confirm-text">' + opts.message + '</p></div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">取消</button>' +
      '<button class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-action="' + opts.action + '"' + (opts.patientId ? ' data-id="' + opts.patientId + '"' : '') + '>' + esc(opts.confirmLabel) + '</button></div>');
  }
  function createPatientFromForm(form) {
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    if (!name) { toast('请填写患者姓名', 'warn'); return; }
    const patient = Core.createPatient({
      name: name,
      code: String(data.get('code') || '').trim() || autoCode(),
      gender: String(data.get('gender') || ''),
      age: String(data.get('age') || ''),
      assessor: String(data.get('assessor') || '').trim()
    });
    AppState.data.patients.push(patient);
    AppState.data.settings.assessor = patient.assessor || AppState.data.settings.assessor || '';
    save(); closeModal();
    toast('已创建患者：' + patient.name, 'success');
    navigate('#/patient/' + patient.id);
  }
  function autoCode() {
    const used = {};
    AppState.data.patients.forEach(function (p) { used[p.code] = true; });
    let n = AppState.data.patients.length + 1;
    let code = 'P' + String(n).padStart(3, '0');
    while (used[code]) { n += 1; code = 'P' + String(n).padStart(3, '0'); }
    return code;
  }

  /* ---------------- 导入 / 备份 / 演示 ---------------- */
  function normalizeImportedPatients(rawList) {
    const seen = {};
    const list = [];
    rawList.forEach(function (raw) {
      if (!raw || typeof raw !== 'object') return;
      if (!raw.name && !raw.code) return;
      const p = Core.createPatient({
        name: raw.name, code: raw.code, gender: raw.gender, age: raw.age, assessor: raw.assessor
      });
      p.notes = raw.notes || '';
      p.createdAt = raw.createdAt || p.createdAt;
      p.updatedAt = raw.updatedAt || p.updatedAt;
      VISIT_ORDER.forEach(function (no) {
        const rv = raw.visits && raw.visits[no];
        if (!rv) return;
        const target = p.visits[no];
        target.date = rv.date || '';
        target.completedAt = rv.completedAt || null;
        target.currentPage = rv.currentPage || 1;
        VISITS[no].scaleIds.forEach(function (sid) {
          const rawAns = rv.answers && rv.answers[sid] ? rv.answers[sid] : {};
          const rawMethods = rv.methods && rv.methods[sid] ? rv.methods[sid] : {};
          SCALES[sid].items.forEach(function (item) {
            if (!Core.itemApplicable(p, item)) return;
            const value = rawAns[item.code];
            if (value === 'NA' && item.code === 'H14') {
              target.answers[sid][item.code] = 'NA';
              return;
            }
            const min = item.min !== undefined ? item.min : 0;
            if (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= item.max) {
              target.answers[sid][item.code] = value;
              if (item.kind === 'weight') {
                target.methods[sid][item.code] = rawMethods[item.code] === 'B' ? 'B' : 'A';
              }
            }
          });
        });
      });
      Core.ensurePatient(p);
      let id = raw.id ? String(raw.id) : p.id;
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(id) || seen[id]) id = p.id;
      seen[id] = true;
      p.id = id;
      list.push(p);
    });
    return list;
  }

  function importJsonFile(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(String(reader.result));
        const rawList = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.patients) ? parsed.patients : null);
        if (!rawList) throw new Error('文件不是有效的备份格式');
        const list = normalizeImportedPatients(rawList);
        if (!list.length) throw new Error('备份中没有可导入的患者记录');
        AppState.pendingImport = list;
        openConfirm({
          title: '导入备份',
          message: '将导入 <b>' + list.length + '</b> 位患者，并<b>覆盖</b>当前 ' + AppState.data.patients.length + ' 位患者的本地记录。是否继续？',
          confirmLabel: '覆盖并导入', action: 'confirm-import', danger: true
        });
      } catch (e) { toast('导入失败：' + e.message, 'error'); }
    };
    reader.readAsText(file, 'utf-8');
  }
  function backupJson() {
    const payload = { app: 'yinao-rct-workbench', version: 1, exportedAt: Core.nowISO(), patients: AppState.data.patients };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }), '颐脑解郁RCT量表评估_备份_' + Core.todayISO() + '.json');
    toast('备份 JSON 已导出', 'success');
  }

  function fillDemoVisit(patient, visitNo, complete) {
    Core.visitItems(patient, visitNo).forEach(function (ref) {
      const item = ref.item;
      const sid = ref.scaleId;
      let value;
      if (sid === 'HAMD17') {
        if (item.code === 'H3') value = 0;
        else if (item.code === 'H14' || item.code === 'H16') value = 1;
        else if (item.max === 4) value = 2;
        else value = 1;
      } else if (sid === 'HAMA') value = 2;
      else if (sid === 'MADRS') value = item.code === 'M10' ? 0 : 4;
      else if (sid === 'CGIS') value = 4;
      else if (sid === 'CGII') value = 3;
      else if (sid === 'WHOQOL') value = item.code === 'W28' ? 70 : 3;
      else if (sid === 'PSQI') {
        if (item.kind === 'time') value = item.code === 'PS1' ? '23:00' : '07:00';
        else if (item.kind === 'number') value = item.code === 'PS2' ? 30 : 6.5;
        else value = 2;
      } else if (sid === 'TCM') value = item.max === 6 ? 4 : (item.max === 3 ? 2 : 1);
      if (value !== undefined) {
        Core.setAnswer(patient, visitNo, sid, item.code, value, item.code === 'H16' ? 'B' : null);
      }
    });
    if (complete) Core.markVisitComplete(patient, visitNo);
  }

  function loadDemoPatients() {
    const a = Core.createPatient({ name: '张伟（演示）', code: 'DEMO-001', gender: '男', age: '42', assessor: '演示医生' });
    fillDemoVisit(a, 1, true);
    fillDemoVisit(a, 2, true);
    fillDemoVisit(a, 3, true);
    // 访视4只完成前 2 页，用于展示“进行中”
    const pages4 = Core.visitPages(a, 4);
    pages4.slice(0, 2).forEach(function (page) {
      page.items.forEach(function (ref) {
        const item = ref.item;
        let value = 1;
        if (ref.scaleId === 'HAMD17' && item.max === 4) value = 2;
        if (ref.scaleId === 'HAMA') value = 2;
        if (ref.scaleId === 'MADRS') value = 4;
        if (ref.scaleId === 'WHOQOL') value = item.code === 'W28' ? 70 : 3;
        if (ref.scaleId === 'TCM') value = item.max === 6 ? 4 : (item.max === 3 ? 2 : 1);
        Core.setAnswer(a, 4, ref.scaleId, item.code, value, item.code === 'H16' ? 'B' : null);
      });
    });
    const b = Core.createPatient({ name: '李敏（演示）', code: 'DEMO-002', gender: '女', age: '35', assessor: '演示医生' });
    fillDemoVisit(b, 1, true);
    AppState.data.patients.push(a, b);
    save();
    renderDashboard();
    toast('已载入 2 位演示患者', 'success');
  }

  /* ---------------- 事件 ---------------- */
  function onClick(event) {
    const menu = document.querySelector('.menu');
    if (menu && !menu.hidden && !event.target.closest('.menu-wrap')) menu.hidden = true;
    const el = event.target.closest('[data-action]');
    if (!el) {
      if (event.target.classList && event.target.classList.contains('modal-backdrop')) closeModal();
      return;
    }
    const action = el.dataset.action;
    const route = parseRoute();
    const routePatient = route.id ? findPatient(route.id) : null;

    if (action === 'score') { event.preventDefault(); handleScore(el); return; }

    switch (action) {
      case 'new-patient': openNewPatient(); break;
      case 'close-modal': closeModal(); break;
      case 'go-dashboard': navigate('#/'); break;
      case 'go-patient': if (routePatient) navigate('#/patient/' + routePatient.id); break;
      case 'open-patient': { const p = findPatient(el.dataset.id); if (p) navigate('#/patient/' + p.id); break; }
      case 'toggle-menu': { const m = document.querySelector('.menu'); if (m) m.hidden = !m.hidden; break; }
      case 'open-visit': if (routePatient) openVisit(routePatient, Number(el.dataset.visit)); break;
      case 'goto-page': {
        if (!routePatient) break;
        const visitNo = Number(el.dataset.visit || route.visit);
        navigate('#/assess/' + routePatient.id + '/' + visitNo + '/' + el.dataset.page);
        break;
      }
      case 'prev-page': {
        if (route.view !== 'assess') break;
        const page = parseInt(route.page, 10);
        navigate('#/assess/' + route.id + '/' + route.visit + '/' + Math.max(1, page - 1));
        break;
      }
      case 'next-page': {
        if (route.view !== 'assess') break;
        const pages = Core.visitPages(routePatient, route.visit);
        const page = parseInt(route.page, 10);
        if (page >= pages.length) navigate('#/assess/' + route.id + '/' + route.visit + '/summary');
        else navigate('#/assess/' + route.id + '/' + route.visit + '/' + (page + 1));
        break;
      }
      case 'visit-summary':
        if (route.view === 'assess') navigate('#/assess/' + route.id + '/' + route.visit + '/summary');
        break;
      case 'continue-visit':
        if (route.view === 'assess' && routePatient) {
          const page = Core.visitStatus(routePatient, route.visit) === 'completed'
            ? 1
            : Core.firstIncompletePage(routePatient, route.visit);
          navigate('#/assess/' + routePatient.id + '/' + route.visit + '/' + page);
        }
        break;
      case 'complete-visit': {
        if (!routePatient) break;
        const stats = Core.visitStats(routePatient, route.visit);
        if (!stats.complete) { toast('仍有 ' + stats.missing.length + ' 项未评分', 'warn'); break; }
        Core.markVisitComplete(routePatient, route.visit);
        save();
        toast('本访视已完成', 'success');
        renderVisitSummary(routePatient, route.visit);
        break;
      }
      case 'report':
        if (routePatient) navigate('#/report/' + routePatient.id);
        else if (el.dataset.id) navigate('#/report/' + el.dataset.id);
        break;
      case 'print-report':
        document.querySelectorAll('details').forEach(function (d) { d.open = true; });
        window.print();
        break;
      case 'export-one': {
        const p = findPatient(el.dataset.id) || routePatient;
        if (p) exportPatients([p], 'xlsx');
        break;
      }
      case 'export-excel': exportPatients(AppState.data.patients, 'xlsx'); break;
      case 'export-csv': exportPatients(AppState.data.patients, 'csv'); break;
      case 'backup-json': backupJson(); break;
      case 'import-json': { const input = $('#import-file'); if (input) { input.value = ''; input.click(); } break; }
      case 'load-demo': loadDemoPatients(); break;
      case 'delete-patient': {
        const p = findPatient(el.dataset.id);
        if (!p) break;
        openConfirm({
          title: '删除患者记录',
          message: '确定删除 <b>' + esc(Core.displayName(p)) + '</b> 的全部访视记录吗？该操作不可撤销，建议先导出备份。',
          confirmLabel: '确认删除', action: 'confirm-delete', patientId: p.id, danger: true
        });
        break;
      }
      case 'confirm-delete': {
        const p = findPatient(el.dataset.id);
        if (!p) break;
        AppState.data.patients = AppState.data.patients.filter(function (x) { return x.id !== p.id; });
        save(); closeModal(); toast('已删除患者记录', 'success');
        navigate('#/');
        break;
      }
      case 'clear-all':
        openConfirm({
          title: '清空全部数据',
          message: '将删除本机浏览器中的全部 <b>' + AppState.data.patients.length + '</b> 位患者记录，且不可恢复。建议先导出 Excel 或备份 JSON。',
          confirmLabel: '确认清空', action: 'confirm-clear', danger: true
        });
        break;
      case 'confirm-clear':
        AppState.data.patients = []; save(); closeModal(); toast('已清空全部数据', 'success'); navigate('#/');
        break;
      case 'confirm-import':
        if (AppState.pendingImport) {
          AppState.data.patients = AppState.pendingImport;
          AppState.pendingImport = null;
          save(); closeModal(); toast('备份已导入', 'success'); navigate('#/');
        }
        break;
      default: break;
    }
  }

  function onSubmit(event) {
    if (event.target && event.target.id === 'new-patient-form') {
      event.preventDefault();
      createPatientFromForm(event.target);
    }
  }
  function onInput(event) {
    if (event.target && event.target.id === 'patient-search') {
      AppState.search = event.target.value;
      updateRecordsTable();
    }
  }
  function onChange(event) {
    if (event.target && event.target.classList.contains('visit-date-input')) {
      const route = parseRoute();
      const p = findPatient(route.id);
      if (!p) return;
      p.visits[Number(event.target.dataset.visit)].date = event.target.value;
      save();
      toast('访视日期已保存', 'success');
    }
    if (event.target && event.target.classList.contains('number-input')) {
      handleNumberInput(event.target);
    }
    if (event.target && event.target.classList.contains('time-input')) {
      handleTimeInput(event.target);
    }
  }
  function onKeydown(event) { if (event.key === 'Escape') closeModal(); }

  function boot() {
    load();
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    document.addEventListener('keydown', onKeydown);
    const fileInput = $('#import-file');
    if (fileInput) fileInput.addEventListener('change', function () { if (fileInput.files && fileInput.files[0]) importJsonFile(fileInput.files[0]); });
    window.addEventListener('hashchange', render);
    render();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
