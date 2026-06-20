/* ============================================================
   BALAGHNA - Municipal Reporting Platform
   js/dashboard.js — Dashboard Logic & Charts
   ============================================================ */

'use strict';

/* ============================================================
   STATE
   ============================================================ */
let dashMap        = null;
let mapMarkers     = [];
let barChart       = null;
let doughnutChart  = null;
let lineChart      = null;
let currentPage    = 1;
const PAGE_SIZE    = 10;
let filteredData   = [];

/* ============================================================
   AUTH GUARD — redirect if not logged in
   ============================================================ */
function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

/* ============================================================
   DASHBOARD MAIN INIT
   ============================================================ */
function initDashboard() {
  if (!requireAuth()) return;

  const user = getLoggedUser();
  const nameEl = document.getElementById('adminName');
  if (nameEl) nameEl.textContent = user ? user.name : 'المدير';

  const initials = document.getElementById('adminInitials');
  if (initials && user) initials.textContent = user.name.charAt(0);

  renderDashboard();
}

function renderDashboard() {
  const reports = getReports();
  filteredData  = applyFilters(reports);

  renderStats(reports);        /* Always use unfiltered for totals */
  renderCharts(reports);       /* Charts also use full data */
  renderTable(filteredData);   /* Table uses filtered */
  renderMapMarkers(filteredData);
}

/* ============================================================
   STATISTICS
   ============================================================ */
function renderStats(reports) {
  const total     = reports.length;
  const pending   = reports.filter(r => r.status === 'قيد الانتظار').length;
  const progress  = reports.filter(r => r.status === 'قيد التنفيذ').length;
  const done      = reports.filter(r => r.status === 'مكتمل').length;
  const emergency = reports.filter(r => r.priority === 'طارئة' && r.status !== 'مكتمل' && r.status !== 'مرفوض').length;

  /* Average completion time in days */
  const completed = reports.filter(r => r.status === 'مكتمل' && r.createdAt && r.updatedAt);
  let avgTime = 0;
  if (completed.length > 0) {
    const totalDays = completed.reduce((sum, r) => {
      const diff = new Date(r.updatedAt) - new Date(r.createdAt);
      return sum + diff / 86400000;
    }, 0);
    avgTime = Math.round(totalDays / completed.length);
  }

  setText('statTotal',     total);
  setText('statPending',   pending);
  setText('statProgress',  progress);
  setText('statDone',      done);
  setText('statEmergency', emergency);
  setText('statAvgTime',   avgTime > 0 ? `${avgTime} يوم` : '—');
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/* ============================================================
   CHARTS
   ============================================================ */
function renderCharts(reports) {
  renderBarChart(reports);
  renderDoughnutChart(reports);
  renderLineChart(reports);
}

function renderBarChart(reports) {
  const ctx = document.getElementById('barChart');
  if (!ctx) return;

  const typeCounts = {};
  REPORT_TYPES.forEach(t => { typeCounts[t.value] = 0; });
  reports.forEach(r => { if (typeCounts[r.type] !== undefined) typeCounts[r.type]++; });

  const labels = Object.keys(typeCounts);
  const data   = Object.values(typeCounts);
  const colors = REPORT_TYPES.map(t => t.color);

  if (barChart) barChart.destroy();

  barChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'عدد البلاغات',
        data,
        backgroundColor: colors.map(c => c + 'cc'),
        borderColor:     colors,
        borderWidth:     2,
        borderRadius:    6,
        borderSkipped:   false
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          rtl: true,
          callbacks: { label: ctx => ` ${ctx.parsed.y} بلاغ` }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { family: 'Cairo', size: 11 }, maxRotation: 30 }
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(0,0,0,0.05)' },
          ticks: { stepSize: 1, font: { family: 'Cairo', size: 11 } }
        }
      }
    }
  });
}

