document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

let appData = {
    config: {
        propietario: "Jorge Iván Padilla Puerta",
        tituloReporte: "Control Financiero Personal"
    },
    categorias: [
        "Nómina / Salario",
        "Alimentación",
        "Vivienda",
        "Servicios Públicos",
        "Transporte",
        "Salud",
        "Educación",
        "Entretenimiento",
        "Ahorro / Inversión",
        "Otros"
    ],
    ingresos: [],
    gastos: [],
    bolsillos: [],
    historialBolsillos: [],
    programacion: [],
    movimientos: []
};

// Estados de Paginación por sección
let paginationState = {
    movimientos: { page: 1, limit: 5 },
    ingresos: { page: 1, limit: 10 },
    gastos: { page: 1, limit: 10 }
};

// Estado global de ordenamiento por tabla/módulo
let sortState = {
    movimientos: { column: 'fecha', direction: 'desc' },
    ingresos: { column: 'fecha', direction: 'desc' },
    gastos: { column: 'fecha', direction: 'desc' },
    bolsillos: { column: 'nombre', direction: 'asc' },
    historialBolsillos: { column: 'fecha', direction: 'desc' },
    programacion: { column: 'tipo', direction: 'asc' },
    reportes: { column: 'fecha', direction: 'desc' }
};

function initializeApp() {
    loadData();
    setupNavigation();
    setupEventListeners();
    initGlobalCharts();
    renderAll();
}

function saveData() {
    localStorage.setItem('finanzas_app_data', JSON.stringify(appData));
}

function loadData() {
    const saved = localStorage.getItem('finanzas_app_data');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            appData = Object.assign({}, appData, parsed);
        } catch (e) {
            console.error("Error al cargar los datos locales:", e);
        }
    }
}

function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSection = link.getAttribute('data-section');
            if (!targetSection) return;

            document.querySelectorAll('.app-section').forEach(sec => {
                sec.style.display = 'none';
            });
            document.querySelectorAll('.nav-link').forEach(l => {
                l.classList.remove('active');
            });

            const activeSec = document.getElementById(`sec-${targetSection}`);
            if (activeSec) {
                activeSec.style.display = 'block';
                link.classList.add('active');
            }
        });
    });
}

function setupEventListeners() {
    const formIngreso = document.getElementById('formIngreso');
    if (formIngreso) formIngreso.addEventListener('submit', handleSaveIngreso);

    const formGasto = document.getElementById('formGasto');
    if (formGasto) formGasto.addEventListener('submit', handleSaveGasto);

    const formBolsillo = document.getElementById('formBolsillo');
    if (formBolsillo) formBolsillo.addEventListener('submit', handleSaveBolsillo);

    const formProgramacion = document.getElementById('formProgramacion');
    if (formProgramacion) formProgramacion.addEventListener('submit', handleSaveProgramacion);

    const formPersonalizacion = document.getElementById('formPersonalizacion');
    if (formPersonalizacion) formPersonalizacion.addEventListener('submit', handleSaveConfig);

    document.getElementById('btnOpenCatModalIngreso')?.addEventListener('click', () => openCategoryModal());
    document.getElementById('btnOpenCatModalGasto')?.addEventListener('click', () => openCategoryModal());
    document.getElementById('btnOpenCatModalProg')?.addEventListener('click', () => openCategoryModal());
    document.getElementById('btnCloseCategoryModal')?.addEventListener('click', () => closeCategoryModal());
    document.getElementById('btnSaveCategory')?.addEventListener('click', addNewCategory);

    document.getElementById('btnCloseBolsilloModal')?.addEventListener('click', () => {
        document.getElementById('bolsilloModal').classList.remove('active');
    });

    document.getElementById('btnGenerarReporte')?.addEventListener('click', renderReportes);
    document.getElementById('btnPrintPdf')?.addEventListener('click', () => window.print());

    document.getElementById('btnQuickMesActual')?.addEventListener('click', () => setQuickDateFilter('mesActual'));
    document.getElementById('btnQuickMesPasado')?.addEventListener('click', () => setQuickDateFilter('mesPasado'));
    document.getElementById('btnQuickAnioActual')?.addEventListener('click', () => setQuickDateFilter('anioActual'));

    document.getElementById('btnExportJson')?.addEventListener('click', exportJsonData);
    document.getElementById('btnImportJson')?.addEventListener('click', importJsonData);
    document.getElementById('btnBorradoTotal')?.addEventListener('click', clearAllData);

    document.querySelectorAll('.currency-input').forEach(input => {
        input.addEventListener('input', (e) => {
            let val = e.target.value.replace(/\D/g, '');
            if (val === '') {
                e.target.value = '';
                return;
            }
            e.target.value = Number(val).toLocaleString('es-CO');
        });
    });
}

