const BASE = import.meta.env.VITE_API_URL; //backend address from frontend/.env
const KEY = 'crbs_token';  //where the login token is kept

export const getToken = () => sessionStorage.getItem(KEY); //read the token
export const setToken = (t) => sessionStorage.setItem(KEY, t); //save the token
export const clearToken = () => sessionStorage.removeItem(KEY); //delete the token

export const toUser = (u) => ({
  username: u.username,
  email: u.email,
  name: u.full_name,
  first: (u.full_name || '').split(' ')[0], //e.g Welcome leon
  role: u.role === 'Admin' ? 'admin' : u.role === 'Staff' ? 'staff' : 'student',
});

export async function request(path, { method = 'GET', body, auth = true } = {}) {
  const token = auth ? getToken() : null;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error('Cannot reach server. Is backend running up?');
  }
  const data = await res.json().catch(() => ({})); //backend always reply in json)
  if (!res.ok) {
    if (res.status === 401 && token) {
      clearToken();
      window.dispatchEvent(new Event('auth-expired'));
    }
    const err = new Error(data.message || 'Request failed'); //message comes from the backend
    err.status = res.status;
    throw err;
  }
  return data;
}