/**
 * FIDIAX PROPIEDADES — PANEL DE ADMINISTRACIÓN (ABM de propiedades)
 * ------------------------------------------------------------------
 * Proyecto de Apps Script creado con la cuenta info@fidiaxpropiedades.com.ar.
 * Implementar como aplicación web:
 *   - Ejecutar como: Yo (info@fidiaxpropiedades.com.ar)
 *   - Quién tiene acceso: Cualquier usuario de fidiaxpropiedades.com.ar
 *
 * Primera vez: ejecutar la función `configurarTodo` (menú Ejecutar) y aceptar permisos.
 * Crea la planilla y la carpeta de fotos, y muestra el SHEET_ID en el registro.
 */

// Solo las cuentas de este dominio pueden entrar al panel
const DOMINIO = 'fidiaxpropiedades.com.ar';

const HOJA_PROPIEDADES = 'Propiedades';
const COLUMNAS = ['id', 'publicado', 'operacion', 'etiqueta', 'titulo', 'barrio', 'zona', 'moneda', 'precio',
  'expensas', 'ambientes', 'dormitorios', 'banos', 'm2_cubiertos', 'm2_totales', 'descripcion', 'fotos',
  'fecha', 'actualizado'];

/* =================================================================
   CONFIGURACIÓN INICIAL (se corre una sola vez a mano)
   ================================================================= */
function configurarTodo() {
  const props = PropertiesService.getScriptProperties();

  // Planilla
  let ss;
  if (props.getProperty('SHEET_ID')) {
    ss = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
  } else {
    ss = SpreadsheetApp.create('FIDIAX Propiedades — Base de datos');
    props.setProperty('SHEET_ID', ss.getId());
  }
  const hojaProps = ss.getSheetByName(HOJA_PROPIEDADES) || ss.insertSheet(HOJA_PROPIEDADES);
  hojaProps.getRange(1, 1, 1, COLUMNAS.length).setValues([COLUMNAS]).setFontWeight('bold');
  hojaProps.setFrozenRows(1);
  const sobrante = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (sobrante && ss.getSheets().length > 1) ss.deleteSheet(sobrante);

  // Carpeta de fotos (pública con link, para que la web las pueda mostrar)
  let carpeta;
  if (props.getProperty('FOTOS_FOLDER_ID')) {
    carpeta = DriveApp.getFolderById(props.getProperty('FOTOS_FOLDER_ID'));
  } else {
    carpeta = DriveApp.createFolder('FIDIAX Propiedades — Fotos (web)');
    props.setProperty('FOTOS_FOLDER_ID', carpeta.getId());
  }
  carpeta.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  Logger.log('✔ Listo. Copiá estos datos en el proyecto "API":');
  Logger.log('SHEET_ID = ' + props.getProperty('SHEET_ID'));
  Logger.log('Planilla: ' + ss.getUrl());
  Logger.log('Carpeta de fotos: ' + carpeta.getUrl());
}

/* =================================================================
   ACCESO
   ================================================================= */
function usuarioActual_() {
  return (Session.getActiveUser().getEmail() || '').toLowerCase();
}
function tieneAcceso_() {
  const email = usuarioActual_();
  if (!email) return false;
  return email.endsWith('@' + DOMINIO);
}
function exigirAcceso_() {
  if (!tieneAcceso_()) throw new Error('No tenés permiso para usar el panel.');
}

/* =================================================================
   WEB APP
   ================================================================= */
function doGet() {
  if (!tieneAcceso_()) {
    return HtmlService.createHtmlOutput(
      '<div style="font-family:sans-serif;padding:3rem;text-align:center">' +
      '<h2>Sin acceso</h2><p>Entrá con una cuenta @' + DOMINIO + '.</p></div>')
      .setTitle('FIDIAX Propiedades — Panel');
  }
  const t = HtmlService.createTemplateFromFile('Panel');
  t.usuario = usuarioActual_();
  return t.evaluate()
    .setTitle('FIDIAX Propiedades — Panel')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* =================================================================
   DATOS
   ================================================================= */
function hoja_() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Falta correr configurarTodo().');
  return SpreadsheetApp.openById(id).getSheetByName(HOJA_PROPIEDADES);
}

