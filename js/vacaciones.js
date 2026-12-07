/* ============================================================
   Modo vacaciones (v1.41): no perder la continuidad.
   - El usuario indica fechas, qué equipo tendrá (nada, bandas o gimnasio del hotel),
     minutos por sesión y cuántas veces por semana.
   - Se arman 2 rutinas cortas de cuerpo completo (A y B) que se alternan, respetando
     sus molestias y su nivel (disponible() del generador del plan).
   - Durante las vacaciones los días sin entrenar no cortan la racha de días, y la semana
     cuenta como activa con las sesiones de vacaciones (meta reducida).
   Criterio (entrenamiento-cscs): mantener la fuerza requiere ~1/3 del volumen habitual
   si se conserva la intensidad: 2-3 sesiones cortas por semana bastan para no perder lo ganado.
   ============================================================ */

const VAC_EQ = {
  nada: ['🧍', 'Nada (peso corporal)', ['pc']],
  bandas: ['🎗️', 'Bandas elásticas', ['pc', 'bandas']],
  gym: ['🏨', 'Gimnasio del hotel', null], // null = equipo de gimnasio completo
};
// cada fila es un "hueco" con opciones en orden de preferencia; se usa la primera posible
const VAC_SLOTS = {
  A: [
    ['sentadilla_goblet', 'sentadilla_banda', 'sentadilla_aire', 'sentadilla_cajon_alta', 'sentadilla_pared'],
    ['press_banca_mancuernas', 'press_pecho_banda', 'flexiones', 'flexiones_inclinadas', 'flexiones_rodillas', 'flexiones_pared'],
    ['remo_mancuerna', 'remo_banda_pie', 'remo_invertido', 'superman'],
    ['peso_muerto_mancuernas', 'puente_banda', 'puente_una_pierna', 'puente_isquios', 'abduccion_cadera'],
    ['dead_bug', 'plancha', 'plancha_rodillas'],
    ['elevacion_talones', 'talones_una_pierna'],
  ],
  B: [
    ['sentadilla_bulgara', 'zancada', 'subida_cajon', 'puente_isquios', 'sentadilla_pared'],
    ['press_militar', 'press_militar_pie', 'press_hombro_banda', 'flexion_pica', 'flexiones_inclinadas', 'flexiones_rodillas'],
    ['jalon_banda', 'remo_pecho_apoyado', 'remo_banda_pie', 'remo_invertido', 'ytw', 'superman'],
    ['abduccion_cadera', 'almeja', 'caminata_lateral_banda'],
    ['plancha_lateral', 'plancha_lateral_rodillas', 'pallof', 'bird_dog'],
    ['face_pull', 'pajaros', 'ytw', 'bird_dog'],
  ],
};
const vacCfg = () => S.vacaciones || null;
function enVacaciones(d) { const v = vacCfg(); return !!(v && d >= v.desde && d <= v.hasta); }
function vacActiva(d = today()) { return enVacaciones(d) ? vacCfg() : null; }
function vacProxima(d = today()) { const v = vacCfg(); return v && v.desde > d ? v : null; }
function vacEquipo(v) { return new Set(VAC_EQ[v.equipo]?.[2] || ['pc', ...EQUIPO_GYM]); }

