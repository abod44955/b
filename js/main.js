/* ============================================================
   BALAGHNA - Municipal Reporting Platform
   js/main.js — Shared Utilities & Data Layer
   ============================================================ */

'use strict';

/* ============================================================
   CONSTANTS
   ============================================================ */
const STORAGE = {
  REPORTS: 'mahali_reports',
  USERS:   'mahali_users',
  AUTH:    'mahali_auth'
};

const REPORT_TYPES = [
  { value: 'إنارة عامة',     icon: 'fa-lightbulb',    color: '#f59e0b' },
  { value: 'طرق وأرصفة',    icon: 'fa-road',          color: '#3b82f6' },
  { value: 'نفايات ونظافة', icon: 'fa-trash',         color: '#10b981' },
  { value: 'تسربات مياه',   icon: 'fa-water',         color: '#06b6d4' },
  { value: 'حوادث',          icon: 'fa-car-crash',     color: '#ef4444' },
  { value: 'مخالفات بناء',  icon: 'fa-building',      color: '#8b5cf6' },
  { value: 'حدائق وملاعب',  icon: 'fa-tree',          color: '#22c55e' },
  { value: 'أخرى',           icon: 'fa-exclamation-circle', color: '#64748b' }
];

const STATUSES = [
  { value: 'قيد الانتظار', key: 'pending',  icon: 'fa-clock',         color: '#f59e0b' },
  { value: 'قيد التنفيذ',  key: 'progress', icon: 'fa-spinner',       color: '#3b82f6' },
  { value: 'مكتمل',         key: 'done',     icon: 'fa-check-circle',  color: '#10b981' },
  { value: 'مرفوض',         key: 'rejected', icon: 'fa-times-circle',  color: '#ef4444' }
];

const PRIORITIES = [
  { value: 'منخفضة',  key: 'low',       color: '#10b981' },
  { value: 'متوسطة',  key: 'medium',    color: '#f59e0b' },
  { value: 'عالية',   key: 'high',      color: '#ef4444' },
  { value: 'طارئة',   key: 'emergency', color: '#7c3aed' }
];

/* ============================================================
   DATA LAYER — Reports
   ============================================================ */
function getReports() {
  return JSON.parse(localStorage.getItem(STORAGE.REPORTS) || '[]');
}

function saveReports(reports) {
  localStorage.setItem(STORAGE.REPORTS, JSON.stringify(reports));
}

function getReportById(id) {
  return getReports().find(r => r.id === id) || null;
}

function addReport(report) {
  const reports = getReports();
  reports.unshift(report);
  saveReports(reports);
}

function updateReport(id, changes) {
  const reports = getReports();
  const idx = reports.findIndex(r => r.id === id);
  if (idx === -1) return false;
  reports[idx] = { ...reports[idx], ...changes, updatedAt: new Date().toISOString() };
  saveReports(reports);
  return reports[idx];
}

function appendActivityLog(reportId, entry) {
  const reports = getReports();
  const idx = reports.findIndex(r => r.id === reportId);
  if (idx === -1) return;
  if (!Array.isArray(reports[idx].activityLog)) reports[idx].activityLog = [];
  reports[idx].activityLog.unshift(entry);
  reports[idx].updatedAt = new Date().toISOString();
  saveReports(reports);
}

/* ============================================================
   DATA LAYER — Users
   ============================================================ */
function getUsers() {
  return JSON.parse(localStorage.getItem(STORAGE.USERS) || '[]');
}

function saveUsers(users) {
  localStorage.setItem(STORAGE.USERS, JSON.stringify(users));
}

function addUser(user) {
  const users = getUsers();
  users.push(user);
  saveUsers(users);
}

function deleteUser(id) {
  saveUsers(getUsers().filter(u => u.id !== id));
}

/* ============================================================
   DATA LAYER — Auth
   ============================================================ */
function isLoggedIn() {
  return !!localStorage.getItem(STORAGE.AUTH);
}

function getLoggedUser() {
  return JSON.parse(localStorage.getItem(STORAGE.AUTH) || 'null');
}

function login(username, password) {
  if (username === 'admin' && password === 'admin123') {
    const user = { username: 'admin', name: 'مدير النظام', role: 'مدير' };
    localStorage.setItem(STORAGE.AUTH, JSON.stringify(user));
    return true;
  }
  return false;
}

