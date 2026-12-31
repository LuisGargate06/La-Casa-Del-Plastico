// Agregar y quitar productos: escribe en las carpetas datos/ e img/ de la tienda.
(() => {
const CATS = { comodas:'Cómodas', sillas:'Sillas', baldes:'Baldes', bancos:'Bancos', envase:'Envases', envudos:'Embudos', jarras:'Jarras', mesas:'Mesas', portacubiertos:'Portacubiertos' };
const COLORES = { Blanco:'#f5f5f4', Negro:'#1f1f1f', Azul:'#1d4ed8', Rojo:'#dc2626', Verde:'#16a34a', Amarillo:'#facc15', Rosado:'#f9a8d4', Celeste:'#7dd3fc', Morado:'#7c3aed', Marrón:'#78350f' };
let carpeta;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const limpio = t => t.replace(/[<>"'\\`]/g, '').trim();
const aviso = (t, mal) => { const a = $('#pr-aviso'); a.textContent = t; a.className = mal ? 'mal' : 'bien'; a.scrollIntoView({ block:'nearest' }); };

const panel = $('#admin-panel'), pedidosVista = document.createElement('div'), zona = document.createElement('div');
[...panel.children].slice(1).forEach(e => pedidosVista.append(e));
panel.insertAdjacentHTML('beforeend', '<nav class="pr-menu"><button class="activo">📋 Pedidos</button><button>📦 Productos</button></nav>');
panel.append(pedidosVista, zona);
zona.hidden = true;
$$('.pr-menu button').forEach((b, i, todos) => b.onclick = () => {
    todos.forEach(x => x.classList.toggle('activo', x === b));
    pedidosVista.hidden = i === 1; zona.hidden = i === 0;
});

zona.innerHTML = `
<p id="pr-aviso" role="status"></p>
<div class="pr-caja" id="pr-inicio"><h2>Conecta la tienda</h2>
    <p>Presiona el botón y elige la carpeta <b>PAGINA WEBB</b> de esta computadora.</p>
    <button class="pr-boton" id="pr-conectar">Elegir carpeta</button></div>
<div id="pr-trabajo" hidden>
    <label class="pr-caja">1. ¿Qué tipo de producto?<select id="pr-cat">${Object.entries(CATS).map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
    <div class="pr-caja"><h2>Productos actuales</h2><div id="pr-lista"></div></div>
    <form class="pr-caja" id="pr-form"><h2>Agregar producto nuevo</h2>
        <label>Nombre<input id="pr-nombre" required></label>
        <label>Descripción corta<input id="pr-sub" placeholder="Ej: Modelo Ratán"></label>
        <label>Foto principal<input type="file" id="pr-foto" accept="image/*" required></label>
        <img id="pr-vista" alt="" hidden>
        <h3>2. Colores disponibles</h3>
        <div id="pr-colores"></div>
        <div class="pr-fila"><input id="pr-color-nombre" placeholder="Otro color"><input type="color" id="pr-color-hex"><button type="button" id="pr-color-mas">Añadir color</button></div>
        <h3>3. Precios y promociones (S/)</h3>
        <div id="pr-precios"></div>
        <button type="button" id="pr-mas"></button>
        <button class="pr-boton">Guardar producto</button>
    </form>
</div>`;

const esComoda = () => $('#pr-cat').value === 'comodas';
const num = (c, t) => `<input class="${c}" type="number" min="0" step="0.01" placeholder="${t}">`;
const medidas = () => ['largo', 'ancho', 'alto'].map(m => num('m-' + m, m + ' (cm)')).join('');

function filaPrecio() {
    const d = document.createElement('div');
    d.className = 'pr-fila';
    d.innerHTML = (esComoda()
        ? num('pisos', 'N.º de pisos') + num('precio', 'Precio 1 unidad') + num('tres', 'Precio por 3 (opcional)') + medidas()
        : num('cant', 'Unidades del paquete (ej. 12)') + num('precio', 'Precio del paquete'))
        + '<button type="button" aria-label="Quitar">✕</button>';
    d.querySelector('button').onclick = () => d.remove();
    $('#pr-precios').append(d);
}

function reiniciarPrecios() {
    const caja = $('#pr-precios');
    caja.innerHTML = esComoda() ? ''
        : `<label>Precio por 1 unidad${num('unidad', '0.00')}</label>${$('#pr-cat').value === 'sillas' ? `<div class="pr-fila">${medidas()}</div>` : ''}`;
    $('#pr-mas').textContent = esComoda() ? '+ Otro tamaño (pisos)' : '+ Promoción por paquete';
    if (esComoda()) filaPrecio();
    $$('.pr-foto-color').forEach(e => e.hidden = !esComoda());
}

function agregarColor(nombre, hex, marcado) {
    const d = document.createElement('div');
    d.className = 'pr-color';
    d.innerHTML = `<label><input type="checkbox" ${marcado ? 'checked' : ''}><i style="background:${hex}"></i>${nombre}</label>
        <label class="pr-foto-color" ${esComoda() ? '' : 'hidden'}>Foto en este color<input type="file" accept="image/*"></label>`;
    Object.assign(d.dataset, { nombre, hex });
    $('#pr-colores').append(d);
}
function reiniciarColores() {
    $('#pr-colores').innerHTML = '';
    Object.entries(COLORES).forEach(([n, h]) => agregarColor(n, h));
}

async function archivo(ruta, crear) {
    const partes = ruta.split('/'), nombre = partes.pop();
    let dir = carpeta;
    for (const p of partes) dir = await dir.getDirectoryHandle(p, { create: crear });
    return dir.getFileHandle(nombre, { create: crear });
}
async function escribir(ruta, contenido) {
    const w = await (await archivo(ruta, true)).createWritable();
    await w.write(contenido);
    await w.close();
}
const leerTexto = async () => (await (await archivo(`datos/${$('#pr-cat').value}.json`)).getFile()).text();
const leer = async () => JSON.parse((await leerTexto()).replace(/^\uFEFF/, ''));
async function guardar(lista) { // deja una copia de seguridad antes de cambiar
    const cat = $('#pr-cat').value;
    await escribir(`datos/respaldo/${cat}-${Date.now()}.json`, await leerTexto());
    await escribir(`datos/${cat}.json`, JSON.stringify(lista, null, 2));
}

async function pintarLista() {
    const caja = $('#pr-lista');
    caja.innerHTML = '';
    for (const p of await leer()) {
        const d = document.createElement('div');
        d.className = 'pr-item';
        d.innerHTML = '<img alt=""><span></span><button type="button">Eliminar</button>';
        d.querySelector('span').textContent = p.nombre;
        const ruta = [].concat(p.imagen)[0].replace(/^(\.?\/)+/, '');
        archivo(ruta).then(h => h.getFile()).then(f => d.querySelector('img').src = URL.createObjectURL(f)).catch(() => {});
        d.querySelector('button').onclick = async () => {
            if (!confirm(`¿Eliminar "${p.nombre}" de la tienda?`)) return;
            try {
                await guardar((await leer()).filter(x => x.id !== p.id));
                await pintarLista();
                aviso(`Se eliminó "${p.nombre}".`);
            } catch (e) { aviso('No se pudo eliminar: ' + e.message, true); }
        };
        caja.append(d);
    }
}

async function subir(file, id, n) {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const ruta = `img/${id}-${n}.${ext}`;
    await escribir(ruta, file);
    return ruta;
}

async function crear(e) {
    e.preventDefault();
    const nombre = limpio($('#pr-nombre').value);
    const colores = $$('.pr-color').filter(c => c.querySelector('input').checked);
    const v = (f, c) => parseFloat((f.querySelector('.' + c) || {}).value);
    const med = f => ({ largo: String(v(f, 'm-largo') || '-'), ancho: String(v(f, 'm-ancho') || '-'), alto: String(v(f, 'm-alto') || '-') });
    const opciones = [], promos = [];
    const promo = (n, p, extra = '') => promos.push(`¡X${n} unidades a S/ ${p.toFixed(2)}!${extra}`);
    if (esComoda()) {
        for (const f of $$('#pr-precios .pr-fila')) {
            const pisos = v(f, 'pisos'), precio = v(f, 'precio'), tres = v(f, 'tres');
            if (!(pisos > 0 && precio > 0)) return aviso('Completa los pisos y el precio de cada tamaño.', true);
            opciones.push({ label: `${pisos} pisos`, precio, medidas: med(f) });
            if (tres > 0) { opciones.push({ label: `X3 unidades (${pisos} pisos)`, precio: tres, medidas: med(f) }); promo(3, tres, ` (${pisos} pisos)`); }
        }
    } else {
        const caja = $('#pr-precios'), precio = v(caja, 'unidad');
        if (!(precio > 0)) return aviso('Escribe el precio por unidad.', true);
        const extra = $('#pr-cat').value === 'sillas' ? { medidas: med(caja) } : {};
        opciones.push({ label: 'Unidad', precio, ...extra });
        for (const f of $$('#pr-precios .pr-fila')) {
            const n = v(f, 'cant'), p = v(f, 'precio');
            if (!f.querySelector('.cant') || !(n || p)) continue;
            if (!(Number.isInteger(n) && n > 1 && p > 0)) return aviso('Revisa la cantidad y el precio de la promoción.', true);
            opciones.push({ label: n === 12 ? 'Docena' : `Paquete de ${n}`, precio: p, ...extra });
            promo(n, p);
        }
    }
    if (!nombre || !opciones.length) return aviso('Falta el nombre o los precios.', true);
    const boton = $('#pr-form .pr-boton');
    boton.disabled = true;
    try {
        const id = (nombre.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase() || 'producto') + '-' + Date.now().toString(36);
        const principal = await subir($('#pr-foto').files[0], id, 0);
        const imagen = [];
        if (esComoda()) for (const [i, c] of colores.entries()) {
            const f = c.querySelector('[type=file]').files[0];
            imagen.push(f ? await subir(f, id, i + 1) : principal);
        }
        const sub = limpio($('#pr-sub').value);
        const producto = { id, nombre, subtitulo: sub, descripcion: sub, imagen: imagen.length ? imagen : [principal],
            colores: colores.map(c => ({ nombre: c.dataset.nombre, borde: c.dataset.hex, cajon: c.dataset.hex })),
            textosPromo: promos, opciones };
        if ($('#pr-cat').value === 'sillas') producto.subcategoria = 'sillas';
        await guardar([...await leer(), producto]);
        $('#pr-form').reset(); $('#pr-vista').hidden = true;
        reiniciarColores(); reiniciarPrecios();
        await pintarLista();
        aviso(`✔ "${nombre}" guardado. Falta publicar los cambios para que lo vean los clientes.`);
    } catch (err) { aviso('No se pudo guardar: ' + err.message, true); }
    finally { boton.disabled = false; }
}

$('#pr-conectar').onclick = async () => {
    if (!window.showDirectoryPicker) return aviso('Usa Google Chrome o Microsoft Edge en una computadora.', true);
    try {
        carpeta = await window.showDirectoryPicker({ mode: 'readwrite' });
        await pintarLista();
        $('#pr-inicio').hidden = true; $('#pr-trabajo').hidden = false;
        aviso('Tienda conectada.');
    } catch (e) { if (e.name !== 'AbortError') aviso('Esa no parece ser la carpeta de la tienda.', true); }
};
$('#pr-cat').onchange = () => { reiniciarPrecios(); pintarLista(); };
$('#pr-mas').onclick = filaPrecio;
$('#pr-form').onsubmit = crear;
$('#pr-foto').onchange = e => { const f = e.target.files[0]; $('#pr-vista').hidden = !f; if (f) $('#pr-vista').src = URL.createObjectURL(f); };
$('#pr-color-mas').onclick = () => { const n = limpio($('#pr-color-nombre').value); if (n) { agregarColor(n, $('#pr-color-hex').value, true); $('#pr-color-nombre').value = ''; } };
reiniciarColores(); reiniciarPrecios();
})();
