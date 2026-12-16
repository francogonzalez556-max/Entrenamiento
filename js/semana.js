/* ============================================================
   Progreso que se siente (v1.30)
   - Resumen semanal (Hoy los lunes a miércoles, y Progreso), compartible como imagen
   - Mejora de fuerza por ejercicio (primera sesión vs mejor marca)
   Seguridad: el peso no aparece en el resumen para menores ni con avisos de
   alimentación desordenada; nunca se premia comer menos ni bajar más rápido.
   ============================================================ */

const RIESGO_IDS = ['restriccion_atracon', 'ingesta_muy_baja', 'menor_en_deficit', 'perdida_rapida'];
function riesgoAlim() {
  try { return (alertasNutricion().alertas || []).some((a) => RIESGO_IDS.includes(a.id)); } catch (e) { return false; }
}

let semOff = 0; // semana elegida en Progreso (0 = esta, -1 = anterior…)

function resumenSemana(lun) {
  const fin = iso(addDays(parse(lun), 6));
  const enSem = (f) => f >= lun && f <= fin;
  const logs = Object.values(S.logs).filter((l) => l.done && enSem(l.fecha));
  let series = 0, kg = 0, cardio = 0, prs = 0;
  const prNombres = [];
  for (const l of logs) {
    const R = resumenSesion(l);
    series += R.series; kg += R.kg; cardio += R.cardio; prs += R.prs;
    for (const id of l.prIds || []) { const n = getEj(id)?.nombre; if (n && !prNombres.includes(n)) prNombres.push(n); }
  }
  const cams = S.caminatas.filter((c) => enSem(c.fecha));
  const deps = (S.deportes || []).filter((e) => enSem(e.fecha));
  cardio += minCaminatas(cams) + deps.reduce((a, e) => a + minEquivCardio(e), 0);
  const o = objetivos();
  let diasCom = 0, diasProt = 0, kcal = 0, prot = 0, agua = 0, diasAgua = 0;
  for (let i = 0; i < 7; i++) {
    const d = iso(addDays(parse(lun), i));
    if (d > today()) break;
    const va = (S.agua || {})[d] || 0;
    if (va) { agua += va; diasAgua++; }
    if (!diaCompleto(d)) continue;
    diasCom++;
    const t = totales(diaComidas(d));
    kcal += t.k; prot += t.pr;
    if (t.pr >= o.protMin) diasProt++;
  }
  // metas de la semana en % (no todo o nada)
  const wiL = weekInfo(lun);
  const metas = {
    ses: { v: logs.length, meta: (typeof metaSesVac === 'function' && metaSesVac(lun)) || PLAN().orden.length },
    cardio: { v: Math.round(cardio), meta: wiL.antes ? 150 : metaCardio(wiL) },
    prot: diasCom ? { v: Math.round(prot / diasCom), meta: o.prot, min: o.protMin } : null,
    kcal: diasCom ? { v: Math.round(kcal), meta: o.kcal * diasCom, dias: diasCom } : null,
    agua: diasAgua ? { v: r1(agua / diasAgua), meta: Math.round(o.agua / 0.25), dias: diasAgua } : null,
  };
  // peso: promedio de la semana vs. promedio de la anterior (dato neutro, sin juicio)
  const prom = (a, b) => { const xs = S.pesos.filter((x) => x.fecha >= a && x.fecha <= b).map((x) => x.kg); return xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null; };
  const pAct = prom(lun, fin), pAnt = prom(iso(addDays(parse(lun), -7)), iso(addDays(parse(lun), -1)));
  const metaSes = PLAN().orden.length;
  return {
    lun, fin, ses: logs.length, metaSes, series, kg: Math.round(kg), cardio: Math.round(cardio), prs, prNombres,
    pasos: sumar(cams, 'pasos'), km: r1(sumar(cams, 'km')), deportes: deps.length, diasCom, diasProt,
    peso: pAct == null ? null : r1(pAct), dPeso: pAct != null && pAnt != null ? r1(pAct - pAnt) : null,
    vacia: !logs.length && !cams.length && !deps.length && !diasCom,
    metas,
  };
}
const mostrarPeso = () => S.perfil.edad >= 18 && !riesgoAlim();

