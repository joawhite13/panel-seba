// Cambia el texto de un video ya publicado en Facebook o YouTube. No borra ni resube.
import { readFile } from 'node:fs/promises';
import { createDecipheriv, createHash } from 'node:crypto';
const { RED, ID, TEXTO, TITULO } = process.env;
if (RED === 'facebook') {
  const { api, cuentas } = await import('./meta.mjs');
  const { tokenPagina } = await cuentas();
  const r = await api(`/${ID}`, { description: TEXTO }, 'POST', tokenPagina);
  console.log('OK Facebook editado:', JSON.stringify(r));
} else if (RED === 'youtube') {
  const ID_C = process.env.YT_CLIENT_ID.trim(), SEC = process.env.YT_CLIENT_SECRET.trim();
  const b = Buffer.from(await readFile(new URL('../data/youtube-token.enc', import.meta.url), 'utf8'), 'base64');
  const d = createDecipheriv('aes-256-gcm', createHash('sha256').update('panel-seba-yt:' + SEC).digest(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28));
  const { refresh_token } = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString());
  const t = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: ID_C, client_secret: SEC, refresh_token, grant_type: 'refresh_token' }) })).json();
  const r = await fetch('https://www.googleapis.com/youtube/v3/videos?part=snippet', {
    method: 'PUT', headers: { Authorization: 'Bearer ' + t.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: ID, snippet: { title: TITULO, description: TEXTO, categoryId: '27' } }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('YouTube: ' + (j.error?.message || JSON.stringify(j)));
  console.log('OK YouTube editado:', j.snippet.title);
} else throw new Error('Red no soportada: ' + RED);
