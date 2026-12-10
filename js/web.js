// ARKON · Web pública: categorías, galería y formularios conectados a Supabase
{
const CFG = window.ARKON_CONFIG || {};
const conectado = /^https:\/\/.+/.test(CFG.supabaseUrl || '') && !!CFG.supabaseAnonKey && !/PEGA_AQUI/.test(CFG.supabaseAnonKey) && !!window.supabase;
const sb = conectado ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: false } }) : null;

const ART = {
 kitchen:'<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="250" fill="#101E35"/><g fill="none" stroke="#C4A46A" stroke-width="1.2"><path d="M40 210h320M60 210v-70h280v70M60 160h280M100 140v-60h70v60M230 140V70M230 70h80v70M260 90h20"/><path d="M180 40c0 18 40 18 40 0M200 22v18"/><circle cx="135" cy="185" r="6"/><circle cx="270" cy="185" r="6"/><path d="M200 140v70" opacity=".5"/></g><g stroke="#C4A46A" stroke-width=".5" opacity=".25"><path d="M0 230h400M30 0v250M370 0v250"/></g></svg>',
 floor:'<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="250" fill="#192B46"/><g fill="none" stroke="#C4A46A" stroke-width="1"><path d="M0 250L140 120h120l140 130M70 185h260M105 152h190M200 120v130M150 120l-60 130M250 120l60 130"/></g></svg>',
 facade:'<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="250" fill="#101E35"/><g fill="none" stroke="#C4A46A" stroke-width="1.1"><path d="M70 220V100l130-60 130 60v120M50 220h300M110 120h40v40h-40zM250 120h40v40h-40zM175 220v-60h50v60"/></g></svg>'
};
// Categorías de lanzamiento: se muestran al instante y se sustituyen por las de la base de datos
let CATS = [
 {id:'banos',titulo:'Baños y cocinas',descripcion:'Reformas y renovaciones de los espacios esenciales del hogar: distribución, revestimientos, mobiliario y equipamiento.',imagen:'art:kitchen',lanzamiento:true},
 {id:'pintura',titulo:'Pintura y decoración',descripcion:'Renovación de paredes, techos, acabados y espacios interiores para cambiar la percepción de toda la vivienda.',imagen:'img/pintura.jpg',lanzamiento:true},
 {id:'parciales',titulo:'Reformas parciales',descripcion:'Renovación de estancias, redistribución de espacios, carpintería y mejoras específicas sin intervenir toda la casa.',imagen:'img/parciales.jpg',lanzamiento:true},
 {id:'integrales',titulo:'Reformas integrales',descripcion:'Proyectos de renovación completa de viviendas y espacios, coordinados por profesionales con capacidad para abordarlos.',imagen:'img/hero.jpg',lanzamiento:true}
];
const GAL = [
 {s:'img/hero.jpg',t:'Salón comedor abierto',c:'Acabados',k:'w t'},
 {s:'img/parciales.jpg',t:'Renovación de carpintería',c:'En proceso',k:'t'},
 {s:'img/pintura.jpg',t:'Acabado de paredes',c:'Pintura',k:''},
 {s:'img/spray.jpg',t:'Pintura de estancias',c:'Pintura',k:''},
 {s:'img/ventana.jpg',t:'Sustitución de ventanas',c:'En proceso',k:'w'},
 {s:'img/pladur.jpg',t:'Preparación de superficies',c:'Pintura',k:''},
 {s:'img/electricidad.jpg',t:'Revisión de instalaciones',c:'En proceso',k:''}
];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