function renderDoughnutChart(reports) {
  const ctx = document.getElementById('doughnutChart');
  if (!ctx) return;

  const pending  = reports.filter(r => r.status === 'قيد الانتظار').length;
  const progress = reports.filter(r => r.status === 'قيد التنفيذ').length;
  const done     = reports.filter(r => r.status === 'مكتمل').length;
  const rejected = reports.filter(r => r.status === 'مرفوض').length;

  if (doughnutChart) doughnutChart.destroy();

  doughnutChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['قيد الانتظار', 'قيد التنفيذ', 'مكتمل', 'مرفوض'],
      datasets: [{
        data:            [pending, progress, done, rejected],
        backgroundColor: ['#f59e0b', '#3b82f6', '#10b981', '#ef4444'],
        borderWidth:     0,
        hoverOffset:     8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          rtl: true,
          labels: { font: { family: 'Cairo', size: 11 }, padding: 12, usePointStyle: true }
        },
        tooltip: { rtl: true }
      }
    }
  });
}

function renderLineChart(reports) {
  const ctx = document.getElementById('lineChart');
  if (!ctx) return;

  /* Build last 6 months */
  const months  = [];
  const counts  = [];
  const now     = new Date();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toLocaleDateString('ar-EG', { month: 'short', year: '2-digit' }));
    const monthReports = reports.filter(r => {
      const rd = new Date(r.createdAt);
      return rd.getFullYear() === d.getFullYear() && rd.getMonth() === d.getMonth();
    });
    counts.push(monthReports.length);
  }

  if (lineChart) lineChart.destroy();

  lineChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [{
        label: 'بلاغات شهرية',
        data:         counts,
        borderColor:  '#009b72',
        backgroundColor: 'rgba(0,155,114,0.08)',
        fill:         true,
        tension:      0.4,
        pointBackgroundColor: '#009b72',
        pointRadius:  5,
        pointHoverRadius: 7
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { rtl: true }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { family: 'Cairo', size: 11 } }
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(0,0,0,0.05)' },
          ticks: { stepSize: 1, font: { family: 'Cairo', size: 11 } }
        }
      }
    }
  });
}

/* ============================================================
   LEAFLET MAP
   ============================================================ */
function initDashboardMap() {
  const el = document.getElementById('dashboardMap');
  if (!el) return;
  dashMap = createLeafletMap('dashboardMap', 24.7136, 46.6753, 11);
  renderMapMarkers(getReports());
}

function renderMapMarkers(reports) {
  if (!dashMap) return;

  mapMarkers.forEach(m => dashMap.removeLayer(m));
  mapMarkers = [];

  reports.forEach(r => {
    if (!r.lat || !r.lng) return;
    const marker = L.marker([r.lat, r.lng], { icon: createStatusMarker(r.status) })
      .addTo(dashMap)
      .bindPopup(`
        <div style="font-family:Cairo,sans-serif;direction:rtl;min-width:180px">
          <strong style="font-size:13px">${r.type}</strong><br>
          <span style="font-size:11px;color:#64748b">${r.id}</span><br>
          <div style="margin-top:6px">${getStatusBadge(r.status)}</div>
          <a href="report-details.html?id=${r.id}"
             style="display:inline-block;margin-top:8px;font-size:12px;color:#009b72;font-weight:600">
             إدارة البلاغ ←
          </a>
        </div>
      `);
    mapMarkers.push(marker);
  });
}

/* ============================================================
   FILTERS
   ============================================================ */
