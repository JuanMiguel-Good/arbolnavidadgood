// Entrega index.html con el nombre del árbol en la vista previa (título de WhatsApp, etc.).
// WhatsApp no ejecuta JavaScript, por eso el título se arma aquí, en el servidor.
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxr-UKRHSLbfPzIxFJbhnxCm4iYrQ-EisehiBLNl7gFV5Nast48FfuhMjkWQfkxDs91pw/exec';
const HOST = 'https://arbol-navidad.goodsolutions.app';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function nombreDe(slug) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 4000);
  try {
    const r = await fetch(SCRIPT_URL + '?e=' + encodeURIComponent(slug), { signal: c.signal, redirect: 'follow' });
    const d = await r.json();
    const n = d && d.team && d.team.nombre ? String(d.team.nombre).trim() : '';
    return n.slice(0, 60);
  } catch (e) { return ''; } finally { clearTimeout(t); }
}

module.exports = async (req, res) => {
  const q = req.query || {};
  const slug = String(q.e || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
  let html;
  try {
    const r = await fetch(HOST + '/index.html');
    html = await r.text();
  } catch (e) { res.statusCode = 502; res.end('No disponible'); return; }

  if (slug) {
    const nombre = await nombreDe(slug);
    if (nombre) {
      const titulo = esc('Árbol de Navidad de ' + nombre);
      const url = esc(HOST + '/?e=' + slug);
      html = html
        .replace(/(<meta property="og:title" content=")[^"]*"/, '$1' + titulo + '"')
        .replace(/(<meta name="twitter:title" content=")[^"]*"/, '$1' + titulo + '"')
        .replace(/(<meta property="og:url" content=")[^"]*"/, '$1' + url + '"')
        .replace(/<title>[^<]*<\/title>/, '<title>' + titulo + '</title>');
    }
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.statusCode = 200;
  res.end(html);
};
