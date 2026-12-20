/**
 * Árbol de Navidad para equipos y empresas (Good Solutions)
 * Guarda y entrega los mensajes de VARIOS equipos desde una sola hoja de Google.
 * Se pega en Extensiones > Apps Script de la hoja y se publica como aplicación web.
 *
 * Hojas que se crean solas:
 *  - Equipos:  una fila por árbol (nombre, clave, fecha, marca, colores, logo)
 *  - Mensajes: una fila por regalo, con la columna "equipo" para saber de qué árbol es
 */
const CONFIG = {
  HOJA_MSG: 'Mensajes',
  HOJA_EQ: 'Equipos',
  ZONA: '-05:00',          // los regalos se abren a las 00:00 de la fecha del equipo, hora de Lima
  MAX_MENSAJE: 400,
  MAX_NOMBRE: 40,
  MAX_EQUIPO: 50,
  MAX_TITULO: 60,
  MAX_TEXTO: 200,
  MAX_LOGO: 46000,         // caracteres del logo guardado en la celda (el límite de Google es 50.000)
  HORAS_PARA_BORRAR: 24,
  MAX_FILAS: 8000,
  MAX_EQUIPOS: 300,
  MAX_CREAR_DIA: 40,       // tope de árboles nuevos por día, para frenar abusos
  // El árbol de Good Solutions. Se crea solo la primera vez. Su clave y su fecha se cambian en la hoja Equipos.
  EQUIPO_BASE: { slug: 'good', nombre: 'Good Solutions', clave: '', abre: '2026-12-25', tamano: 20 }
};
const ENC_MSG = ['id', 'fecha', 'de', 'para', 'mensaje', 'token', 'caja', 'equipo'];
// sinmarca: poner "si" en la hoja oculta el "Hecho por Good Solutions" de ese árbol
const ENC_EQ = ['slug', 'nombre', 'clave', 'abre', 'tamano', 'creado', 'admin', 'color', 'fondo', 'nieve', 'titulo', 'mensaje', 'sinmarca', 'logo'];
const FONDOS = ['blanco', 'crema', 'noche'];

function hojaMsg_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.HOJA_MSG);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.HOJA_MSG);
    sh.appendRow(ENC_MSG);
    sh.getRange('A:A').setNumberFormat('@');
    sh.getRange('C:H').setNumberFormat('@'); // todo como texto, así nadie puede meter fórmulas
    sh.setFrozenRows(1);
  }
  return sh;
}

function hojaEq_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.HOJA_EQ);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.HOJA_EQ);
    sh.appendRow(ENC_EQ);
    sh.getRange(1, 1, sh.getMaxRows(), ENC_EQ.length).setNumberFormat('@');
    sh.setFrozenRows(1);
    const b = CONFIG.EQUIPO_BASE;
    sh.appendRow([b.slug, b.nombre, b.clave, b.abre, b.tamano, Date.now(), Utilities.getUuid().replace(/-/g, '').slice(0, 16), '', 'blanco', 'si', '', '', '', '']);
  } else {
    // Si la hoja viene de una versión anterior, agrega las columnas que falten
    const enc = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
    ENC_EQ.forEach(n => {
      if (enc.indexOf(n) < 0) {
        enc.push(n);
        sh.getRange(1, enc.length).setValue(n);
        sh.getRange(1, enc.length, sh.getMaxRows(), 1).setNumberFormat('@');
      }
    });
  }
  return sh;
}

// Se puede ejecutar una vez a mano para crear las hojas antes de publicar
function prepararHojas() { hojaMsg_(); hojaEq_(); }

function fechaTxt_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'America/Lima', 'yyyy-MM-dd');
  return String(v || '').trim();
}

function equipos_() {
  const vals = hojaEq_().getDataRange().getValues();
  const enc = vals[0].map(String);
  const col = n => enc.indexOf(n);
  const out = [];
  for (let i = 1; i < vals.length; i++) {
    const r = vals[i];
    if (!r[col('slug')]) continue;
    out.push({
      slug: String(r[col('slug')]).toLowerCase(), nombre: String(r[col('nombre')]), clave: String(r[col('clave')] || ''),
      abre: fechaTxt_(r[col('abre')]), tamano: Number(r[col('tamano')]) || 0, admin: String(r[col('admin')] || ''),
      color: String(r[col('color')] || ''), fondo: String(r[col('fondo')] || 'blanco'), nieve: String(r[col('nieve')] || 'si'),
      titulo: String(r[col('titulo')] || ''), mensaje: String(r[col('mensaje')] || ''),
      sinmarca: String(r[col('sinmarca')] || '').toLowerCase(), logo: String(r[col('logo')] || ''),
      _fila: i + 1
    });
  }
  return out;
}

function equipo_(slug) {
  slug = String(slug || '').toLowerCase();
  const l = equipos_();
  for (let i = 0; i < l.length; i++) if (l[i].slug === slug) return l[i];
  return null;
}