function rutinaVac(sid) {
  const v = vacCfg();
  const k = sid === 'V-B' ? 'B' : 'A';
  if (!v || !S.perfil) return null;
  const eq = vacEquipo(v), p = S.perfil;
  const nEj = v.min <= 15 ? 4 : v.min <= 20 ? 5 : 6, series = v.min <= 15 ? 2 : v.min <= 20 ? 2 : 3;
  const usados = new Set(), ejercicios = [];
  for (const ops of VAC_SLOTS[k]) {
    if (ejercicios.length >= nEj) break;
    // sin gimnasio: nada que pida mancuerna, barra o máquina aunque "se pueda" sin peso (ej. goblet)
    const sinPesas = (x) => v.equipo === 'gym' || !/^(1 |2 )?(mancuerna|kettlebell|barra|maquina|polea|banco)/.test(normal(EJERCICIOS[x].equipo || ''));
    const id = ops.find((x) => !usados.has(x) && EJERCICIOS[x] && sinPesas(x) && disponible(x, p, eq));
    if (!id) continue;
    usados.add(id);
    ejercicios.push({ id, sets: String(series), reps: esTiempo(getEj(id)) ? '30' : '10-15', rest: '45' });
  }
  return { id: sid, nombre: `🏖️ Vacaciones ${k}`, foco: 'Cuerpo completo · mantener lo ganado', calent: true, cardio: '', ejercicios, vac: true };
}
// cuál toca hoy: alterna A y B según lo último que hiciste en estas vacaciones
function vacSidHoy(d = today()) {
  const v = vacCfg();
  const hecha = ['V-A', 'V-B'].find((s) => getLog(d, s)?.done || getLog(d, s));
  if (hecha) return hecha;
  const prev = logsOrdenados().filter((l) => l.done && l.sid?.startsWith('V-') && l.fecha >= v.desde && l.fecha < d).pop();
  return prev?.sid === 'V-A' ? 'V-B' : 'V-A';
}
function vacHechasSemana(d = today()) {
  const lun = lunesDe(d), dom = iso(addDays(parse(lun), 6));
  return Object.values(S.logs).filter((l) => l.done && l.fecha >= lun && l.fecha <= dom).length;
}
// semana con 3 o más días de vacaciones: la meta de sesiones pasa a la de vacaciones
function metaSesVac(lun) {
  const v = vacCfg();
  if (!v) return null;
  let n = 0;
  for (let i = 0; i < 7; i++) if (enVacaciones(iso(addDays(parse(lun), i)))) n++;
  return n >= 3 ? Math.max(1, v.dias || 3) : null;
}