/* ---- Cumplimiento por porcentaje (v1.36): reconoce lo cerca que estuviste ----
   'min'  = más es mejor (sesiones, cardio, proteína, agua): pasarse también se celebra.
   'kcal' = la meta es un rango: cerca (±10-15%) se felicita; muy por debajo NO se
            premia (comer muy poco frena la energía y el músculo), solo se avisa con cariño. */
function nivelMeta(v, meta, tipo = 'min', min = null) {
  const pct = meta ? Math.round((v / meta) * 100) : 0;
  if (tipo === 'rango' && min) {
    const pm = Math.round((v / min) * 100), etq = v >= meta ? `${pct}% del óptimo` : v >= min ? `${pct}% del óptimo` : `${pm}% del mínimo`;
    if (v >= meta) return { pct, cls: v >= meta * 1.15 ? 'top' : 'ok', ico: '🌟', txt: '¡Llegaste al óptimo! Excelente para tu músculo.', etq };
    if (v >= min) return { pct, cls: 'ok', ico: '✅', txt: `¡Mínimo cumplido! Vas bien; el óptimo está a ${Math.round(meta - v)} g/día.`, etq };
    if (pm >= 90) return { pct, cls: 'cerca', ico: '💪', txt: `¡Casi! Te faltan ${Math.round(min - v)} g/día para el mínimo.`, etq };
    if (pm >= 70) return { pct, cls: 'cerca', ico: '👍', txt: `Vas bien: ${pm}% del mínimo. Suma una porción de proteína al día.`, etq };
    return { pct, cls: 'bajo', ico: '🌱', txt: `${pm}% del mínimo. Una porción extra (huevos, yogur, atún) hace la diferencia.`, etq };
  }
  if (tipo === 'kcal') {
    const mus = S.perfil?.objetivo === 'musculo';
    const [lo, hi] = mus ? [95, 112] : [90, 110];
    if (pct >= lo && pct <= hi) return { pct, cls: 'ok', ico: '✅', txt: '¡Justo en tu meta! Excelente constancia.' };
    if (pct >= lo - 10 && pct < lo) return mus
      ? { pct, cls: 'cerca', ico: '💪', txt: 'Muy cerca. Para ganar músculo suma una colación y llegas.' }
      : { pct, cls: 'ok', ico: '👏', txt: '¡Muy bien! Te mantuviste cerca de tu meta. No hace falta comer menos que esto.' };
    if (pct > hi && pct <= hi + 10) return { pct, cls: 'cerca', ico: '👍', txt: 'Un poco sobre tu meta, pero cerca. ¡Buen trabajo!' };
    if (pct < lo - 10) return { pct, cls: 'bajo', ico: '🍽️', txt: 'Bastante por debajo de tu meta. Comer muy poco frena tu energía y tu fuerza: no hace falta comer menos para avanzar. (Si no anotaste todo, ignora esto.)' };
    return { pct, cls: 'sobre', ico: '🌱', txt: 'Sobre tu meta esta semana. Sin culpa: la próxima ajusta porciones y sigue.' };
  }
  if (pct >= 115) return { pct, cls: 'top', ico: '🌟', txt: `¡Superaste tu meta por ${pct - 100}%!` };
  if (pct >= 100) return { pct, cls: 'ok', ico: '✅', txt: '¡Meta cumplida!' };
  if (pct >= 90) return { pct, cls: 'cerca', ico: '💪', txt: `¡Casi! Estuviste muy cerca: ${pct}%.` };
  if (pct >= 70) return { pct, cls: 'cerca', ico: '👍', txt: `Vas bien: ${pct}% de tu meta.` };
  if (pct > 0) return { pct, cls: 'bajo', ico: '🌱', txt: `${pct}% de tu meta. Cada día suma.` };
  return { pct, cls: 'bajo', ico: '⏳', txt: 'Aún sin registros.' };
}
const nfm = (n) => Math.round(n).toLocaleString('es-CL');
function filaMeta(ico, nom, valTxt, n, minPct = null) {
  const w = Math.min(100, n.pct), extra = n.pct > 100 ? Math.min(100, n.pct - 100) : 0;
  return `<div class="meta-f ${n.cls}"><div class="meta-h"><span>${ico} <b>${nom}</b></span><span class="meta-v">${valTxt} · <b class="meta-p">${n.etq || `${n.pct}%`}</b></span></div>
    <div class="meta-bar${minPct ? ' pmin' : ''}"${minPct ? ` style="--min:${minPct}%"` : ''}><i style="width:${w}%"></i>${extra ? `<em style="width:${extra}%"></em>` : ''}</div>
    <span class="small">${n.ico} ${n.txt}</span></div>`;
}
// calorías solo para adultos sin avisos de alimentación y sin el modo "ocultar calorías"
const verKcal = () => S.perfil.edad >= 18 && !riesgoAlim() && !S.perfil.ocultarKcal;
function metasSemanaHTML(R) {
  const M = R.metas;
  if (!M) return '';
  const f = [];
  if (M.ses.meta) f.push(filaMeta('🏋️', 'Sesiones', `${M.ses.v} de ${M.ses.meta}`, nivelMeta(M.ses.v, M.ses.meta)));
  f.push(filaMeta('🫀', 'Cardio', `${M.cardio.v} de ${M.cardio.meta} min`, nivelMeta(M.cardio.v, M.cardio.meta)));
  if (M.prot) f.push(M.prot.min
    ? filaMeta('🥩', 'Proteína', `${M.prot.v} g/día · mínimo ${M.prot.min} · óptimo ${M.prot.meta} g`, nivelMeta(M.prot.v, M.prot.meta, 'rango', M.prot.min), (M.prot.min / M.prot.meta) * 100)
    : filaMeta('🥩', 'Proteína', `${M.prot.v} g/día de ${M.prot.meta} g`, nivelMeta(M.prot.v, M.prot.meta)));
  if (M.kcal && verKcal()) f.push(filaMeta('🔥', 'Calorías', `${nfm(M.kcal.v)} de ${nfm(M.kcal.meta)} kcal <span class="muted">(${M.kcal.dias} ${M.kcal.dias === 1 ? 'día anotado' : 'días anotados'})</span>`, nivelMeta(M.kcal.v, M.kcal.meta, 'kcal')));
  if (M.agua) f.push(filaMeta('💧', 'Agua', `${fmtN(M.agua.v)} de ${M.agua.meta} vasos/día`, nivelMeta(M.agua.v, M.agua.meta)));
  return `<div class="metas-sem"><p class="small muted">Tus metas de la semana: cuenta lo cerca que estuviste, no solo si llegaste.</p>${f.join('')}</div>`;
}

