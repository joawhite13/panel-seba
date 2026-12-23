// Busca música en la biblioteca de Instagram (Audio API). Sin búsqueda devuelve tendencias. Solo lectura.
import { api, cuentas } from './meta.mjs';
const { ig, tipo } = await cuentas();
console.log('Token de', tipo);
const busquedas = ['', ...(process.env.BUSQUEDAS || '').split('|').map(s => s.trim()).filter(Boolean)];
for (const q of busquedas) {
  console.log(`\n=== ${q || 'TENDENCIAS'} ===`);
  try {
    const r = await api('/ig_audio', { audio_type: 'music', user_id: ig, ...(q && { search_query: q }) });
    for (const a of (r.data || []).slice(0, 10)) console.log(`- ${a.title} | ${a.display_artist || a.ig_username || ''} | ${Math.round((a.duration_in_ms || 0) / 1000)} s | id ${a.audio_id} | ${a.on_platform_audio_preview_link || ''}`);
    if (!r.data?.length) console.log('(sin resultados)');
  } catch (e) { console.log('Error:', e.message); }
}