function applyFilters(reports) {
  const search    = (document.getElementById('fSearch')?.value    || '').trim().toLowerCase();
  const status    = document.getElementById('fStatus')?.value     || '';
  const priority  = document.getElementById('fPriority')?.value   || '';
  const type      = document.getElementById('fType')?.value       || '';
  const employee  = (document.getElementById('fEmployee')?.value  || '').trim().toLowerCase();
  const dateFrom  = document.getElementById('fDateFrom')?.value   || '';
  const dateTo    = document.getElementById('fDateTo')?.value     || '';
  const onlyLoc   = document.getElementById('fOnlyLoc')?.checked  || false;

  return reports.filter(r => {
    if (search    && !r.id.toLowerCase().includes(search)
                  && !r.type.toLowerCase().includes(search)
                  && !r.description.toLowerCase().includes(search)) return false;
    if (status    && r.status    !== status)   return false;
    if (priority  && r.priority  !== priority) return false;
    if (type      && r.type      !== type)     return false;
    if (employee  && !r.assignedTo.toLowerCase().includes(employee)) return false;
    if (onlyLoc   && (!r.lat || !r.lng))       return false;
    if (dateFrom) {
      const from = new Date(dateFrom);
      from.setHours(0,0,0,0);
      if (new Date(r.createdAt) < from) return false;
    }
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23,59,59,999);
      if (new Date(r.createdAt) > to)   return false;
    }
    return true;
  });
}

function onFilterChange() {
  currentPage  = 1;
  filteredData = applyFilters(getReports());
  renderTable(filteredData);
  renderMapMarkers(filteredData);
}