function fraseSemana(R) {
  if (R.ses >= R.metaSes && R.metaSes) return '¡Semana completa! Cumpliste todas tus sesiones.';
  if (R.prs) return `Sumaste ${R.prs} ${R.prs === 1 ? 'récord' : 'récords'}: te estás poniendo más fuerte.`;
  const cerca = R.metas ? ['ses', 'cardio', 'prot'].map((k) => R.metas[k]).filter((m) => m && m.meta).map((m) => m.v / (m.min || m.meta)) : [];
  if (cerca.length >= 2 && cerca.every((x) => x >= 0.85)) return '¡Gran semana! Estuviste en o muy cerca de todas tus metas.';
  if (R.ses) return `${R.ses} ${R.ses === 1 ? 'sesión' : 'sesiones'} hechas. Cada una cuenta.`;
  if (R.cardio) return 'Te mantuviste en movimiento. Esta semana vamos por la fuerza también.';
  return 'Semana nueva, oportunidad nueva. Empieza con una sesión corta.';
}

function statsSemana(R) {
  const st = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  const s = [
    R.ses > R.metaSes ? st(R.ses, `sesiones (meta ${R.metaSes})`) : st(`${R.ses}/${R.metaSes}`, 'sesiones'),
    R.series ? st(R.series, 'series') : '',
    R.kg >= 50 ? st(R.kg.toLocaleString('es-CL'), 'kg levantados') : '',
    R.cardio ? st(R.cardio, 'min de cardio') : '',
    R.prs ? st(R.prs, R.prs === 1 ? 'récord' : 'récords') : '',
    R.pasos ? st(R.pasos.toLocaleString('es-CL'), 'pasos') : R.km ? st(fmtN(R.km), 'km caminados') : '',
  ].filter(Boolean);
  return `<div class="sem-stats">${s.join('')}</div>`;
}

