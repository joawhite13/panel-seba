// Canjea el código de Google por un refresh token con permiso de subida y lo guarda cifrado.
import { writeFile } from 'node:fs/promises';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
const ID = (process.env.YT_CLIENT_ID || '').trim(), SEC = (process.env.YT_CLIENT_SECRET || '').trim(), CODE = (process.env.YT_CODE || '').trim();
const t = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code: CODE, client_id: ID, client_secret: SEC, redirect_uri: 'https://joawhite13.github.io/panel-seba/callback.html', grant_type: 'authorization_code' }) })).json();
if (!t.refresh_token) throw new Error('Google no devolvió refresh token: ' + JSON.stringify({ error: t.error, desc: t.error_description }));
const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', createHash('sha256').update('panel-seba-yt:' + SEC).digest(), iv);
const enc = Buffer.concat([c.update(JSON.stringify({ refresh_token: t.refresh_token }), 'utf8'), c.final()]);
await writeFile(new URL('../data/youtube-token.enc', import.meta.url), Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64'));
console.log('OK YouTube conectado para subir videos. Permisos:', t.scope);
