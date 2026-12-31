// Carrito y calculadora compartidos por todas las páginas.
// Cada página declara la variable global `carrito`.
const WHATSAPP = '51994299351';
const CANTIDAD_MAX = 9999;
const soles = n => `S/ ${n.toFixed(2)}`;
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- Cálculo ---------- */
// Cuántas unidades trae una opción ("Docena", "Paquete de 30", "X3 unidades"...)
function unidadesDe(label) {
    const t = label.toLowerCase();
    if (t.includes('docena')) return 12;
    const m = t.match(/x\s?(\d+)/) || t.match(/paquete de (\d+)/) || t.match(/(\d+)\s*unidades/);
    return m ? Number(m[1]) : 1;
}
const pisosDe = label => (label.toLowerCase().match(/(\d+)\s*pisos/) || [])[1];

function analizar(item) {
    const opciones = (item.opcionesDisponibles || []).map(o => ({
        label: String(o.label || o.nombre || ''), precio: Number(o.precio) || 0 }));
    const base = Number(item.precioUnitario || item.precio) || 0;
    let elegida = item.opcionLabel || item.opcion || (String(item.nombre).match(/\((.*?)(?: - Color|\))/) || [])[1] || '';
    if (!opciones.some(o => o.label === elegida)) {
        elegida = (opciones.find(o => o.precio === base) || {}).label || elegida;
    }
    // Si el cliente eligió un paquete, la cantidad cuenta paquetes.
    if (unidadesDe(elegida) > 1) return { base, packs: [] };

    const pisos = pisosDe(elegida);
    let packs = opciones.map(o => ({ ...o, n: unidadesDe(o.label) })).filter(o => o.n > 1 && o.precio > 0);
    if (pisos) {
        // Cómodas: solo el combo de los mismos pisos (o el general sin pisos)
        const mismos = packs.filter(o => pisosDe(o.label) === pisos);
        packs = mismos.length ? mismos : packs.filter(o => !pisosDe(o.label));
    }
    return { base, packs };
}

// Combinación más barata de paquetes y unidades sueltas
function mejorPrecio(cantidad, base, packs) {
    const costo = [0];
    for (let i = 1; i <= cantidad; i++) {
        costo[i] = costo[i - 1] + base;
        for (const p of packs) if (i >= p.n) costo[i] = Math.min(costo[i], costo[i - p.n] + p.precio);
    }
    return costo[cantidad];
}

// Surtidos: el mismo producto y medida en distintos colores suma para la oferta
const claveDe = i => [i.id, pisosDe(String(i.opcionLabel || i.opcion || i.nombre.split(' - Color')[0])) || '',
    Number(i.precioUnitario || i.precio) || 0].join('|');

// Precio del grupo completo, repartido por línea en céntimos para que la suma cuadre
function detalle(item) {
    const grupo = carrito.includes(item) ? carrito.filter(i => claveDe(i) === claveDe(item)) : [item];
    const { base, packs } = analizar(item);
    const unidades = grupo.reduce((s, i) => s + i.cantidad, 0);
    const centimos = Math.round(mejorPrecio(unidades, base, packs) * 100);
    const antes = grupo.slice(0, grupo.indexOf(item)).reduce((s, i) => s + i.cantidad, 0);
    const parte = n => Math.round(centimos * n / unidades);
    const total = (parte(antes + item.cantidad) - parte(antes)) / 100;
    const sig = packs.filter(p => p.precio < p.n * base)
        .map(p => ({ ...p, meta: (Math.floor(unidades / p.n) + 1) * p.n }))
        .sort((a, b) => a.meta - b.meta)[0];
    return { total, ahorro: base * item.cantidad - total, sig, unidades };
}

function calcularPrecioTotalItem(item) {
    return detalle(item).total;
}

/* ---------- Interfaz ---------- */
function guardarCarrito() {
    sessionStorage.setItem('carrito_plastico', JSON.stringify(carrito));
}

const animaciones = new WeakMap();
function contar(el, destino) {
    if (!el) return;
    cancelAnimationFrame(animaciones.get(el));
    const desde = parseFloat(el.innerText) || 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) {
        el.innerText = destino.toFixed(2);
        return;
    }
    const inicio = performance.now();
    const paso = ahora => {
        const t = Math.max(0, Math.min((ahora - inicio) / 350, 1));
        el.innerText = (desde + (destino - desde) * t * (2 - t)).toFixed(2);
        if (t < 1) animaciones.set(el, requestAnimationFrame(paso));
    };
    animaciones.set(el, requestAnimationFrame(paso));
}