function logout() {
  localStorage.removeItem(STORAGE.AUTH);
}

/* ============================================================
   UTILITIES — IDs & Dates
   ============================================================ */
function generateReportId() {
  const existing = getReports().map(r => r.id);
  let num = 1001;
  while (existing.includes(`RPT-${num}`)) num++;
  return `RPT-${num}`;
}

function generateUserId() {
  const existing = getUsers().map(u => u.id);
  let num = 1;
  while (existing.includes(`USR-${String(num).padStart(3,'0')}`)) num++;
  return `USR-${String(num).padStart(3,'0')}`;
}

function formatDate(isoString, withTime = false) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  const dateStr = d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
  if (!withTime) return dateStr;
  const timeStr = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  return `${dateStr} – ${timeStr}`;
}

function timeAgo(isoString) {
  if (!isoString) return '';
  const diff = Date.now() - new Date(isoString).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins  < 1)   return 'الآن';
  if (mins  < 60)  return `منذ ${mins} دقيقة`;
  if (hours < 24)  return `منذ ${hours} ساعة`;
  if (days  < 30)  return `منذ ${days} يوم`;
  return formatDate(isoString);
}

/* ============================================================
   UTILITIES — Badge HTML
   ============================================================ */
function getStatusBadge(status) {
  const map = {
    'قيد الانتظار': { cls: 'badge-pending',  icon: 'fa-clock' },
    'قيد التنفيذ':  { cls: 'badge-progress', icon: 'fa-spinner' },
    'مكتمل':         { cls: 'badge-done',     icon: 'fa-check-circle' },
    'مرفوض':         { cls: 'badge-rejected', icon: 'fa-times-circle' }
  };
  const s = map[status] || { cls: 'badge-pending', icon: 'fa-question' };
  return `<span class="badge ${s.cls}"><i class="fas ${s.icon}"></i>${status}</span>`;
}

function getStatusKey(status) {
  const keys = {
    'قيد الانتظار': 'pending',
    'قيد التنفيذ':  'progress',
    'مكتمل':         'done',
    'مرفوض':         'rejected'
  };
  return keys[status] || 'pending';
}

function getPriorityBadge(priority) {
  const map = {
    'منخفضة':  'badge-low',
    'متوسطة':  'badge-medium',
    'عالية':   'badge-high',
    'طارئة':   'badge-emergency'
  };
  const cls = map[priority] || 'badge-medium';
  return `<span class="badge ${cls}">${priority}</span>`;
}

function getPriorityKey(priority) {
  const keys = { 'منخفضة': 'low', 'متوسطة': 'medium', 'عالية': 'high', 'طارئة': 'emergency' };
  return keys[priority] || 'medium';
}

function getTypeIcon(type) {
  const t = REPORT_TYPES.find(r => r.value === type);
  return t ? t.icon : 'fa-exclamation-circle';
}

/* ============================================================
   TOAST NOTIFICATIONS
   ============================================================ */
function showToast(message, type = 'success', duration = 3500) {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info} toast-icon"></i><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove());
  }, duration);
}

/* ============================================================
   MODAL HELPERS
   ============================================================ */
function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove('open');
    document.body.style.overflow = '';
  }
}

/* ============================================================
   LOCATION HELPERS
   ============================================================ */
function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('المتصفح لا يدعم تحديد الموقع'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => reject(new Error('تعذر الحصول على الموقع. تأكد من منح الإذن.'))
    );
  });
}

function buildMapUrl(lat, lng) {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

/* ============================================================
   IMAGE HELPERS
   ============================================================ */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = e => resolve(e.target.result);
    reader.onerror = () => reject(new Error('فشل قراءة الملف'));
    reader.readAsDataURL(file);
  });
}

/* ============================================================
   DEMO DATA INITIALIZATION
   ============================================================ */
