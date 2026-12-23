// Publica un Reel en Instagram (subida directa del archivo, sin hostearlo). Usa IG_TOKEN (token EA… de Facebook).
import { readFile, stat } from 'node:fs/promises';
const V = 'v23.0', G = `https://graph.facebook.com/${V}`;
const TOKEN = (process.env.IG_TOKEN || '').trim();
const [, , VIDEO, MODO] = process.argv;
const TEXTO = process.env.TEXTO || '';

async function api(path, params = {}, method = 'GET') {
  const url = new URL(G + path);
  for (const [k, v] of Object.entries({ ...params, access_token: TOKEN })) url.searchParams.set(k, v);
  const j = await (await fetch(url, { method })).json();
  if (j.error) throw new Error(`${path}: ${j.error.message}`);
  return j;
}

const perms = (await api('/me/permissions')).data.filter(p => p.status === 'granted').map(p => p.permission);
const { data } = await api('/me/accounts', { fields: 'instagram_business_account' });
const IG = data.find(x => x.instagram_business_account)?.instagram_business_account.id;
if (!IG) throw new Error('No encontré la cuenta de Instagram.');
if (!perms.includes('instagram_content_publish')) throw new Error('Falta el permiso instagram_content_publish en IG_TOKEN.');
const { size } = await stat(VIDEO);
console.log(`Instagram listo: cuenta ${IG}, permiso de publicar OK, video ${(size / 1e6).toFixed(1)} MB.`);
if (MODO !== 'publicar') process.exit(0);

// Si hay una URL pública del video, Instagram lo baja de ahí (más confiable); si no, se sube el archivo.
let c;
if (process.env.VIDEO_URL) {
  c = await api(`/${IG}/media`, { media_type: 'REELS', video_url: process.env.VIDEO_URL, caption: TEXTO, share_to_feed: 'true' }, 'POST');
} else {
  c = await api(`/${IG}/media`, { media_type: 'REELS', upload_type: 'resumable', caption: TEXTO, share_to_feed: 'true' }, 'POST');
  const up = await fetch(c.uri || `https://rupload.facebook.com/ig-api-upload/${V}/${c.id}`, {
    method: 'POST', headers: { Authorization: 'OAuth ' + TOKEN, offset: '0', file_size: String(size), 'Content-Type': 'application/octet-stream' }, body: await readFile(VIDEO),
  });
  if (!up.ok) throw new Error('Subida a Instagram falló: ' + await up.text());
}
for (let i = 0; i < 60; i++) {
  const s = await api(`/${c.id}`, { fields: 'status_code,status' });
  if (s.status_code === 'FINISHED') break;
  if (s.status_code === 'ERROR') throw new Error('Instagram no pudo procesar el video: ' + s.status);
  await new Promise(r => setTimeout(r, 10000));
}
const p = await api(`/${IG}/media_publish`, { creation_id: c.id }, 'POST');
const { permalink } = await api(`/${p.id}`, { fields: 'permalink' });
console.log('OK Instagram publicado:', permalink);
