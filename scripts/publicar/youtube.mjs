// Sube el video a YouTube. Necesita YT_CLIENT_ID / YT_CLIENT_SECRET y la conexión guardada (data/youtube-token.enc).
// Mientras Google no audite la app, YouTube lo deja en privado: se pasa a público desde YouTube Studio.
import { readFile, stat, access } from 'node:fs/promises';
import { createDecipheriv, createHash } from 'node:crypto';
const [, , VIDEO, MODO] = process.argv;
const ID = (process.env.YT_CLIENT_ID || '').trim(), SEC = (process.env.YT_CLIENT_SECRET || '').trim();
const ENC = new URL('../../data/youtube-token.enc', import.meta.url);
try { await access(ENC); } catch { throw new Error('YouTube todavía no está conectado para subir videos.'); }
const b = Buffer.from(await readFile(ENC, 'utf8'), 'base64');
const d = createDecipheriv('aes-256-gcm', createHash('sha256').update('panel-seba-yt:' + SEC).digest(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28));
const { refresh_token } = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString());
const t = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: ID, client_secret: SEC, refresh_token, grant_type: 'refresh_token' }) })).json();
if (!t.access_token) throw new Error('YouTube token: ' + JSON.stringify(t));
const { size } = await stat(VIDEO);
console.log(`YouTube listo: conexión OK, video ${(size / 1e6).toFixed(1)} MB.`);
if (MODO !== 'publicar') process.exit(0);

const meta = { snippet: { title: process.env.TITULO.slice(0, 100), description: process.env.TEXTO || '', categoryId: '27' }, status: { privacyStatus: 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: true } };
const ini = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
  method: 'POST', headers: { Authorization: 'Bearer ' + t.access_token, 'Content-Type': 'application/json', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(size) }, body: JSON.stringify(meta),
});
if (!ini.ok) throw new Error('YouTube init: ' + await ini.text());
const up = await fetch(ini.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: await readFile(VIDEO) });
const v = await up.json();
if (!v.id) throw new Error('YouTube subida: ' + JSON.stringify(v));
console.log(`OK YouTube subido: https://youtube.com/shorts/${v.id} (estado: ${v.status.privacyStatus})`);