function infoHTML(item) {
    const { total, ahorro, sig, unidades } = detalle(item);
    let html = `<span class="ci-precio">${soles(total)}</span>`;
    if (ahorro > 0.001) html += ` <span class="ci-ahorro">Ahorras ${soles(ahorro)}</span>`;
    if (sig) {
        const avance = (unidades % sig.n) / sig.n * 100;
        html += `<div class="ci-barra"><i style="width:${avance}%"></i></div>
            <small>Agrega ${sig.meta - unidades} más (puedes combinar colores) para otro precio de ${esc(sig.label)}</small>`;
    }
    return html;
}

function actualizarTotales() {
    const total = carrito.reduce((s, i) => s + calcularPrecioTotalItem(i), 0);
    contar(document.getElementById('cart-total-header'), total);
    contar(document.getElementById('modal-total'), total);
    const cuenta = document.getElementById('cart-count-header');
    if (cuenta) cuenta.innerText = carrito.reduce((s, i) => s + i.cantidad, 0);
}

function actualizarCarritoUI() {
    actualizarTotales();
    const lista = document.getElementById('lista-carrito');
    if (!lista) return;
    if (!carrito.length) {
        lista.innerHTML = '<p style="color: var(--texto-suave); font-size: 0.9rem;">Tu carrito está vacío.</p>';
        return;
    }
    lista.innerHTML = carrito.map((item, i) => `
        <div class="cart-item ci">
            <div class="ci-datos">
                <strong>${esc(item.nombre)}</strong>
                <div class="ci-info">${infoHTML(item)}</div>
            </div>
            <div class="ci-cantidad">
                <button type="button" aria-label="Quitar uno" onclick="cambiarCantidad(${i}, -1)">−</button>
                <input type="number" min="1" max="${CANTIDAD_MAX}" value="${item.cantidad}" aria-label="Cantidad"
                    oninput="actualizarCantidadInput(${i}, this.value)" onblur="this.value = carrito[${i}].cantidad">
                <button type="button" aria-label="Agregar uno" onclick="cambiarCantidad(${i}, 1)">+</button>
            </div>
            <button class="btn-remove" aria-label="Eliminar" onclick="eliminarDelCarrito(${i})"><i class="fa-solid fa-trash"></i></button>
        </div>`).join('');
}

function actualizarCantidadInput(i, valor) {
    const n = parseInt(valor, 10);
    if (!(n > 0)) return; // permite borrar el campo mientras se escribe
    carrito[i].cantidad = Math.min(n, CANTIDAD_MAX);
    guardarCarrito();
    actualizarTotales();
    // Cambiar una línea puede cambiar el precio de sus otros colores
    document.querySelectorAll('.ci-info').forEach((el, k) => el.innerHTML = infoHTML(carrito[k]));
}

function cambiarCantidad(i, delta) {
    const input = document.querySelectorAll('.ci-cantidad input')[i];
    input.value = Math.max(1, carrito[i].cantidad + delta);
    actualizarCantidadInput(i, input.value);
}

function eliminarDelCarrito(i) {
    carrito.splice(i, 1);
    guardarCarrito();
    actualizarCarritoUI();
}

function toggleModalCarrito() {
    const modal = document.getElementById('modal-carrito');
    if (modal) modal.style.display = modal.style.display === 'flex' ? 'none' : 'flex';
}

/* ---------- Pedido ---------- */
function enviarPedidoWhatsApp() {
    if (!carrito.length) return alert('Tu carrito está vacío.');
    const d = {};
    for (const c of ['nombres', 'apellidos', 'dni', 'celular', 'provincia', 'distrito']) {
        d[c] = document.getElementById('input-' + c)?.value.trim();
        if (!d[c]) return alert('Por favor, completa todos tus datos personales y de ubicación para el pedido.');
    }
    const items = carrito.map(i => ({ nombre: i.nombre, cantidad: i.cantidad, subtotal: calcularPrecioTotalItem(i) }));
    const total = items.reduce((s, i) => s + i.subtotal, 0);

    const pedidos = JSON.parse(localStorage.getItem('admin_pedidos')) || [];
    pedidos.unshift({ id: Date.now(), ...d, items, total, fecha: new Date().toLocaleString(), estado: 'pendiente' });
    localStorage.setItem('admin_pedidos', JSON.stringify(pedidos));

    const mensaje = ['*¡Nuevo Pedido - La Casa del Plástico!*', '', '*DATOS DEL CLIENTE:*',
        `- Nombre: ${d.nombres} ${d.apellidos}`, `- DNI: ${d.dni}`, `- Celular: ${d.celular}`,
        `- Provincia: ${d.provincia}`, `- Distrito: ${d.distrito}`, '', '*DETALLE DEL PEDIDO:*',
        ...items.map(i => `▪ ${i.nombre} | Cant: ${i.cantidad} | ${soles(i.subtotal)}`),
        '', `*TOTAL A PAGAR: ${soles(total)}*`].join('\n');
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`, '_blank');
}