function renderAll() {
    populateCategorySelects();
    populateBolsilloSelects();
    renderDashboard();
    renderIngresos();
    renderGastos();
    renderBolsillos();
    renderProgramacion();
    renderReportes();
    loadConfigToUI();
}

function populateCategorySelects() {
    const selects = ['ingresoCategoria', 'gastoCategoria', 'progCategoria', 'repFiltroCat'];
    selects.forEach(id => {
        const sel = document.getElementById(id);
        if (!sel) return;
        const currentVal = sel.value;
        sel.innerHTML = '';

        if (id === 'repFiltroCat') {
            const optAll = document.createElement('option');
            optAll.value = 'todas';
            optAll.textContent = '-- Todas las Categorías --';
            sel.appendChild(optAll);
        }

        appData.categorias.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat;
            sel.appendChild(opt);
        });
        if (currentVal) sel.value = currentVal;
    });
}

function populateBolsilloSelects() {
    const sel = document.getElementById('progBolsilloId');
    if (!sel) return;
    const currentVal = sel.value;
    sel.innerHTML = '<option value="">-- Ninguno (General) --</option>';
    appData.bolsillos.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b.id;
        opt.textContent = `${b.nombre} (${b.tipo})`;
        sel.appendChild(opt);
    });
    if (currentVal) sel.value = currentVal;
}

// Función universal de ordenamiento para cualquier tabla/módulo
function sortData(sectionKey, column) {
    let currentSort = sortState[sectionKey];
    if (currentSort.column === column) {
        currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort.column = column;
        currentSort.direction = 'asc';
    }

    // Re-renderizar la sección correspondiente según el orden actual
    if (sectionKey === 'movimientos') renderDashboard();
    else if (sectionKey === 'ingresos') renderIngresos();
    else if (sectionKey === 'gastos') renderGastos();
    else if (sectionKey === 'bolsillos') renderBolsillos();
    else if (sectionKey === 'historialBolsillos') renderBolsillos();
    else if (sectionKey === 'programacion') renderProgramacion();
    else if (sectionKey === 'reportes') renderReportes();
}

function applySorting(arrayData, sectionKey) {
    let s = sortState[sectionKey];
    if (!s || !s.column) return arrayData;

    return [...arrayData].sort((a, b) => {
        let valA = a[s.column];
        let valB = b[s.column];

        // Manejo especial para nombres de bolsillos en programación
        if (sectionKey === 'programacion' && s.column === 'bolsilloId') {
            let bolsA = appData.bolsillos.find(bo => String(bo.id) === String(a.bolsilloId));
            let bolsB = appData.bolsillos.find(bo => String(bo.id) === String(b.bolsilloId));
            valA = bolsA ? bolsA.nombre : 'General';
            valB = bolsB ? bolsB.nombre : 'General';
        }

        if (valA === undefined || valA === null) valA = '';
        if (valB === undefined || valB === null) valB = '';

        // Comparación numérica
        if (typeof valA === 'number' && typeof valB === 'number') {
            return s.direction === 'asc' ? valA - valB : valB - valA;
        }

        // Comparación de fechas en formato string (YYYY-MM-DD) o textos generales
        let strA = String(valA).toLowerCase();
        let strB = String(valB).toLowerCase();

        if (strA < strB) return s.direction === 'asc' ? -1 : 1;
        if (strA > strB) return s.direction === 'asc' ? 1 : -1;
        return 0;
    });
}

function renderDashboard() {
    const todayStr = new Date().toISOString().split('T')[0];

    let ingresosValidos = appData.ingresos.filter(i => i.fecha <= todayStr);
    let gastosValidos = appData.gastos.filter(g => g.fecha <= todayStr);

    let totalIngresos = ingresosValidos.reduce((acc, item) => acc + Number(item.valor), 0);
    let totalGastos = gastosValidos.reduce((acc, item) => acc + Number(item.valor), 0);
    let totalBolsillos = appData.bolsillos.reduce((acc, item) => acc + Number(item.valor), 0);
    let neto = totalIngresos - totalGastos;

    document.getElementById('kpiIngresos').textContent = formatCurrency(totalIngresos);
    document.getElementById('kpiGastos').textContent = formatCurrency(totalGastos);
    document.getElementById('kpiBolsillos').textContent = formatCurrency(totalBolsillos);
    
    const kpiNeto = document.getElementById('kpiNeto');
    kpiNeto.textContent = formatCurrency(neto);
    kpiNeto.style.color = neto >= 0 ? 'var(--success)' : 'var(--danger)';

    renderUltimosMovimientos(todayStr);
}