/* ---------- Servicios ---------- */
function media(c){
 const im = String(c.imagen || '');
 if (im.startsWith('art:')) return ART[im.slice(4)] || ART.kitchen;
 if (/^img\/[\w.-]+$/.test(im) || /^https:\/\/[^\s"'<>]+$/.test(im)) return `<img src="${esc(im)}" alt="${esc(c.titulo)}" loading="lazy">`;
 return ART.kitchen;
}
function renderServices(){
 $('#svgrid').innerHTML = CATS.map(c => `<article class="svc rv in${c.lanzamiento ? '' : ' new'}">
  <div class="ph">${media(c)}</div>
  <div class="bd"><h3>${esc(c.titulo)}</h3><p>${esc(c.descripcion)}</p><button class="lk" type="button" data-svc="${esc(c.titulo)}">Solicitar asesoramiento <span>→</span></button></div></article>`).join('');
 const opts = '<option value="">Selecciona una opción</option>' + CATS.map(c => `<option>${esc(c.titulo)}</option>`).join('') + '<option>Otro / no lo tengo claro</option>';
 ['#fs', '#ps'].forEach(id => { const el = $(id), v = el.value; el.innerHTML = opts; el.value = v; });
}
async function loadCats(){
 if (!sb) return;
 const { data, error } = await sb.from('categorias').select('id,titulo,descripcion,imagen,lanzamiento,orden').eq('activa', true).order('orden');
 if (!error && Array.isArray(data) && data.length) { CATS = data; renderServices(); }
}
document.addEventListener('click', e => {
 const b = e.target.closest('[data-svc]'); if (!b) return;
 $('#fs').value = b.dataset.svc; $('#contacto').scrollIntoView({ behavior: 'smooth' });
 setTimeout(() => $('#fn').focus({ preventScroll: true }), 700);
});

/* ---------- Cabecera y menú ---------- */
const hd = $('#hd');
const onScroll = () => hd.classList.toggle('solid', scrollY > 40 || document.body.classList.contains('menu-open'));
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const closeMenu = () => { document.body.classList.remove('menu-open'); $('#burger').setAttribute('aria-expanded', false); onScroll(); };
$('#burger').addEventListener('click', () => { const o = document.body.classList.toggle('menu-open'); $('#burger').setAttribute('aria-expanded', o); onScroll(); });
$$('#mnav a').forEach(a => a.addEventListener('click', closeMenu));
const navObs = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) $$('.nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
['inicio','servicios','proceso','profesionales','proyectos','contacto'].forEach(id => navObs.observe(document.getElementById(id)));

/* ---------- Animaciones de entrada ---------- */
const rvObs = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); rvObs.unobserve(en.target); } }), { threshold: .14 });
$$('.step').forEach((el, i) => el.style.transitionDelay = (i % 3) * 120 + 'ms');
$$('.rv').forEach(el => rvObs.observe(el));

/* ---------- Galería ---------- */
const cats = ['Todas', ...new Set(GAL.map(g => g.c))];
$('#flt').innerHTML = cats.map((c, i) => `<button type="button" aria-pressed="${i === 0}">${c}</button>`).join('');
$('#gal').innerHTML = GAL.map((g, i) => `<figure class="${g.k}" tabindex="0" data-i="${i}" data-c="${g.c}"><img src="${g.s}" alt="${esc(g.t)}" loading="lazy"><figcaption><b>${esc(g.t)}</b>${esc(g.c)}</figcaption></figure>`).join('');
$('#flt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
 $$('#flt button').forEach(x => x.setAttribute('aria-pressed', x === b));
 $$('#gal figure').forEach(f => f.classList.toggle('hide', b.textContent !== 'Todas' && f.dataset.c !== b.textContent)); });
const lb = $('#lb'); let li = 0;
const vis = () => $$('#gal figure:not(.hide)').map(f => +f.dataset.i);
const show = i => { li = i; const g = GAL[i], im = lb.querySelector('img'); im.src = g.s; im.alt = g.t; lb.querySelector('p').textContent = g.t; };
const step = d => { const v = vis(); show(v[(v.indexOf(li) + d + v.length) % v.length]); };
$('#gal').addEventListener('click', e => { const f = e.target.closest('figure'); if (f) { show(+f.dataset.i); lb.classList.add('open'); lb.querySelector('.x').focus(); } });
$('#gal').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('figure')) e.target.click(); });
lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.x')) lb.classList.remove('open'); else if (e.target.closest('.pv')) step(-1); else if (e.target.closest('.nx')) step(1); });

/* ---------- Validación ---------- */
function validate(form){
 let ok = true;
 form.querySelectorAll('[required]').forEach(el => {
  const fl = el.closest('.fl'), err = fl.querySelector('.err'); let m = '';
  const v = el.value.trim();
  if (el.type === 'checkbox') { if (!el.checked) m = 'Necesitamos tu conformidad para continuar.'; }
  else if (!v) m = 'Este campo es obligatorio.';
  else if (el.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) m = 'Revisa el formato del email.';
  else if (el.type === 'tel' && v.replace(/\D/g, '').length < 9) m = 'Introduce un teléfono válido.';
  else if (el.tagName === 'TEXTAREA' && v.length < 5) m = 'Cuéntanos un poco más.';
  fl.classList.toggle('bad', !!m); if (err) err.textContent = m;
  if (m && ok) { ok = false; el.focus(); }
 });
 return ok;
}
['#form', '#proForm'].forEach(s => $(s).addEventListener('input', e => {
 const fl = e.target.closest('.fl');
 if (fl && fl.classList.contains('bad')) { fl.classList.remove('bad'); const er = fl.querySelector('.err'); if (er) er.textContent = ''; }
}));

