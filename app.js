/* El computador de Tess — simulador de escritorio (2005).
   Todo el contenido sale de content.json; este archivo solo tiene la parte funcional. */
{
'use strict';

/* ---------- Utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
// Texto con párrafos (línea en blanco), saltos de línea, **negrita** y *cursiva*
const fmt = s => String(s ?? '').trim() === '' ? '' : esc(s).trim().split(/\n\s*\n/).map(p =>
  '<p>' + p.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/\n/g, '<br>') + '</p>').join('');
const fecha = s => {
  if (!s) return null;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? s + 'T12:00' : s);
  return isNaN(d) ? null : d;
};
const fHora = d => d ? d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '';
const fCorta = d => d ? d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + fHora(d) : '';
const fLarga = d => d ? d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
const fDia = d => d ? d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const colorOk = (c, def) => /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : def;
const movil = () => matchMedia('(max-width: 760px)').matches;
const nombreArchivo = p => String(p || '').split('/').pop();
const sinCorreo = s => String(s || '').replace(/\s*<[^>]*>\s*/, '').trim() || String(s || '');

let D = null;                       // contenido cargado
const root = document.getElementById('raiz');

/* ---------- Iconos (SVG propios) ---------- */
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="gAzul" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ad6ff"/><stop offset="1" stop-color="#1757cf"/></linearGradient>
<linearGradient id="gVerde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bdf590"/><stop offset="1" stop-color="#2b9426"/></linearGradient>
<linearGradient id="gAmarillo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset="1" stop-color="#eeac22"/></linearGradient>
<linearGradient id="gRojo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa591"/><stop offset="1" stop-color="#c9241a"/></linearGradient>
<linearGradient id="gGris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#a9b3c1"/></linearGradient>
<linearGradient id="gPapel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dde7f5"/></linearGradient>
<linearGradient id="gBrillo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="gGlobo" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#d8f2ff"/><stop offset=".5" stop-color="#4aa3f0"/><stop offset="1" stop-color="#0d4fb8"/></radialGradient>
</defs></svg>`;

const CARPETA_FONDO = '<path d="M4 12h14l4 4h22v24H4z" fill="#e2a72b" stroke="#a8760f"/>';
const CARPETA_FRENTE = '<path d="M4 20h40l-3 20H7z" fill="url(#gAmarillo)" stroke="#a8760f"/><path d="M6 22h36" stroke="#fff7cf" opacity=".8"/>';
const espejo = s => `<g transform="matrix(-1 0 0 1 48 0)">${s}</g>`;
const FLECHA = '<circle cx="24" cy="24" r="19" fill="url(#gVerde)" stroke="#2a7a22"/><path d="M28 13L17 24l11 11" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="24" cy="13" rx="12" ry="5" fill="url(#gBrillo)"/>';
const SVG = {
  correo: '<rect x="4" y="11" width="36" height="26" rx="2" fill="url(#gPapel)" stroke="#5a78a8"/><path d="M5 12l17 14 17-14" fill="none" stroke="#5a78a8" stroke-width="1.6"/><circle cx="34" cy="32" r="10.5" fill="url(#gAzul)" stroke="#0b4bb3"/><text x="34" y="36.6" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="13" fill="#fff">@</text><ellipse cx="34" cy="26.5" rx="7" ry="3.4" fill="url(#gBrillo)"/>',
  messageit: '<circle cx="31" cy="14" r="7" fill="url(#gVerde)" stroke="#2a7a22"/><path d="M19 40c0-9 5-15 12-15s12 6 12 15z" fill="url(#gVerde)" stroke="#2a7a22"/><circle cx="18" cy="18" r="8" fill="url(#gAzul)" stroke="#0b4bb3"/><path d="M4 44c0-10 6-17 14-17s14 7 14 17z" fill="url(#gAzul)" stroke="#0b4bb3"/><ellipse cx="18" cy="14" rx="5" ry="2.6" fill="url(#gBrillo)"/><ellipse cx="31" cy="10.5" rx="4" ry="2" fill="url(#gBrillo)"/>',
  internet: '<circle cx="24" cy="24" r="17" fill="url(#gGlobo)" stroke="#0b4bb3"/><path d="M14 13c5-2 8 1 7 5s-6 3-6 8 4 6 2 9-7-2-8-7 0-12 5-15zM28 9c4 0 9 3 10 8-3 1-6-2-8 0s2 6-1 9-5-2-6-5 1-5 3-7-1-5 2-5zM30 32c3-1 6 0 6 2s-3 5-6 5-3-6 0-7z" fill="#5cc93f" opacity=".9"/><ellipse cx="24" cy="25" rx="22" ry="8" fill="none" stroke="#ffcf3a" stroke-width="2.2" transform="rotate(-20 24 25)"/><ellipse cx="21" cy="14" rx="10" ry="5" fill="url(#gBrillo)"/>',
  carpeta: CARPETA_FONDO + CARPETA_FRENTE,
  docs: CARPETA_FONDO + '<rect x="12" y="7" width="22" height="20" fill="#fff" stroke="#8aa0b8"/><path d="M15 12h16M15 16h16M15 20h12" stroke="#4a7fd4"/>' + CARPETA_FRENTE,
  imagenes: CARPETA_FONDO + '<rect x="12" y="6" width="24" height="19" fill="#fff" stroke="#8aa0b8"/><rect x="14" y="8" width="20" height="14" fill="#8fd0ff"/><path d="M14 22l6-7 4 4 3-3 7 6z" fill="#3fa63a"/><circle cx="29" cy="11.5" r="2" fill="#ffd23f"/>' + CARPETA_FRENTE,
  papelera: '<path d="M11 13h26l-3 29H14z" fill="url(#gGris)" stroke="#6a7686"/><path d="M18 18l1 21M24 18v21M30 18l-1 21" stroke="#8b96a6"/><path d="M14 16h5l-1 24h-2z" fill="#fff" opacity=".5"/><ellipse cx="24" cy="13" rx="13.5" ry="3.5" fill="#e4ebf3" stroke="#6a7686"/>',
  papelera_llena: '<path d="M11 13h26l-3 29H14z" fill="url(#gGris)" stroke="#6a7686"/><path d="M18 18l1 21M24 18v21M30 18l-1 21" stroke="#8b96a6"/><path d="M14 16h5l-1 24h-2z" fill="#fff" opacity=".5"/><ellipse cx="24" cy="13" rx="13.5" ry="3.5" fill="#e4ebf3" stroke="#6a7686"/><path d="M14 13c1-6 7-8 10-4 3-5 10-3 10 3l-2 2H16z" fill="#fff" stroke="#8b96a6"/><path d="M20 8l4 5M28 7l-2 6" stroke="#b9c2ce"/>',
  doc: '<path d="M10 4h20l8 8v32H10z" fill="url(#gPapel)" stroke="#6a84a8"/><path d="M30 4v8h8" fill="#dbe5f3" stroke="#6a84a8"/><rect x="5" y="18" width="23" height="12" rx="2" fill="url(#gAzul)" stroke="#0b4bb3"/><text x="16.5" y="27.4" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="8" fill="#fff">DOC</text><path d="M14 35h18M14 39h18M31 22h3M31 26h3" stroke="#9db0cc"/>',
  txt: '<path d="M10 4h20l8 8v32H10z" fill="#fff" stroke="#7a8696"/><path d="M30 4v8h8" fill="#e6e9ee" stroke="#7a8696"/><path d="M15 17h18M15 22h18M15 27h18M15 32h14M15 37h16" stroke="#9aa4b2"/>',
  imagen: '<rect x="5" y="9" width="38" height="30" rx="2" fill="#fff" stroke="#6a84a8"/><rect x="8" y="12" width="32" height="24" fill="#8fd0ff"/><path d="M8 36l10-12 7 7 5-5 10 10z" fill="#3fa63a"/><circle cx="33" cy="18" r="3.2" fill="#ffd23f"/>',
  error: '<circle cx="24" cy="24" r="19" fill="url(#gRojo)" stroke="#9c1a12"/><path d="M16 16l16 16M32 16L16 32" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="24" cy="13" rx="12" ry="5.5" fill="url(#gBrillo)"/>',
  info: '<circle cx="24" cy="24" r="19" fill="url(#gAzul)" stroke="#0b4bb3"/><circle cx="24" cy="14.5" r="3" fill="#fff"/><path d="M24 21v15" stroke="#fff" stroke-width="5" stroke-linecap="round"/><ellipse cx="24" cy="12" rx="12" ry="5" fill="url(#gBrillo)"/>',
  aviso: '<path d="M24 5L44 41H4z" fill="url(#gAmarillo)" stroke="#a8760f" stroke-linejoin="round"/><path d="M24 17v12" stroke="#3b2a00" stroke-width="4.5" stroke-linecap="round"/><circle cx="24" cy="35" r="2.6" fill="#3b2a00"/>',
  sol: '<circle cx="24" cy="31" r="12" fill="#ffe066" stroke="#e8a317"/><path d="M24 5v8M9 12l5 6M39 12l-5 6M3 25h7M38 25h7" stroke="#fff6c2" stroke-width="3.5" stroke-linecap="round"/><path d="M1 33c8-4 16-4 23-1s15 3 23-1v15H1z" fill="#fff" stroke="#cfe3ff"/><path d="M1 40c9-3 17-2 23 0s15 2 23-1" fill="none" stroke="#7fc0ff" stroke-width="2.5"/>',
  apagar: '<rect x="5" y="5" width="38" height="38" rx="8" fill="url(#gRojo)" stroke="#9c1a12"/><path d="M17 16a11 11 0 1 0 14 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M24 11v13" stroke="#fff" stroke-width="4" stroke-linecap="round"/><ellipse cx="24" cy="12" rx="13" ry="5" fill="url(#gBrillo)"/>',
  salir: '<rect x="5" y="5" width="38" height="38" rx="8" fill="url(#gAmarillo)" stroke="#a8760f"/><path d="M14 13h12v22H14z" fill="#fff" stroke="#a8760f"/><path d="M22 24h16M32 18l6 6-6 6" fill="none" stroke="#2a7a22" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  altavoz: '<path d="M8 18h8l10-8v28l-10-8H8z" fill="url(#gGris)" stroke="#4c5866"/><path d="M31 17c3 4 3 10 0 14M35 13c5 6 5 16 0 22" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>',
  atras: FLECHA,
  adelante: espejo(FLECHA),
  arriba: CARPETA_FONDO + CARPETA_FRENTE + '<path d="M24 36V14M16 22l8-8 8 8" fill="none" stroke="#2a7a22" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  detener: '<circle cx="24" cy="24" r="19" fill="url(#gRojo)" stroke="#9c1a12"/><path d="M17 17l14 14M31 17L17 31" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  actualizar: '<circle cx="24" cy="24" r="19" fill="url(#gVerde)" stroke="#2a7a22"/><path d="M33 20a10 10 0 1 0 1 8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M27 13l9 5-9 5z" fill="#fff"/>',
  casa: '<path d="M11 22v18h26V22L24 11z" fill="url(#gPapel)" stroke="#6a84a8"/><path d="M6 24L24 8l18 16" fill="none" stroke="#c0392b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><rect x="20" y="28" width="8" height="12" fill="#a8641f"/>',
  buscar: '<path d="M28 28l12 12" stroke="#8a5a2a" stroke-width="6" stroke-linecap="round"/><circle cx="20" cy="20" r="11" fill="#d4eeff" stroke="#3b5b8a" stroke-width="3"/><ellipse cx="17" cy="15" rx="6" ry="3" fill="url(#gBrillo)"/>',
  responder: '<path d="M20 12L6 24l14 12v-7c9 0 16 2 22 10-2-12-9-19-22-20z" fill="url(#gAzul)" stroke="#0b4bb3" stroke-linejoin="round"/>',
  reenviar: espejo('<path d="M20 12L6 24l14 12v-7c9 0 16 2 22 10-2-12-9-19-22-20z" fill="url(#gAzul)" stroke="#0b4bb3" stroke-linejoin="round"/>'),
  enviar: '<path d="M4 22l40-16-12 36-8-14z" fill="url(#gAzul)" stroke="#0b4bb3" stroke-linejoin="round"/><path d="M24 28L44 6" stroke="#0b4bb3"/>',
  nuevo: '<rect x="4" y="13" width="34" height="24" rx="2" fill="url(#gPapel)" stroke="#5a78a8"/><path d="M5 14l16 13 16-13" fill="none" stroke="#5a78a8" stroke-width="1.6"/><path d="M38 4l2.5 6 6.5.5-5 4 1.6 6.5L38 17.5 32.4 21 34 14.5l-5-4 6.5-.5z" fill="#ffd23f" stroke="#c48a00"/>',
  zumbido: '<path d="M27 3L9 28h13l-4 17 21-27H26z" fill="url(#gAmarillo)" stroke="#a8760f" stroke-linejoin="round"/>',
  emoticono: '<circle cx="24" cy="24" r="19" fill="url(#gAmarillo)" stroke="#a8760f"/><circle cx="17" cy="19" r="2.8" fill="#3b2a00"/><circle cx="31" cy="19" r="2.8" fill="#3b2a00"/><path d="M14 28c4 7 16 7 20 0" fill="none" stroke="#3b2a00" stroke-width="3" stroke-linecap="round"/>',
  clip: '<path d="M30 14L16 28a5 5 0 0 0 7 7l15-15a8 8 0 0 0-11-11L11 25a11 11 0 0 0 16 16l12-12" fill="none" stroke="#555" stroke-width="3.2" stroke-linecap="round"/>',
};
const ico = (n, s = 32) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">${SVG[n] || SVG.doc}</svg>`;

