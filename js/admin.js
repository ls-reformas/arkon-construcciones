// ARKON · Panel de administración (Supabase Auth + base de datos)
{
const CFG = window.ARKON_CONFIG || {};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fecha = iso => new Date(iso).toLocaleString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const EST_SOL = { nueva: 'Nueva', en_contacto: 'En contacto', derivada: 'Derivada a profesional', cerrada: 'Cerrada', descartada: 'Descartada' };
const EST_PRO = { nueva: 'Nueva', en_revision: 'En revisión', colaborador: 'Colaborador', descartado: 'Descartado' };

const conectado = /^https:\/\/.+/.test(CFG.supabaseUrl || '') && !!CFG.supabaseAnonKey && !/PEGA_AQUI/.test(CFG.supabaseAnonKey) && !!window.supabase;
const sb = conectado ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey) : null;

let SOL = [], PRO = [], CAT = [], recuperando = false, dentro = null;
const fotosCache = {};

/* ---------- Vistas ---------- */
function verAuth(modo){
 $('#vApp').hidden = true; $('#vAuth').hidden = false;
 $('#fLogin').hidden = modo === 'nueva'; $('#fNew').hidden = modo !== 'nueva';
}
function aviso(t){ const p = $('#appMsg'); p.textContent = t || ''; p.hidden = !t; }
function boton(b, ocupado, texto){ if (!b.dataset.t) b.dataset.t = b.textContent; b.disabled = ocupado; b.textContent = ocupado ? (texto || 'Guardando…') : b.dataset.t; }

/* ---------- Acceso ---------- */
$('#fLogin').addEventListener('submit', async e => {
 e.preventDefault();
 const m = $('#lMsg'); m.className = 'msg'; m.textContent = '';
 if (!sb) { m.textContent = 'Falta conectar el panel: rellena config.js con los datos de Supabase.'; return; }
 const email = $('#lE').value.trim(), password = $('#lP').value;
 if (!email || !password) { m.textContent = 'Escribe tu email y tu contraseña.'; return; }
 const b = e.target.querySelector('button[type=submit]'); boton(b, true, 'Entrando…');
 const { error } = await sb.auth.signInWithPassword({ email, password });
 boton(b, false);
 if (error) m.textContent = /invalid/i.test(error.message) ? 'Email o contraseña incorrectos.' : 'No se ha podido entrar: ' + error.message;
});
$('#bForgot').addEventListener('click', async () => {
 const m = $('#lMsg'); m.className = 'msg';
 const email = $('#lE').value.trim();
 if (!sb) { m.textContent = 'Falta conectar el panel: rellena config.js con los datos de Supabase.'; return; }
 if (!email) { m.textContent = 'Escribe primero tu email y vuelve a pulsar.'; $('#lE').focus(); return; }
 const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0].split('?')[0] });
 if (error) { m.textContent = 'No se ha podido enviar el email: ' + error.message; return; }
 m.className = 'msg ok'; m.textContent = 'Si el email tiene acceso, te llegará un enlace para crear una nueva contraseña.';
});
$('#fNew').addEventListener('submit', async e => {
 e.preventDefault();
 const m = $('#nMsg'); m.className = 'msg';
 const password = $('#nP').value;
 if (password.length < 8) { m.textContent = 'Usa al menos 8 caracteres.'; return; }
 const b = e.target.querySelector('button[type=submit]'); boton(b, true);
 const { error } = await sb.auth.updateUser({ password });
 boton(b, false);
 if (error) { m.textContent = 'No se ha podido guardar: ' + error.message; return; }
 recuperando = false; dentro = null; history.replaceState(null, '', location.pathname);
 const { data } = await sb.auth.getSession(); if (data.session) entrar(data.session);
});
$('#bOut').addEventListener('click', async () => { await sb.auth.signOut(); });

