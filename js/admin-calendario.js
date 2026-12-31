// Calendario del panel: "Todos" muestra hoy; las otras pestañas, el día elegido.
const claveDia = f => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
let diaElegido = claveDia(new Date());
let mesVisible = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

// El id de cada pedido es el momento en que se creó; el ejemplo antiguo usa su fecha escrita
const diaDe = p => p.id > 1e12 ? claveDia(new Date(p.id)) : String(p.fecha).slice(0, 10);
const enTexto = clave => new Date(clave + 'T12:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function pedidosDe(filtro) {
    pintarCalendario(filtro);
    const dia = filtro === 'todos' ? claveDia(new Date()) : diaElegido;
    return pedidos.filter(p => diaDe(p) === dia && (filtro === 'todos' || p.estado === filtro));
}

function pintarCalendario(filtro) {
    const caja = document.getElementById('calendario');
    const titulo = document.getElementById('titulo-dia');
    caja.hidden = filtro === 'todos';
    if (caja.hidden) {
        titulo.textContent = `Pedidos de hoy, ${enTexto(claveDia(new Date()))}`;
        return;
    }
    titulo.textContent = `${filtro === 'pendiente' ? 'Faltantes' : 'Realizados'} del ${enTexto(diaElegido)}`;

    const conteo = {};
    pedidos.filter(p => p.estado === filtro).forEach(p => conteo[diaDe(p)] = (conteo[diaDe(p)] || 0) + 1);

    const año = mesVisible.getFullYear(), mes = mesVisible.getMonth();
    const huecos = (mesVisible.getDay() + 6) % 7; // la semana empieza en lunes
    const total = new Date(año, mes + 1, 0).getDate();
    let dias = '<span></span>'.repeat(huecos);
    for (let d = 1; d <= total; d++) {
        const k = claveDia(new Date(año, mes, d));
        const clases = [k === diaElegido && 'elegido', k === claveDia(new Date()) && 'hoy', conteo[k] && 'con'].filter(Boolean).join(' ');
        dias += `<button type="button" class="${clases}" onclick="elegirDia('${k}')">${d}${conteo[k] ? `<i>${conteo[k]}</i>` : ''}</button>`;
    }

    const antiguo = filtro === 'pendiente' && Object.keys(conteo).sort()[0];
    caja.innerHTML = `
        <div class="cal-cabecera">
            <button type="button" aria-label="Mes anterior" onclick="moverMes(-1)">‹</button>
            <strong>${mesVisible.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' })}</strong>
            <button type="button" aria-label="Mes siguiente" onclick="moverMes(1)">›</button>
        </div>
        <div class="cal-dias">${['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(n => `<b>${n}</b>`).join('')}${dias}</div>
        <div class="cal-atajos">
            <button type="button" onclick="elegirDia(claveDia(new Date()))">Hoy</button>
            ${antiguo ? `<button type="button" onclick="elegirDia('${antiguo}')">Pendiente más antiguo</button>` : ''}
        </div>`;
}

function elegirDia(clave) {
    diaElegido = clave;
    mesVisible = new Date(clave.slice(0, 7) + '-01T12:00');
    cargarPedidos(filtroActual);
}

function moverMes(paso) {
    mesVisible = new Date(mesVisible.getFullYear(), mesVisible.getMonth() + paso, 1);
    pintarCalendario(filtroActual);
}