// Avatar por defecto (silueta)
const AV = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4e6ff"/><stop offset="1" stop-color="#4a8fe0"/></linearGradient></defs><rect width="48" height="48" fill="url(#a)"/><circle cx="24" cy="19" r="9" fill="#fff" opacity=".92"/><path d="M7 48c0-12 7-18 17-18s17 6 17 18z" fill="#fff" opacity=".92"/></svg>');
const avatar = (src, cls = '') => `<img class="av ${cls}" src="${esc(src || AV)}" alt="">`;
const imgTag = (src, alt = '', cls = '') => src
  ? `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}">`
  : `<span class="img-falta ${cls}"><b>${esc(alt || 'imagen')}</b><small>imagen pendiente</small></span>`;

// Imagen que no existe todavía: un recuadro con su nombre (o la silueta, si es un avatar)
document.addEventListener('error', ev => {
  const im = ev.target;
  if (!(im instanceof HTMLImageElement) || im.dataset.fallo) return;
  im.dataset.fallo = '1';
  if (im.classList.contains('av')) { im.src = AV; return; }
  const sp = document.createElement('span');
  sp.className = 'img-falta ' + im.className;
  sp.innerHTML = `<b>${esc(nombreArchivo(im.getAttribute('src')))}</b><small>imagen pendiente</small>`;
  im.replaceWith(sp);
}, true);