function resumenSemanaHTML(R, opts = {}) {
  const tit = `${fmt(R.lun)} – ${fmt(R.fin)}`;
  const peso = mostrarPeso() && R.peso != null
    ? `<p class="small muted">⚖️ Peso promedio: <b>${fmtN(R.peso)} kg</b>${R.dPeso != null ? ` (${R.dPeso > 0 ? '+' : R.dPeso < 0 ? '−' : '±'}${fmtN(Math.abs(R.dPeso))} vs. semana anterior)` : ''}. Mira la tendencia de varias semanas, no un día.</p>` : '';
  return `<div class="sem-res">
    <p class="sem-fecha">${tit}</p>
    <p class="sem-frase">${fraseSemana(R)}</p>
    ${statsSemana(R)}
    ${metasSemanaHTML(R)}
    ${R.prNombres.length ? `<p class="small">🏆 Récords en: ${R.prNombres.slice(0, 4).map(esc).join(', ')}${R.prNombres.length > 4 ? '…' : ''}</p>` : ''}
    ${peso}
    ${opts.share === false ? '' : `<div class="btns"><button class="btn small-btn" data-act="semshare" data-l="${R.lun}">📤 Compartir</button>${opts.cerrar ? `<button class="btn ghost small-btn" data-act="semvisto" data-l="${R.lun}">Listo</button>` : ''}</div>`}
  </div>`;
}

// Hoy: de lunes a miércoles aparece el resumen de la semana pasada (una vez, se puede cerrar)
function resumenHoyHTML() {
  const t = today(), dow = parse(t).getDay();
  if (![1, 2, 3].includes(dow) || weekInfo(t).antes) return '';
  const lun = lunesDe(iso(addDays(parse(t), -7)));
  if ((S.semVisto || '') >= lun || lun < lunesDe(S.perfil.inicio)) return '';
  const R = resumenSemana(lun);
  if (R.vacia) return '';
  return `<div class="card sem-card"><h3>🗓️ Tu semana pasada</h3>${resumenSemanaHTML(R, { cerrar: true })}</div>`;
}

// Progreso: navegador de semanas
function resumenProgresoHTML() {
  const t = today(), lun = lunesDe(iso(addDays(parse(t), semOff * 7)));
  const ini = lunesDe(S.perfil.inicio);
  const R = resumenSemana(lun);
  return `<div class="card sem-card"><h3>🗓️ Resumen semanal</h3>
    <div class="weeknav"><button class="btn ghost" data-act="semnav" data-d="-1" ${lun <= ini ? 'disabled' : ''} aria-label="Semana anterior">‹</button><div><b>${semOff === 0 ? 'Esta semana' : semOff === -1 ? 'Semana pasada' : `Hace ${-semOff} semanas`}</b></div><button class="btn ghost" data-act="semnav" data-d="1" ${semOff >= 0 ? 'disabled' : ''} aria-label="Semana siguiente">›</button></div>
    ${R.vacia ? `<p class="small muted">${semOff === 0 ? 'Aún no hay registros esta semana. ¡Tu primera sesión la estrena!' : 'Sin registros esa semana.'}</p>` : resumenSemanaHTML(R)}</div>`;
}