function vacMainHTML(t) {
  const v = vacActiva(t), sid = vacSidHoy(t), r = rutinaVac(sid), lg = getLog(t, sid);
  const hechas = vacHechasSemana(t), meta = v.dias || 3;
  const st = lg?.done ? 'done' : lg ? 'prog' : 'new';
  const dur = duracionEstimada(itemsDe(sid, weekInfo(t), t));
  return `<div class="card today vac ${st}">
    <div class="tag">🏖️ Vacaciones · hasta el ${fmt(v.hasta)}</div>
    <h2>${r.nombre}</h2><p class="muted">${r.foco} · ${r.ejercicios.length} ejercicios · ≈ ${dur} min · ${VAC_EQ[v.equipo][1].toLowerCase()}</p>
    <p class="small">Esta semana: <b>${hechas} de ${meta}</b> sesiones. ${hechas >= meta ? '¡Meta cumplida! Lo que sumes es extra: caminar o nadar también cuenta.' : 'Con 2-3 sesiones cortas por semana mantienes la fuerza que ganaste.'}</p>
    <a class="btn primary big" href="#/sesion/${t}/${sid}">${st === 'done' ? 'Ver sesión' : st === 'prog' ? 'Continuar' : 'Empezar rutina de vacaciones'}</a>
    <p class="small muted">Los días que no entrenes no cortan tu racha. Suma caminatas o tu deporte en Hoy: cuentan como cardio.</p>
  </div>`;
}
function vacCardHTML(t = today()) {
  const v = vacCfg();
  if (v && v.hasta < t) return '';
  if (vacActiva(t)) return `<button class="card row-link" data-act="vacabrir"><span>🏖️</span><div class="grow"><b>Modo vacaciones activo</b><span class="small muted">Hasta el ${fmt(v.hasta)} · ${VAC_EQ[v.equipo][1]} · ${v.min} min · toca para editar</span></div>›</button>`;
  if (vacProxima(t)) return `<button class="card row-link" data-act="vacabrir"><span>🏖️</span><div class="grow"><b>Vacaciones del ${fmt(v.desde)} al ${fmt(v.hasta)}</b><span class="small muted">Tu rutina de vacaciones está lista · toca para editar</span></div>›</button>`;
  return `<button class="card row-link" data-act="vacabrir"><span>🏖️</span><div class="grow"><b>¿Te vas de vacaciones?</b><span class="small muted">Arma una rutina corta para no perder la continuidad</span></div>›</button>`;
}
let vacDraft = null;
function vacFormHTML() {
  const d = vacDraft;
  const chip = (k, v, txt, act) => `<button class="tab ${d[k] === v ? 'on' : ''}" data-act="${act}" data-v="${v}">${txt}</button>`;
  const prev = d.desde && d.hasta && d.hasta >= d.desde ? (() => {
    const old = S.vacaciones; S.vacaciones = { ...d };
    const a = rutinaVac('V-A'), b = rutinaVac('V-B');
    S.vacaciones = old;
    return `<div class="vac-prev"><b>Tu rutina</b>${[a, b].map((r) => `<p class="small"><b>${r.nombre.replace('🏖️ ', '')}:</b> ${r.ejercicios.map((e) => esc(getEj(e.id).nombre)).join(' · ')}</p>`).join('')}
      <p class="small muted">${d.min <= 15 ? 2 : d.min <= 20 ? 2 : 3} series de 10-15 repeticiones (o 30 s), descanso 45 s. Alterna A y B.</p></div>`;
  })() : '';
  return `<div class="form">
    <div class="row2"><label>Desde<input type="date" id="vdesde" value="${d.desde || ''}"></label><label>Hasta<input type="date" id="vhasta" value="${d.hasta || ''}"></label></div>
    <span class="lbl">¿Qué vas a tener a mano?</span>
    <div class="chips">${Object.entries(VAC_EQ).map(([k, [ico, txt]]) => chip('equipo', k, `${ico} ${txt}`, 'vaceq')).join('')}</div>
    <span class="lbl">Minutos por sesión</span>
    <div class="chips">${[15, 20, 30].map((m) => chip('min', m, `${m} min`, 'vacmin')).join('')}</div>
    <span class="lbl">Veces por semana</span>
    <div class="chips">${[2, 3, 4].map((n) => chip('dias', n, `${n}`, 'vacdias')).join('')}</div>
    ${prev}
    <button class="btn primary big" data-act="vacok">Guardar vacaciones</button>
    ${S.vacaciones ? '<button class="btn ghost big" data-act="vacquitar">Quitar modo vacaciones</button>' : ''}
  </div>`;
}
function vacRefrescar() { openModal('🏖️ Modo vacaciones', vacFormHTML()); }
function vacLeerFechas() {
  const a = $('#vdesde')?.value, b = $('#vhasta')?.value;
  if (a) vacDraft.desde = a;
  if (b) vacDraft.hasta = b;
}

Object.assign(actions, {
  vacabrir() {
    const t = today();
    vacDraft = { desde: t, hasta: iso(addDays(parse(t), 6)), equipo: 'nada', min: 20, dias: 3, ...(S.vacaciones || {}) };
    vacRefrescar();
  },
  vaceq(btn) { vacLeerFechas(); vacDraft.equipo = btn.dataset.v; vacRefrescar(); },
  vacmin(btn) { vacLeerFechas(); vacDraft.min = +btn.dataset.v; vacRefrescar(); },
  vacdias(btn) { vacLeerFechas(); vacDraft.dias = +btn.dataset.v; vacRefrescar(); },
  vacok() {
    vacLeerFechas();
    const d = vacDraft;
    if (!d.desde || !d.hasta || d.hasta < d.desde) { toast('Revisa las fechas'); return; }
    if (dayDiff(d.desde, d.hasta) > 60) { toast('Máximo 2 meses'); return; }
    S.vacaciones = { desde: d.desde, hasta: d.hasta, equipo: d.equipo, min: d.min, dias: d.dias };
    save(true); closeModal();
    toast(enVacaciones(today()) ? '🏖️ ¡Modo vacaciones activo! Tu rutina está en Hoy' : `🏖️ Listo: desde el ${fmt(d.desde)} verás tu rutina en Hoy`);
    rerender();
  },
  vacquitar() {
    delete S.vacaciones;
    save(true); closeModal(); toast('Modo vacaciones quitado'); rerender();
  },
});