// Cambia solo las celdas indicadas de la fila de un equipo
function guardarEq_(eq, cambios) {
  const sh = hojaEq_();
  const enc = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  Object.keys(cambios).forEach(k => {
    const c = enc.indexOf(k);
    if (c >= 0) sh.getRange(eq._fila, c + 1).setValue(cambios[k]);
  });
}

function publico_(eq, esAdmin) {
  const p = {
    slug: eq.slug, nombre: eq.nombre, abre: eq.abre, tamano: eq.tamano, conClave: !!eq.clave,
    color: eq.color, fondo: FONDOS.indexOf(eq.fondo) >= 0 ? eq.fondo : 'blanco', nieve: eq.nieve !== 'no',
    titulo: eq.titulo, mensaje: eq.mensaje, logo: eq.logo, sinMarca: eq.sinmarca === 'si'
  };
  if (esAdmin) p.clave = eq.clave;
  return p;
}

function abierto_(eq) {
  return new Date() >= new Date(eq.abre + 'T00:00:00' + CONFIG.ZONA);
}

function leer_() {
  const valores = hojaMsg_().getDataRange().getValues().slice(1);
  return valores.filter(r => r[0]).map(r => ({
    id: String(r[0]), t: Number(r[1]), de: String(r[2]), para: String(r[3]), mensaje: String(r[4]),
    token: String(r[5]), caja: String(r[6] || ''), equipo: String(r[7] || 'good').toLowerCase()
  }));
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function limpiar_(texto, max) {
  return String(texto || '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, max);
}

function slugify_(s) {
  const t = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24).replace(/-+$/g, '');
  return t || 'equipo';
}

// Revisa y limpia lo que viene de la marca del equipo. Devuelve solo los campos que llegaron.
function marca_(d) {
  const m = {};
  if ('color' in d) {
    const c = String(d.color || '').trim();
    if (c && !/^#[0-9a-fA-F]{6}$/.test(c)) return { error: 'color' };
    m.color = c.toLowerCase();
  }
  if ('fondo' in d) m.fondo = FONDOS.indexOf(d.fondo) >= 0 ? d.fondo : 'blanco';
  if ('nieve' in d) m.nieve = (d.nieve === 'no' || d.nieve === false) ? 'no' : 'si';
  if ('titulo' in d) m.titulo = limpiar_(d.titulo, CONFIG.MAX_TITULO);
  if ('mensaje' in d) m.mensaje = limpiar_(d.mensaje, CONFIG.MAX_TEXTO);
  if ('logo' in d) {
    const l = String(d.logo || '');
    if (l && (l.length > CONFIG.MAX_LOGO || !/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(l))) return { error: 'logo' };
    m.logo = l;
  }
  return m;
}

// Lee. Antes de la fecha de apertura solo devuelve cuántos regalos hay y quién dejó uno. Después devuelve todo.
function doGet(e) {
  const p = (e && e.parameter) || {};
  const eq = equipo_(p.e);
  if (!eq) return json_({ error: 'noteam' });
  const admin = !!(eq.admin && String(p.a || '') === eq.admin);
  if (eq.clave && String(p.k || '') !== eq.clave && !admin) return json_({ locked: true, team: publico_(eq, false) });

  const filas = leer_().filter(f => f.equipo === eq.slug);
  const quienes = [];
  filas.forEach(f => { if (quienes.map(x => x.toLowerCase()).indexOf(f.de.toLowerCase()) < 0) quienes.push(f.de); });
  const base = { team: publico_(eq, admin), personas: quienes.length, admin: admin };

  if (!abierto_(eq)) {
    base.open = false;
    base.gifts = filas.map(f => ({ id: f.id, caja: f.caja }));
    base.from = quienes;
    return json_(base);
  }
  base.open = true;
  base.messages = filas.map(f => ({ id: f.id, t: f.t, de: f.de, para: f.para, mensaje: f.mensaje, caja: f.caja }));
  return json_(base);
}

// Escribe: crea o edita un árbol, agrega un regalo o borra uno
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);

    if (d.action === 'crear') return crear_(d);

    const eq = equipo_(d.e);
    if (!eq) return json_({ ok: false, error: 'noteam' });
    const esAdmin = !!(eq.admin && String(d.a || '') === eq.admin);

    if (d.action === 'editar') return editar_(eq, d, esAdmin);

    if (eq.clave && String(d.k || '') !== eq.clave && !esAdmin) return json_({ ok: false, error: 'clave' });
    const sh = hojaMsg_();

    if (d.action === 'add') {
      const de = limpiar_(d.de, CONFIG.MAX_NOMBRE);
      const para = limpiar_(d.para, CONFIG.MAX_NOMBRE) || 'Todo el equipo';
      const mensaje = limpiar_(d.mensaje, CONFIG.MAX_MENSAJE);
      const token = limpiar_(d.token, 64);
      const caja = String(d.caja || '').replace(/[^a-z|]/g, '').slice(0, 60); // solo letras minúsculas y barras
      if (!de || !mensaje || !token) return json_({ ok: false, error: 'datos' });
      if (sh.getLastRow() > CONFIG.MAX_FILAS) return json_({ ok: false, error: 'lleno' });
      const id = Utilities.getUuid().slice(0, 8);
      sh.appendRow([id, Date.now(), de, para, mensaje, token, caja, eq.slug]);
      return json_({ ok: true, id: id });
    }

    if (d.action === 'delete') {
      const filas = sh.getDataRange().getValues();
      for (let i = 1; i < filas.length; i++) {
        if (String(filas[i][0]) === String(d.id) && String(filas[i][7] || 'good').toLowerCase() === eq.slug) {
          const mismoToken = String(filas[i][5]) === String(d.token);
          const reciente = Date.now() - Number(filas[i][1]) < CONFIG.HORAS_PARA_BORRAR * 3600 * 1000;
          if (!esAdmin && (!mismoToken || !reciente)) return json_({ ok: false, error: 'no permitido' });
          sh.deleteRow(i + 1);
          return json_({ ok: true });
        }
      }
      return json_({ ok: false, error: 'no existe' });
    }

    return json_({ ok: false, error: 'accion' });
  } catch (err) {
    return json_({ ok: false, error: 'error' });
  } finally {
    lock.releaseLock();
  }
}

