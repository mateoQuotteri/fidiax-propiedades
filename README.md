# FIDIAX Propiedades — sitio web

La web es estática y vive en **GitHub Pages**. Lo que una página estática no puede hacer (guardar y editar propiedades) lo hacen dos proyectos de **Google Apps Script** que corren en la cuenta de Google Workspace `info@fidiaxpropiedades.com.ar`.

```
GitHub Pages (la web)                    Google Workspace (info@)
─────────────────────                    ───────────────────────────────────────────
index.html  ── pide propiedades ──────▶  Apps Script "API"  ──▶  Planilla "Propiedades"

El equipo  ── entra con su cuenta ────▶  Apps Script "Panel" ──▶  misma planilla
             @fidiaxpropiedades.com.ar         alta/baja/modificación + fotos en Drive
```

```
index.html, css/, js/, img/   ← la web
js/config.js                  ← WhatsApp y URL de la API (lo único a configurar)
data/propiedades.json         ← propiedades de ejemplo (se usan solo si no hay API)
apps-script/panel/            ← código del Panel (Code.gs + Panel.html)
apps-script/api/              ← código de la API (Code.gs)
CNAME                         ← dominio propio para GitHub Pages
```

---

## Instalación (una sola vez, ~10 minutos)

Todo se hace logueado con **info@fidiaxpropiedades.com.ar**.

### 1. Panel de propiedades
1. Entrá a **script.google.com** → **Nuevo proyecto**. Renombralo a `FIDIAX Panel`.
2. Borrá lo que trae `Código.gs` y pegá el contenido de `apps-script/panel/Code.gs`.
3. Botón **+** junto a "Archivos" → **HTML** → nombre `Panel` (sin .html) → pegá `apps-script/panel/Panel.html`.
4. Guardá (Ctrl+S). En la barra de arriba elegí la función **configurarTodo** → **Ejecutar**.
   Google pide permisos: **Revisar permisos** → elegí info@ → **Permitir**.
5. Abajo, en el **Registro de ejecución**, aparecen el `SHEET_ID` y los links de la planilla y de la carpeta de fotos. Copiá el `SHEET_ID`.
6. **Implementar** → **Nueva implementación** → engranaje → **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario de fidiaxpropiedades.com.ar**
   → **Implementar**. Copiá la URL: **ese es el panel**. Guardala en favoritos y pasásela al equipo.

### 2. API (la que usa la web)
1. **script.google.com** → **Nuevo proyecto** → renombralo `FIDIAX API`.
2. Pegá `apps-script/api/Code.gs` y completá `SHEET_ID` arriba de todo.
3. Elegí la función **probar** → **Ejecutar** → aceptá permisos. En el registro tiene que decir cuántas propiedades publicadas hay (al principio, 0).
4. **Implementar** → **Nueva implementación** → **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario** (tiene que ser público: lo usa la web)
   → **Implementar** → copiá la URL que termina en `/exec`.

### 3. Conectar la web
1. Pegá la URL `/exec` en `js/config.js` → `apiUrl`.
2. Subí los cambios a GitHub. Listo: la web muestra lo que se carga en el panel.

> Con `apiUrl` configurado, `data/propiedades.json` (los ejemplos) deja de usarse.

---

## Uso diario (equipo)
- **Alta:** Panel → **+ Nueva propiedad** → completar → arrastrar fotos → **Guardar**.
- **Modificación:** **Editar** en la propiedad.
- **Pausar sin borrar** (reservada, alquilada temporalmente): interruptor **Web**.
- **Baja:** **Eliminar**. Las fotos van a la papelera de Drive (se recuperan durante 30 días).
- Los cambios tardan **hasta 1 minuto** en verse en la web.

## Cosas a tener en cuenta
- **Si se cambia el código de un script**, no crear una implementación nueva (cambia la URL). Ir a **Implementar → Gestionar implementaciones → ✏️ → Versión: Nueva versión → Implementar**.
- **Fotos que no se ven en la web:** la carpeta de fotos se comparte como "cualquier persona con el vínculo". Si el administrador de Workspace bloqueó compartir fuera de la organización, habilitarlo en admin.google.com → Apps → Google Workspace → Drive y Documentos → Compartir fuera de la organización.
- **Quién entra al panel:** solo cuentas del dominio que figura en `DOMINIO` (arriba de `apps-script/panel/Code.gs`, por defecto `fidiaxpropiedades.com.ar`). Para sumar a alguien del equipo, crearle un usuario en ese Workspace.

---

## Publicar en GitHub Pages
1. Subir el contenido de esta carpeta a la raíz del repo (la carpeta `apps-script/` puede quedar: es solo referencia, no se ejecuta en la web).
2. Settings → Pages → Source: `Deploy from a branch` → `main` / `(root)`.
3. En **Cloudflare → DNS** de fidiaxpropiedades.com.ar (todos en **DNS only**, nube gris):
   - `CNAME` `www` → `<tu-usuario>.github.io`
   - `A` `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   ⚠️ No tocar los registros MX/TXT de Google Workspace.
4. Settings → Pages → Custom domain: `www.fidiaxpropiedades.com.ar` → tildar **Enforce HTTPS**.

> Para ver el sitio en `usuario.github.io/repo` antes de configurar el DNS, borrar temporalmente el archivo `CNAME`.

## Foto de portada
Subir `img/hero.jpg` (apaisada, ~1920px). Si no existe, el hero se ve en carbón con el isotipo.
# fidiax-propiedades