/* ---------- Fotografías: se reducen antes de subirlas ---------- */
let files = [];
async function reducir(file){
 try {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
 } catch (e) {
  return /^image\/(jpeg|png|webp)$/.test(file.type) && file.size < 10e6 ? file : null;
 }
}
function pintarFotos(){
 $('#fftxt').textContent = files.length ? files.length + (files.length > 1 ? ' fotografías añadidas' : ' fotografía añadida') + ' · pulsa para cambiarlas' : 'Añadir fotografías del espacio (opcional, hasta 8)';
 const th = $('#thumbs'); th.textContent = '';
 files.forEach(f => { const im = document.createElement('img'); im.alt = ''; im.src = URL.createObjectURL(f); th.appendChild(im); });
}
$('#ff').addEventListener('change', e => { files = [...e.target.files].filter(f => f.type.startsWith('image/')).slice(0, 8); pintarFotos(); });

/* ---------- Envío ---------- */
const abierto = Date.now();
const NO_CONECTADO = 'El formulario todavía no está conectado. Inténtalo de nuevo más tarde.';
const FALLO = 'No hemos podido enviar el formulario. Revisa tu conexión e inténtalo de nuevo.';
function estado(form, enviando, msg){
 const b = form.querySelector('button[type=submit]');
 b.disabled = enviando; b.firstChild.nodeValue = enviando ? 'Enviando… ' : b.dataset.t;
 form.querySelector('.ferr').textContent = msg || '';
}
$$('button[type=submit]').forEach(b => b.dataset.t = b.firstChild.nodeValue);
const esBot = form => form.querySelector('[name=web]').value !== '' || Date.now() - abierto < 3000;

$('#form').addEventListener('submit', async e => {
 e.preventDefault(); const f = e.target;
 if (!validate(f)) return;
 if (esBot(f)) { $('#ok').classList.add('show'); return; }
 if (!sb) { estado(f, false, NO_CONECTADO); return; }
 estado(f, true);
 try {
  const id = crypto.randomUUID ? crypto.randomUUID() : ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const fotos = [];
  for (let i = 0; i < files.length; i++) {
   const blob = await reducir(files[i]); if (!blob) continue;
   const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
   const ruta = `solicitudes/${id}/${i + 1}.${ext}`;
   const { error } = await sb.storage.from('fotos').upload(ruta, blob, { contentType: blob.type || 'image/jpeg', upsert: false });
   if (!error) fotos.push(ruta);
  }
  const v = Object.fromEntries(new FormData(f));
  const { error } = await sb.from('solicitudes').insert({
   id, nombre: v.nombre.trim(), telefono: v.telefono.trim(), email: v.email.trim(), ubicacion: v.ubicacion.trim(),
   servicio: v.servicio, presupuesto: v.presupuesto || null, plazo: v.plazo, descripcion: v.descripcion.trim(), fotos
  });
  if (error) throw error;
  f.reset(); files = []; pintarFotos(); estado(f, false);
  $('#ok').classList.add('show'); $('#ok').scrollIntoView({ behavior: 'smooth', block: 'center' });
 } catch (err) {
  console.error('ARKON', err); estado(f, false, FALLO);
 }
});

$('#proForm').addEventListener('submit', async e => {
 e.preventDefault(); const f = e.target;
 if (!validate(f)) return;
 if (esBot(f)) { $('#proOk').classList.add('show'); return; }
 if (!sb) { estado(f, false, NO_CONECTADO); return; }
 estado(f, true);
 try {
  const { error } = await sb.from('profesionales').insert({
   nombre: $('#pn').value.trim(), telefono: $('#pt').value.trim(), email: $('#pe').value.trim(),
   zona: $('#pz').value.trim(), especialidad: $('#ps').value, experiencia: $('#pd').value.trim()
  });
  if (error) throw error;
  f.reset(); estado(f, false); $('#proOk').classList.add('show');
 } catch (err) {
  console.error('ARKON', err); estado(f, false, FALLO);
 }
});

/* ---------- Ventana de profesionales ---------- */
const openMd = id => { const m = $(id); m.classList.add('open'); document.body.style.overflow = 'hidden'; setTimeout(() => { const t = m.querySelector('input:not([type=checkbox]):not([name=web])'); t && t.focus(); }, 60); };
const closeMd = m => { m.classList.remove('open'); document.body.style.overflow = ''; };
$('#openPro').addEventListener('click', () => { $('#proOk').classList.remove('show'); openMd('#proMd'); });
$$('.md').forEach(m => m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeMd(m); }));
addEventListener('keydown', e => {
 if (e.key === 'Escape') { $$('.md.open').forEach(closeMd); lb.classList.remove('open'); closeMenu(); }
 if (lb.classList.contains('open')) { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); }
});

$('#yr').textContent = new Date().getFullYear();
renderServices();
loadCats().catch(err => console.error('ARKON', err));
}
