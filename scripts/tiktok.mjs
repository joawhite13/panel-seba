// Baja las métricas de TikTok y las agrega a data/tiktok.json.
import { readFile, writeFile, access } from 'node:fs/promises';
import { leer, pedirToken, KEY, SECRET } from './tiktok-token.mjs';

const ARCHIVO = new URL('../data/tiktok.json', import.meta.url);
if (!KEY || !SECRET) { console.log('Sin claves de TikTok: salteo.'); process.exit(0); }
try { await access(new URL('../data/tiktok-token.enc', import.meta.url)); } catch { console.log('TikTok todavía no está conectado: salteo.'); process.exit(0); }

const { refresh_token, vence } = await leer();
const dias = Math.round((vence - Date.now()) / 86400000);
if (dias < 30) console.log(`::warning::La conexión con TikTok vence en ${dias} días. Hay que reconectar.`);
const { access_token } = await pedirToken({ grant_type: 'refresh_token', refresh_token });

async function api(path, body) {
  const r = await fetch('https://open.tiktokapis.com/v2' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + access_token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json();
  if (j.error && j.error.code !== 'ok') throw new Error(`${path}: ${j.error.message || j.error.code}`);
  return j.data;
}

const hoy = new Date().toISOString().slice(0, 10);
let db = { cuenta: {}, historial: [], posts: {} };
try { db = JSON.parse(await readFile(ARCHIVO, 'utf8')); } catch {}

const { user: u } = await api('/user/info/?fields=open_id,username,display_name,avatar_url,follower_count,likes_count,video_count');
db.cuenta = { usuario: u.username || u.display_name, nombre: u.display_name, foto: u.avatar_url, actualizado: new Date().toISOString() };
db.historial = db.historial.filter(h => h.fecha !== hoy);
db.historial.push({ fecha: hoy, seguidores: u.follower_count, likesTotales: u.likes_count, publicaciones: u.video_count });

const campos = 'id,title,video_description,create_time,share_url,cover_image_url,view_count,like_count,comment_count,share_count';
let cursor, mas = true, n = 0;
while (mas && n < 300) {
  const d = await api(`/video/list/?fields=${campos}`, { max_count: 20, ...(cursor && { cursor }) });
  for (const v of d.videos || []) {
    n++;
    const p = db.posts[v.id] ??= { historial: [] };
    Object.assign(p, { texto: (v.title || v.video_description || '').split('\n')[0].slice(0, 120), tipo: 'Video', link: v.share_url, fecha: new Date(v.create_time * 1000).toISOString(), miniatura: v.cover_image_url });
    p.historial = p.historial.filter(h => h.fecha !== hoy);
    p.historial.push({ fecha: hoy, vistas: v.view_count ?? null, likes: v.like_count ?? null, comentarios: v.comment_count ?? null, compartidos: v.share_count ?? null });
  }
  mas = d.has_more; cursor = d.cursor;
}

await writeFile(ARCHIVO, JSON.stringify(db, null, 1));
console.log(`OK TikTok: ${db.cuenta.usuario}, ${u.follower_count} seguidores, ${n} videos.`);
