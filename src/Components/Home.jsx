import { useState, useEffect, useMemo, useRef } from "react";
import { ImageCarousel } from "./ImageCarousel";
import { AuthModal } from "./AuthModal";

const API = import.meta.env.VITE_API_URL;
const CART_KEY = "SneakerGold-cart";
const FREE_SHIPPING = 500;
const HERO_IMG = "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=80";
const FONTS = [
  "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css",
];

const money = (n) => `R${Number(n || 0).toFixed(2)}`;
const asset = (path) => !path ? HERO_IMG : /^(https?:)?\/\//.test(path) ? path : `./src/assets/${path}`;
const listOf = (value) => {
  let v = value;
  if (typeof v === "string") { try { v = JSON.parse(v); } catch { v = v.split(","); } }
  return [].concat(v ?? []).map((x) => String(x).trim()).filter(Boolean);
};
const lineKey = (i) => `${i.id}|${i.size}|${i.color}`;
const readJSON = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const onImgError = (e) => { e.currentTarget.onerror = null; e.currentTarget.src = HERO_IMG; };

// First image of a product, whether images are strings or { file } objects
const thumb = (item) => {
  let imgs = item.images ?? item.image;
  if (typeof imgs === "string") { try { imgs = JSON.parse(imgs); } catch { imgs = [imgs]; } }
  const first = [].concat(imgs ?? [])[0];
  return asset(typeof first === "string" ? first : first?.file);
};

// Matches on brand_id, then brand name, then the product title
const inBrand = (p, b) => {
  if (p.brand_id != null) return String(p.brand_id) === String(b.id);
  const name = String(b.name).toLowerCase();
  const own = p.brand_name ?? p.brand;
  return own ? String(own).toLowerCase() === name : String(p.name).toLowerCase().includes(name);
};