function initDemoData() {
  /* Only run once */
  if (getReports().length > 0) return;

  const now   = Date.now();
  const day   = 86400000;

  const makeLog = (action, user, statusFrom, statusTo, note) => ({
    timestamp:    new Date(now - Math.random() * 3 * day).toISOString(),
    action,
    user:         user || 'النظام',
    statusChange: statusFrom ? { from: statusFrom, to: statusTo } : null,
    note:         note || null,
    image:        null
  });

  const demoReports = [
    {
      id:          'RPT-1001',
      type:        'إنارة عامة',
      description: 'عمود الإنارة في تقاطع شارع الملك فهد مع شارع التحلية متعطل منذ أسبوع، يشكل خطرًا على المشاة والسائقين.',
      lat:         24.7136,
      lng:         46.6753,
      image:       null,
      status:      'قيد الانتظار',
      priority:    'متوسطة',
      assignedTo:  '',
      notes:       '',
      createdAt:   new Date(now - 7 * day).toISOString(),
      updatedAt:   new Date(now - 7 * day).toISOString(),
      activityLog: [makeLog('تم استلام البلاغ', 'النظام', null, 'قيد الانتظار', null)]
    },
    {
      id:          'RPT-1002',
      type:        'طرق وأرصفة',
      description: 'حفرة كبيرة في منتصف الطريق بالقرب من مدرسة الأمل، تتسبب في تلف السيارات وقد أدت إلى حادث بسيط.',
      lat:         24.7269,
      lng:         46.6959,
      image:       null,
      status:      'قيد التنفيذ',
      priority:    'عالية',
      assignedTo:  'محمد أحمد',
      notes:       'تم تحديد فريق الإصلاح وسيتم البدء بالعمل خلال 48 ساعة.',
      createdAt:   new Date(now - 5 * day).toISOString(),
      updatedAt:   new Date(now - 2 * day).toISOString(),
      activityLog: [
        makeLog('تم تكليف محمد أحمد بالمتابعة', 'مدير النظام', 'قيد الانتظار', 'قيد التنفيذ', 'تم تحديد فريق الإصلاح وسيتم البدء بالعمل خلال 48 ساعة.'),
        makeLog('تم استلام البلاغ', 'النظام', null, 'قيد الانتظار', null)
      ]
    },
    {
      id:          'RPT-1003',
      type:        'نفايات ونظافة',
      description: 'تراكم النفايات في حاويات الحي منذ أكثر من 10 أيام ولم يتم رفعها مما يسبب روائح كريهة وإزعاجًا للسكان.',
      lat:         24.6877,
      lng:         46.7219,
      image:       null,
      status:      'مكتمل',
      priority:    'منخفضة',
      assignedTo:  'فاطمة علي',
      notes:       'تم رفع النفايات وتنظيف المنطقة بالكامل.',
      createdAt:   new Date(now - 10 * day).toISOString(),
      updatedAt:   new Date(now - 3 * day).toISOString(),
      activityLog: [
        makeLog('تم إغلاق البلاغ كمكتمل', 'فاطمة علي', 'قيد التنفيذ', 'مكتمل', 'تم رفع النفايات وتنظيف المنطقة بالكامل.'),
        makeLog('جاري تنفيذ مهمة التنظيف', 'فاطمة علي', 'قيد الانتظار', 'قيد التنفيذ', null),
        makeLog('تم استلام البلاغ', 'النظام', null, 'قيد الانتظار', null)
      ]
    },
    {
      id:          'RPT-1004',
      type:        'تسربات مياه',
      description: 'تسرب مياه شديد من أنبوب الصرف الرئيسي في شارع الأمير سلطان، المياه تغرق الشارع بالكامل.',
      lat:         24.7009,
      lng:         46.6582,
      image:       null,
      status:      'قيد الانتظار',
      priority:    'طارئة',
      assignedTo:  '',
      notes:       '',
      createdAt:   new Date(now - 1 * day).toISOString(),
      updatedAt:   new Date(now - 1 * day).toISOString(),
      activityLog: [makeLog('تم استلام البلاغ', 'النظام', null, 'قيد الانتظار', null)]
    },
    {
      id:          'RPT-1005',
      type:        'حوادث',
      description: 'تقرير عن حادث سير بسيط في منطقة المربع، لم تقع إصابات ولكن يحتاج لتوجيه مروري.',
      lat:         24.6980,
      lng:         46.7100,
      image:       null,
      status:      'مرفوض',
      priority:    'متوسطة',
      assignedTo:  '',
      notes:       'تم رفض البلاغ: يجب إبلاغ الجهات الأمنية مباشرة في حوادث السير.',
      createdAt:   new Date(now - 6 * day).toISOString(),
      updatedAt:   new Date(now - 5 * day).toISOString(),
      activityLog: [
        makeLog('تم رفض البلاغ', 'مدير النظام', 'قيد الانتظار', 'مرفوض', 'تم رفض البلاغ: يجب إبلاغ الجهات الأمنية مباشرة في حوادث السير.'),
        makeLog('تم استلام البلاغ', 'النظام', null, 'قيد الانتظار', null)
      ]
    },
    {
      id:          'RPT-1006',
      type:        'مخالفات بناء',
      description: 'بناء غير نظامي يتجاوز خط التراجع في حي النزهة، الطابق الثالث مبني بدون ترخيص.',
      lat:         24.7401,
      lng:         46.6832,
      image:       null,
      status:      'قيد الانتظار',
      priority:    'منخفضة',
      assignedTo:  '',
      notes:       '',
      createdAt:   new Date(now - 3 * day).toISOString(),
      updatedAt:   new Date(now - 3 * day).toISOString(),
      activityLog: [makeLog('تم استلام البلاغ', 'النظام', null, 'قيد الانتظار', null)]
    },
    {
      id:          'RPT-1007',
      type:        'إنارة عامة',
      description: 'عدة أعمدة إنارة في حديقة حي الروضة متعطلة منذ أسبوعين، الحديقة مظلمة تمامًا في الليل.',
      lat:         24.7220,
      lng:         46.6440,
      image:       null,
      status:      'قيد التنفيذ',
      priority:    'عالية',
      assignedTo:  'خالد إبراهيم',
      notes:       'تم طلب قطع الغيار وسيتم التركيب خلال أسبوع.',
      createdAt:   new Date(now - 14 * day).toISOString(),
      updatedAt:   new Date(now - 4 * day).toISOString(),
      activityLog: [
        makeLog('تم تكليف خالد إبراهيم', 'مدير النظام', 'قيد الانتظار', 'قيد التنفيذ', 'تم طلب قطع الغيار وسيتم التركيب خلال أسبوع.'),
        makeLog('تم استلام البلاغ', 'النظام', null, 'قيد الانتظار', null)
      ]
    },
    {
      id:          'RPT-1008',
      type:        'طرق وأرصفة',
      description: 'الرصيف المجاور للمدرسة الابتدائية الثالثة مكسور ومنشقق، يشكل خطرًا على الطلاب.',
      lat:         24.6750,
      lng:         46.6900,
      image:       null,
      status:      'مكتمل',
      priority:    'متوسطة',
      assignedTo:  'محمد أحمد',
      notes:       'تم إصلاح الرصيف وصبه من جديد.',
      createdAt:   new Date(now - 20 * day).toISOString(),
      updatedAt:   new Date(now - 8 * day).toISOString(),
      activityLog: [
        makeLog('تم الانتهاء من الإصلاح', 'محمد أحمد', 'قيد التنفيذ', 'مكتمل', 'تم إصلاح الرصيف وصبه من جديد.'),
        makeLog('بدء أعمال الإصلاح', 'محمد أحمد', 'قيد الانتظار', 'قيد التنفيذ', null),
        makeLog('تم استلام البلاغ', 'النظام', null, 'قيد الانتظار', null)
      ]
    },
    {
      id:          'RPT-1009',
      type:        'حدائق وملاعب',
      description: 'ألعاب الحديقة في حي المروج مكسورة وتشكل خطرًا على الأطفال، المرجيحة والزحليقة في وضع سيء.',
      lat:         24.7580,
      lng:         46.7050,
      image:       null,
      status:      'قيد الانتظار',
      priority:    'منخفضة',
      assignedTo:  '',
      notes:       '',
      createdAt:   new Date(now - 2 * day).toISOString(),
      updatedAt:   new Date(now - 2 * day).toISOString(),
      activityLog: [makeLog('تم استلام البلاغ', 'النظام', null, 'قيد الانتظار', null)]
    },
    {
      id:          'RPT-1010',
      type:        'تسربات مياه',
      description: 'تسرب مياه من خط المياه الرئيسي في شارع خالد بن الوليد، تدفق مستمر للمياه منذ ثلاثة أيام.',
      lat:         24.7100,
      lng:         46.6350,
      image:       null,
      status:      'قيد التنفيذ',
      priority:    'طارئة',
      assignedTo:  'نورة سعد',
      notes:       'تم إغلاق الصمام الرئيسي وجاري إصلاح الأنبوب.',
      createdAt:   new Date(now - 3 * day).toISOString(),
      updatedAt:   new Date(now - 1 * day).toISOString(),
      activityLog: [
        makeLog('تم إغلاق الصمام وبدء الإصلاح', 'نورة سعد', 'قيد الانتظار', 'قيد التنفيذ', 'تم إغلاق الصمام الرئيسي وجاري إصلاح الأنبوب.'),
        makeLog('تم استلام البلاغ', 'النظام', null, 'قيد الانتظار', null)
      ]
    }
  ];

  const demoUsers = [
    { id: 'USR-001', name: 'محمد أحمد',    role: 'مهندس صيانة',  department: 'قسم الطرق',    createdAt: new Date(now - 30 * day).toISOString() },
    { id: 'USR-002', name: 'فاطمة علي',     role: 'مشرفة نظافة',  department: 'قسم البيئة',   createdAt: new Date(now - 25 * day).toISOString() },
    { id: 'USR-003', name: 'خالد إبراهيم',  role: 'فني كهرباء',   department: 'قسم الإنارة',  createdAt: new Date(now - 20 * day).toISOString() },
    { id: 'USR-004', name: 'نورة سعد',      role: 'مفتشة مياه',   department: 'قسم المياه',   createdAt: new Date(now - 15 * day).toISOString() }
  ];

  saveReports(demoReports);
  saveUsers(demoUsers);
}

