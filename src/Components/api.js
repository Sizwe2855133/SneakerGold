const API = import.meta.env.VITE_API_URL;

export const FALLBACK_IMG = "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=400&q=60";
export const MAX_IMG_MB = 5;

export const money = (n) => `R${Number(n || 0).toFixed(2)}`;

export const asset = (path) => {
  if (!path) return FALLBACK_IMG;
  if (/^(https?:)?\/\//.test(path) || /^(blob:|data:)/.test(path) || path.startsWith("/")) return path;
  return encodeURI(`/assets/${path.replace(/^assets\//, "")}`);
};

export const onImgError = (e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK_IMG; };

/* sizes / colors may come back as an array, a JSON string or "a,b,c" */
export const listOf = (v) => {
  if (Array.isArray(v)) return v.filter(Boolean).map(String);
  if (typeof v !== "string" || !v.trim()) return [];
  try { const parsed = JSON.parse(v); if (Array.isArray(parsed)) return parsed.map(String); } catch { /* plain string */ }
  return v.split(",").map((s) => s.trim()).filter(Boolean);
};

export const imagesOf = (p) => {
  const v = p?.images?.length ? p.images : p?.image;
  return (Array.isArray(v) ? v : [v]).filter(Boolean);
};

/* product.brand may be a name or a populated brand object */
export const brandName = (b) => (b && typeof b === "object" ? b.name ?? "" : b ?? "");

export const checkImage = (f) => {
  if (!f.type.startsWith("image/")) return `“${f.name}” isn't an image.`;
  if (f.size > MAX_IMG_MB * 1024 * 1024) return `“${f.name}” is over ${MAX_IMG_MB}MB.`;
  return null;
};

export const getToken = () => {
  try { 
   
    let token=JSON.parse(localStorage.getItem("token"))
    return token; 
  } catch(err) {
    console.log("Error",err);

    return alert("Token problem")
   }
};
export const clearToken = () => localStorage.removeItem("token");

export async function api(path, opts = {}) {
  const token = getToken();
  const headers = { ...opts.headers };
  if (token) headers.Authorization = `Bearer ${token}`;

  opts.token=token;
  console.log("opts",opts);
  console.log("... For path:",path)
  const res = await fetch(`${API}${path}?token=${token}`, { ...opts, credentials: "include", headers });
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON response */ }
  console.log("Data:",data);
  if (!res.ok || data?.status === false) {
    const err = new Error(data?.message || data?.reason || `Request failed (${res.status})`);
    err.status = data?.reason === "Not Authenticated" ? 401 : res.status;
    throw err;
  }

  if (path === "/admin/login" && data?.token) {
    console.log("Token:",data.token);
    localStorage.setItem("token", JSON.stringify(data.token));
  }
  return data;
}
