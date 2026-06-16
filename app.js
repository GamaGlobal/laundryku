// ── Data ─────────────────────────────────────────────────────────────────────
let orders   = JSON.parse(localStorage.getItem('lk_orders')   || '[]');
let materials= JSON.parse(localStorage.getItem('lk_materials')|| '[]');
let usageLogs= JSON.parse(localStorage.getItem('lk_usage')    || '[]');

const PRICES = { cuci_setrika:7000, cuci_lipat:5000, setrika:4000, express:12000 };
const LABELS  = { cuci_setrika:'Cuci + Setrika', cuci_lipat:'Cuci + Lipat', setrika:'Setrika Saja', express:'Express' };

function save() {
  localStorage.setItem('lk_orders',    JSON.stringify(orders));
  localStorage.setItem('lk_materials', JSON.stringify(materials));
  localStorage.setItem('lk_usage',     JSON.stringify(usageLogs));
}

function fmt(n) {
  return 'Rp ' + Math.round(n).toLocaleString('id-ID');
}

function today() {
  return new Date().toISOString().split('T')[0];
}

// ── Navigation ────────────────────────────────────────────────────────────────
const PAGES = ['dashboard','pesanan','bahan','laporan'];

function showPage(p) {
  PAGES.forEach(id => {
    document.getElementById('page-'+id).classList.toggle('active', id===p);
  });
  document.querySelectorAll('.nav-btn').forEach((btn, i) => {
    btn.classList.toggle('active', PAGES[i]===p);
  });
  document.getElementById('main-nav').classList.remove('open');
  if (p==='dashboard') renderDashboard();
  if (p==='pesanan')   renderOrders();
  if (p==='bahan')     renderMaterials();
}

function toggleMenu() {
  document.getElementById('main-nav').classList.toggle('open');
}

// ── Orders ────────────────────────────────────────────────────────────────────
document.getElementById('o-weight') .addEventListener('input', previewOrder);
document.getElementById('o-service').addEventListener('change', previewOrder);
document.getElementById('o-disc')   .addEventListener('input', previewOrder);

function previewOrder() {
  const w = parseFloat(document.getElementById('o-weight').value) || 0;
  const s = document.getElementById('o-service').value;
  const d = parseFloat(document.getElementById('o-disc').value) || 0;
  const el = document.getElementById('o-preview');
  if (w > 0) {
    const t = Math.max(0, w * PRICES[s] - d);
    el.textContent = 'Total: ' + fmt(t);
  } else {
    el.textContent = '';
  }
}