function clearFilters() {
  ['fSearch','fStatus','fPriority','fType','fEmployee','fDateFrom','fDateTo'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const loc = document.getElementById('fOnlyLoc');
  if (loc) loc.checked = false;
  onFilterChange();
}

/* ============================================================
   TABLE RENDER
   ============================================================ */
function renderTable(data) {
  const tbody     = document.getElementById('reportsTableBody');
  const countEl   = document.getElementById('resultsCount');
  const pagInfo   = document.getElementById('pageInfo');

  if (!tbody) return;

  const totalPages = Math.max(1, Math.ceil(data.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;

  const start   = (currentPage - 1) * PAGE_SIZE;
  const end     = Math.min(start + PAGE_SIZE, data.length);
  const page    = data.slice(start, end);

  /* Update both the filter badge and the table header count */
  if (countEl) countEl.textContent = `${data.length} نتيجة`;
  const tableCountEl = document.getElementById('tableResultsCount');
  if (tableCountEl) tableCountEl.textContent = data.length;
  if (pagInfo) pagInfo.textContent = `صفحة ${currentPage} من ${totalPages}`;

  renderPaginationButtons(totalPages);

  if (page.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="empty-table">
            <i class="fas fa-inbox"></i>
            لا توجد بلاغات تطابق الفلتر
          </div>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = page.map(r => `
    <tr>
      <td><span class="table-report-id">${r.id}</span></td>
      <td>
        <span style="display:flex;align-items:center;gap:6px;font-weight:600;font-size:13px">
          <i class="fas ${getTypeIcon(r.type)}" style="color:var(--green);font-size:12px"></i>
          ${r.type}
        </span>
      </td>
      <td>${getPriorityBadge(r.priority)}</td>
      <td style="font-size:13px">${r.assignedTo || '<span style="color:var(--lt-text-dim)">غير محدد</span>'}</td>
      <td>${getStatusBadge(r.status)}</td>
      <td style="font-size:12px;color:var(--lt-text-muted);white-space:nowrap">${formatDate(r.createdAt)}</td>
      <td>
        ${r.lat && r.lng
          ? `<span class="loc-badge has-loc"><i class="fas fa-map-marker-alt"></i>متاح</span>`
          : `<span class="loc-badge no-loc"><i class="fas fa-times"></i>غير محدد</span>`}
      </td>
      <td>
        <div class="table-actions">
          ${r.image
            ? `<button class="btn-table-action view-img" title="عرض الصورة" onclick="viewImage('${r.id}')">
                <i class="fas fa-image"></i></button>`
            : ''}
          ${r.lat && r.lng
            ? `<button class="btn-table-action open-map" title="فتح الخريطة" onclick="openMapForReport(${r.lat},${r.lng})">
                <i class="fas fa-map-marked-alt"></i></button>`
            : ''}
          <a href="report-details.html?id=${r.id}" class="btn-table-action manage" title="إدارة البلاغ">
            <i class="fas fa-pen"></i></a>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderPaginationButtons(totalPages) {
  const wrap = document.getElementById('paginationButtons');
  if (!wrap) return;
  let html = `<button class="page-btn" onclick="changePage(${currentPage - 1})" ${currentPage <= 1 ? 'disabled' : ''}>
    <i class="fas fa-chevron-right"></i></button>`;
  const start = Math.max(1, currentPage - 2);
  const end   = Math.min(totalPages, currentPage + 2);
  for (let i = start; i <= end; i++) {
    html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
  }
  html += `<button class="page-btn" onclick="changePage(${currentPage + 1})" ${currentPage >= totalPages ? 'disabled' : ''}>
    <i class="fas fa-chevron-left"></i></button>`;
  wrap.innerHTML = html;
}

function changePage(n) {
  const total = Math.ceil(filteredData.length / PAGE_SIZE);
  if (n < 1 || n > total) return;
  currentPage = n;
  renderTable(filteredData);
}

/* ============================================================
   IMAGE MODAL (dashboard)
   ============================================================ */
function viewImage(reportId) {
  const report = getReportById(reportId);
  if (!report || !report.image) { showToast('لا توجد صورة لهذا البلاغ', 'info'); return; }

  const imgEl = document.getElementById('modalImage');
  if (imgEl) imgEl.src = report.image;
  const titleEl = document.getElementById('imgModalTitle');
  if (titleEl) titleEl.textContent = `صورة البلاغ ${report.id}`;
  openModal('imageModal');
}

function openMapForReport(lat, lng) {
  const url = `https://www.google.com/maps?q=${lat},${lng}`;
  window.open(url, '_blank');
}

/* ============================================================
   REPORT DETAILS PAGE
   ============================================================ */
function initReportDetails() {
  if (!requireAuth()) return;

  const params = new URLSearchParams(window.location.search);
  const id     = params.get('id');
  if (!id) { window.location.href = 'dashboard.html'; return; }

  const report = getReportById(id);
  if (!report) {
    showToast('البلاغ غير موجود', 'error');
    setTimeout(() => window.location.href = 'dashboard.html', 1500);
    return;
  }

  renderReportDetails(report);
  populateManageForm(report);
  renderActivityLog(report.activityLog || []);
}

function renderReportDetails(report) {
  setText('detailId',       report.id);
  setText('detailType',     report.type);
  setText('detailDate',     formatDate(report.createdAt, true));
  setText('detailUpdated',  formatDate(report.updatedAt, true));

  const statusEl = document.getElementById('detailStatusBadge');
  if (statusEl) statusEl.innerHTML = getStatusBadge(report.status);

  const prioEl = document.getElementById('detailPriorityBadge');
  if (prioEl) prioEl.innerHTML = getPriorityBadge(report.priority);

  const descEl = document.getElementById('detailDesc');
  if (descEl) descEl.textContent = report.description;

  const assignEl = document.getElementById('detailAssigned');
  if (assignEl) assignEl.textContent = report.assignedTo || 'غير محدد';

  const locEl = document.getElementById('detailLocation');
  if (locEl) {
    if (report.lat && report.lng) {
      locEl.innerHTML = `<a href="${buildMapUrl(report.lat, report.lng)}" target="_blank" class="location-link">
        <i class="fas fa-map-marker-alt"></i>${report.lat.toFixed(5)}, ${report.lng.toFixed(5)}
      </a>`;
    } else {
      locEl.innerHTML = '<span style="color:var(--lt-text-dim);font-size:13px">الموقع غير محدد</span>';
    }
  }

  const imgEl = document.getElementById('detailImage');
  if (imgEl) {
    if (report.image) {
      imgEl.innerHTML = `<img src="${report.image}" alt="صورة البلاغ" class="report-image-full" style="cursor:pointer"
        onclick="openFullImage('${report.image}')">`;
    } else {
      imgEl.innerHTML = `<div class="no-image-placeholder">
        <i class="fas fa-image"></i>لم يتم رفع صورة لهذا البلاغ
      </div>`;
    }
  }

  /* Page title */
  const titleEl = document.getElementById('pageTitle');
  if (titleEl) titleEl.textContent = `إدارة البلاغ #${report.id}`;
  document.title = `إدارة البلاغ ${report.id} — بلغنا`;
}

function populateManageForm(report) {
  const statusSel   = document.getElementById('manageStatus');
  const prioritySel = document.getElementById('managePriority');
  const assignedSel = document.getElementById('manageAssigned');
  const notesTa     = document.getElementById('manageNotes');

  /* Populate selects */
  populateStatusSelect(statusSel);
  populatePrioritySelect(prioritySel);
  populateUsersSelect(assignedSel, true);

  if (statusSel)   statusSel.value   = report.status;
  if (prioritySel) prioritySel.value = report.priority;
  if (assignedSel) assignedSel.value = report.assignedTo;
  if (notesTa)     notesTa.value     = report.notes || '';
}

function renderActivityLog(log) {
  const container = document.getElementById('activityLog');
  if (!container) return;

  if (!log || log.length === 0) {
    container.innerHTML = '<div class="empty-activity"><i class="fas fa-history"></i> لا يوجد سجل نشاط بعد</div>';
    return;
  }

  container.innerHTML = `<div class="activity-list">${log.map(entry => `
    <div class="activity-item">
      <div class="activity-dot"><i class="fas fa-circle" style="font-size:6px"></i></div>
      <div class="activity-content">
        <div class="act-action">${entry.action || 'تحديث'}</div>
        <div class="act-meta">
          <span><i class="fas fa-user" style="margin-left:4px"></i>${entry.user || 'النظام'}</span>
          <span><i class="fas fa-clock" style="margin-left:4px"></i>${formatDate(entry.timestamp, true)}</span>
          ${entry.statusChange && entry.statusChange.from
            ? `<span>${entry.statusChange.from} → ${entry.statusChange.to}</span>`
            : entry.statusChange
            ? `<span>الحالة: ${entry.statusChange.to}</span>`
            : ''}
        </div>
        ${entry.note ? `<div class="act-note">${entry.note}</div>` : ''}
        ${entry.image ? `<div style="margin-top:8px">
          <img src="${entry.image}" alt="صورة إتمام" style="max-width:160px;border-radius:8px;cursor:pointer;border:1px solid var(--lt-border)"
            onclick="openFullImage('${entry.image}')">
        </div>` : ''}
      </div>
    </div>
  `).join('')}</div>`;
}

function saveManageForm() {
  const params   = new URLSearchParams(window.location.search);
  const id       = params.get('id');
  const report   = getReportById(id);
  if (!id || !report) return;

  const newStatus   = document.getElementById('manageStatus')?.value;
  const newPriority = document.getElementById('managePriority')?.value;
  const newAssigned = document.getElementById('manageAssigned')?.value;
  const newNotes    = document.getElementById('manageNotes')?.value;
  const compImage   = document.getElementById('completionImagePreview')?.dataset.base64 || null;

  const user = getLoggedUser();
  const userName = user ? user.name : 'مدير';

  /* Build activity log entry */
  const changes = [];
  if (newStatus   !== report.status)    changes.push(`الحالة من "${report.status}" إلى "${newStatus}"`);
  if (newPriority !== report.priority)  changes.push(`الأولوية من "${report.priority}" إلى "${newPriority}"`);
  if (newAssigned !== report.assignedTo) changes.push(`التكليف: ${newAssigned || 'إلغاء التكليف'}`);

  const actionText = changes.length > 0 ? `تم تحديث: ${changes.join('، ')}` : 'تم إضافة ملاحظة';

  const logEntry = {
    timestamp:    new Date().toISOString(),
    action:       actionText,
    user:         userName,
    statusChange: newStatus !== report.status
      ? { from: report.status, to: newStatus }
      : null,
    note:  newNotes && newNotes !== report.notes ? newNotes : null,
    image: compImage
  };

  const updates = {
    status:     newStatus,
    priority:   newPriority,
    assignedTo: newAssigned,
    notes:      newNotes
  };

  if (compImage) updates.completionImage = compImage;

  updateReport(id, updates);
  appendActivityLog(id, logEntry);

  showToast('تم حفظ التغييرات بنجاح', 'success');

  /* Refresh display */
  const updated = getReportById(id);
  renderReportDetails(updated);
  renderActivityLog(updated.activityLog || []);
}

function openFullImage(src) {
  const imgEl = document.getElementById('modalImage');
  if (imgEl) imgEl.src = src;
  const titleEl = document.getElementById('imgModalTitle');
  if (titleEl) titleEl.textContent = 'عرض الصورة';
  openModal('imageModal');
}

/* Completion image upload */
function initCompletionUpload() {
  const input   = document.getElementById('completionImageInput');
  const preview = document.getElementById('completionImagePreview');
  const area    = document.getElementById('completionUploadArea');
  if (!input) return;

  input.addEventListener('change', async () => {
    if (!input.files[0]) return;
    try {
      const b64 = await fileToBase64(input.files[0]);
      if (preview) {
        preview.dataset.base64 = b64;
        preview.innerHTML = `<img src="${b64}" alt="صورة الإتمام" style="max-width:180px;border-radius:8px;margin-top:10px;border:1px solid var(--lt-border)">
          <div style="font-size:12px;color:var(--lt-text-muted);margin-top:6px">✓ تم اختيار الصورة</div>`;
      }
      if (area) area.style.display = 'none';
      showToast('تم اختيار الصورة بنجاح', 'success');
    } catch {
      showToast('تعذر قراءة الملف', 'error');
    }
  });
}

/* ============================================================
   USERS PAGE
   ============================================================ */
function initUsersPage() {
  if (!requireAuth()) return;
  renderUsersList();
}

function renderUsersList() {
  const tbody = document.getElementById('usersTableBody');
  const count = document.getElementById('usersCount');
  if (!tbody) return;

  const users = getUsers();
  if (count) count.textContent = users.length;

  if (users.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5">
      <div class="empty-table"><i class="fas fa-users"></i>لا يوجد موظفون مضافون بعد</div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = users.map(u => `
    <tr>
      <td><span class="table-report-id">${u.id}</span></td>
      <td><strong>${u.name}</strong></td>
      <td>${u.role}</td>
      <td>${u.department}</td>
      <td>
        <div class="table-actions">
          <button class="btn-table-action" style="color:#ef4444" title="حذف الموظف"
            onclick="confirmDeleteUser('${u.id}', '${u.name}')">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

function addUserFromForm() {
  const name   = document.getElementById('userName')?.value.trim();
  const role   = document.getElementById('userRole')?.value.trim();
  const dept   = document.getElementById('userDept')?.value.trim();

  if (!name || !role || !dept) {
    showToast('يرجى تعبئة جميع الحقول', 'error');
    return;
  }

  const user = {
    id:         generateUserId(),
    name,
    role,
    department: dept,
    createdAt:  new Date().toISOString()
  };

  addUser(user);
  showToast(`تمت إضافة ${name} بنجاح`, 'success');

  /* Clear form */
  ['userName','userRole','userDept'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  renderUsersList();
}

function confirmDeleteUser(id, name) {
  if (confirm(`هل أنت متأكد من حذف "${name}"؟`)) {
    deleteUser(id);
    showToast(`تم حذف ${name}`, 'info');
    renderUsersList();
  }
}

/* ============================================================
   EXPORT CSV
   ============================================================ */
function exportCSV() {
  const data = filteredData.length > 0 ? filteredData : getReports();
  const headers = ['رقم البلاغ','النوع','الأولوية','الموظف المكلف','الحالة','تاريخ الإنشاء','الموقع'];
  const rows = data.map(r => [
    r.id,
    r.type,
    r.priority,
    r.assignedTo || '',
    r.status,
    formatDate(r.createdAt),
    r.lat && r.lng ? `${r.lat}, ${r.lng}` : ''
  ]);

  const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `balaghna-reports-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('تم تصدير البيانات بنجاح', 'success');
}