function sonido(k) {
  const s = D && D.settings.sounds && D.settings.sounds[k];
  if (!s) return;
  try { const a = new Audio(s); a.volume = 0.7; a.play().catch(() => {}); } catch (e) { /* sin sonido */ }
}

/* ---------- Carga del contenido ---------- */
const A = x => Array.isArray(x) ? x : [];
const esYo = (s, d = D) => s === d.user.id || s === d.user.name;
const contacto = s => D.contacts.find(c => c.id === s || c.name === s) || { id: s, name: s };

function normalizar(d) {
  d.settings = d.settings || {};
  d.user = d.user || {};
  d.user.id = d.user.id || 'tess';
  d.user.name = d.user.name || 'Tess';
  d.contacts = A(d.contacts);
  d.messages = A(d.messages).map(c => ({ ...c, messages: A(c.messages) }));
  d.documents = A(d.documents);
  d.pictures = A(d.pictures);
  d.recycleBin = A(d.recycleBin);
  d.browser = d.browser || {};
  d.browser.tabs = A(d.browser.tabs);
  // Lo que llegó después de la última sesión de Tess aparece sin leer
  const ult = fecha(d.settings.lastSession);
  const despues = s => !!(ult && fecha(s) && fecha(s) > ult);
  const em = d.emails || {};
  d.emails = {};
  for (const f of ['inbox', 'sent', 'drafts', 'spam']) {
    d.emails[f] = A(em[f]).map((e, i) => ({
      ...e, _id: f + i, _folder: f,
      _unread: (f === 'sent' || f === 'drafts') ? false : (typeof e.read === 'boolean' ? !e.read : despues(e.date)),
    }));
  }
  for (const c of d.messages) for (const m of c.messages) {
    m._off = typeof m.read === 'boolean' ? !m.read : (despues(m.time) && !esYo(m.sender, d));
    m._new = m._off;
  }
  return d;
}

function iniciar(texto, origen) {
  try {
    D = normalizar(JSON.parse(texto));
  } catch (e) {
    pantallaCarga(`Hay un error en ${origen}: ${e.message}. Revisa comas, comillas y llaves cerca de esa posición.`);
    return;
  }
  pantallaLogin();
}

function pantallaCarga(msg) {
  WM.lista = [];
  root.innerHTML = `<div class="pant carga"><div class="carga-caja">
    <h1>${ico('aviso', 32)} No se pudo cargar el contenido</h1>
    <p>${esc(msg)}</p>
    <p>Arrastra <b>content.json</b> a esta ventana, o elígelo:</p>
    <label class="btn">Elegir archivo…<input type="file" accept=".json,application/json" hidden></label>
    <p class="carga-nota">Publicado en la web (Vercel, itch.io) se carga solo. Si abriste index.html con doble clic, el navegador no deja leer el archivo: arrástralo aquí o usa un servidor local.</p>
  </div></div>`;
  $('input', root).addEventListener('change', e => leerArchivo(e.target.files[0]));
}
function leerArchivo(f) { if (f) f.text().then(t => iniciar(t, f.name)); }
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); leerArchivo(e.dataTransfer.files[0]); });

/* ---------- Ventanas ---------- */
const WM = { z: 20, n: 0, lista: [], activa: null };

function ventana(o) {
  const ya = o.id && WM.lista.find(w => w.id === o.id);
  if (ya) { ya.nueva = false; ya.restaurar(); return ya; }
  if (!o.dialogo) $$('.globo').forEach(g => g.remove());
  const cont = $('#ventanas'), area = cont.getBoundingClientRect();
  const el = document.createElement('section');
  el.className = 'win ' + (o.dialogo ? 'dlg ' : '') + (o.clase || '');
  el.innerHTML = `<header class="win-bar"><span class="win-ico">${o.icono ? ico(o.icono, 16) : ''}</span><span class="win-tit"></span><span class="win-btns">${o.dialogo ? '' : '<button class="wb wb-min" aria-label="Minimizar"></button><button class="wb wb-max" aria-label="Maximizar"></button>'}<button class="wb wb-x" aria-label="Cerrar"></button></span></header><div class="win-cuerpo"></div>`;
  const W = Math.min(o.ancho || 640, area.width - 12);
  const k = WM.n % 7;
  el.style.width = W + 'px';
  if (o.alto !== 'auto') el.style.height = Math.min(o.alto || 440, area.height - 12) + 'px';
  el.style.left = Math.max(4, Math.min(110 + k * 26 + (o.dx || 0), area.width - W - 6)) + 'px';
  el.style.top = Math.max(4, Math.min(16 + k * 24, area.height - (o.alto || 300) - 6)) + 'px';
  cont.append(el);

  const w = { id: o.id || 'v' + WM.n, el, cuerpo: $('.win-cuerpo', el), nueva: true, tb: null };
  WM.n++;
  if (!o.dialogo) {
    const b = document.createElement('button');
    b.className = 'tb';
    b.innerHTML = `${o.icono ? ico(o.icono, 16) : ''}<span></span>`;
    b.onclick = () => (WM.activa === w && !el.hidden) ? w.minimizar() : w.restaurar();
    $('#tareas').append(b);
    w.tb = b;
  }
  w.titulo = t => { $('.win-tit', el).textContent = t; if (w.tb) { $('span', w.tb).textContent = t; w.tb.title = t; } el.setAttribute('aria-label', t); };
  w.enfocar = () => {
    el.style.zIndex = ++WM.z;
    WM.activa = w;
    WM.lista.forEach(v => { v.el.classList.toggle('activa', v === w); if (v.tb) v.tb.classList.toggle('activa', v === w); });
  };
  w.minimizar = () => { el.hidden = true; if (w.tb) w.tb.classList.remove('activa'); if (WM.activa === w) WM.activa = null; };
  w.restaurar = () => { el.hidden = false; w.enfocar(); };
  w.maximizar = () => el.classList.toggle('max');
  w.centrar = () => {
    const a = cont.getBoundingClientRect();
    el.style.left = Math.max(4, (a.width - el.offsetWidth) / 2) + 'px';
    el.style.top = Math.max(4, (a.height - el.offsetHeight) / 2.4) + 'px';
  };
  w.cerrar = () => {
    el.remove();
    if (w.tb) w.tb.remove();
    WM.lista = WM.lista.filter(v => v !== w);
    if (WM.activa === w) {
      const sig = WM.lista.filter(v => !v.el.hidden).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
      if (sig) sig.enfocar(); else WM.activa = null;
    }
  };
  w.titulo(o.titulo || '');

  el.addEventListener('pointerdown', () => { if (WM.activa !== w) w.enfocar(); });
  $('.wb-x', el).onclick = w.cerrar;
  if (!o.dialogo) {
    $('.wb-min', el).onclick = w.minimizar;
    $('.wb-max', el).onclick = w.maximizar;
  }
  const bar = $('.win-bar', el);
  bar.addEventListener('dblclick', e => { if (!o.dialogo && !e.target.closest('.wb')) w.maximizar(); });
  bar.addEventListener('pointerdown', e => {
    if (e.target.closest('.wb') || el.classList.contains('max') || (movil() && !o.dialogo)) return;
    const r0 = el.getBoundingClientRect(), a = cont.getBoundingClientRect();
    const dx = e.clientX - r0.left, dy = e.clientY - r0.top;
    bar.setPointerCapture(e.pointerId);
    const mover = ev => {
      el.style.left = Math.min(Math.max(ev.clientX - a.left - dx, 60 - r0.width), a.width - 60) + 'px';
      el.style.top = Math.min(Math.max(ev.clientY - a.top - dy, 0), a.height - 30) + 'px';
    };
    const soltar = () => {
      bar.removeEventListener('pointermove', mover);
      bar.removeEventListener('pointerup', soltar);
      bar.removeEventListener('pointercancel', soltar);
    };
    bar.addEventListener('pointermove', mover);
    bar.addEventListener('pointerup', soltar);
    bar.addEventListener('pointercancel', soltar);
  });
  WM.lista.push(w);
  w.enfocar();
  return w;
}

