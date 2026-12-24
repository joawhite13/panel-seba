// Diagnóstico de solo lectura de la página y sus Reels.
import { api, cuentas } from './meta.mjs';
const { pagina, tokenPagina } = await cuentas();
const pg = (p, q) => api(p, q, 'GET', tokenPagina).catch(e => ({ ERROR: e.message }));
const show = (t, o) => console.log(t, JSON.stringify(o).slice(0, 900));
show('PAGINA', await pg(`/${pagina}`, { fields: 'name,is_published,is_unclaimed,followers_count,fan_count,link,verification_status,can_post' }));
show('PAGINA restricciones', await pg(`/${pagina}`, { fields: 'restrictions' }));
show('VIDEOS', await pg(`/${pagina}/videos`, { fields: 'id,created_time,published,status,privacy,permalink_url,is_instagram_eligible,length', limit: 10 }));
show('REELS', await pg(`/${pagina}/video_reels`, { fields: 'id,created_time,status,permalink_url,privacy', limit: 10 }));
for (const id of (process.env.IDS || '').split(',')) {
  show('VIDEO ' + id, await pg(`/${id}`, { fields: 'id,published,status,privacy,permalink_url,created_time,description,post_views,views' }));
  show('INSIGHTS ' + id, await pg(`/${id}/video_insights`, {}));
}
show('POSTS', await pg(`/${pagina}/published_posts`, { fields: 'id,created_time,is_published,privacy,permalink_url,status_type', limit: 10 }));
