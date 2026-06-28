(function () {
  const CATEGORIES_GASTO = ['Vivienda', 'Alimentación', 'Transporte', 'Salud', 'Ocio', 'Educación', 'Servicios', 'Otros'];
  const CATEGORIES_INGRESO = ['Salario', 'Freelance', 'Inversiones', 'Regalo', 'Otros'];
  const STORAGE_KEY = 'tablero_financiero_movimientos';

  let movimientos = [];
  let currentType = 'ingreso';
  let charts = {};
  let selectedEstadoMonth = null;

  function fmt(n) {
    return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(Math.round(n));
  }

  function uid() {
    return 'm_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function formatDate(d) {
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  }

  function monthKey(d) {
    return d.slice(0, 7); // YYYY-MM
  }

  function monthLabel(key) {
    const [y, m] = key.split('-');
    const dt = new Date(parseInt(y), parseInt(m) - 1, 1);
    return dt.toLocaleDateString('es-CO', { month: 'short', year: '2-digit' });
  }

  function monthLabelFull(key) {
    const [y, m] = key.split('-');
    const dt = new Date(parseInt(y), parseInt(m) - 1, 1);
    const s = dt.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // --- Persistencia con localStorage ---
  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      movimientos = raw ? JSON.parse(raw) : [];
    } catch (e) {
      movimientos = [];
    }
    render();
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(movimientos));
    } catch (e) {
      console.error('Error guardando en localStorage', e);
    }
  }

  // --- Modal ---
  function populateCategorySelect() {
    const sel = document.getElementById('input-category');
    const cats = currentType === 'ingreso' ? CATEGORIES_INGRESO : CATEGORIES_GASTO;
    sel.innerHTML = cats.map((c) => `<option value="${c}">${c}</option>`).join('');
  }

  function openModal() {
    document.getElementById('modal-overlay').style.display = 'block';
    document.getElementById('input-desc').value = '';
    document.getElementById('input-amount').value = '';
    document.getElementById('input-date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('form-error').style.display = 'none';
    setType('ingreso');
  }

  function closeModal() {
    document.getElementById('modal-overlay').style.display = 'none';
  }

  function setType(t) {
    currentType = t;
    document.getElementById('type-ingreso').classList.toggle('active', t === 'ingreso');
    document.getElementById('type-gasto').classList.toggle('active', t === 'gasto');
    populateCategorySelect();
  }

  document.getElementById('btn-add').addEventListener('click', openModal);
  document.getElementById('btn-close').addEventListener('click', closeModal);
  document.getElementById('btn-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', function (e) {
    if (e.target.id === 'modal-overlay' || e.target.classList.contains('modal-backdrop')) closeModal();
  });
  document.getElementById('type-ingreso').addEventListener('click', () => setType('ingreso'));
  document.getElementById('type-gasto').addEventListener('click', () => setType('gasto'));

  document.getElementById('btn-save').addEventListener('click', function () {
    const desc = document.getElementById('input-desc').value.trim();
    const amount = parseFloat(document.getElementById('input-amount').value);
    const category = document.getElementById('input-category').value;
    const date = document.getElementById('input-date').value;
    const errEl = document.getElementById('form-error');

    if (!desc || !amount || amount <= 0 || !date) {
      errEl.textContent = 'Completa descripción, monto válido y fecha.';
      errEl.style.display = 'block';
      return;
    }

    movimientos.push({ id: uid(), type: currentType, desc, amount, category, date });
    saveData();
    closeModal();
    render();
  });

  function deleteMov(id) {
    movimientos = movimientos.filter((m) => m.id !== id);
    saveData();
    render();
  }

  // --- Tabs ---
  document.getElementById('tab-resumen').addEventListener('click', () => switchTab('resumen'));
  document.getElementById('tab-estado').addEventListener('click', () => switchTab('estado'));
  document.getElementById('tab-movimientos').addEventListener('click', () => switchTab('movimientos'));

  function switchTab(tab) {
    document.getElementById('tab-resumen').classList.toggle('active', tab === 'resumen');
    document.getElementById('tab-estado').classList.toggle('active', tab === 'estado');
    document.getElementById('tab-movimientos').classList.toggle('active', tab === 'movimientos');
    document.getElementById('view-resumen').style.display = tab === 'resumen' ? 'block' : 'none';
    document.getElementById('view-estado').style.display = tab === 'estado' ? 'block' : 'none';
    document.getElementById('view-movimientos').style.display = tab === 'movimientos' ? 'block' : 'none';
  }

  document.getElementById('estado-month-select').addEventListener('change', function (e) {
    selectedEstadoMonth = e.target.value;
    renderEstado();
  });

  // --- Render principal ---
  function render() {
    renderMetrics();
    renderMovList();
    renderCharts();
    renderEstado();
  }

  function renderMetrics() {
    const ingresos = movimientos.filter((m) => m.type === 'ingreso').reduce((s, m) => s + m.amount, 0);
    const gastos = movimientos.filter((m) => m.type === 'gasto').reduce((s, m) => s + m.amount, 0);
    const balance = ingresos - gastos;
    const el = document.getElementById('metric-cards');
    el.innerHTML = `
      <div class="metric-card">
        <p class="metric-label">Ingresos totales</p>
        <p class="metric-value text-success">$${fmt(ingresos)}</p>
      </div>
      <div class="metric-card">
        <p class="metric-label">Gastos totales</p>
        <p class="metric-value text-danger">$${fmt(gastos)}</p>
      </div>
      <div class="metric-card">
        <p class="metric-label">Balance</p>
        <p class="metric-value">$${fmt(balance)}</p>
      </div>
    `;
  }

  function renderMovList() {
    const list = document.getElementById('mov-list');
    const empty = document.getElementById('empty-state');
    if (movimientos.length === 0) {
      empty.style.display = 'block';
      list.innerHTML = '';
      return;
    }
    empty.style.display = 'none';
    const sorted = [...movimientos].sort((a, b) => new Date(b.date) - new Date(a.date));
    list.innerHTML = sorted
      .map(
        (m) => `
      <div class="mov-row">
        <div class="mov-row-left">
          <i class="ti ${m.type === 'ingreso' ? 'ti-arrow-up-right' : 'ti-arrow-down-right'} mov-icon ${m.type === 'ingreso' ? 'text-success' : 'text-danger'}" aria-hidden="true"></i>
          <div>
            <p class="mov-desc">${escapeHtml(m.desc)}</p>
            <p class="mov-meta">${escapeHtml(m.category)} · ${formatDate(m.date)}</p>
          </div>
        </div>
        <div class="mov-row-right">
          <p class="mov-amount ${m.type === 'ingreso' ? 'text-success' : 'text-danger'}">${m.type === 'ingreso' ? '+' : '-'}$${fmt(m.amount)}</p>
          <button class="delbtn" aria-label="Eliminar" data-id="${m.id}"><i class="ti ti-trash" aria-hidden="true"></i></button>
        </div>
      </div>
    `
      )
      .join('');
    list.querySelectorAll('.delbtn').forEach((btn) => {
      btn.addEventListener('click', () => deleteMov(btn.getAttribute('data-id')));
    });
  }

  function renderEstado() {
    const monthsSet = new Set(movimientos.map((m) => monthKey(m.date)));
    const months = [...monthsSet].sort().reverse();
    const sel = document.getElementById('estado-month-select');

    if (months.length === 0) {
      sel.innerHTML = '<option value="">Sin datos</option>';
      document.getElementById('estado-content').style.display = 'none';
      document.getElementById('estado-empty').style.display = 'block';
      return;
    }

    if (!selectedEstadoMonth || !months.includes(selectedEstadoMonth)) {
      selectedEstadoMonth = months[0];
    }
    sel.innerHTML = months
      .map((mk) => `<option value="${mk}" ${mk === selectedEstadoMonth ? 'selected' : ''}>${monthLabelFull(mk)}</option>`)
      .join('');

    const monthMovs = movimientos.filter((m) => monthKey(m.date) === selectedEstadoMonth);
    if (monthMovs.length === 0) {
      document.getElementById('estado-content').style.display = 'none';
      document.getElementById('estado-empty').style.display = 'block';
      return;
    }
    document.getElementById('estado-content').style.display = 'block';
    document.getElementById('estado-empty').style.display = 'none';

    const ingresosByCat = {};
    const gastosByCat = {};
    monthMovs.forEach((m) => {
      const bucket = m.type === 'ingreso' ? ingresosByCat : gastosByCat;
      bucket[m.category] = (bucket[m.category] || 0) + m.amount;
    });

    const totalIngresos = Object.values(ingresosByCat).reduce((s, v) => s + v, 0);
    const totalGastos = Object.values(gastosByCat).reduce((s, v) => s + v, 0);
    const neto = totalIngresos - totalGastos;
    const margen = totalIngresos > 0 ? Math.round((neto / totalIngresos) * 100) : 0;

    function rowsHtml(byCat) {
      const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
      if (entries.length === 0) return '<tr><td class="estado-cat-name">Sin movimientos</td><td></td></tr>';
      return entries
        .map(([cat, val]) => `<tr><td class="estado-cat-name">${escapeHtml(cat)}</td><td>$${fmt(val)}</td></tr>`)
        .join('');
    }

    document.getElementById('estado-ingresos-rows').innerHTML = rowsHtml(ingresosByCat);
    document.getElementById('estado-gastos-rows').innerHTML = rowsHtml(gastosByCat);
    document.getElementById('estado-total-ingresos').textContent = '$' + fmt(totalIngresos);
    document.getElementById('estado-total-gastos').textContent = '$' + fmt(totalGastos);

    const netoEl = document.getElementById('estado-neto');
    netoEl.textContent = (neto >= 0 ? '$' : '-$') + fmt(Math.abs(neto));
    netoEl.classList.remove('text-success', 'text-danger');
    netoEl.classList.add(neto >= 0 ? 'text-success' : 'text-danger');

    document.getElementById('estado-margen').textContent = margen + '%';
  }

  function renderCharts() {
    Object.values(charts).forEach((c) => c.destroy());
    charts = {};

    const isDark = matchMedia('(prefers-color-scheme: dark)').matches;
    const muted = '#898781';
    const grid = isDark ? '#2c2c2a' : '#e1e0d9';

    // Bar: ingresos vs gastos por mes
    const monthsSet = new Set(movimientos.map((m) => monthKey(m.date)));
    const months = [...monthsSet].sort();
    const ingByMonth = months.map((mk) =>
      movimientos.filter((m) => m.type === 'ingreso' && monthKey(m.date) === mk).reduce((s, m) => s + m.amount, 0)
    );
    const gasByMonth = months.map((mk) =>
      movimientos.filter((m) => m.type === 'gasto' && monthKey(m.date) === mk).reduce((s, m) => s + m.amount, 0)
    );

    charts.bar = new Chart(document.getElementById('chart-bar'), {
      type: 'bar',
      data: {
        labels: months.map(monthLabel),
        datasets: [
          { label: 'Ingresos', data: ingByMonth, backgroundColor: '#1baf7a', borderRadius: 4 },
          { label: 'Gastos', data: gasByMonth, backgroundColor: '#e34948', borderRadius: 4 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: { color: muted, font: { size: 11 } } },
          y: { grid: { color: grid }, ticks: { color: muted, font: { size: 11 }, callback: (v) => '$' + fmt(v) } },
        },
        plugins: { legend: { display: false } },
      },
    });

    // Pie: gastos por categoria
    const gastosCat = {};
    movimientos.filter((m) => m.type === 'gasto').forEach((m) => {
      gastosCat[m.category] = (gastosCat[m.category] || 0) + m.amount;
    });
    const catLabels = Object.keys(gastosCat);
    const catValues = Object.values(gastosCat);
    const palette = ['#2a78d6', '#1baf7a', '#eda100', '#008300', '#4a3aa7', '#e34948', '#e87ba4', '#eb6834'];
    const totalGastosAll = catValues.reduce((s, v) => s + v, 0);

    charts.pie = new Chart(document.getElementById('chart-pie'), {
      type: 'doughnut',
      data: {
        labels: catLabels,
        datasets: [
          {
            data: catValues,
            backgroundColor: palette.slice(0, catLabels.length),
            borderColor: isDark ? '#1a1a19' : '#fcfcfb',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
      },
    });

    const legendEl = document.getElementById('pie-legend');
    if (catLabels.length === 0) {
      legendEl.innerHTML = '<span>Sin gastos registrados</span>';
    } else {
      legendEl.innerHTML = catLabels
        .map((c, i) => {
          const pct = totalGastosAll > 0 ? Math.round((catValues[i] / totalGastosAll) * 100) : 0;
          return `<span class="legend-item"><span class="legend-dot" style="background:${palette[i]}"></span>${escapeHtml(c)} ${pct}%</span>`;
        })
        .join('');
    }

    // Line: balance acumulado
    const sortedMovs = [...movimientos].sort((a, b) => new Date(a.date) - new Date(b.date));
    let running = 0;
    const lineLabels = [];
    const lineData = [];
    sortedMovs.forEach((m) => {
      running += m.type === 'ingreso' ? m.amount : -m.amount;
      lineLabels.push(formatDate(m.date));
      lineData.push(Math.round(running));
    });

    charts.line = new Chart(document.getElementById('chart-line'), {
      type: 'line',
      data: {
        labels: lineLabels,
        datasets: [
          {
            data: lineData,
            borderColor: '#2a78d6',
            backgroundColor: 'rgba(42,120,214,0.1)',
            fill: true,
            tension: 0.2,
            pointRadius: lineData.length < 30 ? 3 : 0,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: { color: muted, font: { size: 10 }, maxRotation: 0, autoSkip: true } },
          y: { grid: { color: grid }, ticks: { color: muted, font: { size: 11 }, callback: (v) => '$' + fmt(v) } },
        },
        plugins: { legend: { display: false } },
      },
    });
  }

  loadData();
})();
