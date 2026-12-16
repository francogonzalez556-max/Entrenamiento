/* ============================================================
   Exportar a Excel (v1.41): historial completo en un .xlsx con gráficos,
   generado en el teléfono (sin internet ni librerías) y compartido por correo.
   Hojas: Resumen · Semanas · Sesiones · Series · Progreso por ejercicio ·
          Peso corporal · Alimentación · Cardio (con gráficos nativos de Excel).
   Privacidad/seguridad: el peso corporal y las calorías se omiten para menores de
   edad y cuando hay avisos de alimentación desordenada (igual que en la app).
   ============================================================ */

/* ---------- ZIP mínimo (sin compresión) ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function zipStore(files) {
  const enc = new TextEncoder(), partes = [], central = [];
  let off = 0;
  const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
  for (const [nombre, txt] of files) {
    const nb = enc.encode(nombre), data = enc.encode(txt), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, dt, true); h.setUint16(12, dd, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
    h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
    partes.push(new Uint8Array(h.buffer), nb, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, dt, true); c.setUint16(14, dd, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nb);
    off += 30 + nb.length + data.length;
  }
  const tamC = central.reduce((a, x) => a + x.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, tamC, true); e.setUint32(16, off, true);
  return new Blob([...partes, ...central, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/* ---------- Escritura de hojas ---------- */
const xe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const colL = (n) => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const serialFecha = (f) => { const [y, m, d] = f.split('-').map(Number); return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000; };
// estilos: 0 normal · 1 fecha · 2 encabezado · 3 decimal · 4 título · 5 porcentaje
const ST = { fecha: 1, enc: 2, dec: 3, tit: 4, pct: 5 };
const XL_STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="dd-mm-yyyy"/><numFmt numFmtId="165" formatCode="0.0"/><numFmt numFmtId="166" formatCode="0%"/></numFmts>
<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2B2B33"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

