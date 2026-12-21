// Baja las métricas de Instagram y las agrega a data/instagram.json (una foto por día).
// Necesita la variable de entorno IG_TOKEN (token de la API de Instagram con inicio de sesión de Instagram).
import { readFile, writeFile } from 'node:fs/promises';

const V = 'v23.0';
let API = `https://graph.instagram.com/${V}`;
const TOKEN = (process.env.IG_TOKEN || '').trim();
const ARCHIVO = new URL('../data/instagram.json', import.meta.url);
if (!TOKEN) { console.error('Falta IG_TOKEN'); process.exit(1); }

async function get(path, params = {}) {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries({ ...params, access_token: TOKEN })) url.searchParams.set(k, v);
  const r = await fetch(url);
  const j = await r.json();
  if (j.error) throw new Error(`${path}: ${j.error.message}`);
  return j;
}

// Métricas por publicación: probamos la lista completa y, si la API rechaza alguna, vamos con menos.
async function insights(id) {
  const intentos = ['views,reach,saved,shares,total_interactions', 'views,reach,saved', 'reach'];
  for (const metric of intentos) {
    try {
      const { data } = await get(`/${id}/insights`, { metric });
      return Object.fromEntries(data.map(m => [m.name, m.values?.[0]?.value ?? m.total_value?.value ?? null]));
    } catch (e) { /* probar el siguiente */ }
  }
  return {};
}

const hoy = new Date().toISOString().slice(0, 10);
let db = { cuenta: {}, historial: [], posts: {} };
try { db = JSON.parse(await readFile(ARCHIVO, 'utf8')); } catch {}

// Los tokens "IG…" van contra graph.instagram.com; los "EAA…" (inicio de sesión unificado / Facebook) contra graph.facebook.com.
const CAMPOS = 'username,name,followers_count,follows_count,media_count,profile_picture_url';
let IGID = 'me';
let usarFacebook = TOKEN.startsWith('EA');
console.log('Token empieza con', TOKEN.slice(0, 4), '| largo', TOKEN.length);
if (!usarFacebook) {
  try { await get('/me', { fields: 'username' }); }
  catch (e) { console.log('graph.instagram.com no lo acepta:', e.message, '→ pruebo graph.facebook.com'); usarFacebook = true; }
}
if (usarFacebook) {
  API = `https://graph.facebook.com/${V}`;
  try {
    const r = await get('/me', { fields: 'id,' + CAMPOS });
    if (r.username) IGID = r.id; else throw new Error('sin username');
  } catch (e) {
    console.log('Probando por páginas:', e.message);
    const probar = async (path, params) => { try { const r = await get(path, params); console.log('DIAG', path, JSON.stringify(r).slice(0, 400)); return r; } catch (e) { console.log('DIAG', path, 'ERROR', e.message); return null; } };
    await probar('/me', { fields: 'id,name' });
    await probar('/me/permissions', {});
    const pags = await probar('/me/accounts', { fields: 'instagram_business_account' });
    const negs = await probar('/me/businesses', { fields: 'id,name,owned_instagram_accounts{id,username},instagram_business_accounts{id,username}' });
    const p = (pags?.data || []).find(x => x.instagram_business_account);
    const n = (negs?.data || []).map(b => b.owned_instagram_accounts?.data?.[0] || b.instagram_business_accounts?.data?.[0]).find(Boolean);
    IGID = p?.instagram_business_account.id || n?.id;
    if (!IGID) throw new Error('El token no da acceso a ninguna cuenta de Instagram.');
  }
}
console.log('API:', API.includes('facebook') ? 'graph.facebook.com' : 'graph.instagram.com', '| largo del token:', TOKEN.length);
const yo = await get('/' + IGID, { fields: CAMPOS });
db.cuenta = { usuario: yo.username, nombre: yo.name, foto: yo.profile_picture_url, actualizado: new Date().toISOString() };
db.historial = db.historial.filter(h => h.fecha !== hoy);
db.historial.push({ fecha: hoy, seguidores: yo.followers_count, siguiendo: yo.follows_count, publicaciones: yo.media_count });

let pagina = await get(`/${IGID}/media`, { fields: 'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count,thumbnail_url,media_url', limit: 50 });
const medias = [...pagina.data];
while (pagina.paging?.next && medias.length < 300) {
  pagina = await (await fetch(pagina.paging.next)).json();
  medias.push(...(pagina.data || []));
}

for (const m of medias) {
  const i = await insights(m.id);
  const p = db.posts[m.id] ??= { historial: [] };
  Object.assign(p, {
    texto: (m.caption || '').split('\n')[0].slice(0, 120),
    tipo: m.media_product_type === 'REELS' ? 'Reel' : m.media_type,
    link: m.permalink, fecha: m.timestamp,
    miniatura: m.thumbnail_url || (m.media_type === 'IMAGE' ? m.media_url : null),
  });
  p.historial = p.historial.filter(h => h.fecha !== hoy);
  p.historial.push({
    fecha: hoy, vistas: i.views ?? null, alcance: i.reach ?? null, likes: m.like_count ?? null,
    comentarios: m.comments_count ?? null, guardados: i.saved ?? null, compartidos: i.shares ?? null,
  });
}

// Renovar el token (dura 60 días; renovarlo lo extiende). Si cambia, hay que actualizar el secreto a mano.
try {
  const r = API.includes('facebook') ? null : await get('/refresh_access_token', { grant_type: 'ig_refresh_token' }).catch(() => null);
  if (r) {
    const dias = Math.round(r.expires_in / 86400);
    db.cuenta.tokenVence = new Date(Date.now() + r.expires_in * 1000).toISOString().slice(0, 10);
    if (r.access_token !== TOKEN) console.log(`::warning::El token de Instagram cambió al renovarse (vence en ${dias} días). Actualizá el secreto IG_TOKEN.`);
  }
} catch {}

await writeFile(ARCHIVO, JSON.stringify(db, null, 1));
console.log(`OK: @${yo.username}, ${yo.followers_count} seguidores, ${medias.length} publicaciones.`);
