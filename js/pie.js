// Pie de página compartido: se edita solo aquí y cambia en todas las páginas.
(() => {
const MAPA = 'https://maps.app.goo.gl/Kj8X4MD5kC1iFPzQ8';
const pie = document.createElement('footer');
pie.className = 'pie';
pie.innerHTML = `
    <div class="pie-columnas">
        <div><h3>La Casa del Plástico</h3><p>Los mejores productos, al mejor precio</p></div>
        <div><h3>Contacto</h3><p>Teléfono: +51 994 299 351<br>Ubicación:<br>Av. Rosa de America<br>Comas<br>Lima, Perú</p></div>
        <a class="pie-mapa" href="${MAPA}" target="_blank" rel="noopener">
            <span class="pie-pin"><i class="fa-solid fa-location-dot"></i></span>
            <b>Visítanos en la tienda</b><small>Ver en Google Maps →</small>
        </a>
    </div>
    <div class="pie-derechos">© ${new Date().getFullYear()} La Casa del Plástico. Todos los derechos reservados.</div>`;
const anterior = document.querySelector('footer');
anterior ? anterior.replaceWith(pie) : document.body.append(pie);
})();
