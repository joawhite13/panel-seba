// Diagnóstico de solo lectura del token de Meta (no muestra el token).
import { api, TOKEN } from './meta.mjs';
const s = (p, q) => api(p, q).catch(e => ({ ERROR: e.message }));
console.log('ME', JSON.stringify(await s('/me', { fields: 'id,name,instagram_business_account' })));
const d = await s('/debug_token', { input_token: TOKEN });
const x = d.data || d; delete x.app_id;
console.log('DEBUG', JSON.stringify({ type: x.type, is_valid: x.is_valid, expires_at: x.expires_at, data_access_expires_at: x.data_access_expires_at, error: x.error, scopes: x.scopes, profile_id: x.profile_id, user_id: x.user_id, ERROR: d.ERROR }));
console.log('PAGINA', JSON.stringify(await s('/1610964765432590', { fields: 'name,instagram_business_account' })));