function addOrder() {
  const name  = document.getElementById('o-name').value.trim();
  const phone = document.getElementById('o-phone').value.trim();
  const svc   = document.getElementById('o-service').value;
  const w     = parseFloat(document.getElementById('o-weight').value);
  const disc  = parseFloat(document.getElementById('o-disc').value) || 0;

  if (!name || !w) { alert('Nama pelanggan dan berat wajib diisi!'); return; }

  const total = Math.max(0, w * PRICES[svc] - disc);
  orders.unshift({ id: Date.now(), name, phone, service: svc, weight: w, discount: disc, total, status: 'pending', date: today() });
  save();
  renderOrders();
  ['o-name','o-phone','o-weight','o-disc'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('o-preview').textContent = '';
}

function renderOrders() {
  const filter = document.getElementById('filter-status').value;
  const list = filter === 'all' ? orders : orders.filter(o => o.status === filter);
  const tb = document.getElementById('orders-table');
  if (!list.length) {
    tb.innerHTML = '<tr><td colspan="7" class="empty">Belum ada pesanan</td></tr>';
    return;
  }
  tb.innerHTML = list.map((o, i) => `
    <tr>
      <td style="color:var(--gray-400)">${i+1}</td>
      <td>
        <div style="font-weight:600">${o.name}</div>
        <div style="font-size:11px;color:var(--gray-400)">${o.phone||'-'}</div>
      </td>
      <td>${LABELS[o.service]}</td>
      <td>${o.weight} kg</td>
      <td style="font-weight:600">${fmt(o.total)}</td>
      <td><span class="badge badge-${o.status==='done'?'done':o.status==='cancel'?'cancel':'pending'}">${o.status==='done'?'Selesai':o.status==='cancel'?'Dibatal':'Menunggu'}</span></td>
      <td>
        <div class="row-actions">
          ${o.status==='pending' ? `<button class="btn btn-sm" onclick="setStatus(${o.id},'done')">✓ Selesai</button>` : ''}
          ${o.status==='pending' ? `<button class="btn btn-danger btn-sm" onclick="setStatus(${o.id},'cancel')">Batal</button>` : ''}
          <button class="btn btn-danger btn-sm" onclick="delOrder(${o.id})">🗑</button>
        </div>
      </td>
    </tr>`).join('');
}

function setStatus(id, s) {
  orders = orders.map(o => o.id===id ? {...o, status:s} : o);
  save(); renderOrders();
}

function delOrder(id) {
  if (confirm('Hapus pesanan ini?')) {
    orders = orders.filter(o => o.id !== id);
    save(); renderOrders();
  }
}

// ── Materials ─────────────────────────────────────────────────────────────────
function addMaterial() {
  const name  = document.getElementById('b-name').value.trim();
  const stock = parseFloat(document.getElementById('b-stock').value);
  const unit  = document.getElementById('b-unit').value.trim();
  const price = parseFloat(document.getElementById('b-price').value) || 0;
  const min   = parseFloat(document.getElementById('b-min').value) || 0;

  if (!name || isNaN(stock)) { alert('Nama dan stok wajib diisi!'); return; }

  const idx = materials.findIndex(m => m.name.toLowerCase() === name.toLowerCase());
  if (idx >= 0) {
    materials[idx] = { ...materials[idx], stock, unit, price, min };
  } else {
    materials.push({ id: Date.now(), name, stock, unit, price, min });
  }
  save(); renderMaterials();
  ['b-name','b-stock','b-unit','b-price','b-min'].forEach(id => document.getElementById(id).value = '');
}

function renderMaterials() {
  const tb  = document.getElementById('materials-table');
  const em  = document.getElementById('materials-empty');
  const sel = document.getElementById('u-mat');

  sel.innerHTML = materials.map(m =>
    `<option value="${m.id}">${m.name} (${m.stock} ${m.unit})</option>`).join('');

  if (!materials.length) { tb.innerHTML = ''; em.style.display = 'block'; return; }
  em.style.display = 'none';

  tb.innerHTML = materials.map(m => {
    const low = m.stock <= m.min;
    return `<tr>
      <td style="font-weight:600">${m.name}</td>
      <td class="${low?'stock-low':''}">${m.stock}</td>
      <td style="color:var(--gray-400)">${m.unit}</td>
      <td>${fmt(m.price)}</td>
      <td>${fmt(m.stock * m.price)}</td>
      <td><span class="badge badge-${low?'low':'ok'}">${low?'Hampir habis':'Aman'}</span></td>
      <td><button class="btn btn-danger btn-sm" onclick="delMat(${m.id})">🗑</button></td>
    </tr>`;
  }).join('');
}

function useMaterial() {
  const id  = parseInt(document.getElementById('u-mat').value);
  const qty = parseFloat(document.getElementById('u-qty').value);
  if (!id || !qty) { alert('Pilih bahan dan isi jumlah!'); return; }

  const idx = materials.findIndex(m => m.id === id);
  if (idx < 0) return;
  if (materials[idx].stock < qty) { alert('Stok tidak cukup!'); return; }

  materials[idx].stock = parseFloat((materials[idx].stock - qty).toFixed(2));
  usageLogs.push({ matId: id, matName: materials[idx].name, qty, unit: materials[idx].unit, price: materials[idx].price, date: today() });
  save(); renderMaterials();
  document.getElementById('u-qty').value = '';
}

function delMat(id) {
  if (confirm('Hapus bahan ini?')) {
    materials = materials.filter(m => m.id !== id);
    save(); renderMaterials();
  }
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function renderDashboard() {
  const todayOrders = orders.filter(o => o.date === today());
  const pendapatan  = orders.filter(o => o.status==='done').reduce((s,o) => s+o.total, 0);
  const totalBahan  = materials.reduce((s,m) => s + m.stock*m.price, 0);
  const totalPakai  = usageLogs.reduce((s,u) => s + u.qty*u.price, 0);
  const laba = pendapatan - totalPakai;

  document.getElementById('dash-metrics').innerHTML = `
    <div class="metric">
      <div class="metric-label">Total Pendapatan</div>
      <div class="metric-value green">${fmt(pendapatan)}</div>
    </div>
    <div class="metric">
      <div class="metric-label">Estimasi Laba</div>
      <div class="metric-value ${laba>=0?'green':'red'}">${fmt(laba)}</div>
    </div>
    <div class="metric">
      <div class="metric-label">Pesanan Hari Ini</div>
      <div class="metric-value blue">${todayOrders.length}</div>
    </div>
    <div class="metric">
      <div class="metric-label">Nilai Stok Bahan</div>
      <div class="metric-value">${fmt(totalBahan)}</div>
    </div>`;

  const recent = orders.slice(0, 5);
  const tb = document.getElementById('dash-orders');
  tb.innerHTML = !recent.length
    ? '<tr><td colspan="5" class="empty">Belum ada pesanan</td></tr>'
    : recent.map(o => `<tr>
        <td>${o.name}</td>
        <td>${LABELS[o.service]}</td>
        <td>${o.weight} kg</td>
        <td style="font-weight:600">${fmt(o.total)}</td>
        <td><span class="badge badge-${o.status==='done'?'done':o.status==='cancel'?'cancel':'pending'}">${o.status==='done'?'Selesai':o.status==='cancel'?'Dibatal':'Menunggu'}</span></td>
      </tr>`).join('');

  const lowMats = materials.filter(m => m.stock <= m.min);
  document.getElementById('dash-low-stock').innerHTML = !lowMats.length
    ? '<p style="font-size:13px;color:var(--gray-400)">✓ Semua stok aman</p>'
    : lowMats.map(m => `
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--gray-100);font-size:13px">
          <span>${m.name}</span>
          <span class="stock-low">Sisa ${m.stock} ${m.unit}</span>
        </div>`).join('');
}

// ── Report ────────────────────────────────────────────────────────────────────
function renderReport() {
  const from = document.getElementById('r-from').value;
  const to   = document.getElementById('r-to').value;
  if (!from || !to) { alert('Pilih rentang tanggal!'); return; }

  const filtered = orders.filter(o => o.date >= from && o.date <= to);
  const done     = filtered.filter(o => o.status==='done');
  const pending  = filtered.filter(o => o.status==='pending');
  const cancel   = filtered.filter(o => o.status==='cancel');
  const pendapatan   = done.reduce((s,o) => s+o.total, 0);
  const usagePeriod  = usageLogs.filter(u => u.date >= from && u.date <= to);
  const biayaBahan   = usagePeriod.reduce((s,u) => s + u.qty*u.price, 0);
  const laba = pendapatan - biayaBahan;
  const margin = pendapatan > 0 ? Math.round(laba / pendapatan * 100) : 0;

  document.getElementById('report-content').innerHTML = `
    <div class="metrics">
      <div class="metric"><div class="metric-label">Pesanan Masuk</div><div class="metric-value">${filtered.length}</div></div>
      <div class="metric"><div class="metric-label">Selesai</div><div class="metric-value green">${done.length}</div></div>
      <div class="metric"><div class="metric-label">Menunggu</div><div class="metric-value blue">${pending.length}</div></div>
      <div class="metric"><div class="metric-label">Dibatalkan</div><div class="metric-value red">${cancel.length}</div></div>
    </div>
    <div class="card">
      <div class="card-title">Ringkasan keuangan</div>
      <table class="report-summary">
        <tr><td>Total pendapatan</td><td style="text-align:right;font-weight:600;color:var(--green)">${fmt(pendapatan)}</td></tr>
        <tr><td>Total biaya bahan baku</td><td style="text-align:right;font-weight:600;color:var(--red)">${fmt(biayaBahan)}</td></tr>
        <tr class="total"><td>Estimasi laba bersih</td><td style="text-align:right;color:${laba>=0?'var(--green)':'var(--red)'}">${fmt(laba)}</td></tr>
      </table>
      <div class="${laba>=0?'profit-bar':'loss-bar'}">
        ${laba>=0 ? `Margin laba: <strong>${margin}%</strong>` : 'Biaya bahan melebihi pendapatan. Tinjau harga layanan atau efisiensi pemakaian bahan.'}
      </div>
    </div>
    <div class="card">
      <div class="card-title">Pemakaian bahan baku</div>
      ${!usagePeriod.length
        ? '<p class="empty">Tidak ada catatan pemakaian di periode ini.</p>'
        : '<div class="table-wrap"><table><thead><tr><th>Bahan</th><th>Jumlah</th><th>Biaya</th><th>Tanggal</th></tr></thead><tbody>'
          + usagePeriod.map(u => `<tr><td>${u.matName}</td><td>${u.qty} ${u.unit}</td><td>${fmt(u.qty*u.price)}</td><td style="color:var(--gray-400)">${u.date}</td></tr>`).join('')
          + '</tbody></table></div>'}
    </div>
    <div class="card">
      <div class="card-title">Detail pesanan periode ini</div>
      ${!filtered.length
        ? '<p class="empty">Tidak ada pesanan di periode ini.</p>'
        : '<div class="table-wrap"><table><thead><tr><th>Pelanggan</th><th>Layanan</th><th>Berat</th><th>Total</th><th>Status</th></tr></thead><tbody>'
          + filtered.map(o => `<tr><td>${o.name}</td><td>${LABELS[o.service]}</td><td>${o.weight} kg</td><td>${fmt(o.total)}</td><td><span class="badge badge-${o.status==='done'?'done':o.status==='cancel'?'cancel':'pending'}">${o.status==='done'?'Selesai':o.status==='cancel'?'Dibatal':'Menunggu'}</span></td></tr>`).join('')
          + '</tbody></table></div>'}
    </div>`;
}

// ── Init ──────────────────────────────────────────────────────────────────────
const todayStr = today();
document.getElementById('r-from').value = todayStr.slice(0,7) + '-01';
document.getElementById('r-to').value   = todayStr;
renderDashboard();
