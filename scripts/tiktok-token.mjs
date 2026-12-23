// Guarda el refresh token de TikTok cifrado en el repo (público), con una clave derivada de TT_CLIENT_SECRET.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

export const KEY = (process.env.TT_CLIENT_KEY || '').trim();
export const SECRET = (process.env.TT_CLIENT_SECRET || '').trim();
const ARCHIVO = new URL('../data/tiktok-token.enc', import.meta.url);
const clave = () => createHash('sha256').update('panel-seba:' + SECRET).digest();

export async function guardar(datos) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', clave(), iv);
  const enc = Buffer.concat([c.update(JSON.stringify(datos), 'utf8'), c.final()]);
  await writeFile(ARCHIVO, Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64'));
}
export async function leer() {
  const b = Buffer.from(await readFile(ARCHIVO, 'utf8'), 'base64');
  const d = createDecipheriv('aes-256-gcm', clave(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
}
export async function pedirToken(params) {
  const r = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_key: KEY, client_secret: SECRET, ...params }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('TikTok token: ' + (j.error_description || j.error || JSON.stringify(j)));
  await guardar({ refresh_token: j.refresh_token, vence: Date.now() + j.refresh_expires_in * 1000, scope: j.scope });
  return j;
}
