// Busca música en la biblioteca de Instagram (Audio API). Sin búsqueda devuelve tendencias. Solo lectura.
import { api, cuentas } from './meta.mjs';
// Con IG_USER_TOKEN (token de usuario) si existe; la Audio API no acepta token de página.
const USER = (process.env.IG_USER_TOKEN || '').trim();
const { ig, tipo } = await cuentas();
console.log('Token usado:', USER ? 'usuario (IG_USER_TOKEN)' : tipo);
const tok = USER || undefined;
const busquedas = ['', ...(process.env.BUSQUEDAS || '').split('|').map(s => s.trim()).filter(Boolean)];
for (const q of busquedas) {
  console.log(`\n=== ${q || 'TENDENCIAS'} ===`);
  try {
    const r = await api('/ig_audio', { audio_type: 'music', user_id: ig, ...(q && { search_query: q }) }, 'GET', tok);
    for (const a of (r.data || []).slice(0, 10)) console.log(`- ${a.title} | ${a.display_artist || a.ig_username || ''} | ${Math.round((a.duration_in_ms || 0) / 1000)} s | id ${a.audio_id} | ${a.on_platform_audio_preview_link || ''}`);
    if (!r.data?.length) console.log('(sin resultados)');
  } catch (e) { console.log('Error:', e.message); }
}