function crear_(d) {
  const nombre = limpiar_(d.nombre, CONFIG.MAX_EQUIPO);
  if (!nombre) return json_({ ok: false, error: 'datos' });
  const clave = limpiar_(d.clave, 30);
  const abre = /^\d{4}-\d{2}-\d{2}$/.test(String(d.abre || '')) ? String(d.abre) : CONFIG.EQUIPO_BASE.abre;
  const tamano = Math.max(0, Math.min(500, parseInt(d.tamano, 10) || 0));
  const m = marca_(d);
  if (m.error) return json_({ ok: false, error: m.error });

  const props = PropertiesService.getScriptProperties();
  const clavePropiedad = 'crear_' + Utilities.formatDate(new Date(), 'America/Lima', 'yyyyMMdd');
  const hoy = Number(props.getProperty(clavePropiedad) || 0);
  const lista = equipos_();
  if (hoy >= CONFIG.MAX_CREAR_DIA || lista.length >= CONFIG.MAX_EQUIPOS) return json_({ ok: false, error: 'limite' });

  let slug = slugify_(nombre);
  const existe = s => lista.some(x => x.slug === s);
  while (slug === 'good' || existe(slug)) {
    slug = (slugify_(nombre).slice(0, 20) + '-' + Utilities.getUuid().slice(0, 3)).replace(/^-/, '');
  }
  const admin = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  const fila = {
    slug: slug, nombre: nombre, clave: clave, abre: abre, tamano: tamano, creado: Date.now(), admin: admin,
    color: m.color || '', fondo: m.fondo || 'blanco', nieve: m.nieve || 'si', titulo: m.titulo || '', mensaje: m.mensaje || '',
    sinmarca: '', logo: m.logo || ''
  };
  hojaEq_().appendRow(ENC_EQ.map(k => fila[k]));
  props.setProperty(clavePropiedad, String(hoy + 1));

  // Primer regalo de quien crea el árbol (opcional)
  const bien = limpiar_(d.bienvenida, CONFIG.MAX_MENSAJE);
  const bienDe = limpiar_(d.bienvenidaDe, CONFIG.MAX_NOMBRE);
  if (bien && bienDe) {
    hojaMsg_().appendRow([Utilities.getUuid().slice(0, 8), Date.now(), bienDe, 'Todo el equipo', bien,
      Utilities.getUuid(), 'alta|metalizado|mostaza|marfil', slug]);
  }
  return json_({ ok: true, slug: slug, admin: admin });
}

// Cambia los ajustes de un árbol. Solo con el código de administrador.
function editar_(eq, d, esAdmin) {
  if (!esAdmin) return json_({ ok: false, error: 'no permitido' });
  const m = marca_(d);
  if (m.error) return json_({ ok: false, error: m.error });
  const c = m;
  if ('nombre' in d) { const n = limpiar_(d.nombre, CONFIG.MAX_EQUIPO); if (n) c.nombre = n; }
  if ('clave' in d) c.clave = limpiar_(d.clave, 30);
  if ('abre' in d && /^\d{4}-\d{2}-\d{2}$/.test(String(d.abre))) c.abre = String(d.abre);
  if ('tamano' in d) c.tamano = Math.max(0, Math.min(500, parseInt(d.tamano, 10) || 0));
  guardarEq_(eq, c);
  return json_({ ok: true });
}
