// Selector de colores para Catálogo y Sillas. El primer color queda elegido.
function selectorColores(producto) {
    const colores = producto.colores || [];
    if (!colores.length) return '';
    const botones = colores.map((c, i) => {
        // En las cómodas, la foto número i corresponde al color número i
        const foto = (producto.imagen || [])[i] || '';
        return `<button type="button" class="sw${i ? '' : ' activo'}" title="${c.nombre}" aria-label="${c.nombre}"
            aria-pressed="${!i}" data-nombre="${c.nombre}" data-foto="${foto.replace(/^(\.?\/)+/, '')}"
            style="background:${c.cajon};border-color:${c.borde}" onclick="elegirColor(this)"></button>`;
    }).join('');
    return `<div class="sw-grupo"><div>Color: <b>${colores[0].nombre}</b></div><div class="sw-lista">${botones}</div></div>`;
}

function elegirColor(boton) {
    const grupo = boton.closest('.sw-grupo');
    grupo.querySelectorAll('.sw').forEach(b => {
        b.classList.toggle('activo', b === boton);
        b.setAttribute('aria-pressed', b === boton);
    });
    grupo.querySelector('b').textContent = boton.dataset.nombre;
    const img = boton.closest('.product-card, .product-detail-card')?.querySelector('.product-img');
    if (img && boton.dataset.foto) img.src = boton.dataset.foto;
}

const colorElegido = tarjeta => tarjeta?.querySelector('.sw.activo')?.dataset.nombre || '';