// Variable names are unchanged so AuthModal and ImageCarousel keep picking them up
const styles = `
*,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
:root{
  --ink:#fff;--cream:#121317;--volt:#2138e0;--ember:#c92a10;--muted:#62656d;--border:#e3e4e8;--card-bg:#f4f5f7;
  --font-display:'Archivo',sans-serif;--font-body:'Archivo',sans-serif;--font-mono:'Archivo',sans-serif;
  --volt-dark:#1a2cb8;--radius:14px;--ease:cubic-bezier(.2,.7,.2,1)
}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{background:var(--ink);color:var(--cream);font-family:var(--font-body);line-height:1.5;overflow-x:hidden;-webkit-font-smoothing:antialiased}
button,input,select{font:inherit;color:inherit}
button{cursor:pointer}
a{color:inherit;text-decoration:none}
:focus-visible{outline:2px solid var(--volt);outline-offset:2px}

/* Announcement bar */
.bar{background:var(--cream);color:#fff;text-align:center;font-size:13px;font-weight:500;padding:9px 16px}

/* Header */
header{position:sticky;top:0;z-index:900;background:rgba(255,255,255,.92);backdrop-filter:saturate(1.4) blur(12px);-webkit-backdrop-filter:saturate(1.4) blur(12px);border-bottom:1px solid var(--border);padding:12px 4%;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 24px}
.logo,h1,h2,.modal-name{font-family:var(--font-display);font-stretch:125%;font-weight:850;line-height:1.05;letter-spacing:-.01em}
.logo{font-size:24px}
.search{flex:1;max-width:460px;padding:11px 20px;border:1px solid transparent;border-radius:99px;background:var(--card-bg);transition:border-color .2s,background .2s}
.search::placeholder{color:var(--muted)}
.search:hover{border-color:var(--border)}
.search:focus{outline:0;background:#fff;border-color:var(--cream)}
.actions{display:flex;gap:8px;align-items:center}
.actions>*{background:none;border:0;font-size:13px;font-weight:600;display:flex;gap:8px;align-items:center;padding:8px 12px;border-radius:99px;transition:background .2s}
.actions>*:hover{background:var(--card-bg)}
.badge{background:var(--volt);color:#fff;border-radius:99px;min-width:20px;height:20px;padding:0 6px;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}

/* Hero */
.hero{display:grid;grid-template-columns:1fr 1fr;background:var(--card-bg);align-items:stretch;margin:20px 4% 0;border-radius:24px;overflow:hidden}
.hero-copy{padding:56px 8%;align-self:center}
h1{font-size:clamp(34px,5vw,64px);margin-bottom:18px}
.hero p{color:var(--muted);margin-bottom:28px;max-width:38ch;font-size:17px}
.hero img{width:100%;height:440px;object-fit:cover}
.cta,.checkout-btn,.modal-add-btn{display:inline-block;background:var(--volt);color:#fff;border:0;border-radius:99px;padding:15px 30px;font-weight:700;text-align:center;transition:background .2s,transform .15s}
.cta:hover,.checkout-btn:hover:not(:disabled),.modal-add-btn:hover:not(:disabled){background:var(--volt-dark)}
.cta:active,.checkout-btn:active:not(:disabled),.modal-add-btn:active:not(:disabled){transform:scale(.98)}
.checkout-btn,.modal-add-btn{width:100%}
button:disabled{opacity:.5;cursor:not-allowed}

/* Trust strip */
.trust{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 40px;padding:20px 4%;font-size:13px;font-weight:500;color:var(--muted)}
.trust i{color:var(--cream);margin-right:6px}

/* Shop */
main{padding:32px 4% 72px;scroll-margin-top:80px}
.head{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px}
h2{font-size:28px}
select{padding:9px 16px;border:1px solid var(--border);border-radius:99px;background:#fff;cursor:pointer}
select:hover{border-color:var(--cream)}
.chips{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 24px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chip{display:flex;align-items:center;gap:8px;white-space:nowrap;padding:8px 18px;border:1px solid var(--border);border-radius:99px;background:#fff;font-weight:600;font-size:14px;transition:border-color .2s,background .2s,color .2s}
.chip:hover{border-color:var(--cream)}
.chip img{width:24px;height:24px;border-radius:50%;object-fit:cover}
.chip.on{background:var(--cream);color:#fff;border-color:var(--cream)}

.product-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:32px 20px}
.product-card{position:relative;cursor:pointer}
.prod-img-wrap{aspect-ratio:1;background:var(--card-bg);border-radius:var(--radius);overflow:hidden;position:relative}
.prod-img,.modal-img{width:100%;height:100%;object-fit:cover;display:block}
.tag{position:absolute;top:12px;left:12px;background:#fff;border-radius:99px;padding:4px 12px;font-size:12px;font-weight:700;z-index:2}
.heart{position:absolute;top:12px;right:12px;width:36px;height:36px;border:0;border-radius:50%;background:#fff;z-index:2;display:grid;place-items:center;transition:transform .15s}
.heart:hover{transform:scale(1.08)}
.heart.on{color:var(--ember)}
.prod-name{font-weight:600;margin-top:12px;text-align:left}
.price{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;font-weight:800}
.price s{color:var(--muted);font-weight:400;font-size:14px}
.price em{color:var(--ember);font-style:normal;font-size:12px;font-weight:700;background:rgba(201,42,16,.08);padding:2px 8px;border-radius:99px}
.note{grid-column:1/-1;text-align:center;color:var(--muted);padding:48px 0}
.skeleton{aspect-ratio:1;border-radius:var(--radius);background:linear-gradient(100deg,var(--card-bg) 30%,#fff 50%,var(--card-bg) 70%);background-size:200% 100%;animation:shimmer 1.4s linear infinite}
@keyframes shimmer{to{background-position:-200% 0}}

footer{border-top:1px solid var(--border);padding:32px 4%;color:var(--muted);font-size:13px}

/* Overlays */
.modal-overlay,.drawer-overlay{position:fixed;inset:0;background:rgba(10,12,20,.55);z-index:1100;display:flex;align-items:center;justify-content:center;padding:16px;animation:fade .2s ease}
.modal-box{position:relative;background:#fff;border-radius:20px;width:100%;max-width:880px;max-height:92vh;overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;animation:pop .25s var(--ease)}
.modal-img-wrap{position:relative;min-height:340px;background:var(--card-bg)}
.modal-content{padding:40px 32px 32px;display:flex;flex-direction:column;gap:16px}
.modal-name{font-size:26px;padding-right:40px}
.modal-close{position:absolute;top:14px;right:14px;width:36px;height:36px;border-radius:50%;border:1px solid var(--border);background:#fff;z-index:10;display:grid;place-items:center;transition:background .2s}
.modal-close:hover{background:var(--card-bg)}
.modal-label{font-size:13px;font-weight:700;margin-bottom:8px}
.options{display:flex;flex-wrap:wrap;gap:8px}
.opt,.qty button{min-width:52px;height:44px;padding:0 14px;border:1px solid var(--border);border-radius:10px;background:#fff;font-weight:600;transition:border-color .15s,background .15s,color .15s}
.opt:hover,.qty button:hover{border-color:var(--cream)}
.opt.on{background:var(--cream);color:#fff;border-color:var(--cream)}
.qty{display:flex;align-items:center;gap:14px}
.qty button{min-width:36px;height:36px;padding:0;border-radius:50%}
.modal-add-btn{margin-top:auto}

.drawer-overlay{z-index:1040;justify-content:flex-end;padding:0}
.drawer{width:420px;max-width:100%;height:100%;background:#fff;display:flex;flex-direction:column;padding:24px;gap:16px;animation:slide .3s var(--ease)}
.drawer .head{margin:0}
.ship{font-size:13px;font-weight:600;display:flex;flex-direction:column;gap:8px}
.items{flex:1;overflow-y:auto}
.item{display:flex;gap:14px;padding:16px 0;border-bottom:1px solid var(--border)}
.item img{width:88px;height:88px;object-fit:cover;border-radius:10px;background:var(--card-bg)}
.item .qty{margin-top:8px;gap:10px}
.item .qty button{min-width:30px;height:30px}
.link{background:none;border:0;text-decoration:underline;font-size:13px;margin-left:auto}
.link:hover{color:var(--volt)}
progress{appearance:none;-webkit-appearance:none;width:100%;height:6px;border:0;border-radius:99px;background:var(--card-bg);overflow:hidden}
progress::-webkit-progress-bar{background:var(--card-bg)}
progress::-webkit-progress-value{background:var(--volt);border-radius:99px;transition:width .3s}
progress::-moz-progress-bar{background:var(--volt);border-radius:99px}
.toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--cream);color:#fff;padding:12px 22px;border-radius:99px;z-index:1300;font-size:14px;font-weight:600;animation:rise .25s var(--ease)}

@keyframes fade{from{opacity:0}}
@keyframes pop{from{opacity:0;transform:translateY(12px) scale(.98)}}
@keyframes slide{from{transform:translateX(100%)}}
@keyframes rise{from{opacity:0;transform:translate(-50%,10px)}}
@media(prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}
}
@media(max-width:760px){
.search{order:3;flex-basis:100%;max-width:none}
.actions span.word{display:none}
.hero{margin:12px 4% 0;border-radius:18px}
.hero,.modal-box{grid-template-columns:1fr}
.hero img{height:220px;order:-1}
.hero-copy{padding:28px 6% 32px}
.modal-content{padding:24px 20px}
.modal-img-wrap{min-height:260px}
.product-grid{grid-template-columns:repeat(2,1fr);gap:24px 12px}
}`;