function filaAObjeto_(fila) {
  const o = {};
  COLUMNAS.forEach((c, i) => { o[c] = fila[i]; });
  o.publicado = o.publicado === true || String(o.publicado).toLowerCase() === 'si';
  o.fotos = String(o.fotos || '').split(',').map(s => s.trim()).filter(String);
  o.fecha = o.fecha instanceof Date ? Utilities.formatDate(o.fecha, 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd') : String(o.fecha || '');
  o.actualizado = o.actualizado instanceof Date ? o.actualizado.toISOString() : String(o.actualizado || '');
  return o;
}

function objetoAFila_(o) {
  return COLUMNAS.map(c => {
    if (c === 'publicado') return o.publicado ? 'si' : 'no';
    if (c === 'fotos') return (o.fotos || []).join(', ');
    const v = o[c];
    return v === undefined || v === null ? '' : v;
  });
}

/** Lista todas las propiedades (publicadas y pausadas), más nuevas primero */
function listarPropiedades() {
  exigirAcceso_();
  const sh = hoja_();
  const datos = sh.getDataRange().getValues().slice(1).filter(f => f[0] !== '');
  return datos.map(filaAObjeto_).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

/** Alta o modificación. Si viene sin id, la crea. */
function guardarPropiedad(p) {
  exigirAcceso_();
  if (!p || !String(p.titulo || '').trim()) throw new Error('La propiedad necesita un título.');
  if (!['venta', 'alquiler'].includes(p.operacion)) throw new Error('Elegí venta o alquiler.');

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = hoja_();
    const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : [];
    const ahora = new Date();
    const limpio = {
      id: p.id || nuevoId_(ids),
      publicado: !!p.publicado,
      operacion: p.operacion,
      etiqueta: texto_(p.etiqueta, 40),
      titulo: texto_(p.titulo, 120),
      barrio: texto_(p.barrio, 80),
      zona: texto_(p.zona, 40),
      moneda: p.moneda === 'ARS' ? 'ARS' : 'USD',
      precio: numero_(p.precio),
      expensas: texto_(p.expensas, 40),
      ambientes: numero_(p.ambientes),
      dormitorios: numero_(p.dormitorios),
      banos: numero_(p.banos),
      m2_cubiertos: numero_(p.m2_cubiertos),
      m2_totales: numero_(p.m2_totales),
      descripcion: texto_(p.descripcion, 5000),
      fotos: (p.fotos || []).filter(u => /^https:\/\//.test(u)).slice(0, 30),
      fecha: p.fecha || Utilities.formatDate(ahora, 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd'),
      actualizado: ahora.toISOString()
    };
    // Fotos que se sacaron de la propiedad → a la papelera
    const idx = ids.indexOf(String(limpio.id));
    if (idx >= 0) {
      const anterior = filaAObjeto_(sh.getRange(idx + 2, 1, 1, COLUMNAS.length).getValues()[0]);
      anterior.fotos.filter(u => !limpio.fotos.includes(u)).forEach(papelera_);
      sh.getRange(idx + 2, 1, 1, COLUMNAS.length).setValues([objetoAFila_(limpio)]);
    } else {
      sh.appendRow(objetoAFila_(limpio));
    }
    return limpio;
  } finally {
    lock.releaseLock();
  }
}

/** Baja definitiva: borra la fila y manda las fotos a la papelera de Drive (se pueden recuperar 30 días) */
function eliminarPropiedad(id) {
  exigirAcceso_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = hoja_();
    const valores = sh.getDataRange().getValues();
    for (let i = 1; i < valores.length; i++) {
      if (String(valores[i][0]) === String(id)) {
        filaAObjeto_(valores[i]).fotos.forEach(papelera_);
        sh.deleteRow(i + 1);
        return true;
      }
    }
    throw new Error('No encontré la propiedad ' + id);
  } finally {
    lock.releaseLock();
  }
}

/** Pausar / publicar sin editar el resto */
function cambiarPublicado(id, publicado) {
  exigirAcceso_();
  const sh = hoja_();
  const valores = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  const col = COLUMNAS.indexOf('publicado') + 1;
  for (let i = 1; i < valores.length; i++) {
    if (String(valores[i][0]) === String(id)) {
      sh.getRange(i + 1, col).setValue(publicado ? 'si' : 'no');
      sh.getRange(i + 1, COLUMNAS.indexOf('actualizado') + 1).setValue(new Date().toISOString());
      return true;
    }
  }
  throw new Error('No encontré la propiedad ' + id);
}

/** Sube una foto (base64, ya achicada en el navegador) a la carpeta pública. Devuelve la URL para la web. */
function subirFoto(base64, mimeType, nombre) {
  exigirAcceso_();
  if (!/^image\/(jpeg|png|webp)$/.test(mimeType)) throw new Error('Formato de imagen no soportado.');
  const bytes = Utilities.base64Decode(base64);
  if (bytes.length > 8 * 1024 * 1024) throw new Error('La foto pesa demasiado (máx. 8 MB).');
  const carpeta = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOTOS_FOLDER_ID'));
  const archivo = carpeta.createFile(Utilities.newBlob(bytes, mimeType, texto_(nombre, 80) || 'foto.jpg'));
  archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return urlFoto_(archivo.getId());
}

/* =================================================================
   AUXILIARES
   ================================================================= */
function urlFoto_(fileId) {
  return 'https://lh3.googleusercontent.com/d/' + fileId + '=w1600';
}
function idDeUrl_(url) {
  const m = String(url).match(/\/d\/([\w-]{20,})/) || String(url).match(/[?&]id=([\w-]{20,})/);
  return m ? m[1] : null;
}
function papelera_(url) {
  const id = idDeUrl_(url);
  if (!id) return;
  try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* ya no existe */ }
}
function nuevoId_(ids) {
  const max = ids.reduce((m, id) => {
    const n = parseInt(String(id).replace(/\D/g, ''), 10);
    return isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return 'P-' + String(max + 1).padStart(4, '0');
}
function texto_(v, max) {
  return String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").trim().slice(0, max);
}
function numero_(v) {
  if (v === '' || v == null) return '';
  if (typeof v === 'number') return isFinite(v) && v >= 0 ? v : '';
  const n = Number(String(v).replace(/\./g, '').replace(',', '.'));
  return isFinite(n) && n >= 0 ? n : '';
}