function renderUltimosMovimientos(todayStr) {
    const tbody = document.getElementById('tblUltimosMovimientos');
    if (!tbody) return;
    tbody.innerHTML = '';

    let movs = [
        ...appData.ingresos.filter(i => i.fecha <= todayStr).map(i => ({ ...i, tipoMov: 'Ingreso', badgeClass: 'badge-success' })),
        ...appData.gastos.filter(g => g.fecha <= todayStr).map(g => ({ ...g, tipoMov: 'Gasto', badgeClass: 'badge-danger' }))
    ];

    movs = applySorting(movs, 'movimientos');

    const state = paginationState.movimientos;
    const totalItems = movs.length;
    const totalPages = Math.ceil(totalItems / state.limit) || 1;
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * state.limit;
    const displayMovs = movs.slice(startIdx, startIdx + state.limit);

    displayMovs.forEach(m => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${m.fecha}</td>
            <td><span class="badge ${m.badgeClass}">${m.tipoMov}</span></td>
            <td>${m.concepto}</td>
            <td>${m.categoria}</td>
            <td style="font-weight: 600; color: ${m.tipoMov === 'Ingreso' ? 'var(--success)' : 'var(--danger)'};">${formatCurrency(m.valor)}</td>
        `;
        tbody.appendChild(tr);
    });

    const info = document.getElementById('pagInfoMov');
    if (info) info.textContent = `Mostrando ${displayMovs.length ? startIdx + 1 : 0} - ${startIdx + displayMovs.length} de ${totalItems} movimientos`;

    renderMeliPagination('pagControlsMov', state.page, totalPages, (newPage) => {
        paginationState.movimientos.page = newPage;
        renderUltimosMovimientos(todayStr);
    });
}

function handleSaveIngreso(e) {
    e.preventDefault();
    const id = document.getElementById('editIngresoId').value;
    const fecha = document.getElementById('ingresoFecha').value;
    const concepto = document.getElementById('ingresoConcepto').value;
    const categoria = document.getElementById('ingresoCategoria').value;
    const valorClean = document.getElementById('ingresoValor').value.replace(/\./g, '');

    const newItem = {
        id: id ? Number(id) : Date.now(),
        fecha,
        concepto,
        categoria,
        valor: Number(valorClean)
    };

    if (id) {
        const idx = appData.ingresos.findIndex(i => String(i.id) === String(id));
        if (idx !== -1) appData.ingresos[idx] = newItem;
    } else {
        appData.ingresos.push(newItem);
    }

    saveData();
    renderAll();
    resetIngresoForm();
}

function resetIngresoForm() {
    document.getElementById('formIngreso').reset();
    document.getElementById('editIngresoId').value = '';
    document.getElementById('formIngresoTitle').innerHTML = '<i class="fa-solid fa-plus-circle"></i> Nuevo Ingreso';
    document.getElementById('btnSubmitIngreso').innerHTML = '<i class="fa-solid fa-check"></i> Guardar Ingreso';
    document.getElementById('btnCancelEditIngreso').style.display = 'none';
}

function renderIngresos() {
    const tbody = document.getElementById('tblIngresosList');
    if (!tbody) return;
    tbody.innerHTML = '';

    let sortedIngresos = applySorting(appData.ingresos, 'ingresos');

    const state = paginationState.ingresos;
    const totalItems = sortedIngresos.length;
    const totalPages = Math.ceil(totalItems / state.limit) || 1;
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * state.limit;
    const displayIngresos = sortedIngresos.slice(startIdx, startIdx + state.limit);

    displayIngresos.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.fecha}</td>
            <td>${item.concepto}</td>
            <td>${item.categoria}</td>
            <td style="color: var(--success); font-weight: 600;">${formatCurrency(item.valor)}</td>
            <td>
                <button class="btn btn-sm" onclick="editIngreso(${item.id})"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-sm" style="color: var(--danger);" onclick="deleteIngreso(${item.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    const info = document.getElementById('pagInfoIngresos');
    if (info) info.textContent = `Total registros: ${totalItems} (Mostrando ${displayIngresos.length ? startIdx + 1 : 0} - ${startIdx + displayIngresos.length})`;

    renderMeliPagination('pagControlsIngresos', state.page, totalPages, (newPage) => {
        paginationState.ingresos.page = newPage;
        renderIngresos();
    });
}

function editIngreso(id) {
    const item = appData.ingresos.find(i => String(i.id) === String(id));
    if (!item) return;
    document.getElementById('editIngresoId').value = item.id;
    document.getElementById('ingresoFecha').value = item.fecha;
    document.getElementById('ingresoConcepto').value = item.concepto;
    document.getElementById('ingresoCategoria').value = item.categoria;
    document.getElementById('ingresoValor').value = Number(item.valor).toLocaleString('es-CO');

    document.getElementById('formIngresoTitle').innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Editar Ingreso';
    document.getElementById('btnSubmitIngreso').innerHTML = '<i class="fa-solid fa-check"></i> Actualizar Ingreso';
    document.getElementById('btnCancelEditIngreso').style.display = 'inline-flex';
    document.getElementById('sec-ingresos').scrollIntoView({ behavior: 'smooth' });
}

function deleteIngreso(id) {
    if (confirm("¿Estás seguro de eliminar este ingreso?")) {
        appData.ingresos = appData.ingresos.filter(i => String(i.id) !== String(id));
        saveData();
        renderAll();
    }
}

function handleSaveGasto(e) {
    e.preventDefault();
    const id = document.getElementById('editGastoId').value;
    const fecha = document.getElementById('gastoFecha').value;
    const concepto = document.getElementById('gastoConcepto').value;
    const categoria = document.getElementById('gastoCategoria').value;
    const valorClean = document.getElementById('gastoValor').value.replace(/\./g, '');

    const newItem = {
        id: id ? Number(id) : Date.now(),
        fecha,
        concepto,
        categoria,
        valor: Number(valorClean)
    };

    if (id) {
        const idx = appData.gastos.findIndex(g => String(g.id) === String(id));
        if (idx !== -1) appData.gastos[idx] = newItem;
    } else {
        appData.gastos.push(newItem);
    }

    saveData();
    renderAll();
    resetGastoForm();
}

function resetGastoForm() {
    document.getElementById('formGasto').reset();
    document.getElementById('editGastoId').value = '';
    document.getElementById('formGastoTitle').innerHTML = '<i class="fa-solid fa-plus-circle"></i> Nuevo Gasto';
    document.getElementById('btnSubmitGasto').innerHTML = '<i class="fa-solid fa-check"></i> Guardar Gasto';
    document.getElementById('btnCancelEditGasto').style.display = 'none';
}

function renderGastos() {
    const tbody = document.getElementById('tblGastosList');
    if (!tbody) return;
    tbody.innerHTML = '';

    let sortedGastos = applySorting(appData.gastos, 'gastos');

    const state = paginationState.gastos;
    const totalItems = sortedGastos.length;
    const totalPages = Math.ceil(totalItems / state.limit) || 1;
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * state.limit;
    const displayGastos = sortedGastos.slice(startIdx, startIdx + state.limit);

    displayGastos.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.fecha}</td>
            <td>${item.concepto}</td>
            <td>${item.categoria}</td>
            <td style="color: var(--danger); font-weight: 600;">${formatCurrency(item.valor)}</td>
            <td>
                <button class="btn btn-sm" onclick="editGasto(${item.id})"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-sm" style="color: var(--danger);" onclick="deleteGasto(${item.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    const info = document.getElementById('pagInfoGastos');
    if (info) info.textContent = `Total registros: ${totalItems} (Mostrando ${displayGastos.length ? startIdx + 1 : 0} - ${startIdx + displayGastos.length})`;

    renderMeliPagination('pagControlsGastos', state.page, totalPages, (newPage) => {
        paginationState.gastos.page = newPage;
        renderGastos();
    });
}

function editGasto(id) {
    const item = appData.gastos.find(g => String(g.id) === String(id));
    if (!item) return;
    document.getElementById('editGastoId').value = item.id;
    document.getElementById('gastoFecha').value = item.fecha;
    document.getElementById('gastoConcepto').value = item.concepto;
    document.getElementById('gastoCategoria').value = item.categoria;
    document.getElementById('gastoValor').value = Number(item.valor).toLocaleString('es-CO');

    document.getElementById('formGastoTitle').innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Editar Gasto';
    document.getElementById('btnSubmitGasto').innerHTML = '<i class="fa-solid fa-check"></i> Actualizar Gasto';
    document.getElementById('btnCancelEditGasto').style.display = 'inline-flex';
    document.getElementById('sec-gastos').scrollIntoView({ behavior: 'smooth' });
}

function deleteGasto(id) {
    if (confirm("¿Estás seguro de eliminar este gasto?")) {
        appData.gastos = appData.gastos.filter(g => String(g.id) !== String(id));
        saveData();
        renderAll();
    }
}

// Función auxiliar para renderizar paginación tipo MercadoLibre
function renderMeliPagination(containerId, currentPage, totalPages, callback) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    if (totalPages <= 1) return;

    // Botón Anterior
    const prevBtn = document.createElement('button');
    prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left"></i>';
    prevBtn.className = 'meli-page-btn' + (currentPage === 1 ? ' disabled' : '');
    prevBtn.disabled = (currentPage === 1);
    prevBtn.onclick = () => { if (currentPage > 1) callback(currentPage - 1); };
    container.appendChild(prevBtn);

    let pages = [];
    if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
        if (currentPage <= 4) {
            pages = [1, 2, 3, 4, 5, '...', totalPages];
        } else if (currentPage >= totalPages - 3) {
            pages = [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
        } else {
            pages = [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
        }
    }

    pages.forEach(p => {
        if (p === '...') {
            const span = document.createElement('span');
            span.textContent = '...';
            span.className = 'meli-page-dots';
            container.appendChild(span);
        } else {
            const btn = document.createElement('button');
            btn.textContent = p;
            btn.className = 'meli-page-btn' + (p === currentPage ? ' active' : '');
            btn.onclick = () => callback(p);
            container.appendChild(btn);
        }
    });

    // Botón Siguiente
    const nextBtn = document.createElement('button');
    nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';
    nextBtn.className = 'meli-page-btn' + (currentPage === totalPages ? ' disabled' : '');
    nextBtn.disabled = (currentPage === totalPages);
    nextBtn.onclick = () => { if (currentPage < totalPages) callback(currentPage + 1); };
    container.appendChild(nextBtn);
}

function changePageSize(section, limitVal) {
    paginationState[section].limit = limitVal === 'todos' ? 999999 : parseInt(limitVal);
    paginationState[section].page = 1;
    renderAll();
}

function handleSaveBolsillo(e) {
    e.preventDefault();
    const id = document.getElementById('editBolsilloId').value;
    const nombre = document.getElementById('bolsilloNombre').value;
    const tipo = document.getElementById('bolsilloTipo').value;
    const valor = Number(document.getElementById('bolsilloValor').value.replace(/\./g, ''));
    const meta = document.getElementById('bolsilloMeta').value ? Number(document.getElementById('bolsilloMeta').value.replace(/\./g, '')) : 0;
    const vencimiento = document.getElementById('bolsilloVencimiento').value;

    const newBolsillo = {
        id: id ? Number(id) : Date.now(),
        nombre,
        tipo,
        valor,
        meta,
        vencimiento
    };

    if (id) {
        const idx = appData.bolsillos.findIndex(b => String(b.id) === String(id));
        if (idx !== -1) appData.bolsillos[idx] = newBolsillo;
    } else {
        appData.bolsillos.push(newBolsillo);
        appData.historialBolsillos.push({
            id: Date.now(),
            bolsilloId: newBolsillo.id,
            nombreBolsillo: nombre,
            fecha: new Date().toISOString().split('T')[0],
            concepto: 'Aporte Inicial / Creación',
            monto: valor
        });
    }

    saveData();
    renderAll();
    resetBolsilloForm();
}

function resetBolsilloForm() {
    document.getElementById('formBolsillo').reset();
    document.getElementById('editBolsilloId').value = '';
    document.getElementById('formBolsilloTitle').innerHTML = '<i class="fa-solid fa-vault"></i> Nuevo Bolsillo / Inversión / Meta';
    document.getElementById('btnSubmitBolsillo').innerHTML = '<i class="fa-solid fa-check"></i> Guardar Bolsillo';
}

function renderBolsillos() {
    const tbody = document.getElementById('tblBolsillosList');
    if (!tbody) return;
    tbody.innerHTML = '';

    let sortedBolsillos = applySorting(appData.bolsillos, 'bolsillos');

    sortedBolsillos.forEach(b => {
        const tr = document.createElement('tr');
        tr.style.cursor = 'pointer';
        tr.title = 'Haz clic para ver gráfico de detalle';
        tr.onclick = () => openBolsilloModal(b.id);
        tr.innerHTML = `
            <td><strong>${b.nombre}</strong></td>
            <td><span class="badge" style="background:#e0f2fe; color:var(--primary);">${b.tipo}</span></td>
            <td style="font-weight: 600; color: #0284c7;">${formatCurrency(b.valor)}</td>
            <td>${b.meta > 0 ? formatCurrency(b.meta) : 'N/A'}</td>
            <td>${b.vencimiento || 'Sin definir'}</td>
            <td onclick="event.stopPropagation()">
                <button class="btn btn-sm" onclick="editBolsillo(${b.id})"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-sm" style="color: var(--danger);" onclick="deleteBolsillo(${b.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    renderHistorialBolsillos();
}

function renderHistorialBolsillos() {
    const tbody = document.getElementById('tblHistorialBolsillosList');
    if (!tbody) return;
    tbody.innerHTML = '';

    let sortedHistorial = applySorting(appData.historialBolsillos, 'historialBolsillos');

    sortedHistorial.forEach(h => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${h.fecha}</td>
            <td>${h.nombreBolsillo}</td>
            <td>${h.concepto}</td>
            <td style="font-weight: 600; color: var(--success);">${formatCurrency(h.monto)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function editBolsillo(id) {
    const b = appData.bolsillos.find(item => String(item.id) === String(id));
    if (!b) return;
    document.getElementById('editBolsilloId').value = b.id;
    document.getElementById('bolsilloNombre').value = b.nombre;
    document.getElementById('bolsilloTipo').value = b.tipo;
    document.getElementById('bolsilloValor').value = Number(b.valor).toLocaleString('es-CO');
    document.getElementById('bolsilloMeta').value = b.meta ? Number(b.meta).toLocaleString('es-CO') : '';
    document.getElementById('bolsilloVencimiento').value = b.vencimiento || '';

    document.getElementById('formBolsilloTitle').innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Editar Bolsillo';
    document.getElementById('btnSubmitBolsillo').innerHTML = '<i class="fa-solid fa-check"></i> Actualizar Bolsillo';
    document.getElementById('sec-bolsillos').scrollIntoView({ behavior: 'smooth' });
}

function deleteBolsillo(id) {
    if (confirm("¿Estás seguro de eliminar este bolsillo?")) {
        appData.bolsillos = appData.bolsillos.filter(b => String(b.id) !== String(id));
        saveData();
        renderAll();
    }
}

let bolsilloChartInstance = null;
function openBolsilloModal(id) {
    const b = appData.bolsillos.find(item => String(item.id) === String(id));
    if (!b) return;

    document.getElementById('modalBolsilloTitle').innerHTML = `<i class="fa-solid fa-chart-pie"></i> Bolsillo: ${b.nombre}`;
    document.getElementById('modalBolsilloSub').textContent = `Tipo: ${b.tipo} | Vencimiento: ${b.vencimiento || 'N/A'}`;
    
    let statsHtml = `<div>Actual: <strong>${formatCurrency(b.valor)}</strong></div>`;
    if (b.meta > 0) {
        let pct = Math.min(100, Math.round((b.valor / b.meta) * 100));
        statsHtml += `<div>Meta: <strong>${formatCurrency(b.meta)}</strong> (${pct}%)</div>`;
    }
    document.getElementById('modalBolsilloStats').innerHTML = statsHtml;

    document.getElementById('bolsilloModal').classList.add('active');

    const ctx = document.getElementById('chartBolsilloModal').getContext('2d');
    if (bolsilloChartInstance) bolsilloChartInstance.destroy();

    let chartData = [b.valor];
    let chartLabels = ['Acumulado'];
    let chartColors = ['#0284c7'];

    if (b.meta > 0 && b.meta > b.valor) {
        chartData.push(b.meta - b.valor);
        chartLabels.push('Faltante para Meta');
        chartColors.push('#e2e8f0');
    }

    bolsilloChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: chartLabels,
            datasets: [{
                data: chartData,
                backgroundColor: chartColors
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function handleSaveProgramacion(e) {
    e.preventDefault();
    const tipo = document.getElementById('progTipo').value;
    const concepto = document.getElementById('progConcepto').value;
    const categoria = document.getElementById('progCategoria').value;
    const valor = Number(document.getElementById('progValor').value.replace(/\./g, ''));
    const bolsilloId = document.getElementById('progBolsilloId').value;
    const frecuencia = document.getElementById('progFrecuencia').value;
    const dia = Number(document.getElementById('progDia').value);
    const fechaDesde = document.getElementById('progFechaDesde').value;
    const fechaHasta = document.getElementById('progFechaHasta').value;

    const progItem = {
        id: Date.now(),
        tipo,
        concepto,
        categoria,
        valor,
        bolsilloId,
        frecuencia,
        dia,
        fechaDesde,
        fechaHasta
    };

    appData.programacion.push(progItem);
    generarCuotasProgramadas(progItem);

    saveData();
    renderAll();
    e.target.reset();
}

function generarCuotasProgramadas(p) {
    let current = new Date(p.fechaDesde);
    const end = new Date(p.fechaHasta);

    while (current <= end) {
        let fechaStr = current.toISOString().split('T')[0];
        if (p.tipo === 'ingreso') {
            appData.ingresos.push({
                id: Date.now() + Math.random(),
                fecha: fechaStr,
                concepto: `[Auto] ${p.concepto}`,
                categoria: p.categoria,
                valor: p.valor
            });
        } else {
            appData.gastos.push({
                id: Date.now() + Math.random(),
                fecha: fechaStr,
                concepto: `[Auto] ${p.concepto}`,
                categoria: p.categoria,
                valor: p.valor
            });
        }

        if (p.frecuencia === 'mensual') {
            current.setMonth(current.getMonth() + 1);
        } else if (p.frecuencia === 'quincenal') {
            current.setDate(current.getDate() + 15);
        } else if (p.frecuencia === 'semanal') {
            current.setDate(current.getDate() + 7);
        } else {
            break;
        }
    }
}

function renderProgramacion() {
    const tbody = document.getElementById('tblProgramacionList');
    if (!tbody) return;
    tbody.innerHTML = '';

    let sortedProg = applySorting(appData.programacion, 'programacion');

    sortedProg.forEach(p => {
        const bolsObj = appData.bolsillos.find(b => String(b.id) === String(p.bolsilloId));
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><span class="badge ${p.tipo === 'ingreso' ? 'badge-success' : 'badge-danger'}">${p.tipo}</span></td>
            <td>${p.concepto}</td>
            <td>${bolsObj ? bolsObj.nombre : 'General'}</td>
            <td style="font-weight: 600;">${formatCurrency(p.valor)}</td>
            <td>${p.frecuencia} (Día ${p.dia})</td>
            <td>
                <button class="btn btn-sm" style="color: var(--danger);" onclick="deleteProgramacion(${p.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function deleteProgramacion(id) {
    if (confirm("¿Estás seguro de eliminar esta programación recurrente?")) {
        appData.programacion = appData.programacion.filter(p => String(p.id) !== String(id));
        saveData();
        renderAll();
    }
}

let reportBarChart = null;
let reportPieChart = null;

function initGlobalCharts() {}

function setQuickDateFilter(tipo) {
    const now = new Date();
    let desde = '', hasta = '';

    if (tipo === 'mesActual') {
        desde = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        hasta = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
    } else if (tipo === 'mesPasado') {
        desde = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
        hasta = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];
    } else if (tipo === 'anioActual') {
        desde = `${now.getFullYear()}-01-01`;
        hasta = `${now.getFullYear()}-12-31`;
    }

    document.getElementById('repFechaDesde').value = desde;
    document.getElementById('repFechaHasta').value = hasta;
    renderReportes();
}

function renderReportes() {
    const tipoFiltro = document.getElementById('repFiltroTipo').value;
    const catFiltro = document.getElementById('repFiltroCat').value;
    const concFiltro = document.getElementById('repFiltroConcepto').value.toLowerCase();
    const desde = document.getElementById('repFechaDesde').value;
    const hasta = document.getElementById('repFechaHasta').value;

    let resultados = [];

    if (tipoFiltro === 'todos' || tipoFiltro === 'ingreso') {
        appData.ingresos.forEach(i => resultados.push({ ...i, tipoMov: 'Ingreso' }));
    }
    if (tipoFiltro === 'todos' || tipoFiltro === 'gasto') {
        appData.gastos.forEach(g => resultados.push({ ...g, tipoMov: 'Gasto' }));
    }

    resultados = resultados.filter(item => {
        if (catFiltro && catFiltro !== 'todas' && item.categoria !== catFiltro) return false;
        if (concFiltro && !item.concepto.toLowerCase().includes(concFiltro)) return false;
        if (desde && item.fecha < desde) return false;
        if (hasta && item.fecha > hasta) return false;
        return true;
    });

    resultados = applySorting(resultados, 'reportes');

    const tbody = document.getElementById('tblReportesResult');
    if (!tbody) return;
    tbody.innerHTML = '';

    let sumIngresos = 0;
    let sumGastos = 0;
    let catMap = {};

    resultados.forEach(item => {
        if (item.tipoMov === 'Ingreso') sumIngresos += Number(item.valor);
        else sumGastos += Number(item.valor);

        catMap[item.categoria] = (catMap[item.categoria] || 0) + Number(item.valor);

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.fecha}</td>
            <td><span class="badge ${item.tipoMov === 'Ingreso' ? 'badge-success' : 'badge-danger'}">${item.tipoMov}</span></td>
            <td>${item.concepto}</td>
            <td>${item.categoria}</td>
            <td style="font-weight: 600; color: ${item.tipoMov === 'Ingreso' ? 'var(--success)' : 'var(--danger)'};">${formatCurrency(item.valor)}</td>
        `;
        tbody.appendChild(tr);
    });

    document.getElementById('pdfIngresosVal').textContent = formatCurrency(sumIngresos);
    document.getElementById('pdfGastosVal').textContent = formatCurrency(sumGastos);
    const netoVal = sumIngresos - sumGastos;
    const netEl = document.getElementById('pdfNetoVal');
    netEl.textContent = formatCurrency(netoVal);
    netEl.style.color = netoVal >= 0 ? 'var(--success)' : 'var(--danger)';

    updateReportCharts(sumIngresos, sumGastos, catMap);
}

function updateReportCharts(ingresos, gastos, catMap) {
    const ctxBar = document.getElementById('chartReportBar').getContext('2d');
    if (reportBarChart) reportBarChart.destroy();

    reportBarChart = new Chart(ctxBar, {
        type: 'bar',
        data: {
            labels: ['Ingresos', 'Gastos'],
            datasets: [{
                data: [ingresos, gastos],
                backgroundColor: ['#10b981', '#ef4444']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
        }
    });

    const ctxPie = document.getElementById('chartReportPie').getContext('2d');
    if (reportPieChart) reportPieChart.destroy();

    reportPieChart = new Chart(ctxPie, {
        type: 'doughnut',
        data: {
            labels: Object.keys(catMap),
            datasets: [{
                data: Object.values(catMap),
                backgroundColor: ['#0284c7', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#64748b']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function loadConfigToUI() {
    document.getElementById('configPropietario').value = appData.config.propietario;
    document.getElementById('configTituloReporte').value = appData.config.tituloReporte;
    document.getElementById('sidebarTitleHeader').innerHTML = `<i class="fa-solid fa-wallet"></i> ${appData.config.tituloReporte}`;
    document.getElementById('appWindowTitle').textContent = appData.config.tituloReporte;
}

function handleSaveConfig(e) {
    e.preventDefault();
    appData.config.propietario = document.getElementById('configPropietario').value;
    appData.config.tituloReporte = document.getElementById('configTituloReporte').value;
    saveData();
    loadConfigToUI();
    alert("Configuración guardada correctamente.");
}

function exportJsonData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appData, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `respaldo_finanzas_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
}

function importJsonData() {
    const fileInput = document.getElementById('fileImportJson');
    if (!fileInput.files.length) {
        alert("Por favor selecciona un archivo JSON primero.");
        return;
    }
    const file = fileInput.files[0];
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const parsed = JSON.parse(e.target.result);
            appData = parsed;
            saveData();
            renderAll();
            alert("Datos importados exitosamente.");
        } catch (err) {
            alert("El archivo JSON no es válido.");
        }
    };
    reader.readAsText(file);
}

function clearAllData() {
    if (confirm("⚠️ ADVERTENCIA: ¿Estás seguro de borrar TODOS los registros y restablecer la aplicación? Esta acción no se puede deshacer.")) {
        localStorage.removeItem('finanzas_app_data');
        location.reload();
    }
}

function openCategoryModal() {
    const list = document.getElementById('modalCategoryList');
    list.innerHTML = '';
    appData.categorias.forEach((cat, index) => {
        const li = document.createElement('li');
        li.style.cssText = "display: flex; justify-content: space-between; align-items: center; padding: 6px 0; border-bottom: 1px solid #e2e8f0;";
        li.innerHTML = `
            <span>${cat}</span>
            <button class="btn btn-sm" style="color: var(--danger);" onclick="deleteCategory(${index})"><i class="fa-solid fa-trash"></i></button>
        `;
        list.appendChild(li);
    });
    document.getElementById('categoryModal').classList.add('active');
}

function closeCategoryModal() {
    document.getElementById('categoryModal').classList.remove('active');
    populateCategorySelects();
}

function addNewCategory() {
    const input = document.getElementById('newCatName');
    const val = input.value.trim();
    if (val && !appData.categorias.includes(val)) {
        appData.categorias.push(val);
        saveData();
        input.value = '';
        openCategoryModal();
    }
}

function deleteCategory(index) {
    if (appData.categorias.length <= 1) {
        alert("Debe existir al menos una categoría.");
        return;
    }
    appData.categorias.splice(index, 1);
    saveData();
    openCategoryModal();
}

function formatCurrency(num) {
    return '$' + Number(num || 0).toLocaleString('es-CO');
}

document.addEventListener('DOMContentLoaded', () => {
  const mobileTopbar = document.querySelector('.mobile-topbar');
  const menuBtn = document.getElementById('mobile-menu-btn');
  const aside = document.querySelector('aside');

  function toggleMobileMenu() {
    if (aside) {
      aside.classList.toggle('mobile-open');
    }
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMobileMenu();
    });
  }

  if (mobileTopbar) {
    mobileTopbar.addEventListener('click', () => {
      toggleMobileMenu();
    });
  }

  if (aside) {
    aside.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
          aside.classList.remove('mobile-open');
        }
      });
    });

    document.addEventListener('click', (event) => {
      if (window.innerWidth <= 768 && aside.classList.contains('mobile-open')) {
        const isClickInsideMenu = aside.contains(event.target);
        const isClickOnTopbar = mobileTopbar && mobileTopbar.contains(event.target);
        
        if (!isClickInsideMenu && !isClickOnTopbar) {
          aside.classList.remove('mobile-open');
        }
      }
    });
  }
});