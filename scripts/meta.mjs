// Resuelve página de Facebook e Instagram a partir de IG_TOKEN, sea token de usuario (EA… vía /me/accounts) o de página.
export const V = 'v23.0', G = `https://graph.facebook.com/${V}`;
export const TOKEN = (process.env.IG_TOKEN || '').trim();

export async function api(path, params = {}, method = 'GET', token = TOKEN) {
  const url = new URL(G + path);
  for (const [k, v] of Object.entries({ ...params, access_token: token })) url.searchParams.set(k, v);
  const j = await (await fetch(url, { method })).json();
  if (j.error) throw new Error(`${path}: ${j.error.message}`);
  return j;
}

export async function cuentas() {
  // Token de página: /me es la página.
  try {
    const me = await api('/me', { fields: 'id,name,instagram_business_account' });
    if (me.instagram_business_account) return { pagina: me.id, tokenPagina: TOKEN, ig: me.instagram_business_account.id, tipo: 'página' };
  } catch {}
  // Token de usuario: buscar la página con Instagram vinculado.
  const { data } = await api('/me/accounts', { fields: 'id,name,access_token,instagram_business_account' });
  const p = data.find(x => x.instagram_business_account) || data[0];
  if (!p) throw new Error('El token no da acceso a ninguna página.');
  return { pagina: p.id, tokenPagina: p.access_token, ig: p.instagram_business_account?.id, tipo: 'usuario' };
}
