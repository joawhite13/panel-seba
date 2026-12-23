// Canjea el código que devuelve callback.html por un token y lo guarda cifrado.
import { pedirToken, KEY, SECRET } from './tiktok-token.mjs';
const CODE = (process.env.TT_CODE || '').trim();
if (!KEY || !SECRET || !CODE) { console.error('Faltan TT_CLIENT_KEY, TT_CLIENT_SECRET o el código.'); process.exit(1); }
const j = await pedirToken({ code: CODE, grant_type: 'authorization_code', redirect_uri: 'https://joawhite13.github.io/panel-seba/callback.html' });
console.log('OK TikTok conectado. Permisos:', j.scope);