/* ---- Imagen para compartir (1080×1350) ---- */
async function imagenSemana(R) {
  try { await document.fonts.load('64px Display'); await document.fonts.load('700 30px Inter'); } catch (e) { /* sin fuentes */ }
  const W = 1080, H = 1350, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#d4ff3a'; x.fillRect(0, 0, W, 14);
  x.fillStyle = '#d4ff3a'; x.font = '64px Display, Impact, sans-serif'; x.textBaseline = 'top';
  x.fillText('ATHLOS', 80, 80);
  x.fillStyle = '#9a9aa2'; x.font = '600 30px Inter, sans-serif';
  x.fillText('Enciende tu mejor versión', 80, 160);
  x.fillStyle = '#ffffff'; x.font = '110px Display, Impact, sans-serif';
  x.fillText('MI SEMANA', 80, 250);
  x.fillStyle = '#9a9aa2'; x.font = '600 34px Inter, sans-serif';
  x.fillText(`${fmt(R.lun)} – ${fmt(R.fin)}`, 80, 380);
  // frase (en 2 líneas como máximo)
  x.fillStyle = '#ffffff'; x.font = '700 40px Inter, sans-serif';
  const palabras = fraseSemana(R).split(' '); let lin = '', y = 450;
  for (const p of palabras) {
    if (x.measureText(lin + p).width > W - 160) { x.fillText(lin.trim(), 80, y); lin = ''; y += 52; }
    lin += p + ' ';
  }
  x.fillText(lin.trim(), 80, y);
  const datos = [
    R.ses > R.metaSes ? [R.ses, 'sesiones'] : [`${R.ses}/${R.metaSes}`, 'sesiones'],
    R.series ? [R.series, 'series'] : null,
    R.kg >= 50 ? [R.kg.toLocaleString('es-CL'), 'kg levantados'] : null,
    R.cardio ? [R.cardio, 'min de cardio'] : null,
    R.prs ? [R.prs, R.prs === 1 ? 'récord' : 'récords'] : null,
    R.pasos ? [R.pasos.toLocaleString('es-CL'), 'pasos'] : null,
    R.metas?.prot && R.metas.prot.v / R.metas.prot.meta >= 0.7 ? [`${Math.round((R.metas.prot.v / R.metas.prot.meta) * 100)}%`, 'de mi meta de proteína'] : null,
  ].filter(Boolean).slice(0, 6);
  datos.forEach(([v, l], i) => {
    const cx = 80 + (i % 2) * 470, cy = 600 + Math.floor(i / 2) * 210;
    x.fillStyle = '#18181b'; x.beginPath(); x.roundRect ? x.roundRect(cx, cy, 440, 180, 24) : x.rect(cx, cy, 440, 180); x.fill();
    x.fillStyle = '#d4ff3a'; x.font = '84px Display, Impact, sans-serif'; x.fillText(String(v), cx + 32, cy + 26);
    x.fillStyle = '#c8c8ce'; x.font = '600 28px Inter, sans-serif'; x.fillText(l, cx + 32, cy + 130);
  });
  x.fillStyle = '#6b6b73'; x.font = '500 24px Inter, sans-serif';
  x.fillText('Registrado con Athlos', 80, H - 70);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}
