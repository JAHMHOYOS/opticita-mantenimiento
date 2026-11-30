/* OptiCita - comportamiento mínimo del prototipo (sin lógica de negocio).
   - Dibuja los iconos SVG (<i data-ico="nombre">).
   - Muestra estados por URL: #paso-2, #modal-nueva, ?wf=1 (wireframe), ?v1=1 (versión previa a las pruebas).
   - Navegación entre pasos, selección de opciones y texto ampliable. */
const ICONOS = {
  ojo: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  gafas: '<circle cx="6.5" cy="14" r="3.5"/><circle cx="17.5" cy="14" r="3.5"/><path d="M10 14h4M3 14l1.5-6H7M21 14l-1.5-6H17"/>',
  calendario: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  usuarios: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .6 3.5 2.6 3.5 6"/>',
  inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  telefono: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  whatsapp: '<path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 8.5c0 3.5 2.5 6.5 6.5 6.5l1-1.6-2-1-1 .8a5 5 0 0 1-2.7-2.7l.8-1-1-2z"/>',
  correo: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6l8.5 7 8.5-7"/>',
  candado: '<rect x="4" y="10.5" width="16" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  circulo_check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  circulo_x: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  alerta: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.2v.1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  ocultar: '<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.8M6.3 7.4A16.5 16.5 0 0 0 2 12s3.6 6 10 6a9.7 9.7 0 0 0 4.2-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  flecha_der: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  flecha_izq: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  chev_der: '<path d="M9 6l6 6-6 6"/>',
  chev_izq: '<path d="M15 6l-6 6 6 6"/>',
  chev_abajo: '<path d="M6 9l6 6 6-6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  campana: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  salir: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  etiqueta: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.5"/>',
  maletin: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  mapa: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  escudo: '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  lente: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
  nino: '<circle cx="12" cy="7" r="3"/><path d="M7 21v-5a5 5 0 0 1 10 0v5M9 21v-3M15 21v-3"/>',
  descargar: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
  imagen: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M21 16l-5-5L5 20"/>',
  bloqueo: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  ojo_ver: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  puntos: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  repetir: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>',
};

function pintarIconos() {
  document.querySelectorAll('i[data-ico]').forEach((i) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'ico ' + (i.className || ''));
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = ICONOS[i.dataset.ico] || '';
    i.replaceWith(svg);
  });
}

function aplicarEstadoURL() {
  const q = new URLSearchParams(location.search);
  if (q.get('wf')) document.documentElement.classList.add('wf');
  if (q.get('v1')) document.documentElement.classList.add('v1');
  if (q.get('aa')) document.documentElement.classList.add('texto-grande');
  const h = location.hash.slice(1);
  if (h.startsWith('paso-')) irAPaso(parseInt(h.split('-')[1], 10));
  if (h.startsWith('modal-')) abrir(h);
}

function irAPaso(n) {
  document.querySelectorAll('.paso').forEach((p) => p.classList.toggle('visible', p.dataset.paso == n));
  document.querySelectorAll('.pasos li').forEach((li, i) => {
    li.classList.toggle('hecho', i + 1 < n);
    li.classList.toggle('actual', i + 1 === n);
  });
}

function abrir(id) { const v = document.getElementById(id); if (v) v.classList.add('abierto'); }
function cerrar(el) { el.closest('.velo').classList.remove('abierto'); }

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-ir-paso],[data-abrir],[data-cerrar],.opcion,.hora,.dias button,.segmentado button,.interruptor,.btn-aa,[data-ver-clave]');
  if (!t) return;
  if (t.dataset.irPaso) { irAPaso(+t.dataset.irPaso); history.replaceState(null, '', '#paso-' + t.dataset.irPaso); }
  else if (t.dataset.abrir) abrir(t.dataset.abrir);
  else if (t.hasAttribute('data-cerrar')) cerrar(t);
  else if (t.classList.contains('interruptor')) t.classList.toggle('activo');
  else if (t.classList.contains('btn-aa')) document.documentElement.classList.toggle('texto-grande');
  else if (t.hasAttribute('data-ver-clave')) { const inp = t.parentElement.querySelector('input'); inp.type = inp.type === 'password' ? 'text' : 'password'; }
  else if (!t.classList.contains('sin-cupo')) {
    const grupo = t.parentElement.closest('.grupo-opciones, .horas, .dias, .segmentado') || t.parentElement;
    grupo.querySelectorAll('.elegida, .elegido').forEach((x) => x.classList.remove('elegida', 'elegido'));
    t.classList.add(t.matches('.dias button, .segmentado button') ? 'elegido' : 'elegida');
  }
});

/* Inicio de sesión simulado: el rol se detecta por el correo (prototipo). */
function ingresar(ev) {
  ev.preventDefault();
  const correo = ev.target.querySelector('[type=email]').value.toLowerCase();
  location.href = correo.includes('admin') || correo.includes('optica') ? 'admin-panel.html' : 'mis-citas.html';
}

pintarIconos();
aplicarEstadoURL();
window.addEventListener('hashchange', aplicarEstadoURL);