/* ============================================================
   LEAFLET MAP HELPERS
   ============================================================ */
function createLeafletMap(containerId, lat, lng, zoom) {
  const map = L.map(containerId, { zoomControl: true, attributionControl: false }).setView([lat, lng], zoom);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19
  }).addTo(map);
  return map;
}

function createStatusMarker(status) {
  const colors = {
    'قيد الانتظار': '#f59e0b',
    'قيد التنفيذ':  '#3b82f6',
    'مكتمل':         '#10b981',
    'مرفوض':         '#ef4444'
  };
  const color = colors[status] || '#64748b';
  return L.divIcon({
    html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
    className: '',
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  });
}

/* ============================================================
   POPULATE SELECT WITH TYPES / STATUSES / PRIORITIES
   ============================================================ */
function populateTypeSelect(selectEl, includeAll = false) {
  if (!selectEl) return;
  if (includeAll) selectEl.innerHTML = '<option value="">كل الأنواع</option>';
  REPORT_TYPES.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.value;
    opt.textContent = t.value;
    selectEl.appendChild(opt);
  });
}

function populateStatusSelect(selectEl, includeAll = false) {
  if (!selectEl) return;
  if (includeAll) selectEl.innerHTML = '<option value="">كل الحالات</option>';
  STATUSES.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.value;
    opt.textContent = s.value;
    selectEl.appendChild(opt);
  });
}

function populatePrioritySelect(selectEl, includeAll = false) {
  if (!selectEl) return;
  if (includeAll) selectEl.innerHTML = '<option value="">كل الأولويات</option>';
  PRIORITIES.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.value;
    opt.textContent = p.value;
    selectEl.appendChild(opt);
  });
}

function populateUsersSelect(selectEl, includeEmpty = false) {
  if (!selectEl) return;
  const users = getUsers();
  selectEl.innerHTML = includeEmpty ? '<option value="">غير محدد</option>' : '';
  users.forEach(u => {
    const opt = document.createElement('option');
    opt.value = u.name;
    opt.textContent = `${u.name} — ${u.department}`;
    selectEl.appendChild(opt);
  });
}

/* ============================================================
   STARTUP
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initDemoData();

  /* Close modal on overlay click */
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) {
        overlay.classList.remove('open');
        document.body.style.overflow = '';
      }
    });
  });

  /* Header turns solid after scrolling past the hero */
  const header = document.querySelector('.c-header');
  if (header) {
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > 60);
    });
  }
});