function textoSemana(R) {
  return `🗓️ Mi semana en Athlos (${fmt(R.lun)} – ${fmt(R.fin)})\n${fraseSemana(R)}\n• ${R.ses > R.metaSes ? R.ses : `${R.ses}/${R.metaSes}`} sesiones${R.series ? ` · ${R.series} series` : ''}${R.kg >= 50 ? ` · ${R.kg.toLocaleString('es-CL')} kg levantados` : ''}${R.cardio ? `\n• ${R.cardio} min de cardio` : ''}${R.prs ? `\n• 🏆 ${R.prs} ${R.prs === 1 ? 'récord' : 'récords'}` : ''}${R.pasos ? `\n• ${R.pasos.toLocaleString('es-CL')} pasos` : ''}${R.metas?.prot ? `\n• Proteína: ${Math.round((R.metas.prot.v / R.metas.prot.meta) * 100)}% de mi meta` : ''}\n#Athlos Enciende tu mejor versión`;
}

/* ---- Mejora de fuerza por ejercicio ---- */
function mejorasFuerzaHTML(L) {
  const porEj = {};
  for (const l of L) for (const [id, e] of Object.entries(l.ex || {})) {
    const ok = (e.sets || []).filter((s) => s.ok && num(s.r));
    if (!ok.length) continue;
    const ex = getEj(id);
    if (!ex) continue;
    const conPeso = usaPeso(ex) && ok.some((s) => num(s.w));
    const v = conPeso ? Math.max(...ok.map((s) => e1rm(num(s.w) || 0, num(s.r)))) : Math.max(...ok.map((s) => num(s.r)));
    (porEj[id] = porEj[id] || { conPeso, pts: [] }).pts.push({ f: l.fecha, v, conPeso });
  }
  const filas = Object.entries(porEj).map(([id, x]) => {
    // si en algún momento empezó a usar peso, se compara solo dentro del mismo tipo
    const pts = x.pts.filter((p) => p.conPeso === x.pts[x.pts.length - 1].conPeso);
    if (pts.length < 2) return null;
    const ini = pts[0], mej = pts.reduce((a, b) => (b.v > a.v ? b : a));
    if (!(ini.v > 0) || mej.v <= ini.v) return null;
    return { id, ini, mej, conPeso: ini.conPeso, pct: Math.round(((mej.v - ini.v) / ini.v) * 100) };
  }).filter(Boolean).sort((a, b) => b.pct - a.pct).slice(0, 6);
  if (!filas.length) return '<h4>📈 Cuánto has mejorado</h4><p class="small muted">Cuando repitas un ejercicio en 2 o más sesiones, aquí verás cuánto mejoraste desde la primera vez.</p>';
  const max = Math.max(...filas.map((f) => f.pct));
  const u = (f) => (f.conPeso ? ' kg' : esTiempo(getEj(f.id)) ? ' s' : ' reps');
  return `<h4>📈 Cuánto has mejorado</h4><div class="mejoras">${filas.map((f) => `<div class="mej">
      <div class="mej-h"><b>${esc(getEj(f.id).nombre)}</b><span class="mej-p">+${f.pct}%</span></div>
      <div class="mej-bar"><i style="width:${Math.max(8, (f.pct / max) * 100)}%"></i></div>
      <span class="small muted">${fmt(f.ini.f)}: ${fmtN(f.ini.v)}${u(f)} → mejor: ${fmtN(f.mej.v)}${u(f)}${f.conPeso ? ' (1RM estimado)' : ''}</span></div>`).join('')}</div>`;
}

Object.assign(actions, {
  semnav(btn) { semOff = Math.min(0, semOff + +btn.dataset.d); rerender(); },
  semvisto(btn) { S.semVisto = btn.dataset.l; save(true); rerender(); },
  async semshare(btn) {
    const R = resumenSemana(btn.dataset.l);
    const txt = textoSemana(R);
    try {
      const blob = await imagenSemana(R);
      const file = blob && new File([blob], `athlos-semana-${R.lun}.png`, { type: 'image/png' });
      if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: txt }); return; }
      if (navigator.share) { await navigator.share({ text: txt }); return; }
      if (file) { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); }
      await navigator.clipboard?.writeText(txt);
      toast('Imagen descargada y resumen copiado');
    } catch (e) { if (e?.name !== 'AbortError') toast('No se pudo compartir'); }
  },
});