// celda: número, texto, {f:'aaaa-mm-dd'} fecha, {v, s} con estilo, null vacía
function celdaXML(v, ref, sDef) {
  if (v == null || v === '') return '';
  if (typeof v === 'object' && v.f) return `<c r="${ref}" s="${ST.fecha}"><v>${serialFecha(v.f)}</v></c>`;
  let s = sDef;
  if (typeof v === 'object') { s = v.s ?? s; v = v.v; }
  if (v == null || v === '') return '';
  if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${s ? ` s="${s}"` : ''}><v>${Math.round(v * 1000) / 1000}</v></c>`;
  return `<c r="${ref}" t="inlineStr"${s ? ` s="${s}"` : ''}><is><t xml:space="preserve">${xe(v)}</t></is></c>`;
}
/* hoja = { nombre, filas (array de arrays), encabezado (índice de fila), anchos, graficos: [{tipo, titulo, cat, series:[col], desde, hasta, ancla}] } */
function hojaXML(h) {
  const filas = h.filas.map((f, i) => {
    const r = i + 1;
    const cs = f.map((v, j) => celdaXML(v, `${colL(j)}${r}`, i === h.encabezado ? ST.enc : 0)).join('');
    return cs ? `<row r="${r}">${cs}</row>` : '';
  }).join('');
  const nCol = Math.max(1, ...h.filas.map((f) => f.length));
  const cols = `<cols>${Array.from({ length: nCol }, (_, j) => `<col min="${j + 1}" max="${j + 1}" width="${(h.anchos || [])[j] || 14}" customWidth="1"/>`).join('')}</cols>`;
  const fija = h.encabezado != null ? `<pane ySplit="${h.encabezado + 1}" topLeftCell="A${h.encabezado + 2}" activePane="bottomLeft" state="frozen"/>` : '';
  const filtro = h.encabezado != null && h.filas.length > h.encabezado + 1 ? `<autoFilter ref="A${h.encabezado + 1}:${colL(nCol - 1)}${h.filas.length}"/>` : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0">${fija}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>${cols}<sheetData>${filas}</sheetData>${filtro}${h.graficos?.length ? '<drawing r:id="rId1"/>' : ''}</worksheet>`;
}
const A_NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"';
function graficoXML(h, g) {
  const ref = (col, a, b) => `'${h.nombre}'!$${colL(col)}$${a}:$${colL(col)}$${b}`;
  const color = ['D4FF3A', '36C5F0', 'FF7A59', 'B07CFF'];
  const ser = g.series.map((col, i) => {
    const sp = g.tipo === 'line'
      ? `<c:spPr><a:ln ${A_NS} w="28575"><a:solidFill><a:srgbClr val="${color[i % 4] === 'D4FF3A' ? '6B8E00' : color[i % 4]}"/></a:solidFill></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="5"/></c:marker>`
      : `<c:spPr><a:solidFill ${A_NS}><a:srgbClr val="${color[i % 4] === 'D4FF3A' ? '8DB600' : color[i % 4]}"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>`;
    const cat = g.catFecha ? `<c:cat><c:numRef><c:f>${ref(g.cat, g.desde, g.hasta)}</c:f></c:numRef></c:cat>` : `<c:cat><c:strRef><c:f>${ref(g.cat, g.desde, g.hasta)}</c:f></c:strRef></c:cat>`;
    return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:strRef><c:f>'${h.nombre}'!$${colL(col)}$${g.desde - 1}</c:f></c:strRef></c:tx>${sp}${cat}<c:val><c:numRef><c:f>${ref(col, g.desde, g.hasta)}</c:f></c:numRef></c:val>${g.tipo === 'line' ? '<c:smooth val="0"/>' : ''}</c:ser>`;
  }).join('');
  const cuerpo = g.tipo === 'line'
    ? `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${ser}<c:marker val="1"/><c:axId val="10"/><c:axId val="100"/></c:lineChart>`
    : `<c:barChart><c:barDir val="${g.tipo === 'barh' ? 'bar' : 'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/>${ser}<c:gapWidth val="60"/><c:axId val="10"/><c:axId val="100"/></c:barChart>`;
  const catNum = g.catFecha ? '<c:numFmt formatCode="dd-mm" sourceLinked="0"/>' : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" ${A_NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1400" b="1"/></a:pPr><a:r><a:t>${xe(g.titulo)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea>${cuerpo}<c:catAx><c:axId val="10"/><c:scaling><c:orientation val="${g.tipo === 'barh' ? 'maxMin' : 'minMax'}"/></c:scaling><c:delete val="0"/><c:axPos val="${g.tipo === 'barh' ? 'l' : 'b'}"/>${catNum}<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:crossAx val="100"/><c:crosses val="autoZero"/><c:auto val="${g.tipo === 'line' ? 1 : 0}"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx><c:valAx><c:axId val="100"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${g.tipo === 'barh' ? 'b' : 'l'}"/><c:majorGridlines><c:spPr><a:ln><a:solidFill><a:srgbClr val="D9D9D9"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="10"/><c:crosses val="${g.tipo === 'barh' ? 'max' : 'autoZero'}"/><c:crossBetween val="between"/></c:valAx></c:plotArea>${g.series.length > 1 ? '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>' : ''}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
}
function dibujoXML(graficos, rid0) {
  const anc = graficos.map((g, i) => `<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${g.ancla[0]}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${g.ancla[1]}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${g.ancla[0] + (g.ancho || 9)}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${g.ancla[1] + (g.alto || 18)}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Gráfico ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId${rid0 + i}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" ${A_NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${anc}</xdr:wsDr>`;
}
function libroXLSX(hojas) {
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const files = [], ct = [];
  let nChart = 0, nDraw = 0;
  hojas.forEach((h, i) => {
    const n = i + 1;
    files.push([`xl/worksheets/sheet${n}.xml`, hojaXML(h)]);
    ct.push(`<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    if (h.graficos?.length) {
      const dn = ++nDraw;
      files.push([`xl/worksheets/_rels/sheet${n}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/drawing" Target="../drawings/drawing${dn}.xml"/></Relationships>`]);
      const rels = [];
      h.graficos.forEach((g, k) => {
        const cn = ++nChart;
        files.push([`xl/charts/chart${cn}.xml`, graficoXML(h, g)]);
        ct.push(`<Override PartName="/xl/charts/chart${cn}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`);
        rels.push(`<Relationship Id="rId${k + 1}" Type="${R}/chart" Target="../charts/chart${cn}.xml"/>`);
      });
      files.push([`xl/drawings/drawing${dn}.xml`, dibujoXML(h.graficos, 1)]);
      files.push([`xl/drawings/_rels/drawing${dn}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`]);
      ct.push(`<Override PartName="/xl/drawings/drawing${dn}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
    }
  });
  const wb = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${hojas.map((h, i) => `<sheet name="${xe(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${hojas.some((h) => h.encabezado != null && h.filas.length > h.encabezado + 1) ? `<definedNames>${hojas.map((h, i) => h.encabezado != null && h.filas.length > h.encabezado + 1 ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xe(h.nombre)}'!$A$${h.encabezado + 1}:$${colL(Math.max(...h.filas.map((f) => f.length)) - 1)}$${h.filas.length}</definedName>` : '').join('')}</definedNames>` : ''}</workbook>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((h, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`;
  return zipStore([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ct.join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', wb],
    ['xl/_rels/workbook.xml.rels', wbRels],
    ['xl/styles.xml', XL_STYLES],
    ...files,
  ]);
}

/* ---------- Contenido: los datos del usuario ---------- */
const PESO_TIPO_TXT = { mano: 'por mancuerna (cada mano)', una: 'mancuerna/kettlebell', barra: 'total (barra + discos)', maq: 'máquina/polea', mix: 'por mancuerna o total con barra', mixuna: 'mancuerna o total con barra' };
function hojasExcel() {
  const p = S.perfil, t = today(), o = objetivos();
  const verPeso = mostrarPeso(), verK = verKcal();
  const L = logsOrdenados().filter((l) => l.done && l.fecha <= t);
  const hojas = [];

  // --- Sesiones y series
  const ses = [['Fecha', 'Sesión', 'Duración (min)', 'Ejercicios', 'Series', 'Kg levantados', 'Cardio (min)', 'Esfuerzo (RPE 1-10)', 'Dolor máx. (0-10)', 'Récords', 'Notas']];
  const ser = [['Fecha', 'Sesión', 'Ejercicio', 'Serie', 'Peso (kg)', 'Cómo se anota el peso', 'Reps / segundos', 'Reps en reserva (última serie)']];
  for (const l of L) {
    const R = resumenSesion(l);
    ses.push([{ f: l.fecha }, nombreSes(l), R.dur, R.ejercicios, R.series, R.kg || null, R.cardio || null, l.rpe ?? null, maxDolor(l), R.prs || null, l.notas || '']);
    for (const [id, e] of Object.entries(l.ex || {})) {
      const ex = getEj(id), ok = (e.sets || []).filter((s) => s.ok);
      ok.forEach((s, i) => ser.push([{ f: l.fecha }, nombreSes(l), ex.nombre, i + 1, num(s.w) || null, usaPeso(ex) ? PESO_TIPO_TXT[pesoTipo(ex)] || 'kg' : '', num(s.r) ?? null, i === ok.length - 1 && e.rir != null ? e.rir : null]));
    }
  }

  // --- Progreso por ejercicio (primera vez vs mejor marca)
  const porEj = {};
  for (const l of L) for (const [id, e] of Object.entries(l.ex || {})) {
    const ok = (e.sets || []).filter((s) => s.ok && num(s.r));
    if (!ok.length) continue;
    const ex = getEj(id), conPeso = usaPeso(ex) && ok.some((s) => num(s.w));
    const v = conPeso ? Math.max(...ok.map((s) => e1rm(num(s.w) || 0, num(s.r)))) : Math.max(...ok.map((s) => num(s.r)));
    const pm = conPeso ? Math.max(...ok.map((s) => num(s.w) || 0)) : null;
    (porEj[id] = porEj[id] || []).push({ f: l.fecha, v, pm, conPeso });
  }
  const prog = [['Ejercicio', 'Se mide en', 'Primera vez', 'Valor inicial', 'Mejor marca', 'Fecha mejor', 'Mejora', 'Peso máx. usado (kg)', 'Sesiones', 'Última vez']];
  const filasProg = Object.entries(porEj).map(([id, pts0]) => {
    const tipo = pts0[pts0.length - 1].conPeso, pts = pts0.filter((x) => x.conPeso === tipo), ex = getEj(id);
    const ini = pts[0], mej = pts.reduce((a, b) => (b.v > a.v ? b : a));
    const unidad = tipo ? 'kg (1RM estimado)' : esTiempo(ex) ? 'segundos' : 'repeticiones';
    return [ex.nombre, unidad, { f: ini.f }, Math.round(ini.v * 10) / 10, Math.round(mej.v * 10) / 10, { f: mej.f }, ini.v > 0 ? { v: (mej.v - ini.v) / ini.v, s: ST.pct } : null, tipo ? Math.max(...pts.map((x) => x.pm || 0)) : null, pts.length, { f: pts[pts.length - 1].f }];
  }).sort((a, b) => (b[6]?.v || 0) - (a[6]?.v || 0));
  prog.push(...filasProg);

  // --- Semanas
  const lunes = [...new Set([...L.map((l) => lunesDe(l.fecha)), ...Object.keys(S.comidas || {}).filter((f) => f <= t).map(lunesDe), ...(S.caminatas || []).map((c) => lunesDe(c.fecha))])].sort();
  const sem = [['Semana (lunes)', 'Sesiones', 'Meta sesiones', 'Series', 'Kg levantados', 'Cardio (min)', 'Meta cardio (min)', 'Proteína prom. (g/día)', 'Mínimo proteína (g)', 'Óptimo proteína (g)']];
  for (const lun of lunes) {
    const R = resumenSemana(lun), M = R.metas || {};
    sem.push([{ f: lun }, R.ses, M.ses?.meta ?? null, R.series, R.kg || null, R.cardio, M.cardio?.meta ?? null, M.prot?.v ?? null, M.prot ? o.protMin : null, M.prot ? o.prot : null]);
  }

  // --- Cardio
  const car = [['Fecha', 'Tipo', 'Minutos', 'Km', 'Pulso prom.', 'Nivel', 'Pasos']];
  for (const l of L) for (const [k, c] of Object.entries(l.cardio || {})) if (c.ok || num(c.min)) car.push([{ f: l.fecha }, `${PLAN().cardio.label} (${k})`, num(c.min) ? Math.round(num(c.min) * 10) / 10 : null, num(c.km) || null, num(c.fc) || null, num(c.nivel) || null, null]);
  for (const c of S.caminatas || []) car.push([{ f: c.fecha }, 'Caminata', minCaminata(c) || null, num(c.km) || null, null, null, num(c.pasos) || null]);
  for (const e of S.deportes || []) car.push([{ f: e.fecha }, depInfo(e)?.corto || 'Deporte', num(e.min) || null, null, null, null, null]);
  car.splice(1, car.length - 1, ...car.slice(1).sort((a, b) => a[0].f.localeCompare(b[0].f)));

  // --- Alimentación (solo días ya vividos)
  const dias = Object.keys(S.comidas || {}).filter((f) => f <= t && diaComidas(f).length).sort();
  const ali = [verK ? ['Fecha', 'Calorías (kcal)', 'Meta kcal', 'Proteína (g)', 'Mínimo proteína (g)', 'Óptimo proteína (g)', 'Carbohidratos (g)', 'Grasas (g)', 'Agua (vasos)', 'Día completo'] : ['Fecha', 'Proteína (g)', 'Mínimo proteína (g)', 'Óptimo proteína (g)', 'Agua (vasos)', 'Día completo']];
  for (const f of dias) {
    const x = totales(diaComidas(f)), agua = (S.agua || {})[f] || null, comp = diaCompleto(f) ? 'Sí' : 'No';
    ali.push(verK ? [{ f }, Math.round(x.k), o.kcal, Math.round(x.pr), o.protMin, o.prot, Math.round(x.c), Math.round(x.g), agua, comp] : [{ f }, Math.round(x.pr), o.protMin, o.prot, agua, comp]);
  }

  // --- Peso corporal
  const pesos = [...(S.pesos || [])].filter((x) => x.fecha <= t).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const pes = [['Fecha', 'Peso (kg)', 'Cintura (cm)']];
  for (const x of pesos) pes.push([{ f: x.fecha }, num(x.kg), num(x.cintura) || null]);

  // --- Resumen
  const totSeries = L.reduce((a, l) => a + resumenSesion(l).series, 0), totKg = L.reduce((a, l) => a + resumenSesion(l).kg, 0);
  const mejores = filasProg.filter((f) => f[6]?.v > 0).slice(0, 5).map((f) => `${f[0]} (+${Math.round(f[6].v * 100)}%)`).join(', ');
  const res = [
    [{ v: 'Athlos · Mi historial', s: ST.tit }],
    ['Generado el', { f: t }],
    [],
    [{ v: 'Perfil', s: ST.enc }, { v: '', s: ST.enc }],
    ['Edad', p.edad], ['Objetivo', p.objetivo], ['Entrena en', p.lugar], ['Inicio del plan', p.inicio ? { f: p.inicio } : ''],
    ...(verPeso ? [['Peso inicial (kg)', p.peso], ['Peso actual (kg)', pesoActual()]] : []),
    [],
    [{ v: 'Totales', s: ST.enc }, { v: '', s: ST.enc }],
    ['Sesiones completadas', L.length], ['Series hechas', totSeries], ['Kg levantados', totKg],
    ['Minutos de cardio', car.slice(1).reduce((a, r) => a + (r[2] || 0), 0)],
    ['Ejercicios con mejora', filasProg.filter((f) => f[6]?.v > 0).length],
    ['Más mejorados', mejores || '—'],
    [],
    ['Cómo leerlo: "Progreso ejercicios" compara la primera vez con tu mejor marca. Con peso se usa el 1RM estimado (fórmula de Epley), que combina peso y repeticiones.'],
    ['En ejercicios con 2 mancuernas el peso anotado es el de UNA mancuerna (cada mano); en barra, el total con discos.'],
    ...(verPeso ? [] : [['El peso corporal y las calorías no se incluyen en este archivo.']]),
  ];
  hojas.push({ nombre: 'Resumen', filas: res, anchos: [34, 40] });

  const hastaS = sem.length;
  hojas.push({ nombre: 'Semanas', filas: sem, encabezado: 0, anchos: [15, 10, 13, 9, 13, 12, 16, 20, 17, 17],
    graficos: sem.length > 1 ? [
      { tipo: 'col', titulo: 'Sesiones por semana', cat: 0, catFecha: true, series: [1, 2], desde: 2, hasta: hastaS, ancla: [10, 1] },
      { tipo: 'col', titulo: 'Minutos de cardio por semana', cat: 0, catFecha: true, series: [5, 6], desde: 2, hasta: hastaS, ancla: [10, 20] },
    ] : [] });
  hojas.push({ nombre: 'Progreso ejercicios', filas: prog, encabezado: 0, anchos: [34, 18, 12, 13, 12, 12, 10, 18, 10, 12],
    graficos: prog.length > 1 ? [{ tipo: 'barh', titulo: 'Mejora por ejercicio (%)', cat: 0, series: [6], desde: 2, hasta: Math.min(prog.length, 21), ancla: [11, 1], ancho: 10, alto: Math.max(14, Math.min(prog.length, 21) + 4) }] : [] });
  hojas.push({ nombre: 'Sesiones', filas: ses, encabezado: 0, anchos: [12, 24, 14, 11, 8, 14, 12, 18, 16, 9, 40],
    graficos: ses.length > 2 ? [{ tipo: 'line', titulo: 'Esfuerzo por sesión (RPE)', cat: 0, catFecha: true, series: [7], desde: 2, hasta: ses.length, ancla: [12, 1] }] : [] });
  hojas.push({ nombre: 'Series', filas: ser, encabezado: 0, anchos: [12, 22, 34, 7, 10, 28, 14, 26] });
  if (verPeso && pes.length > 1) hojas.push({ nombre: 'Peso corporal', filas: pes, encabezado: 0, anchos: [12, 11, 13],
    graficos: pes.length > 2 ? [{ tipo: 'line', titulo: 'Peso corporal (kg)', cat: 0, catFecha: true, series: [1], desde: 2, hasta: pes.length, ancla: [4, 1] }] : [] });
  if (ali.length > 1) hojas.push({ nombre: 'Alimentación', filas: ali, encabezado: 0, anchos: verK ? [12, 14, 11, 13, 17, 17, 17, 11, 12, 12] : [12, 13, 17, 17, 12, 12],
    graficos: ali.length > 2 ? [{ tipo: 'line', titulo: 'Proteína diaria (g): mínimo y óptimo', cat: 0, catFecha: true, series: verK ? [3, 4, 5] : [1, 2, 3], desde: 2, hasta: ali.length, ancla: [verK ? 11 : 7, 1] },
      ...(verK ? [{ tipo: 'line', titulo: 'Calorías diarias vs. meta', cat: 0, catFecha: true, series: [1, 2], desde: 2, hasta: ali.length, ancla: [11, 20] }] : [])] : [] });
  if (car.length > 1) hojas.push({ nombre: 'Cardio', filas: car, encabezado: 0, anchos: [12, 24, 10, 8, 12, 8, 10] });
  return hojas;
}

async function exportarExcel() {
  const blob = libroXLSX(hojasExcel());
  const nombre = `Athlos-historial-${today()}.xlsx`;
  const file = new File([blob], nombre, { type: blob.type });
  const texto = 'Mi historial de entrenamiento y alimentación (Athlos). Ábrelo en Excel: tiene hojas con sesiones, series, progreso por ejercicio y gráficos.';
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Athlos · Mi historial', text: texto }); return 'compartido'; }
  } catch (e) { if (e?.name === 'AbortError') return 'cancelado'; }
  // computador o navegador sin "compartir archivos": se descarga y se abre el correo
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  return 'descargado';
}
function excelCardHTML() {
  return `<div class="card"><h3>📊 Exportar a Excel</h3><p class="small muted">Tu historial completo en un archivo de Excel: sesiones, cada serie, progreso por ejercicio, semanas, ${mostrarPeso() ? 'peso, ' : ''}alimentación y cardio, con gráficos. En el iPhone elige <b>Mail</b> para enviarlo por correo.</p>
    <button class="btn primary wide" data-act="excel">📧 Enviar mi historial en Excel</button></div>`;
}
Object.assign(actions, {
  async excel(btn) {
    btn.disabled = true; const t0 = btn.textContent; btn.textContent = 'Preparando…';
    try {
      const r = await exportarExcel();
      if (r === 'descargado') toast('Excel descargado: adjúntalo en un correo nuevo');
      else if (r === 'compartido') toast('📊 Excel listo');
    } catch (e) { toast('No se pudo generar el Excel'); console.error(e); }
    btn.disabled = false; btn.textContent = t0;
  },
});