function aviso(titulo, texto, tipo = 'error') {
  sonido(tipo === 'error' ? 'error' : 'notify');
  const w = ventana({ titulo, ancho: 400, alto: 'auto', dialogo: true });
  w.cuerpo.innerHTML = `<div class="dlg-cont">${ico(tipo, 34)}<p>${esc(texto)}</p></div><div class="dlg-pie"><button class="btn">Aceptar</button></div>`;
  w.centrar();
  const b = $('.btn', w.cuerpo);
  b.onclick = w.cerrar;
  b.focus();
}

// Clic para seleccionar y doble clic para abrir; en pantallas táctiles, un toque abre.
function seleccionable(cont, sel, alSel, alAbrir) {
  let tipo = 'mouse';
  cont.addEventListener('pointerup', e => { tipo = e.pointerType; });
  cont.addEventListener('click', e => {
    const b = e.target.closest(sel);
    if (!b) return;
    alSel(b);
    if (tipo === 'touch' || tipo === 'pen') alAbrir(b);
  });
  cont.addEventListener('dblclick', e => { const b = e.target.closest(sel); if (b && tipo === 'mouse') alAbrir(b); });
  cont.addEventListener('keydown', e => { const b = e.target.closest(sel); if (b && e.key === 'Enter') { e.preventDefault(); alAbrir(b); } });
}

/* ---------- Inicio de sesión, apagado ---------- */
function pantallaLogin() {
  WM.lista = []; WM.activa = null;
  const u = D.user, ult = fecha(D.settings.lastSession);
  root.innerHTML = `<div id="login" class="pant">
    <div class="lg-franja"></div>
    <div class="lg-centro">
      <div class="lg-izq">${ico('sol', 72)}<div class="lg-marca">${esc(D.settings.osName || 'Horizonte')}<small>${esc(D.settings.osEdition || 'Home Edition')}</small></div><p>Para empezar, haz clic en tu nombre de usuario</p></div>
      <div class="lg-linea"></div>
      <div class="lg-der"><button class="lg-user" id="lg-user">${avatar(u.avatar, 'lg-av')}<span><b>${esc(u.name)}</b>${ult ? `<small>Última sesión: ${esc(fLarga(ult))}, ${esc(fHora(ult))}</small>` : ''}</span></button></div>
    </div>
    <div class="lg-franja lg-pie"><button class="lg-apagar" id="lg-apagar">${ico('apagar', 30)}<span>Apagar el equipo</span></button></div>
  </div>`;
  $('#lg-user').onclick = () => {
    const b = $('#lg-user');
    if (b.disabled) return;
    b.disabled = true;
    b.classList.add('entrando');
    $('small', b) ? $('small', b).textContent = 'Cargando tu configuración personal…' : b.lastElementChild.insertAdjacentHTML('beforeend', '<small>Cargando tu configuración personal…</small>');
    sonido('startup');
    setTimeout(pantallaEscritorio, 1300);
  };
  $('#lg-apagar').onclick = () => salir(true);
}

function salir(apagar) {
  const p = $('.pant', root);
  if (p) p.classList.add('saliendo');
  root.insertAdjacentHTML('beforeend', `<div class="cierre">${apagar ? 'Apagando el equipo…' : 'Cerrando sesión…'}</div>`);
  setTimeout(apagar ? pantallaApagado : pantallaLogin, 1500);
}

function pantallaApagado() {
  WM.lista = []; WM.activa = null;
  root.innerHTML = `<div class="pant apagado"><p>Ya puedes apagar el equipo de forma segura.</p><button class="btn-claro" id="encender">Encender</button></div>`;
  $('#encender').onclick = pantallaLogin;
}

/* ---------- Escritorio ---------- */
const papeleraIco = () => D.recycleBin.length ? 'papelera_llena' : 'papelera';
const APPS = {
  correo: { nombre: 'Correo', ico: () => 'correo', abrir: () => abrirCorreo() },
  messageit: { nombre: 'MessageIt', ico: () => 'messageit', abrir: () => abrirMessageIt() },
  internet: { nombre: 'Internet', ico: () => 'internet', abrir: () => abrirNavegador() },
  docs: { nombre: 'Mis documentos', ico: () => 'docs', abrir: () => abrirCarpeta('docs') },
  imagenes: { nombre: 'Mis imágenes', ico: () => 'imagenes', abrir: () => abrirCarpeta('imagenes') },
  papelera: { nombre: 'Papelera de reciclaje', ico: papeleraIco, abrir: () => abrirCarpeta('papelera') },
};
const EN_ESCRITORIO = ['correo', 'messageit', 'internet', 'docs', 'papelera'];

