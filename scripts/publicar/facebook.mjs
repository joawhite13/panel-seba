// Publica el video como Reel en la página de Facebook (lo toma de VIDEO_URL).
import { api, cuentas } from '../meta.mjs';
const [, , , MODO] = process.argv;
const { pagina, tokenPagina } = await cuentas();
const pg = (path, params, method) => api(path, params, method, tokenPagina);
console.log(`Facebook listo: página ${pagina}.`);
if (MODO !== 'publicar') process.exit(0);
if (!process.env.VIDEO_URL) throw new Error('Falta VIDEO_URL.');
const ini = await pg(`/${pagina}/video_reels`, { upload_phase: 'start' }, 'POST');
const up = await fetch(ini.upload_url || `https://rupload.facebook.com/video-upload/v23.0/${ini.video_id}`, { method: 'POST', headers: { Authorization: 'OAuth ' + tokenPagina, file_url: process.env.VIDEO_URL } });
if (!up.ok) throw new Error('Subida a Facebook falló: ' + await up.text());
await pg(`/${pagina}/video_reels`, { upload_phase: 'finish', video_id: ini.video_id, video_state: 'PUBLISHED', description: process.env.TEXTO || '' }, 'POST');
console.log(`OK Facebook: Reel enviado (id ${ini.video_id}); aparece en la página cuando termina de procesar.`);