/* ---------- Entrada al panel ---------- */
async function entrar(session){
 if (dentro === session.user.id) return;
 const { data, error } = await sb.from('admins').select('email').limit(1);
 if (error || !data || !data.length) {
  await sb.auth.signOut();
  verAuth(); $('#lMsg').className = 'msg'; $('#lMsg').textContent = 'Esta cuenta no tiene permiso para entrar al panel.';
  return;
 }
 dentro = session.user.id;
 $('#uMail').textContent = session.user.email;
 $('#vAuth').hidden = true; $('#vApp').hidden = false;
 cargar();
}
async function cargar(){
 aviso('');
 const [s, p, c] = await Promise.all([
  sb.from('solicitudes').select('*').order('creado', { ascending: false }).limit(1000),
  sb.from('profesionales').select('*').order('creado', { ascending: false }).limit(1000),
  sb.from('categorias').select('*').order('orden')
 ]);
 if (s.error || p.error || c.error) { aviso('No se han podido cargar los datos. Pulsa «Actualizar» para reintentar.'); console.error(s.error || p.error || c.error); }
 SOL = s.data || []; PRO = p.data || []; CAT = c.data || [];
 pintarSol(); pintarPro(); pintarCat();
}
$('#bReload').addEventListener('click', async e => { boton(e.target, true, 'Actualizando…'); await cargar(); boton(e.target, false); });

