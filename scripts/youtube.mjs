// Baja las métricas públicas del canal de YouTube y las agrega a data/youtube.json.
// Necesita YT_KEY (clave de API de YouTube Data API v3). Gratis: 10.000 unidades/día; esto usa ~5.
import { readFile, writeFile } from 'node:fs/promises';

const KEY = (process.env.YT_KEY || '').trim();
const HANDLE = '@CuriosidadesconSeba-k1c';
const ARCHIVO = new URL('../data/youtube.json', import.meta.url);
if (!KEY) { console.log('Sin YT_KEY: salteo YouTube.'); process.exit(0); }

async function get(path, params) {
  const url = new URL('https://www.googleapis.com/youtube/v3/' + path);
  for (const [k, v] of Object.entries({ ...params, key: KEY })) url.searchParams.set(k, v);
  const j = await (await fetch(url)).json();
  if (j.error) throw new Error(`${path}: ${j.error.message}`);
  return j;
}

const hoy = new Date().toISOString().slice(0, 10);
let db = { cuenta: {}, historial: [], posts: {} };
try { db = JSON.parse(await readFile(ARCHIVO, 'utf8')); } catch {}

const canal = (await get('channels', { part: 'snippet,statistics,contentDetails', forHandle: HANDLE })).items?.[0];
if (!canal) throw new Error('No encontré el canal ' + HANDLE);
db.cuenta = { usuario: canal.snippet.customUrl?.replace(/^@/, '') || HANDLE.slice(1), nombre: canal.snippet.title, foto: canal.snippet.thumbnails?.default?.url, actualizado: new Date().toISOString() };
db.historial = db.historial.filter(h => h.fecha !== hoy);
db.historial.push({ fecha: hoy, seguidores: Number(canal.statistics.subscriberCount ?? 0), vistasCanal: Number(canal.statistics.viewCount ?? 0), publicaciones: Number(canal.statistics.videoCount ?? 0) });

// Videos del canal (lista de "subidas"), de a 50.
const ids = [];
let token = '';
do {
  // Un canal sin videos todavía no tiene lista de subidas: lo tomamos como 0 videos.
  const r = await get('playlistItems', { part: 'contentDetails', playlistId: canal.contentDetails.relatedPlaylists.uploads, maxResults: 50, ...(token && { pageToken: token }) })
    .catch(e => { if (/cannot be found/.test(e.message)) return { items: [] }; throw e; });
  ids.push(...r.items.map(i => i.contentDetails.videoId));
  token = r.nextPageToken || '';
} while (token && ids.length < 500);

for (let i = 0; i < ids.length; i += 50) {
  const { items } = await get('videos', { part: 'snippet,statistics,contentDetails', id: ids.slice(i, i + 50).join(',') });
  for (const v of items) {
    const p = db.posts[v.id] ??= { historial: [] };
    const seg = (v.contentDetails.duration.match(/(\d+)M/)?.[1] || 0) * 60 + Number(v.contentDetails.duration.match(/(\d+)S/)?.[1] || 0);
    Object.assign(p, { texto: v.snippet.title, tipo: seg && seg <= 180 && !/H/.test(v.contentDetails.duration) ? 'Short' : 'Video', link: `https://www.youtube.com/watch?v=${v.id}`, fecha: v.snippet.publishedAt, miniatura: v.snippet.thumbnails?.medium?.url });
    p.historial = p.historial.filter(h => h.fecha !== hoy);
    p.historial.push({ fecha: hoy, vistas: Number(v.statistics.viewCount ?? 0), likes: v.statistics.likeCount != null ? Number(v.statistics.likeCount) : null, comentarios: v.statistics.commentCount != null ? Number(v.statistics.commentCount) : null });
  }
}

await writeFile(ARCHIVO, JSON.stringify(db, null, 1));
console.log(`OK YouTube: ${canal.snippet.title}, ${canal.statistics.subscriberCount} suscriptores, ${ids.length} videos.`);