function pantallaEscritorio() {
  const fondo = D.settings.wallpaper ? ` style="background-image:url('${esc(D.settings.wallpaper)}')"` : '';
  const reloj = fecha(D.settings.clock) || fecha(D.settings.lastSession);
  root.innerHTML = `<div id="esc" class="pant">
    <div id="escritorio" class="${fondo ? 'con-fondo' : ''}"${fondo}>
      <div id="iconos">${EN_ESCRITORIO.map(k => `<button class="icono" data-app="${k}">${ico(APPS[k].ico(), 48)}<span>${esc(APPS[k].nombre)}</span></button>`).join('')}</div>
      <div id="ventanas"></div>
    </div>
    <div id="barra">
      <button id="inicio" aria-haspopup="true" aria-expanded="false">${ico('sol', 24)}<span>Inicio</span></button>
      <div id="tareas"></div>
      <div id="bandeja"><button class="bj" id="bj-mi" title="MessageIt: sin conexión">${ico('messageit', 16)}</button><span class="bj" title="Volumen">${ico('altavoz', 16)}</span><span id="reloj" title="${esc(fLarga(reloj))}">${esc(fHora(reloj))}</span></div>
    </div>
    <div id="menu" hidden></div>
  </div>`;
  WM.lista = []; WM.activa = null;

  const iconos = $('#iconos');
  seleccionable(iconos, '.icono',
    b => { $$('.icono.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); },
    b => APPS[b.dataset.app].abrir());
  $('#escritorio').addEventListener('pointerdown', e => {
    if (!e.target.closest('.icono, .win')) $$('.icono.sel').forEach(x => x.classList.remove('sel'));
  });

  // Menú Inicio
  const menu = $('#menu'), bIni = $('#inicio');
  const item = (k, sub) => `<button class="mn-it" data-app="${k}">${ico(APPS[k].ico(), 30)}<span><b>${esc(APPS[k].nombre)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
  menu.innerHTML = `<div class="mn-cab">${avatar(D.user.avatar, 'mn-av')}<b>${esc(D.user.name)}</b></div>
    <div class="mn-cols"><div class="mn-izq">${item('internet', 'Navegador web')}${item('correo', 'Correo electrónico')}${item('messageit', 'Mensajería instantánea')}</div>
    <div class="mn-der">${item('docs')}${item('imagenes')}${item('papelera')}</div></div>
    <div class="mn-pie"><button data-acc="salir">${ico('salir', 22)}<span>Cerrar sesión</span></button><button data-acc="apagar">${ico('apagar', 22)}<span>Apagar equipo</span></button></div>`;
  const toggleMenu = abrir => { menu.hidden = !abrir; bIni.classList.toggle('abierto', abrir); bIni.setAttribute('aria-expanded', String(abrir)); };
  bIni.onclick = () => toggleMenu(menu.hidden);
  menu.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    toggleMenu(false);
    if (b.dataset.app) APPS[b.dataset.app].abrir();
    else salir(b.dataset.acc === 'apagar');
  });
  $('#esc').addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#menu, #inicio')) toggleMenu(false); });
  $('#bj-mi').onclick = () => abrirMessageIt();

  // Aviso de correos sin leer
  const n = D.emails.inbox.filter(e => e._unread).length;
  if (n) setTimeout(() => {
    if (!$('#esc')) return;
    globo('Correo', `Tienes ${n} ${n === 1 ? 'mensaje' : 'mensajes'} sin leer en la Bandeja de entrada.`, abrirCorreo);
  }, 1600);
}

function globo(titulo, texto, accion) {
  const g = document.createElement('div');
  g.className = 'globo';
  g.innerHTML = `<button class="gl-x" aria-label="Cerrar">×</button><b>${ico('info', 16)} ${esc(titulo)}</b><p>${esc(texto)}</p>`;
  $('#esc').append(g);
  g.onclick = e => { g.remove(); if (!e.target.closest('.gl-x')) accion(); };
  setTimeout(() => g.remove(), 12000);
  sonido('notify');
}

/* ---------- Correo ---------- */
const SIN_RED_CORREO = 'No se pudo conectar con el servidor de correo. Comprueba tu conexión a Internet e inténtalo de nuevo.';
const CARPETAS_CORREO = [['inbox', 'Bandeja de entrada', 'correo'], ['sent', 'Elementos enviados', 'enviar'], ['drafts', 'Borradores', 'txt'], ['spam', 'Correo no deseado', 'aviso']];
const normMM = m => typeof m === 'string'
  ? { file: m, name: nombreArchivo(m), inline: false }
  : { file: (m && m.file) || '', name: (m && m.name) || nombreArchivo(m && m.file), inline: !!(m && m.inline) };

function abrirCorreo() {
  const w = ventana({ id: 'correo', titulo: 'Correo', icono: 'correo', ancho: 880, alto: 580 });
  if (!w.nueva) return;
  let carpeta = 'inbox', sel = null;
  const HERR = [['Crear correo', 'nuevo'], ['Responder', 'responder'], ['Reenviar', 'reenviar'], ['Eliminar', 'detener'], ['Enviar y recibir', 'actualizar']];
  w.cuerpo.innerHTML = `<div class="app app-correo">
    <div class="herr">${HERR.map(([t, i]) => `<button class="hb">${ico(i, 22)}<span>${t}</span></button>`).join('')}</div>
    <div class="co-main">
      <nav class="co-carp" aria-label="Carpetas"><div class="panel-tit">Carpetas</div><ul></ul></nav>
      <div class="co-der"><div class="co-lista"></div><article class="co-vista"></article></div>
    </div>
    <div class="estado"></div></div>`;
  const ul = $('.co-carp ul', w.cuerpo), lista = $('.co-lista', w.cuerpo), vista = $('.co-vista', w.cuerpo), der = $('.co-der', w.cuerpo), estado = $('.estado', w.cuerpo);
  $('.herr', w.cuerpo).onclick = e => { if (e.target.closest('.hb')) aviso('Correo', SIN_RED_CORREO); };

  const pintar = () => {
    const correos = D.emails[carpeta];
    const nom = CARPETAS_CORREO.find(c => c[0] === carpeta)[1];
    w.titulo(`${nom} - Correo`);
    ul.innerHTML = CARPETAS_CORREO.map(([k, n, i]) => {
      const u = D.emails[k].filter(e => e._unread).length;
      return `<li><button data-f="${k}" class="${k === carpeta ? 'sel' : ''} ${u ? 'neg' : ''}">${ico(i, 18)}<span>${n}${u ? ` (${u})` : ''}</span></button></li>`;
    }).join('');
    const orden = [...correos].sort((a, b) => (fecha(b.date) || 0) - (fecha(a.date) || 0));
    const salida = carpeta === 'sent' || carpeta === 'drafts';
    lista.innerHTML = orden.length
      ? `<div class="co-fila co-th"><span></span><span>${salida ? 'Para' : 'De'}</span><span>Asunto</span><span>${salida ? 'Fecha' : 'Recibido'}</span></div>` +
        orden.map(e => `<button class="co-fila ${e._unread ? 'neg' : ''} ${e === sel ? 'sel' : ''}" data-id="${e._id}"><span>${(e.multimedia || []).length ? ico('clip', 14) : ''}</span><span>${esc(sinCorreo(salida ? e.recipient : e.sender))}</span><span>${carpeta === 'spam' || e.spam ? '<em class="tag-spam">SPAM</em> ' : ''}${esc(e.subject || '(sin asunto)')}</span><span>${esc(fCorta(fecha(e.date)))}</span></button>`).join('')
      : '<p class="vacio">No hay elementos en esta carpeta.</p>';
    const u = correos.filter(e => e._unread).length;
    estado.innerHTML = `<span>${correos.length} ${correos.length === 1 ? 'mensaje' : 'mensajes'}, ${u} sin leer</span><span>Trabajando sin conexión</span>`;
    pintarVista();
  };

  const pintarVista = () => {
    der.classList.toggle('leyendo', !!sel);
    if (!sel) { vista.innerHTML = '<p class="vacio">Selecciona un mensaje para leerlo.</p>'; return; }
    const e = sel, d = fecha(e.date), mm = (e.multimedia || []).map(normMM);
    const imgs = mm.map(m => ({ file: m.file, name: m.name, date: e.date }));
    vista.innerHTML = `<button class="btn co-volver">‹ Volver a la lista</button>
      <header class="co-cab"><h2>${e._folder === 'spam' || e.spam ? '<em class="tag-spam">SPAM</em> ' : ''}${esc(e.subject || '(sin asunto)')}</h2>
      <dl><dt>De:</dt><dd>${esc(e.sender)}</dd><dt>Para:</dt><dd>${esc(e.recipient)}</dd><dt>Fecha:</dt><dd>${esc(fLarga(d))}, ${esc(fHora(d))}</dd>${mm.some(m => !m.inline) ? `<dt>Adjuntos:</dt><dd>${mm.filter(m => !m.inline).map(m => esc(m.name)).join(', ')}</dd>` : ''}</dl></header>
      ${e._folder === 'drafts' ? '<p class="co-nota">Este mensaje no se ha enviado.</p>' : ''}
      <div class="co-cuerpo">${mm.map((m, i) => m.inline ? `<button class="co-inl" data-i="${i}">${imgTag(m.file, m.name)}</button>` : '').join('')}${fmt(e.content)}</div>
      ${mm.some(m => !m.inline) ? `<div class="co-adj">${mm.map((m, i) => m.inline ? '' : `<button class="adj" data-i="${i}">${imgTag(m.file, m.name)}<span>${esc(m.name)}</span></button>`).join('')}</div>` : ''}`;
    vista.scrollTop = 0;
    vista.onclick = ev => {
      if (ev.target.closest('.co-volver')) { sel = null; pintar(); return; }
      const b = ev.target.closest('[data-i]');
      if (b) abrirVisor(imgs, +b.dataset.i);
    };
  };

  ul.onclick = e => { const b = e.target.closest('[data-f]'); if (b) { carpeta = b.dataset.f; sel = null; pintar(); } };
  lista.onclick = e => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    sel = D.emails[carpeta].find(x => x._id === b.dataset.id);
    sel._unread = false;
    pintar();
  };
  pintar();
}

/* ---------- MessageIt ---------- */
const chatDe = c => D.messages.find(m => m.with === c.id || m.with === c.name);
const nuevos = c => { const ch = chatDe(c); return ch ? ch.messages.filter(m => m._new).length : 0; };

function abrirMessageIt() {
  const w = ventana({ id: 'messageit', titulo: 'MessageIt', icono: 'messageit', ancho: 310, alto: 540, dx: 560 });
  if (!w.nueva) return;
  const pintar = () => {
    const grupos = {};
    D.contacts.forEach(c => (grupos[c.group || 'Contactos'] = grupos[c.group || 'Contactos'] || []).push(c));
    w.cuerpo.innerHTML = `<div class="app app-mi">
      <div class="mi-cab">${avatar(D.user.avatar, 'mi-av')}<div><b>${esc(D.user.screenName || D.user.name)}</b><span class="mi-est">(Desconectada)</span>${D.user.personalMessage ? `<i>${esc(D.user.personalMessage)}</i>` : ''}</div></div>
      <div class="mi-aviso">${ico('info', 16)}<span>No se pudo iniciar sesión en MessageIt. Puedes leer las conversaciones guardadas en este equipo.</span></div>
      <div class="mi-lista">${Object.entries(grupos).map(([g, cs]) => `<div class="mi-grupo">${esc(g)} (${cs.length})</div>` + cs.map(c => {
        const n = nuevos(c);
        return `<button class="mi-c" data-c="${esc(c.id)}">${avatar(c.avatar, 'mi-cav')}<span><b>${esc(c.screenName || c.name)}</b>${c.personalMessage ? `<i>${esc(c.personalMessage)}</i>` : ''}</span>${n ? `<em class="badge" title="Mensajes sin leer">${n}</em>` : ''}</button>`;
      }).join('')).join('') || '<p class="vacio">No hay contactos.</p>'}</div>
      <div class="mi-pie"><button class="lnk" data-x="agregar">Agregar un contacto</button></div></div>`;
  };
  w.repintar = pintar;
  w.cuerpo.onclick = e => {
    const c = e.target.closest('[data-c]');
    if (c) { abrirChat(contacto(c.dataset.c)); pintar(); return; }
    if (e.target.closest('[data-x]')) aviso('MessageIt', 'No puedes agregar contactos sin conexión.');
  };
  pintar();
}

function abrirChat(c) {
  const w = ventana({ id: 'chat-' + c.id, titulo: `${c.name} - Conversación`, icono: 'messageit', ancho: 540, alto: 520, dx: 90 });
  if (!w.nueva) return;
  const ch = chatDe(c) || { messages: [] };
  let html = '', dia = '', separado = false;
  for (const m of ch.messages) {
    const d = fecha(m.time);
    if (m._off && !separado) { html += '<div class="ch-sep ch-off">Mensajes recibidos mientras estabas desconectada</div>'; separado = true; dia = ''; }
    const k = d ? d.toDateString() : '';
    if (k && k !== dia) { dia = k; html += `<div class="ch-sep">${esc(fLarga(d))}</div>`; }
    const yo = esYo(m.sender), p = yo ? D.user : contacto(m.sender);
    html += `<div class="ch-m ${yo ? 'yo' : ''}"><div class="ch-q">${esc(p.screenName || p.name)} dice${d ? ` (${esc(fHora(d))})` : ''}:</div><div class="ch-t">${fmt(m.content)}</div></div>`;
    m._new = false;
  }
  w.cuerpo.innerHTML = `<div class="app app-chat">
    <div class="ch-cab"><b>Para:</b> ${esc(c.name)}${c.email ? ` &lt;${esc(c.email)}&gt;` : ''}${c.personalMessage ? `<i>${esc(c.personalMessage)}</i>` : ''}</div>
    <div class="ch-main"><div class="ch-hist">${html || '<p class="vacio">No hay conversaciones guardadas con este contacto.</p>'}</div>
      <div class="ch-avs">${avatar(c.avatar, 'ch-av')}${avatar(D.user.avatar, 'ch-av')}</div></div>
    <div class="ch-herr"><button class="hb" data-k="zumbido">${ico('zumbido', 18)}<span>Zumbido</span></button><button class="hb" data-k="emo">${ico('emoticono', 18)}<span>Emoticonos</span></button></div>
    <form class="ch-esc"><textarea rows="2" aria-label="Escribe un mensaje" placeholder="Escribe un mensaje…"></textarea><button class="btn" type="submit">Enviar</button></form></div>`;
  const hist = $('.ch-hist', w.cuerpo);
  hist.scrollTop = hist.scrollHeight;
  const sinRed = () => aviso('MessageIt', `No se pudo entregar el mensaje a ${c.name}. MessageIt no está conectado.`);
  $('.ch-herr', w.cuerpo).onclick = e => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    if (b.dataset.k === 'zumbido') {
      w.el.classList.remove('zumb'); void w.el.offsetWidth; w.el.classList.add('zumb');
      sonido('nudge');
      setTimeout(() => aviso('MessageIt', `No se pudo enviar un zumbido a ${c.name}: no estás conectada.`), 550);
    } else aviso('MessageIt', 'Los emoticonos no están disponibles sin conexión.', 'info');
  };
  const form = $('form', w.cuerpo), ta = $('textarea', w.cuerpo);
  form.onsubmit = e => { e.preventDefault(); sinRed(); };
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sinRed(); } };
  const mi = WM.lista.find(v => v.id === 'messageit');
  if (mi && mi.repintar) mi.repintar();
}

/* ---------- Navegador ---------- */
const paginaError = url => `<div class="pg-error">
  <div class="pe-tit">${ico('info', 40)}<h1>No se puede mostrar la página</h1></div>
  <p>La página que buscas no está disponible en este momento. Puede que el sitio tenga problemas técnicos o que debas revisar la configuración del navegador.</p>
  <hr><p>Prueba lo siguiente:</p>
  <ul><li>Haz clic en <b>Actualizar</b> o inténtalo más tarde.</li><li>Comprueba que la dirección <b>${esc(url)}</b> esté bien escrita.</li><li>Comprueba la conexión de red de este equipo.</li></ul>
  <p class="pe-cod">No se encuentra el servidor o hay un error de DNS.<br>Sin conexión a Internet</p></div>`;

function paginaHTML(t) {
  const L = ['portal', 'news', 'site'].includes(t.layout) ? t.layout : 'news';
  const c = colorOk(t.color, L === 'news' ? '#8a1c1c' : L === 'portal' ? '#2a5db0' : '#1f4f7a');
  const d = fecha(t.date);
  const menu = A(t.menu).map(m => `<a href="#">${esc(m)}</a>`).join('');
  const links = A(t.links).map(m => `<li><a href="#">${esc(m)}</a></li>`).join('');
  const fig = t.image ? `<figure>${imgTag(t.image, t.caption || t.headline)}${t.caption ? `<figcaption>${esc(t.caption)}</figcaption>` : ''}</figure>` : '';
  const firma = L !== 'portal' && (t.author || d) ? `<p class="pg-firma">${t.author ? esc(t.author) + ' · ' : ''}${esc(fDia(d))}</p>` : '';
  const cuerpo = `${t.headline ? `<h1>${esc(t.headline)}</h1>` : ''}${t.subheadline ? `<p class="pg-sub">${esc(t.subheadline)}</p>` : ''}${firma}${fig}${fmt(t.content)}`;
  const lado = (t.side || links) ? `<aside><h3>${esc(t.sideTitle || (L === 'news' ? 'Más noticias' : 'Enlaces'))}</h3>${fmt(t.side)}${links ? `<ul>${links}</ul>` : ''}</aside>` : '';
  const pie = `<footer>© ${d ? d.getFullYear() : 2005} ${esc(t.site)}</footer>`;
  if (L === 'portal') return `<div class="pg pg-portal" style="--c:${c}"><header class="pg-cab"><span class="pg-logo">${esc(t.site)}</span><form class="pg-busca"><input aria-label="Buscar en la Web" placeholder="Buscar en la Web"><button>Buscar</button></form></header>${menu ? `<nav class="pg-nav">${menu}</nav>` : ''}<div class="pg-cols"><main>${cuerpo}</main>${lado}</div>${pie}</div>`;
  if (L === 'site') return `<div class="pg pg-site" style="--c:${c}"><header class="pg-cab"><span class="pg-logo">${esc(t.site)}</span></header><div class="pg-cols ${menu ? '' : 'sin-menu'}">${menu ? `<nav class="pg-menu">${menu}</nav>` : ''}<main>${cuerpo}${lado}</main></div>${pie}</div>`;
  return `<div class="pg pg-news" style="--c:${c}"><header class="pg-cab"><span class="pg-fecha">${esc(fLarga(d))}</span><span class="pg-logo">${esc(t.site)}</span></header>${menu ? `<nav class="pg-nav">${menu}</nav>` : ''}<div class="pg-cols"><main>${cuerpo}</main>${lado}</div>${pie}</div>`;
}

function abrirNavegador() {
  const w = ventana({ id: 'internet', titulo: 'Navegador', icono: 'internet', ancho: 920, alto: 620, dx: 40 });
  if (!w.nueva) return;
  const tabs = D.browser.tabs.map(t => ({ t, error: false, url: t.url || '' }));
  let act = Math.max(0, Math.min(+D.browser.activeTab || 0, tabs.length - 1));
  w.cuerpo.innerHTML = `<div class="app app-nav">
    <div class="herr"><button class="hb" data-k="atras">${ico('atras', 24)}<span>Atrás</span></button><button class="hb" disabled>${ico('adelante', 24)}</button><button class="hb" data-k="detener">${ico('detener', 22)}</button><button class="hb" data-k="actualizar">${ico('actualizar', 22)}</button><button class="hb" data-k="inicio">${ico('casa', 22)}</button><button class="hb" data-k="buscar">${ico('buscar', 22)}<span>Búsqueda</span></button></div>
    <form class="nav-dir"><label for="nav-dir-in">Dirección</label><input id="nav-dir-in" spellcheck="false" autocomplete="off"><button class="btn">Ir</button></form>
    <div class="nav-tabs" role="tablist"></div>
    <div class="nav-prog"><i></i></div>
    <div class="nav-pag"></div>
    <div class="estado"><span class="es-txt">Listo</span><span class="es-zona">${ico('internet', 14)} Internet</span></div></div>`;
  const tabsEl = $('.nav-tabs', w.cuerpo), pag = $('.nav-pag', w.cuerpo), dir = $('.nav-dir input', w.cuerpo), est = $('.es-txt', w.cuerpo), barraProg = $('.nav-prog i', w.cuerpo);
  const nombre = x => x.error ? 'No se puede mostrar la página' : (x.t.title || x.t.site || 'Página');

  const pintar = cargar => {
    const x = tabs[act];
    if (!x) { pag.innerHTML = '<p class="vacio">No hay páginas abiertas.</p>'; return; }
    tabsEl.innerHTML = tabs.map((y, i) => `<button role="tab" class="nt ${i === act ? 'sel' : ''}" aria-selected="${i === act}" data-i="${i}">${ico(y.error ? 'error' : 'internet', 14)}<span>${esc(nombre(y))}</span></button>`).join('');
    dir.value = x.url;
    w.titulo(`${nombre(x)} - Navegador`);
    const llenar = () => {
      pag.innerHTML = x.error ? paginaError(x.url) : paginaHTML(x.t);
      pag.scrollTop = 0;
      est.textContent = x.error ? 'No se puede mostrar la página' : 'Listo';
    };
    if (!cargar) return llenar();
    est.textContent = `Abriendo la página ${x.url}…`;
    if (barraProg.animate) barraProg.animate([{ width: '0%' }, { width: '100%' }], { duration: 480, easing: 'ease-out' });
    setTimeout(llenar, 480);
  };
  const fallar = url => { const x = tabs[act]; if (!x) return; x.error = true; x.url = url; pintar(true); };
  const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const base = () => (tabs[act] && tabs[act].t.url || 'http://www.inicio.com').replace(/^(https?:\/\/[^/]+).*/, '$1');

  pag.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (a) { e.preventDefault(); fallar(`${base()}/${slug(a.textContent) || 'inicio'}.html`); }
  });
  pag.addEventListener('submit', e => { e.preventDefault(); fallar(`${base()}/buscar?q=${encodeURIComponent($('input', e.target).value || '')}`); });
  $('.nav-dir', w.cuerpo).onsubmit = e => { e.preventDefault(); fallar(dir.value.trim() || 'about:blank'); };
  tabsEl.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { act = +b.dataset.i; pintar(true); } };
  $('.herr', w.cuerpo).onclick = e => {
    const b = e.target.closest('[data-k]');
    if (!b || !tabs.length) return;
    const x = tabs[act];
    if (b.dataset.k === 'atras' && x.error) { x.error = false; x.url = x.t.url || ''; pintar(true); }
    else if (b.dataset.k === 'actualizar') pintar(true);
    else if (b.dataset.k === 'inicio') { act = 0; tabs[0].error = false; tabs[0].url = tabs[0].t.url || ''; pintar(true); }
    else if (b.dataset.k === 'buscar') fallar('http://www.buscador.com/');
  };
  pintar(false);
}

/* ---------- Carpetas, documentos e imágenes ---------- */
const tipoDe = it => it.type === 'carpeta' ? 'carpeta'
  : /\.(jpe?g|png|gif|bmp|webp)$/i.test(it.file || it.name || '') ? 'imagen'
  : /\.txt$/i.test(it.name || '') ? 'texto' : 'doc';
const icoDe = it => ({ carpeta: it.ir === 'imagenes' ? 'imagenes' : 'carpeta', imagen: 'imagen', texto: 'txt', doc: 'doc' })[tipoDe(it)];
const TIPO_NOMBRE = { carpeta: 'Carpeta de archivos', imagen: 'Imagen', texto: 'Documento de texto', doc: 'Documento' };
const CARPETAS = {
  docs: { nombre: 'Mis documentos', ruta: 'C:\\Mis documentos', ico: () => 'docs', items: () => [{ name: 'Mis imágenes', type: 'carpeta', ir: 'imagenes' }, ...D.documents] },
  imagenes: { nombre: 'Mis imágenes', ruta: 'C:\\Mis documentos\\Mis imágenes', ico: () => 'imagenes', padre: 'docs', items: () => D.pictures },
  papelera: { nombre: 'Papelera de reciclaje', ruta: 'Papelera de reciclaje', ico: papeleraIco, items: () => D.recycleBin },
};

function abrirCarpeta(k) {
  const id = k === 'papelera' ? 'papelera' : 'explorador';
  const w = ventana({ id, titulo: CARPETAS[k].nombre, icono: CARPETAS[k].ico(), ancho: 720, alto: 480, dx: 20 });
  if (!w.nueva) { if (w.ir) w.ir(k); return; }
  let actual = k, selI = -1;
  const hist = [];
  w.cuerpo.innerHTML = `<div class="app app-exp">
    <div class="herr"><button class="hb" data-k="atras">${ico('atras', 24)}<span>Atrás</span></button><button class="hb" data-k="arriba">${ico('arriba', 24)}</button><button class="hb" data-k="buscar">${ico('buscar', 22)}<span>Búsqueda</span></button>${k === 'papelera' ? `<button class="hb" data-k="vaciar">${ico('papelera', 22)}<span>Vaciar la Papelera</span></button>` : ''}</div>
    <div class="nav-dir"><label>Dirección</label><input readonly aria-label="Dirección"></div>
    <div class="ex-main">
      <aside class="ex-lado"><div class="ex-caja"><h4>Otros sitios</h4><nav>${['docs', 'imagenes', 'papelera'].map(c => `<button class="lnk" data-ir="${c}">${ico(CARPETAS[c].ico(), 16)}<span>${CARPETAS[c].nombre}</span></button>`).join('')}</nav></div>
      <div class="ex-caja"><h4>Detalles</h4><div class="ex-det"></div></div></aside>
      <div class="ex-items"></div>
    </div>
    <div class="estado"></div></div>`;
  const cont = $('.ex-items', w.cuerpo), det = $('.ex-det', w.cuerpo);
  const items = () => CARPETAS[actual].items();

  const detalles = () => {
    const C = CARPETAS[actual], it = items()[selI];
    det.innerHTML = it
      ? `<b>${esc(it.name)}</b><span>${TIPO_NOMBRE[tipoDe(it)]}</span>${it.date ? `<span>Modificado: ${esc(fDia(fecha(it.date)))}</span>` : ''}`
      : `<b>${esc(C.nombre)}</b><span>Carpeta del sistema</span>`;
  };
  const pintar = () => {
    const C = CARPETAS[actual], lista = items();
    w.titulo(C.nombre);
    $('.nav-dir input', w.cuerpo).value = C.ruta;
    cont.innerHTML = lista.length ? lista.map((it, i) => tipoDe(it) === 'imagen'
      ? `<button class="ex-it mini" data-i="${i}"><span class="ex-th">${imgTag(it.file, it.name)}</span><span class="ex-n">${esc(it.name)}</span></button>`
      : `<button class="ex-it" data-i="${i}">${ico(icoDe(it), 48)}<span class="ex-n">${esc(it.name)}</span></button>`).join('')
      : '<p class="vacio">Esta carpeta está vacía.</p>';
    $('.estado', w.cuerpo).innerHTML = `<span>${lista.length} ${lista.length === 1 ? 'objeto' : 'objetos'}</span>`;
    selI = -1;
    detalles();
  };
  w.ir = destino => {
    if (destino === 'papelera' && id !== 'papelera') { abrirCarpeta('papelera'); return; }
    if (destino !== 'papelera' && id === 'papelera') { abrirCarpeta(destino); return; }
    if (destino !== actual) { hist.push(actual); actual = destino; }
    pintar();
  };
  const abrirItem = it => {
    const t = tipoDe(it);
    if (t === 'carpeta') w.ir(it.ir);
    else if (t === 'imagen') { const imgs = items().filter(x => tipoDe(x) === 'imagen'); abrirVisor(imgs, imgs.indexOf(it)); }
    else if (t === 'texto') abrirTexto(it);
    else abrirDoc(it);
  };
  seleccionable(cont, '.ex-it',
    b => { $$('.ex-it.sel', cont).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); selI = +b.dataset.i; detalles(); },
    b => abrirItem(items()[+b.dataset.i]));
  $('.ex-lado', w.cuerpo).onclick = e => { const b = e.target.closest('[data-ir]'); if (b) w.ir(b.dataset.ir); };
  $('.herr', w.cuerpo).onclick = e => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const kk = b.dataset.k;
    if (kk === 'atras' && hist.length) { actual = hist.pop(); pintar(); }
    else if (kk === 'arriba' && CARPETAS[actual].padre) w.ir(CARPETAS[actual].padre);
    else if (kk === 'buscar') aviso('Búsqueda', 'El servicio de búsqueda no está disponible en este momento.', 'info');
    else if (kk === 'vaciar') aviso('Papelera de reciclaje', 'No se pudo vaciar la Papelera de reciclaje: no tienes permiso para eliminar estos elementos.');
  };
  pintar();
}

const MENU_DOC = ['Archivo', 'Edición', 'Ver', 'Insertar', 'Formato', 'Herramientas', 'Ayuda'];
function abrirDoc(it) {
  const w = ventana({ id: 'doc-' + it.name, titulo: `${it.name} - Procesador de textos`, icono: 'doc', ancho: 740, alto: 580, dx: 60 });
  if (!w.nueva) return;
  w.cuerpo.innerHTML = `<div class="app app-doc">
    <div class="menu-bar">${MENU_DOC.map(m => `<span>${m}</span>`).join('')}</div>
    <div class="herr doc-herr"><span class="doc-f">Times New Roman</span><span class="doc-t">12</span><b>N</b><i>K</i><u>S</u></div>
    <div class="doc-fondo"><div class="hoja">${fmt(it.content) || '<p>&nbsp;</p>'}</div></div>
    <div class="estado"><span>Pág. 1</span><span>${esc(fDia(fecha(it.date)))}</span></div></div>`;
}

function abrirTexto(it) {
  const w = ventana({ id: 'txt-' + it.name, titulo: `${it.name} - Bloc de notas`, icono: 'txt', ancho: 560, alto: 460, dx: 70 });
  if (!w.nueva) return;
  w.cuerpo.innerHTML = `<div class="app app-txt"><div class="menu-bar">${['Archivo', 'Edición', 'Formato', 'Ver', 'Ayuda'].map(m => `<span>${m}</span>`).join('')}</div><pre class="txt">${esc(it.content)}</pre></div>`;
}

function abrirVisor(lista, i) {
  if (!lista.length) return;
  const ya = WM.lista.find(v => v.id === 'visor');
  if (ya) ya.cerrar();
  const w = ventana({ id: 'visor', titulo: 'Visor de imágenes', icono: 'imagen', ancho: 720, alto: 560, dx: 100 });
  let k = Math.max(0, i);
  const pintar = () => {
    const it = lista[k];
    w.titulo(`${it.name} - Visor de imágenes`);
    w.cuerpo.innerHTML = `<div class="app app-visor"><div class="vi-img">${imgTag(it.file, it.name)}</div>
      ${it.caption || it.date ? `<p class="vi-pie">${esc(it.caption || '')}${it.date ? ` <span>${esc(fDia(fecha(it.date)))}</span>` : ''}</p>` : ''}
      <div class="vi-herr"><button class="hb" data-k="-1" aria-label="Anterior" ${lista.length < 2 ? 'disabled' : ''}>${ico('atras', 26)}</button><span>${k + 1} de ${lista.length}</span><button class="hb" data-k="1" aria-label="Siguiente" ${lista.length < 2 ? 'disabled' : ''}>${ico('adelante', 26)}</button></div></div>`;
  };
  const mover = n => { k = (k + n + lista.length) % lista.length; pintar(); };
  w.cuerpo.onclick = e => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) mover(+b.dataset.k); };
  w.el.tabIndex = -1;
  w.el.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') mover(-1); if (e.key === 'ArrowRight') mover(1); });
  pintar();
  w.el.focus();
}

/* ---------- Arranque ---------- */
document.body.insertAdjacentHTML('afterbegin', DEFS);
fetch('content.json', { cache: 'no-store' })
  .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
  .then(t => iniciar(t, 'content.json'))
  .catch(err => pantallaCarga(location.protocol === 'file:'
    ? 'Abriste index.html directamente desde la carpeta, y así el navegador no deja leer content.json.'
    : `No se encontró content.json junto a index.html (${err.message}).`));
}
