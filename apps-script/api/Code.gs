/**
 * FIDIAX PROPIEDADES — API PÚBLICA (solo lectura)
 * ------------------------------------------------------------------
 * Le entrega a la web (GitHub Pages) las propiedades publicadas desde el panel.
 *   GET ?api=propiedades → JSON con las propiedades publicadas
 *
 * Implementar como aplicación web:
 *   - Ejecutar como: Yo
 *   - Quién tiene acceso: Cualquier usuario   ← tiene que ser público, lo usa la web
 */

/* ======================= COMPLETAR ======================= */
const SHEET_ID = 'PEGAR_ACA_EL_SHEET_ID';   // lo muestra configurarTodo() del panel
/* ========================================================= */

const COLUMNAS = ['id', 'publicado', 'operacion', 'etiqueta', 'titulo', 'barrio', 'zona', 'moneda', 'precio',
  'expensas', 'ambientes', 'dormitorios', 'banos', 'm2_cubiertos', 'm2_totales', 'descripcion', 'fotos',
  'fecha', 'actualizado'];

function doGet(e) {
  if (e && e.parameter && e.parameter.api === 'propiedades') {
    return json_(propiedadesPublicadas_());
  }
  return json_({ ok: true, servicio: 'FIDIAX Propiedades API' });
}

function propiedadesPublicadas_() {
  const cache = CacheService.getScriptCache();
  const guardado = cache.get('propiedades');
  if (guardado) return JSON.parse(guardado);

  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Propiedades');
  const lista = sh.getDataRange().getValues().slice(1)
    .filter(f => f[0] !== '' && String(f[1]).toLowerCase() === 'si')
    .map(f => {
      const o = {};
      COLUMNAS.forEach((c, i) => {
        o[c] = f[i] instanceof Date ? Utilities.formatDate(f[i], 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd') : f[i];
      });
      o.publicado = true;
      o.fotos = String(o.fotos || '').split(',').map(s => s.trim()).filter(String);
      delete o.actualizado;
      return o;
    });
  // Cache corto: un cambio en el panel tarda hasta 1 minuto en verse en la web
  try { cache.put('propiedades', JSON.stringify(lista), 60); } catch (err) { /* lista muy grande para cache */ }
  return lista;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Prueba manual desde el editor: muestra en el registro cuántas propiedades publicadas hay */
function probar() {
  Logger.log(propiedadesPublicadas_().length + ' propiedades publicadas');
}