/* ---------- Pestañas ---------- */
$$('.tabs button').forEach(b => b.addEventListener('click', () => {
 $$('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
 $$('[data-p]').forEach(p => p.hidden = p.dataset.p !== b.dataset.t);
}));

/* ---------- Utilidades de contacto ---------- */
const soloDigitos = t => String(t || '').replace(/\D/g, '');
function wa(tel, nombre){
 let d = soloDigitos(tel); if (d.length === 9) d = '34' + d;
 const txt = encodeURIComponent(`Hola ${String(nombre || '').split(' ')[0]}, te escribimos de ARKON Construcciones sobre la solicitud que nos enviaste.`);
 return `https://wa.me/${d}?text=${txt}`;
}
const opciones = (mapa, actual) => Object.entries(mapa).map(([k, v]) => `<option value="${k}"${k === actual ? ' selected' : ''}>${v}</option>`).join('');
$('#fSol').insertAdjacentHTML('beforeend', opciones(EST_SOL));
$('#fPro').insertAdjacentHTML('beforeend', opciones(EST_PRO));

/* ---------- Solicitudes ---------- */
function filtra(lista, q, est, campos){
 q = q.trim().toLowerCase();
 return lista.filter(r => (!est || r.estado === est) && (!q || campos.some(k => String(r[k] || '').toLowerCase().includes(q))));
}
function pintarSol(){
 const n = SOL.filter(r => r.estado === 'nueva').length; $('#nSol').textContent = n || '';
 const lista = filtra(SOL, $('#qSol').value, $('#fSol').value, ['nombre','telefono','email','ubicacion','servicio','descripcion']);
 $('#lSol').innerHTML = lista.length ? lista.map(r => `<details class="card" data-id="${r.id}" data-k="sol">
  <summary><div><b>${esc(r.nombre)}</b><small>${esc(r.servicio)} · ${esc(r.ubicacion)}</small></div>
   <div class="mid"><small>${fecha(r.creado)}${r.fotos && r.fotos.length ? ' · ' + r.fotos.length + ' foto' + (r.fotos.length > 1 ? 's' : '') : ''}</small></div>
   <span class="pill st-${r.estado}">${EST_SOL[r.estado] || esc(r.estado)}</span></summary>
  <div class="body"><div>
   <dl><dt>Teléfono</dt><dd>${esc(r.telefono)}</dd><dt>Email</dt><dd>${esc(r.email)}</dd><dt>Ubicación</dt><dd>${esc(r.ubicacion)}</dd>
   <dt>Servicio</dt><dd>${esc(r.servicio)}</dd><dt>Presupuesto</dt><dd>${esc(r.presupuesto || 'No indicado')}</dd><dt>Inicio</dt><dd>${esc(r.plazo || '—')}</dd>
   <dt>Proyecto</dt><dd>${esc(r.descripcion)}</dd></dl>
   ${r.fotos && r.fotos.length ? '<div class="ph" data-fotos></div>' : ''}
   <div class="acts"><a class="btn sm" href="tel:${esc(soloDigitos(r.telefono))}">Llamar</a><a class="btn sm line" href="${esc(wa(r.telefono, r.nombre))}" target="_blank" rel="noopener">WhatsApp</a><a class="btn sm line" href="mailto:${esc(r.email)}?subject=${encodeURIComponent('Tu solicitud en ARKON Construcciones')}">Email</a></div>
  </div>${lateral(r, EST_SOL)}</div></details>`).join('') : `<p class="empty">${SOL.length ? 'Ninguna solicitud coincide con la búsqueda.' : 'Todavía no hay solicitudes. Aparecerán aquí en cuanto alguien rellene el formulario de la web.'}</p>`;
}
function lateral(r, mapa){
 return `<div class="side">
  <div class="fld"><label for="e-${r.id}">Estado</label><select class="in" id="e-${r.id}" data-estado>${opciones(mapa, r.estado)}</select></div>
  <div class="fld"><label for="n-${r.id}">Notas internas</label><textarea class="in" id="n-${r.id}" data-notas placeholder="Llamadas, profesional asignado, próximos pasos…">${esc(r.notas)}</textarea></div>
  <div class="acts" style="margin-top:0"><button class="btn sm gold" type="button" data-guardar>Guardar notas</button><span class="conf" data-borrar-zona><button class="btn sm red" type="button" data-borrar>Eliminar</button></span></div>
  <p class="msg" data-msg></p></div>`;
}
['#qSol', '#fSol'].forEach(s => $(s).addEventListener('input', pintarSol));

/* ---------- Profesionales ---------- */
function pintarPro(){
 const n = PRO.filter(r => r.estado === 'nueva').length; $('#nPro').textContent = n || '';
 const lista = filtra(PRO, $('#qPro').value, $('#fPro').value, ['nombre','telefono','email','zona','especialidad','experiencia']);
 $('#lPro').innerHTML = lista.length ? lista.map(r => `<details class="card" data-id="${r.id}" data-k="pro">
  <summary><div><b>${esc(r.nombre)}</b><small>${esc(r.especialidad)} · ${esc(r.zona)}</small></div>
   <div class="mid"><small>${fecha(r.creado)}</small></div><span class="pill st-${r.estado}">${EST_PRO[r.estado] || esc(r.estado)}</span></summary>
  <div class="body"><div>
   <dl><dt>Teléfono</dt><dd>${esc(r.telefono)}</dd><dt>Email</dt><dd>${esc(r.email)}</dd><dt>Zona</dt><dd>${esc(r.zona)}</dd>
   <dt>Especialidad</dt><dd>${esc(r.especialidad)}</dd><dt>Experiencia</dt><dd>${esc(r.experiencia || '—')}</dd></dl>
   <div class="acts"><a class="btn sm" href="tel:${esc(soloDigitos(r.telefono))}">Llamar</a><a class="btn sm line" href="${esc(wa(r.telefono, r.nombre))}" target="_blank" rel="noopener">WhatsApp</a><a class="btn sm line" href="mailto:${esc(r.email)}">Email</a></div>
  </div>${lateral(r, EST_PRO)}</div></details>`).join('') : `<p class="empty">${PRO.length ? 'Ninguna candidatura coincide con la búsqueda.' : 'Todavía no hay candidaturas de profesionales.'}</p>`;
}
['#qPro', '#fPro'].forEach(s => $(s).addEventListener('input', pintarPro));

/* ---------- Acciones sobre tarjetas ---------- */
const tabla = k => k === 'sol' ? 'solicitudes' : 'profesionales';
const lista = k => k === 'sol' ? SOL : PRO;
const repintar = k => k === 'sol' ? pintarSol() : pintarPro();
function msgEn(card, t, ok){ const m = card.querySelector('[data-msg]'); m.className = 'msg' + (ok ? ' ok' : ''); m.textContent = t; }

document.addEventListener('toggle', async e => {
 const card = e.target; if (!card.matches || !card.matches('details.card') || !card.open) return;
 const box = card.querySelector('[data-fotos]'); if (!box || box.dataset.ok) return;
 box.dataset.ok = 1;
 const r = SOL.find(x => x.id === card.dataset.id); if (!r) return;
 let urls = fotosCache[r.id];
 if (!urls) {
  const { data, error } = await sb.storage.from('fotos').createSignedUrls(r.fotos, 3600);
  if (error) { box.textContent = 'No se han podido cargar las fotos.'; return; }
  urls = fotosCache[r.id] = data.map(d => d.signedUrl).filter(Boolean);
 }
 box.innerHTML = urls.map(u => `<a href="${esc(u)}" data-zoom><img src="${esc(u)}" alt="Foto del cliente" loading="lazy"></a>`).join('');
}, true);

document.addEventListener('change', async e => {
 const sel = e.target.closest('[data-estado]'); if (!sel) return;
 const card = sel.closest('.card'), k = card.dataset.k, id = card.dataset.id;
 const { error } = await sb.from(tabla(k)).update({ estado: sel.value }).eq('id', id);
 if (error) { msgEn(card, 'No se ha podido cambiar el estado.'); return; }
 const r = lista(k).find(x => x.id === id); r.estado = sel.value;
 const pill = card.querySelector('.pill'); pill.className = 'pill st-' + sel.value; pill.textContent = (k === 'sol' ? EST_SOL : EST_PRO)[sel.value];
 const n = lista(k).filter(x => x.estado === 'nueva').length; $(k === 'sol' ? '#nSol' : '#nPro').textContent = n || '';
 msgEn(card, 'Estado actualizado.', true);
});

document.addEventListener('click', async e => {
 const z = e.target.closest('[data-zoom]');
 if (z) { e.preventDefault(); $('#lb img').src = z.href; $('#lb').classList.add('open'); $('#lb button').focus(); return; }
 const card = e.target.closest('.card'); if (!card) return;
 const k = card.dataset.k, id = card.dataset.id;

 if (e.target.closest('[data-guardar]')) {
  const b = e.target.closest('[data-guardar]'), notas = card.querySelector('[data-notas]').value;
  boton(b, true);
  const { error } = await sb.from(tabla(k)).update({ notas }).eq('id', id);
  boton(b, false);
  if (error) { msgEn(card, 'No se han podido guardar las notas.'); return; }
  lista(k).find(x => x.id === id).notas = notas; msgEn(card, 'Notas guardadas.', true);
 }
 if (e.target.closest('[data-borrar]')) {
  card.querySelector('[data-borrar-zona]').innerHTML = '<span>¿Eliminar definitivamente?</span><button class="btn sm red" type="button" data-si>Sí, eliminar</button><button class="btn sm line" type="button" data-no>Cancelar</button>';
 }
 if (e.target.closest('[data-no]')) {
  card.querySelector('[data-borrar-zona]').innerHTML = '<button class="btn sm red" type="button" data-borrar>Eliminar</button>';
 }
 if (e.target.closest('[data-si]')) {
  const r = lista(k).find(x => x.id === id);
  if (k === 'sol' && r.fotos && r.fotos.length) await sb.storage.from('fotos').remove(r.fotos);
  const { error } = await sb.from(tabla(k)).delete().eq('id', id);
  if (error) { msgEn(card, 'No se ha podido eliminar.'); return; }
  if (k === 'sol') SOL = SOL.filter(x => x.id !== id); else PRO = PRO.filter(x => x.id !== id);
  repintar(k);
 }
});
$('#lb').addEventListener('click', e => { if (e.target.tagName !== 'IMG') $('#lb').classList.remove('open'); });
addEventListener('keydown', e => { if (e.key === 'Escape') $('#lb').classList.remove('open'); });

/* ---------- Exportar ---------- */
$('#bCsv').addEventListener('click', () => {
 const cols = ['creado','estado','nombre','telefono','email','ubicacion','servicio','presupuesto','plazo','descripcion','notas'];
 const cel = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
 const filas = filtra(SOL, $('#qSol').value, $('#fSol').value, ['nombre','telefono','email','ubicacion','servicio','descripcion'])
  .map(r => cols.map(c => cel(c === 'creado' ? fecha(r.creado) : c === 'estado' ? EST_SOL[r.estado] : r[c])).join(';'));
 const blob = new Blob(['﻿' + [cols.join(';'), ...filas].join('\r\n')], { type: 'text/csv;charset=utf-8' });
 const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
 const d = new Date(); a.download = `solicitudes-arkon-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.csv`;
 document.body.appendChild(a); a.click(); a.remove();
});

/* ---------- Servicios ---------- */
function pintarCat(){
 $('#lCat').innerHTML = CAT.map((c, i) => `<div class="cat" data-c="${esc(c.id)}">
  <div class="ord"><button type="button" data-mov="-1" aria-label="Subir ${esc(c.titulo)}"${i === 0 ? ' disabled' : ''}>↑</button><button type="button" data-mov="1" aria-label="Bajar ${esc(c.titulo)}"${i === CAT.length - 1 ? ' disabled' : ''}>↓</button></div>
  <div><b>${esc(c.titulo)}</b><small>${c.lanzamiento ? 'Categoría de lanzamiento' : 'Categoría adicional'} · ${c.activa ? 'Visible en la web' : 'Oculta'}</small></div>
  <label class="sw"><input type="checkbox" data-act${c.activa ? ' checked' : ''} aria-label="Mostrar ${esc(c.titulo)} en la web"><i></i></label></div>`).join('') || '<p class="empty">No hay servicios. Revisa que el SQL se ejecutó completo.</p>';
}
$('#lCat').addEventListener('change', async e => {
 const inp = e.target.closest('[data-act]'); if (!inp) return;
 const id = inp.closest('.cat').dataset.c;
 inp.disabled = true;
 const { error } = await sb.from('categorias').update({ activa: inp.checked, actualizado: new Date().toISOString() }).eq('id', id);
 inp.disabled = false;
 if (error) { inp.checked = !inp.checked; aviso('No se ha podido cambiar el servicio. Inténtalo de nuevo.'); return; }
 CAT.find(c => c.id === id).activa = inp.checked; pintarCat();
});
$('#lCat').addEventListener('click', async e => {
 const b = e.target.closest('[data-mov]'); if (!b) return;
 const i = CAT.findIndex(c => c.id === b.closest('.cat').dataset.c), j = i + Number(b.dataset.mov);
 if (j < 0 || j >= CAT.length) return;
 const a = CAT[i], c = CAT[j];
 const oa = a.orden, oc = c.orden === oa ? oa + Number(b.dataset.mov) : c.orden;
 const r = await Promise.all([sb.from('categorias').update({ orden: oc }).eq('id', a.id), sb.from('categorias').update({ orden: oa }).eq('id', c.id)]);
 if (r.some(x => x.error)) { aviso('No se ha podido cambiar el orden.'); return; }
 a.orden = oc; c.orden = oa; CAT.sort((x, y) => x.orden - y.orden); pintarCat();
});

/* ---------- Arranque ---------- */
if (!sb) {
 verAuth(); $('#lMsg').textContent = 'Falta conectar el panel: rellena config.js con los datos de Supabase.';
} else {
 if (/type=recovery/.test(location.hash)) { recuperando = true; verAuth('nueva'); }
 sb.auth.onAuthStateChange((ev, session) => {
  if (ev === 'PASSWORD_RECOVERY') { recuperando = true; verAuth('nueva'); return; }
  if (ev === 'SIGNED_OUT') { dentro = null; verAuth(); return; }
  if (ev === 'INITIAL_SESSION' || ev === 'SIGNED_IN') {
   if (recuperando) return;
   if (session) setTimeout(() => entrar(session), 0); else verAuth();
  }
 });
}
}
