import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api, asset, money, onImgError, imagesOf, brandName, clearToken } from "./api";
import { styles, useAdminFonts } from "./adminStyles";
import { ProductForm } from "./ProductForm";
import { BrandForm } from "./BrandForm";
import { BulkImport } from "./BulkImport";

const withId = (list) => (list ?? []).map((x) => ({ ...x, id: x.id ?? x._id }));
const unique = (list) => [...new Set(list.filter(Boolean))].sort();
const matches = (text, ...fields) => !text || fields.some((f) => String(f ?? "").toLowerCase().includes(text));

export const Admin = () => {
  useAdminFonts();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false); // session confirmed
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("products"); // products | product-form | brands | brand-form | bulk
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingBrand, setEditingBrand] = useState(null);
  const [q, setQ] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [brandQ, setBrandQ] = useState("");
  const [armed, setArmed] = useState(null); // key awaiting delete confirm
  const [notice, setNotice] = useState(null);
  const noticeTimer = useRef(null);

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const flash = (text, type = "ok") => {
    clearTimeout(noticeTimer.current);
    setNotice({ text, type });
    noticeTimer.current = setTimeout(() => setNotice(null), 3500);
  };

  const toLogin = useCallback(() => {
    // clearToken();
    navigate("/admin/login", { replace: true });
  }, [navigate]);

  const handleError = useCallback((err) => {
    if (err.status === 401) return toLogin();
    flash(err.message || "Something went wrong", "err");
  }, [toLogin]);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [p, b] = await Promise.allSettled([api("/admin/products"), api("/admin/brands")]);
    if (p.status === "fulfilled") setProducts(withId(p.value?.products));
    else handleError(p.reason);
    if (b.status === "fulfilled") setBrands(withId(b.value?.brands));
    else handleError(b.reason);
    setLoading(false);
  }, [handleError]);

  // session check on mount: nothing renders until the server confirms it
  useEffect(() => {
    let alive = true;
    api("/admin/me")
      .then(() => { if (alive) { setReady(true); loadData(); } })
      .catch(() => { if (alive) toLogin(); });
    return () => { alive = false; };
  }, [loadData, toLogin]);

  const productSubs = useMemo(() => unique([...products.map((p) => p.sub), ...brands.map((b) => b.sub)]), [products, brands]);
  const brandSubs = useMemo(() => unique(brands.map((b) => b.sub)), [brands]);
  const units = products.reduce((sum, p) => sum + (Number(p.available) || 0), 0);

  const shownProducts = products.filter((p) =>
    (!brandFilter || brandName(p.brand) === brandFilter) &&
    matches(q.trim().toLowerCase(), p.name, brandName(p.brand), p.sub)
  );
  const shownBrands = brands.filter((b) => matches(brandQ.trim().toLowerCase(), b.name, b.sub));

  const logout = async () => {
    try { await api("/admin/logout", { method: "POST" }); } catch { /* ignore */ }
    toLogin();
  };

  const remove = async (kind, item, setList) => {
    const key = `${kind}:${item.id}`;
    if (armed !== key) { setArmed(key); setTimeout(() => setArmed((a) => (a === key ? null : a)), 3000); return; }
    try {
      await api(`/admin/${kind}/${item.id}`, { method: "DELETE" });
      setList((list) => list.filter((x) => x.id !== item.id));
      flash(`Deleted “${item.name}”`);
    } catch (err) { handleError(err); }
    setArmed(null);
  };

  const openProductForm = (p = null) => { setEditingProduct(p); setTab("product-form"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const openBrandForm = (b = null) => { setEditingBrand(b); setTab("brand-form"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const closeProductForm = () => { setEditingProduct(null); setTab("products"); };
  const closeBrandForm = () => { setEditingBrand(null); setTab("brands"); };

  const afterProductSave = (msg) => { flash(msg); closeProductForm(); loadData(); };
  const afterBrandSave = (msg) => { flash(msg); closeBrandForm(); loadData(); };

  const tabButton = (id, label, onClick) => (
    <button className={`adm-tab${tab === id ? " on" : ""}`} onClick={onClick}>{label}</button>
  );

  const actions = (kind, item, onEdit, setList) => (
    <div className="adm-act">
      <button className="adm-sm" onClick={() => onEdit(item)}>Edit</button>
      <button className={`adm-sm danger${armed === `${kind}:${item.id}` ? " arm" : ""}`} onClick={() => remove(kind, item, setList)}>
        {armed === `${kind}:${item.id}` ? "Confirm?" : "Delete"}
      </button>
    </div>
  );

  if (!ready) return (<div className="adm"><style>{styles}</style><div className="adm-center">Checking session…</div></div>);

  return (
    <div className="adm">
      <style>{styles}</style>

      <div className="adm-bar">
        <div className="disp adm-logo">WHOLE<em>LOT</em><small>Admin</small></div>
        <div style={{ display: "flex", gap: 10 }}>
          <a className="adm-link" href="/" target="_blank" rel="noreferrer">View store</a>
          <button className="adm-link" onClick={logout}>Sign out</button>
        </div>
      </div>

      <div className="adm-wrap">
        <div className="adm-stats">
          <div className="adm-stat"><b>{products.length}</b><span>Products</span></div>
          <div className="adm-stat"><b>{brands.length}</b><span>Brands</span></div>
          <div className="adm-stat"><b>{units}</b><span>Units available</span></div>
        </div>

        <div className="adm-tabs">
          {tabButton("products", "All products", () => setTab("products"))}
          {tabButton("brands", "All brands", () => setTab("brands"))}
          {tabButton("product-form", editingProduct ? "Edit product" : "New product", () => openProductForm())}
          {tabButton("brand-form", editingBrand ? "Edit brand" : "New brand", () => openBrandForm())}
          {tabButton("bulk", "Bulk import", () => setTab("bulk"))}
        </div>

        {tab === "products" && (
          <>
            <div className="adm-toolbar">
              <input className="adm-in" placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} />
              <select className="adm-sel" value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)}>
                <option value="">All brands</option>
                {brands.map((b) => <option key={b.id}>{b.name}</option>)}
              </select>
              <button className="adm-btn" onClick={() => openProductForm()}>+ New product</button>
            </div>
            <div className="adm-table-wrap">
              {loading ? <div className="adm-empty">Loading…</div> : shownProducts.length === 0 ? (
                <div className="adm-empty">{products.length === 0 ? "No products yet — add your first one." : "No products match your filters."}</div>
              ) : (
                <table className="adm-table">
                  <thead><tr><th></th><th>Name</th><th>Brand</th><th>Sub</th><th>Price</th><th>Available</th><th></th></tr></thead>
                  <tbody>
                    {shownProducts.map((p) => (
                      <tr key={p.id}>
                        <td><img className="adm-thumb" src={`./src/assets/${p.images[0]}`} alt="" loading="lazy" onError={onImgError} /></td>
                        <td>{p.name}</td>
                        <td>{brandName(p.brand)}</td>
                        <td className="mono" style={{ fontSize: 12 }}>{p.sub}</td>
                        <td>{money(p.price)}</td>
                        <td>{Number(p.available) > 0 ? p.available : <span className="adm-pill">Sold out</span>}</td>
                        <td>{actions("products", p, openProductForm, setProducts)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {tab === "brands" && (
          <>
            <div className="adm-toolbar">
              <input className="adm-in" placeholder="Search brands…" value={brandQ} onChange={(e) => setBrandQ(e.target.value)} />
              <button className="adm-btn" onClick={() => openBrandForm()}>+ New brand</button>
            </div>
            <div className="adm-table-wrap">
              {loading ? <div className="adm-empty">Loading…</div> : shownBrands.length === 0 ? (
                <div className="adm-empty">{brands.length === 0 ? "No brands yet — add your first one." : "No brands match your search."}</div>
              ) : (
                <table className="adm-table">
                  <thead><tr><th>Logo</th><th>Brand</th><th>Sub</th><th></th></tr></thead>
                  <tbody>
                    {shownBrands.map((b) => (
                      <tr key={b.id}>
                        {/* <td>
                        <p>{asset(b.logo)}</p>
                        <img className="adm-thumb logo" src={asset(b.logo)} alt="" loading="lazy" onError={onImgError} /></td> */}
                        
                        <td><img className="adm-thumb logo" src={`./src/assets/${b.logo}`} alt="" loading="lazy" onError={onImgError} /></td>
                        <td>{b.name}</td>
                        <td className="mono" style={{ fontSize: 12 }}>{b.sub}</td>
                        <td>{actions("brands", b, openBrandForm, setBrands)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {tab === "product-form" && (
          <>
            <h2 className="disp adm-h">{editingProduct ? "Edit product" : "New product"}</h2>
            <ProductForm
              key={editingProduct?.id ?? "new"}
              initial={editingProduct}
              brands={brands}
              subs={productSubs}
              onSaved={afterProductSave}
              onCancel={closeProductForm}
              onError={handleError}
            />
          </>
        )}

        {tab === "brand-form" && (
          <>
            <h2 className="disp adm-h">{editingBrand ? "Edit brand" : "New brand"}</h2>
            <BrandForm
              key={editingBrand?.id ?? "new"}
              initial={editingBrand}
              subs={brandSubs}
              onSaved={afterBrandSave}
              onCancel={closeBrandForm}
              onError={handleError}
            />
          </>
        )}

        {tab === "bulk" && (
          <>
            <h2 className="disp adm-h">Bulk import</h2>
            <BulkImport brands={brands} onDone={afterProductSave} onError={handleError} />
          </>
        )}
      </div>

      {notice && <div className={`adm-notice${notice.type === "err" ? " err" : ""}`}>{notice.text}</div>}
    </div>
  );
};

export default Admin;