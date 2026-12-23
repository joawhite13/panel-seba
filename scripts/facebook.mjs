// Métricas de la página de Facebook y sus Reels/videos -> data/facebook.json. Usa IG_TOKEN (mismo token de Meta).
import { readFile, writeFile } from 'node:fs/promises';
import { api, cuentas } from './meta.mjs';
const ARCHIVO = new URL('../data/facebook.json', import.meta.url);
const { pagina, tokenPagina, tipo } = await cuentas();
try {
  const { data: d } = await api('/debug_token', { input_token: (await import('./meta.mjs')).TOKEN });
  console.log(`Token de ${tipo}; vence: ${d.expires_at ? new Date(d.expires_at * 1000).toISOString().slice(0, 10) : 'nunca'}; permisos: ${(d.scopes || []).join(',')}`);
} catch (e) { console.log('No pude revisar el token:', e.message); }
const pg = (path, params, method) => api(path, params, method, tokenPagina);

const hoy = new Date().toISOString().slice(0, 10);
let db = { cuenta: {}, historial: [], posts: {} };
try { db = JSON.parse(await readFile(ARCHIVO, 'utf8')); } catch {}

const p = await pg(`/${pagina}`, { fields: 'name,username,followers_count,fan_count,picture{url}' });
db.cuenta = { usuario: p.username || p.name, nombre: p.name, foto: p.picture?.data?.url, actualizado: new Date().toISOString() };
db.historial = db.historial.filter(h => h.fecha !== hoy);
db.historial.push({ fecha: hoy, seguidores: p.followers_count ?? p.fan_count ?? 0 });

const { data: videos = [] } = await pg(`/${pagina}/videos`, { fields: 'id,title,description,created_time,permalink_url,likes.summary(true).limit(0),comments.summary(true).limit(0)', limit: 50 }).catch(e => { console.log('Videos:', e.message); return {}; });
for (const v of videos) {
  const m = {};
  try {
    const { data } = await pg(`/${v.id}/video_insights`, {});
    for (const x of data) m[x.name] = x.values?.[0]?.value;
  } catch {}
  const r = db.posts[v.id] ??= { historial: [] };
  Object.assign(r, { texto: (v.title || v.description || '').split('\n')[0].slice(0, 120), tipo: 'Video', link: 'https://www.facebook.com' + (v.permalink_url || ''), fecha: v.created_time });
  r.historial = r.historial.filter(h => h.fecha !== hoy);
  r.historial.push({
    fecha: hoy,
    vistas: m.blue_reels_play_count ?? m.fb_reels_total_plays ?? m.total_video_views ?? null,
    alcance: m.post_impressions_unique ?? m.total_video_impressions_unique ?? null,
    likes: v.likes?.summary?.total_count ?? null, comentarios: v.comments?.summary?.total_count ?? null,
  });
}
await writeFile(ARCHIVO, JSON.stringify(db, null, 1));
console.log(`OK Facebook: ${p.name}, ${p.followers_count ?? p.fan_count} seguidores, ${videos.length} videos.`);
