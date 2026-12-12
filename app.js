/* Kiln & Code — Client Leads
   PIN: 1122 (unlock kept in sessionStorage only)
   Data: Vercel Postgres via /api/leads when configured, otherwise
   localStorage key "kiln-code-leads-v1" (local mode fallback).
   No database credentials are in this file — Vercel adds them automatically. */
(function () {
  'use strict';

  var PIN = '1122';
  var STORAGE_KEY = 'kiln-code-leads-v1';
  var UNLOCK_KEY = 'kiln-code-unlocked';

  var SAMPLE_LEADS = [
    {
      id: 'sample-1', name: 'Ayesha Rahman', company: 'Nova Retail Group',
      email: 'ayesha@novaretail.com', phone: '+92 300 1234567',
      service: 'Workflow Automation', type: 'Warm', status: 'Pitched',
      date: '2026-12-05', notes: 'Interested in automating order processing. Follow up with a proposal.', isSample: true
    },
    {
      id: 'sample-2', name: 'Daniel Carter', company: 'BrightPath Logistics',
      email: 'daniel@brightpathlogistics.com', phone: '+1 415 555 0132',
      service: 'CRM Setup & Automation', type: 'Cold', status: 'New Lead',
      date: '2026-12-10', notes: 'Found via LinkedIn. No reply yet — send a second message.', isSample: true
    },
    {
      id: 'sample-3', name: 'Sara Malik', company: 'UrbanNest Realty',
      email: 'sara@urbannest.com', phone: '+92 321 7654321',
      service: 'AI Chatbot & Lead Capture', type: 'Hot', status: 'Follow-up',
      date: '2026-12-08', notes: 'Loved the demo. Wants pricing by Monday — high priority.', isSample: true
    }
  ];

  var FIELDS = ['name', 'company', 'email', 'phone', 'service', 'type', 'status', 'date', 'notes'];
  var HEADERS = ['Client Name', 'Company', 'Email', 'Phone', 'Service Pitched', 'Lead Type', 'Status', 'Date Pitched', 'Notes'];

  // ---------- DOM ----------
  function $(id) { return document.getElementById(id); }
  var lockScreen = $('lockScreen'), app = $('app'), pinForm = $('pinForm'), pinInput = $('pinInput'),
      pinError = $('pinError'), leadsBody = $('leadsBody'), emptyState = $('emptyState'),
      searchInput = $('searchInput'), statusFilter = $('statusFilter'), typeFilter = $('typeFilter'),
      leadModal = $('leadModal'), leadForm = $('leadForm'), formError = $('formError'),
      deleteModal = $('deleteModal'), deleteText = $('deleteText'),
      importFile = $('importFile'), clearSamplesBtn = $('clearSamplesBtn'), sampleNote = $('sampleNote');

  var leads = [];
  var deleteId = null;
  var dbMode = false;
  var syncBadge = null;

  function setBadge() {
    if (!syncBadge) syncBadge = document.getElementById('syncBadge');
    if (!syncBadge) return;
    if (dbMode) {
      syncBadge.textContent = 'Connected: Database';
      syncBadge.className = 'sync-badge sync-sheets';
    } else {
      syncBadge.textContent = 'Local mode — database not connected yet';
      syncBadge.className = 'sync-badge sync-local';
    }
  }

  // ---------- Database API (Vercel Postgres via /api/leads) ----------
  async function apiCall(method, body) {
    var res = await fetch('/api/leads', {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    var data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      var err = new Error((data && data.error) || ('Database request failed (' + res.status + ')'));
      err.code = data && data.code;
      err.status = res.status;
      throw err;
    }
    return data;
  }
  async function loadFromDb() {
    var data = await apiCall('GET');
    if (!data || !Array.isArray(data.leads)) throw new Error('Unexpected database response');
    leads = data.leads.map(function (l) {
      return {
        id: String(l.id), name: l.name || '', company: l.company || '',
        email: l.email || '', phone: l.phone || '', service: l.service || '',
        type: l.type || 'Warm', status: l.status || 'New Lead',
        date: l.date || '', followup: l.followup || '', notes: l.notes || '',
        isSample: false,
      };
    });
    dbMode = true;
    setBadge();
    render();
  }
  async function initLeads() {
    try {
      await loadFromDb();
    } catch (e) {
      // Database not configured / unreachable — fall back to localStorage.
      dbMode = false;
      setBadge();
      loadLeads();
      render();
    }
  }

  // ---------- Storage ----------
  function loadLeads() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        leads = SAMPLE_LEADS.map(function (l) { return Object.assign({}, l); });
        saveLeads();
        return;
      }
      var parsed = JSON.parse(raw);
      leads = Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      leads = [];
    }
  }
  function saveLeads() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(leads)); } catch (e) { /* storage full/blocked */ }
  }
  function uid() { return 'lead-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---------- PIN lock ----------
  function showApp() { lockScreen.hidden = true; app.hidden = false; }
  function showLock() {
    app.hidden = true; lockScreen.hidden = false;
    pinInput.value = ''; pinError.hidden = true;
    setTimeout(function () { pinInput.focus(); }, 50);
  }
  pinForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (pinInput.value.trim() === PIN) {
      try { sessionStorage.setItem(UNLOCK_KEY, '1'); } catch (err) {}
      pinError.hidden = true;
      showApp();
    } else {
      pinError.hidden = false;
      pinInput.value = '';
      pinInput.classList.remove('shake');
      void pinInput.offsetWidth; // restart animation
      pinInput.classList.add('shake');
      pinInput.focus();
    }
  });
  $('lockBtn').addEventListener('click', function () {
    try { sessionStorage.removeItem(UNLOCK_KEY); } catch (err) {}
    showLock();
  });

  // ---------- Rendering ----------
  function statusClass(s) {
    return { 'New Lead': 'badge-new', 'Pitched': 'badge-pitched', 'Follow-up': 'badge-followup', 'Won': 'badge-won', 'Lost': 'badge-lost' }[s] || 'badge-new';
  }
  function typeClass(t) {
    return { 'Cold': 'badge-cold', 'Warm': 'badge-warm', 'Hot': 'badge-hot' }[t] || 'badge-cold';
  }
  function getFiltered() {
    var q = searchInput.value.trim().toLowerCase();
    var st = statusFilter.value, ty = typeFilter.value;
    return leads.filter(function (l) {
      if (st && l.status !== st) return false;
      if (ty && l.type !== ty) return false;
      if (!q) return true;
      return FIELDS.some(function (f) { return String(l[f] || '').toLowerCase().indexOf(q) !== -1; });
    });
  }
  function render() {
    var list = getFiltered();
    var counts = { total: leads.length, 'New Lead': 0, 'Pitched': 0, 'Follow-up': 0, 'Won': 0, 'Lost': 0 };
    leads.forEach(function (l) { if (counts[l.status] !== undefined) counts[l.status]++; });
    $('statTotal').textContent = counts.total;
    $('statNew').textContent = counts['New Lead'];
    $('statPitched').textContent = counts['Pitched'];
    $('statFollowup').textContent = counts['Follow-up'];
    $('statWon').textContent = counts.Won;
    $('statLost').textContent = counts.Lost;

    var hasSamples = leads.some(function (l) { return l.isSample; });
    clearSamplesBtn.hidden = !hasSamples;
    sampleNote.hidden = !hasSamples;
    emptyState.hidden = list.length !== 0;

    leadsBody.innerHTML = list.map(function (l) {
      return '<tr>' +
        '<td class="cell-name">' + esc(l.name) + (l.isSample ? '<span class="sample-badge">Sample</span>' : '') + '</td>' +
        '<td>' + esc(l.company) + '</td>' +
        '<td>' + (l.email ? '<a href="mailto:' + esc(l.email) + '">' + esc(l.email) + '</a>' : '—') + '</td>' +
        '<td>' + esc(l.phone || '—') + '</td>' +
        '<td>' + esc(l.service || '—') + '</td>' +
        '<td><span class="badge ' + typeClass(l.type) + '">' + esc(l.type || '—') + '</span></td>' +
        '<td><span class="badge ' + statusClass(l.status) + '">' + esc(l.status) + '</span></td>' +
        '<td>' + esc(l.date || '—') + '</td>' +
        '<td class="cell-notes">' + esc(l.notes || '—') + '</td>' +
        '<td><div class="row-actions">' +
          '<button class="btn btn-secondary" type="button" data-edit="' + esc(l.id) + '">Edit</button>' +
          '<button class="btn btn-ghost danger" type="button" data-delete="' + esc(l.id) + '">Delete</button>' +
        '</div></td></tr>';
    }).join('');
  }

  [searchInput, statusFilter, typeFilter].forEach(function (el) {
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });

  // Table actions (event delegation)
  leadsBody.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    if (btn.hasAttribute('data-edit')) openModal(btn.getAttribute('data-edit'));
    if (btn.hasAttribute('data-delete')) openDelete(btn.getAttribute('data-delete'));
  });

  // ---------- Add / Edit modal ----------
  function openModal(id) {
    var lead = id ? leads.find(function (l) { return l.id === id; }) : null;
    $('modalTitle').textContent = lead ? 'Edit Lead' : 'Add Lead';
    $('leadId').value = lead ? lead.id : '';
    $('fName').value = lead ? lead.name : '';
    $('fCompany').value = lead ? lead.company : '';
    $('fEmail').value = lead ? lead.email : '';
    $('fPhone').value = lead ? lead.phone : '';
    $('fService').value = lead ? lead.service : '';
    $('fDate').value = lead ? lead.date : '';
    $('fType').value = lead ? lead.type : 'Warm';
    $('fStatus').value = lead ? lead.status : '';
    $('fNotes').value = lead ? lead.notes : '';
    formError.hidden = true;
    leadModal.hidden = false;
    $('fName').focus();
  }
  function closeModal() { leadModal.hidden = true; }
  $('addLeadBtn').addEventListener('click', function () { openModal(null); });
  $('modalClose').addEventListener('click', closeModal);
  $('modalCancel').addEventListener('click', closeModal);
  leadModal.addEventListener('click', function (e) { if (e.target === leadModal) closeModal(); });

  leadForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var name = $('fName').value.trim(), company = $('fCompany').value.trim(), status = $('fStatus').value;
    if (!name || !company || !status) { formError.hidden = false; return; }
    var id = $('leadId').value;
    var data = {
      name: name, company: company,
      email: $('fEmail').value.trim(), phone: $('fPhone').value.trim(),
      service: $('fService').value.trim(), type: $('fType').value,
      status: status, date: $('fDate').value, notes: $('fNotes').value.trim()
    };
    if (dbMode) {
      try {
        if (id) {
          data.id = id;
          var updated = await apiCall('PUT', { lead: data });
          var ex = leads.find(function (l) { return l.id === id; });
          if (ex) Object.assign(ex, updated.lead || data);
          else leads.unshift(updated.lead || data);
        } else {
          var created = await apiCall('POST', { lead: data });
          leads.unshift(created.lead || Object.assign({ id: uid() }, data));
        }
      } catch (err) {
        window.alert('Could not save to the database: ' + err.message + '\nYour change was not saved. Check POSTGRES_SETUP.md, or use Export CSV as a backup.');
        return;
      }
      render(); closeModal(); return;
    }
    if (id) {
      var existing = leads.find(function (l) { return l.id === id; });
      if (existing) Object.assign(existing, data);
    } else {
      data.id = uid();
      leads.unshift(data);
    }
    saveLeads(); render(); closeModal();
  });

  // ---------- Delete ----------
  function openDelete(id) {
    var lead = leads.find(function (l) { return l.id === id; });
    if (!lead) return;
    deleteId = id;
    deleteText.textContent = '“' + lead.name + '” from ' + lead.company + ' will be permanently removed. This cannot be undone.';
    deleteModal.hidden = false;
  }
  $('deleteCancel').addEventListener('click', function () { deleteModal.hidden = true; deleteId = null; });
  deleteModal.addEventListener('click', function (e) { if (e.target === deleteModal) { deleteModal.hidden = true; deleteId = null; } });
  $('deleteConfirm').addEventListener('click', async function () {
    if (!deleteId) { deleteModal.hidden = true; return; }
    var idToDelete = deleteId;
    deleteId = null; deleteModal.hidden = true;
    if (dbMode) {
      try {
        await apiCall('DELETE', { id: idToDelete });
        leads = leads.filter(function (l) { return l.id !== idToDelete; });
      } catch (err) {
        window.alert('Could not delete from the database: ' + err.message);
        return;
      }
      render(); return;
    }
    leads = leads.filter(function (l) { return l.id !== idToDelete; });
    saveLeads(); render();
  });

  // ---------- Clear samples ----------
  clearSamplesBtn.addEventListener('click', async function () {
    if (!window.confirm('Remove all sample leads? Your own leads will not be affected.')) return;
    var samples = leads.filter(function (l) { return l.isSample; });
    if (dbMode) {
      for (var i = 0; i < samples.length; i++) {
        try { await apiCall('DELETE', { id: samples[i].id }); } catch (err) { /* keep going */ }
      }
      try { await loadFromDb(); } catch (err) { /* fall through */ }
    }
    leads = leads.filter(function (l) { return !l.isSample; });
    saveLeads(); render();
  });

  // ---------- Export / Import ----------
  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  $('exportCsvBtn').addEventListener('click', function () {
    var rows = [HEADERS.join(',')];
    leads.forEach(function (l) {
      rows.push(FIELDS.map(function (f) { return csvCell(l[f]); }).join(','));
    });
    // BOM so Excel / Google Sheets open UTF-8 correctly
    download('kiln-code-leads.csv', '﻿' + rows.join('\r\n'), 'text/csv;charset=utf-8');
  });
  $('exportJsonBtn').addEventListener('click', function () {
    download('kiln-code-leads.json', JSON.stringify(leads, null, 2), 'application/json');
  });
  $('importCsvBtn').addEventListener('click', function () { importFile.click(); });
  importFile.addEventListener('change', function () {
    var file = importFile.files && importFile.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = async function () {
      try {
        var imported = parseCsv(String(reader.result || ''));
        if (imported.length === 0) { window.alert('No valid leads found in that CSV.'); return; }
        if (dbMode) {
          var okCount = 0;
          for (var i = 0; i < imported.length; i++) {
            try { await apiCall('POST', { lead: imported[i] }); okCount++; } catch (err) { /* skip failed row */ }
          }
          try { await loadFromDb(); } catch (err) { /* keep local list */ }
          window.alert(okCount + ' of ' + imported.length + ' lead(s) imported to the database.');
          return;
        }
        imported.forEach(function (l) { l.id = uid(); leads.push(l); });
        saveLeads(); render();
        window.alert(imported.length + ' lead(s) imported.');
      } catch (err) { window.alert('Could not import that CSV. Please check the file format.'); }
    };
    reader.readAsText(file);
    importFile.value = '';
  });

  // Minimal CSV parser: handles quoted fields, commas and escaped quotes.
  function parseCsv(text) {
    var rows = [], row = [], field = '', inQuotes = false;
    var clean = text.replace(/^\uFEFF/, '');
    for (var i = 0; i < clean.length; i++) {
      var c = clean[i];
      if (inQuotes) {
        if (c === '"') {
          if (clean[i + 1] === '"') { field += '"'; i++; } else { inQuotes = false; }
        } else { field += c; }
      } else if (c === '"') { inQuotes = true; }
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && clean[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else { field += c; }
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    if (rows.length < 2) return [];
    var header = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    function col(names) {
      for (var k = 0; k < names.length; k++) {
        var idx = header.indexOf(names[k]);
        if (idx !== -1) return idx;
      }
      return -1;
    }
    var idx = {
      name: col(['client name', 'name']), company: col(['company']),
      email: col(['email']), phone: col(['phone']),
      service: col(['service pitched', 'service']), type: col(['lead type', 'type']),
      status: col(['status']), date: col(['date pitched', 'date']), notes: col(['notes'])
    };
    var out = [];
    rows.slice(1).forEach(function (r) {
      var get = function (i) { return i === -1 ? '' : (r[i] || '').trim(); };
      var name = get(idx.name), company = get(idx.company);
      if (!name || !company) return;
      var status = get(idx.status) || 'New Lead';
      out.push({
        name: name, company: company, email: get(idx.email), phone: get(idx.phone),
        service: get(idx.service), type: get(idx.type) || 'Warm',
        status: ['New Lead', 'Pitched', 'Follow-up', 'Won', 'Lost'].indexOf(status) !== -1 ? status : 'New Lead',
        date: get(idx.date), notes: get(idx.notes)
      });
    });
    return out;
  }

  // Escape closes modals
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); deleteModal.hidden = true; deleteId = null; }
  });

  // ---------- Init ----------
  // Try the database first; fall back to localStorage if it is not configured.
  setBadge();
  initLeads();
  var unlocked = false;
  try { unlocked = sessionStorage.getItem(UNLOCK_KEY) === '1'; } catch (err) {}
  if (unlocked) showApp(); else showLock();
})();