const Price = ({ p }) => {
  const now = Number(p.price), was = Number(p.orig);
  return (
    <div className="price">
      <span>{money(now)}</span>
      {was > now && <><s>{money(was)}</s><em>Save {Math.round((1 - now / was) * 100)}%</em></>}
    </div>
  );
};

export const Home = () => {
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState([]); // selected brand ids
  const [sort, setSort] = useState("featured");
  const [wishlist, setWishlist] = useState([]);
  const [cart, setCart] = useState(() => {
    const saved = readJSON(CART_KEY);
    return Array.isArray(saved) ? saved : [];
  });
  const [active, setActive] = useState(null);
  const [qty, setQty] = useState(1);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [signedIn, setSignedIn] = useState(() => Boolean(readJSON("UserToken")));
  const [checkingOut, setCheckingOut] = useState(false);
  const resumeCheckout = useRef(false);
  const toastTimer = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* storage full or blocked */ }
  }, [cart]);

  useEffect(() => {
    FONTS.forEach((href) => {
      if (document.querySelector(`link[href="${href}"]`)) return;
      document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href }));
    });
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setActive(null); setCartOpen(false); setAuthOpen(false);
      resumeCheckout.current = false;
    };
    const onShow = () => setCheckingOut(false); // "Back" from the payment page
    window.addEventListener("keydown", onKey);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pageshow", onShow);
      clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${API}/home`, { credentials: "include", signal: ctrl.signal });
        const data = await res.json();
        if (!res.ok || !data.status) throw new Error("Home request failed");
        setBrands(data.brands ?? []);
        setProducts(data.products ?? []);
        // refresh prices on a bag saved days ago
        setCart((prev) => prev.map((i) => {
          const fresh = (data.products ?? []).find((p) => p.id === i.id);
          return fresh ? { ...i, price: fresh.price } : i;
        }));
      } catch (err) {
        if (err.name !== "AbortError") setLoadError(true);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    document.body.style.overflow = active || cartOpen || authOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [active, cartOpen, authOpen]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const chosen = brands.filter((b) => picked.includes(b.id));
    const list = products.filter((p) =>
      (!chosen.length || chosen.some((b) => inBrand(p, b))) &&
      (!q || `${p.name} ${p.cat}`.toLowerCase().includes(q))
    );
    if (sort === "low") list.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "high") list.sort((a, b) => Number(b.price) - Number(a.price));
    return list;
  }, [products, brands, picked, query, sort]);

  const count = cart.reduce((s, i) => s + i.qty, 0);
  const total = cart.reduce((s, i) => s + Number(i.price) * i.qty, 0);
  const sizes = listOf(active?.available_sizes);
  const colors = listOf(active?.colors);
  const needsSize = sizes.length > 0 && !size;

  const openProduct = (p) => {
    setActive(p); setQty(1); setSize(""); setColor(listOf(p.colors)[0] ?? "");
  };
  const toggle = (setter, id) =>
    setter((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  const addToCart = () => {
    const item = { ...active, qty, size, color };
    setCart((prev) =>
      prev.some((i) => lineKey(i) === lineKey(item))
        ? prev.map((i) => (lineKey(i) === lineKey(item) ? { ...i, qty: i.qty + qty } : i))
        : [...prev, item]
    );
    setActive(null);
    setCartOpen(true);
    setToast(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(false), 2500);
  };

  const changeQty = (key, delta) =>
    setCart((prev) => prev.map((i) => (lineKey(i) === key ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0));

  const openAuth = (notice = "") => { setCartOpen(false); setAuthNotice(notice); setAuthOpen(true); };
  const signOut = () => { localStorage.removeItem("UserToken"); setSignedIn(false); };

  const checkout = async () => {
    if (!cart.length || checkingOut) return;
    setCheckingOut(true);
    try {
      const res = await fetch(`${API}/checkout?token=${encodeURIComponent(readJSON("UserToken") ?? "")}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(cart),
      });
      const data = await res.json();
      if (data.reason === "NotAuthenticated") {
        signOut();
        resumeCheckout.current = true;
        openAuth("Sign in or create an account to check out. Your bag is saved.");
      } else if (data.url) {
        // Empty the saved cart from localStorage before leaving for the payment page
        try { localStorage.removeItem(CART_KEY); } catch { /* storage blocked */ }
        setCart([]);
        window.location.href = data.url;
        return;
      } else if (data.status) {
        alert(`Thank you for your order!\nTotal: ${money(total)}`);
        setCart([]);
        setCartOpen(false);
      } else {
        alert(data.reason || "Checkout failed. Please try again.");
      }
    } catch {
      alert("Checkout didn’t go through. Your bag is saved, so please try again.");
    }
    setCheckingOut(false);
  };

  const onAuthenticated = (token) => {
    localStorage.setItem("UserToken", JSON.stringify(token));
    setSignedIn(true);
    setAuthOpen(false);
    if (resumeCheckout.current) {
      resumeCheckout.current = false;
      setCartOpen(true);
      checkout();
    }
  };

  return (
    <div>
      <style>{styles}</style>
      <div className="bar">Free delivery on orders over R{FREE_SHIPPING}</div>
      <header>
        <a href="/" className="logo">SneakerGold</a>
        <input className="search" type="search" aria-label="Search sneakers" placeholder="Search sneakers"
          value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && document.getElementById("shop").scrollIntoView()} />
        <div className="actions">
          {signedIn && <a href="/orders"><i className="fas fa-box" /> <span className="word">Orders</span></a>}
          <button type="button" onClick={() => (signedIn ? signOut() : openAuth())}>
            <i className={signedIn ? "fas fa-sign-out-alt" : "far fa-user"} />
            <span className="word">{signedIn ? "Sign out" : "Sign in"}</span>
          </button>
          <button type="button" onClick={() => setCartOpen(true)} aria-label={`Bag, ${count} items`}>
            <i className="fas fa-shopping-bag" /><span className="word">Bag</span><span className="badge">{count}</span>
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <h1>Your next pair is here</h1>
          <p>Pick your brand, choose your size and check out in minutes.</p>
          <a href="#shop" className="cta">Shop sneakers</a>
        </div>
        <img src={HERO_IMG} alt="Red running sneaker" />
      </section>
      <div className="trust">
        <span><i className="fas fa-truck" /> Delivery in 48 hours</span>
        <span><i className="fas fa-lock" /> Secure checkout</span>
        <span><i className="fas fa-bookmark" /> Your bag stays saved on this device</span>
      </div>

      <main id="shop">
        <div className="head">
          <h2>Shop sneakers</h2>
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="featured">Featured</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>
        <div className="chips">
          <button type="button" className={`chip${picked.length ? "" : " on"}`} onClick={() => setPicked([])}>All brands</button>
          {brands.map((b) => (
            <button type="button" key={b.id} className={`chip${picked.includes(b.id) ? " on" : ""}`}
              aria-pressed={picked.includes(b.id)} onClick={() => toggle(setPicked, b.id)}>
              <img src={asset(b.logo)} alt="" onError={onImgError} />{b.name}
            </button>
          ))}
        </div>
        <div className="product-grid">
          {loading && Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton" aria-hidden="true" />)}
          {loadError && <p className="note">Couldn’t load sneakers. Refresh to try again.</p>}
          {!loading && !loadError && !visible.length && (
            <p className="note">Nothing matches. <button type="button" className="link" style={{ margin: 0 }} onClick={() => { setPicked([]); setQuery(""); }}>Show all sneakers</button></p>
          )}
          {visible.map((p) => (
            <div className="product-card" key={p.id} onClick={() => openProduct(p)}>
              <div className="prod-img-wrap">
                <ImageCarousel images={p.images} alt={p.name} imgClassName="prod-img" fallback={HERO_IMG} />
                {p.badge && <span className="tag">{p.badge}</span>}
                <button type="button" className={`heart${wishlist.includes(p.id) ? " on" : ""}`} aria-label="Toggle wishlist"
                  onClick={(e) => { e.stopPropagation(); toggle(setWishlist, p.id); }}>
                  <i className={wishlist.includes(p.id) ? "fas fa-heart" : "far fa-heart"} />
                </button>
              </div>
              <button type="button" className="link prod-name" style={{ textDecoration: "none", display: "block", margin: "12px 0 0" }}>{p.name}</button>
              <Price p={p} />
            </div>
          ))}
        </div>
      </main>

      <footer>© 2026 SneakerGold</footer>

      {active && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setActive(null)}>
          <div className="modal-box" role="dialog" aria-modal="true" aria-label={active.name}>
            <div className="modal-img-wrap">
              <ImageCarousel key={active.id} images={active.images} alt={active.name} imgClassName="modal-img" fallback={HERO_IMG} />
            </div>
            <div className="modal-content">
              <button type="button" className="modal-close" aria-label="Close" onClick={() => setActive(null)}><i className="fas fa-times" /></button>
              <div className="modal-name">{active.name}</div>
              <Price p={active} />
              {[["Size", sizes, size, setSize], ["Colour", colors, color, setColor]].map(([label, list, value, set]) =>
                list.length > 0 && (
                  <div key={label}>
                    <div className="modal-label">{label}</div>
                    <div className="options">
                      {list.map((o) => <button type="button" key={o} className={`opt${value === o ? " on" : ""}`} aria-pressed={value === o} onClick={() => set(o)}>{o}</button>)}
                    </div>
                  </div>
                )
              )}
              <div className="qty">
                <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                <b>{qty}</b>
                <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => q + 1)}>+</button>
              </div>
              <button type="button" className="modal-add-btn" disabled={needsSize} onClick={addToCart}>
                {needsSize ? "Select a size" : `Add to bag, ${money(active.price * qty)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {cartOpen && (
        <div className="drawer-overlay" onClick={(e) => e.target === e.currentTarget && setCartOpen(false)}>
          <div className="drawer" role="dialog" aria-label="Your bag">
            <div className="head"><h2>Your bag</h2><button type="button" className="link" onClick={() => setCartOpen(false)}>Close</button></div>
            {cart.length > 0 && (
              <div className="ship">
                {total > FREE_SHIPPING ? "You’ve got free delivery" : `Spend over R${FREE_SHIPPING} for free delivery`}
                <progress max={FREE_SHIPPING} value={Math.min(total, FREE_SHIPPING)} />
              </div>
            )}
            <div className="items">
              {!cart.length && <p className="note">Your bag is empty. <button type="button" className="link" style={{ margin: 0 }} onClick={() => setCartOpen(false)}>Keep shopping</button></p>}
              {cart.map((item) => (
                <div className="item" key={lineKey(item)}>
                  <img src={thumb(item)} alt={item.name} onError={onImgError} />
                  <div style={{ flex: 1 }}>
                    <b>{item.name}</b>
                    <div style={{ color: "var(--muted)", fontSize: 13 }}>{[item.size && `Size ${item.size}`, item.color].filter(Boolean).join(", ")}</div>
                    <div style={{ fontWeight: 800 }}>{money(item.price)}</div>
                    <div className="qty">
                      <button type="button" aria-label="Decrease" onClick={() => changeQty(lineKey(item), -1)}>−</button>
                      {item.qty}
                      <button type="button" aria-label="Increase" onClick={() => changeQty(lineKey(item), 1)}>+</button>
                      <button type="button" className="link" style={{ border: 0, minWidth: 0, height: "auto", borderRadius: 0 }} onClick={() => changeQty(lineKey(item), -item.qty)}>Remove</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {cart.length > 0 && (
              <button type="button" className="checkout-btn" onClick={checkout} disabled={checkingOut}>
                {checkingOut ? "Please wait…" : `Checkout, ${money(total)}`}
              </button>
            )}
          </div>
        </div>
      )}

      {authOpen && (
        <AuthModal notice={authNotice} onAuthenticated={onAuthenticated}
          onClose={() => { resumeCheckout.current = false; setAuthOpen(false); }} />
      )}
      {toast && <div className="toast" role="status">Added to bag</div>}
    </div>
  );
};

export default Home;