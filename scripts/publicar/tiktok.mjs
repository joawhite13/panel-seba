// Manda el video a los borradores (bandeja) de TikTok. El texto se agrega desde la app al publicar.
import { readFile, stat } from 'node:fs/promises';
import { leer, pedirToken, KEY, SECRET } from '../tiktok-token.mjs';
const [, , VIDEO, MODO] = process.argv;
if (!KEY || !SECRET) throw new Error('Faltan TT_CLIENT_KEY / TT_CLIENT_SECRET.');
const { refresh_token } = await leer();
const t = await pedirToken({ grant_type: 'refresh_token', refresh_token });
if (!t.scope.includes('video.upload')) throw new Error('La conexión de TikTok no tiene video.upload.');
const { size } = await stat(VIDEO);
console.log(`TikTok listo: permiso video.upload OK, video ${(size / 1e6).toFixed(1)} MB.`);
if (MODO !== 'publicar') process.exit(0);

const yo = await (await fetch('https://open.tiktokapis.com/v2/user/info/?fields=display_name,open_id', { headers: { Authorization: 'Bearer ' + t.access_token } })).json();
console.log('Cuenta de TikTok:', yo.data?.user?.display_name);
const h = { Authorization: 'Bearer ' + t.access_token, 'Content-Type': 'application/json; charset=UTF-8' };
const init = await (await fetch('https://open.tiktokapis.com/v2/post/publish/inbox/video/init/', {
  method: 'POST', headers: h, body: JSON.stringify({ source_info: { source: 'FILE_UPLOAD', video_size: size, chunk_size: size, total_chunk_count: 1 } }),
})).json();
if (init.error?.code !== 'ok') throw new Error('TikTok init: ' + (init.error?.message || JSON.stringify(init)));
const put = await fetch(init.data.upload_url, { method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Content-Range': `bytes 0-${size - 1}/${size}` }, body: await readFile(VIDEO) });
if (!put.ok) throw new Error('Subida a TikTok falló: ' + put.status + ' ' + await put.text());
for (let i = 0; i < 30; i++) {
  const s = await (await fetch('https://open.tiktokapis.com/v2/post/publish/status/fetch/', { method: 'POST', headers: h, body: JSON.stringify({ publish_id: init.data.publish_id }) })).json();
  const st = s.data?.status;
  console.log('publish_id', init.data.publish_id, 'estado', st, s.error?.code !== 'ok' ? JSON.stringify(s.error) : '');
  if (st === 'SEND_TO_USER_INBOX' || st === 'PUBLISH_COMPLETE') { console.log('OK TikTok: el video está en tus borradores/notificaciones de TikTok.'); process.exit(0); }
  if (st === 'FAILED') throw new Error('TikTok: ' + s.data.fail_reason);
  await new Promise(r => setTimeout(r, 5000));
}
console.log('TikTok sigue procesando; revisá la app en unos minutos.');
