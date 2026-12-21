import { useState, useEffect, useRef } from "react";
import { api, asset, money, onImgError, checkImage, listOf, imagesOf, brandName, FALLBACK_IMG, MAX_IMG_MB } from "./api";

const MAX_IMAGES = 6;
const SIZE_PRESETS = ["XS", "S", "M", "L", "XL", "XXL", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "One size"];
const COLOR_PRESETS = ["Black", "White", "Grey", "Navy", "Blue", "Red", "Green", "Beige", "Brown", "Pink"];

/* toggle presets, or type your own and press Enter / comma */
function ChipPicker({ id, value, onChange, presets, placeholder, bad }) {
  const [text, setText] = useState("");
  const options = [...presets, ...value.filter((v) => !presets.includes(v))];

  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);

  const addTyped = () => {
    const t = text.trim();
    setText("");
    if (!t) return;
    const match = options.find((o) => o.toLowerCase() === t.toLowerCase()) ?? t;
    if (!value.includes(match)) onChange([...value, match]);
  };

  return (
    <>
      <div className="adm-chips">
        {options.map((o) => (
          <button type="button" key={o} aria-pressed={value.includes(o)} className={`adm-chip${value.includes(o) ? " on" : ""}`} onClick={() => toggle(o)}>{o}</button>
        ))}
      </div>
      <input
        id={id}
        className={`adm-in${bad ? " bad" : ""}`}
        value={text}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTyped(); } }}
        onBlur={addTyped}
      />
    </>
  );
}

export function ProductForm({ initial, brands, subs, onSaved, onCancel, onError }) {
  const editing = Boolean(initial);
  const [name, setName] = useState(initial?.name ?? "");
  const [price, setPrice] = useState(initial?.price ?? "");
  const [available, setAvailable] = useState(initial?.available ?? "");
  const [sizes, setSizes] = useState(listOf(initial?.sizes));
  const [colors, setColors] = useState(listOf(initial?.colors));
  const [brand, setBrand] = useState(brandName(initial?.brand));
  const [sub, setSub] = useState(initial?.sub ?? "");
  const [picked, setPicked] = useState([]); // [{ file, url }]
  const [over, setOver] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);
  const pickedRef = useRef(picked);
  pickedRef.current = picked;

  useEffect(() => () => pickedRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const addImages = (list) => {
    const files = Array.from(list || []);
    if (!files.length) return;
    let problem;
    const good = files.filter((f) => { const p = checkImage(f); if (p) problem = p; return !p; });
    const room = MAX_IMAGES - picked.length;
    if (good.length > room) problem = `You can add up to ${MAX_IMAGES} images.`;
    const added = good.slice(0, room).map((file) => ({ file, url: URL.createObjectURL(file) }));
    setPicked([...picked, ...added]);
    setErrors((e) => ({ ...e, images: problem }));
  };

  const removeImage = (url) => {
    URL.revokeObjectURL(url);
    setPicked(picked.filter((p) => p.url !== url));
  };

  const makeCover = (url) => setPicked([...picked.filter((p) => p.url === url), ...picked.filter((p) => p.url !== url)]);

  const pickBrand = (value) => {
    setBrand(value);
    const match = brands.find((b) => b.name === value);
    if (match?.sub && !sub) setSub(match.sub);
  };

  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = "Name is required.";
    if (!(Number(price) > 0)) e.price = "Enter a price above 0.";
    if (available === "" || !Number.isInteger(Number(available)) || Number(available) < 0) e.available = "Enter a whole number, 0 or more.";
    if (!sizes.length) e.sizes = "Pick at least one size.";
    if (!colors.length) e.colors = "Pick at least one color.";
    if (!brand) e.brand = "Choose a brand.";
    if (!sub.trim()) e.sub = "Sub is required.";
    if (!editing && !picked.length) e.images = "Add at least one image.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    const fd = new FormData();
    fd.append("name", name.trim());
    fd.append("price", Number(price).toFixed(2));
    fd.append("available", String(Number(available)));
    sizes.forEach((s) => fd.append("sizes", s));
    colors.forEach((c) => fd.append("colors", c));
    fd.append("brand", brand); // brand name; use the brand's id here if your backend wants that
    fd.append("sub", sub.trim());
    picked.forEach((p) => fd.append("images", p.file));
    setSaving(true);
    try {
      await api(editing ? `/admin/products/${initial.id}` : "/admin/products", { method: editing ? "PUT" : "POST", body: fd });
      onSaved(editing ? `Updated “${name.trim()}”` : `Created “${name.trim()}”`);
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  };

  const current = imagesOf(initial);
  const cover = picked[0]?.url || (current[0] ? asset(current[0]) : FALLBACK_IMG);
  const brandOptions = brands.map((b) => b.name);
  if (brand && !brandOptions.includes(brand)) brandOptions.push(brand);

  return (
    <div className="adm-grid">
      <form className="adm-form" onSubmit={submit} noValidate>
        <div className="adm-field full">
          <label>Product images {editing && "(leave empty to keep current)"}</label>
          <div
            className={`adm-drop${over ? " over" : ""}${errors.images ? " bad" : ""}`}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); addImages(e.dataTransfer.files); }}
          >
            <i className="fas fa-cloud-arrow-up"></i>
            Drop images here or click to browse
            <div className="adm-hint">Up to {MAX_IMAGES} images · {MAX_IMG_MB}MB each · the first one is the cover</div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addImages(e.target.files); e.target.value = ""; }} />
          {errors.images && <span className="adm-err">{errors.images}</span>}

          {picked.length > 0 ? (
            <div className="adm-thumbs">
              {picked.map((p, i) => (
                <div className="adm-thumbwrap" key={p.url}>
                  <img src={p.url} alt={p.file.name} />
                  <button type="button" className="x" aria-label={`Remove ${p.file.name}`} onClick={() => removeImage(p.url)}>×</button>
                  {i === 0 ? <span className="cover">COVER</span> : <button type="button" className="cover" onClick={() => makeCover(p.url)}>Make cover</button>}
                </div>
              ))}
            </div>
          ) : current.length > 0 && (
            <div className="adm-thumbs">
              {current.map((src) => <div className="adm-thumbwrap" key={src}><img src={asset(src)} alt="" onError={onImgError} /></div>)}
            </div>
          )}
        </div>

        <div className="adm-field full">
          <label htmlFor="p-name">Name</label>
          <input id="p-name" className={`adm-in${errors.name ? " bad" : ""}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Oversized Cotton Hoodie" />
          {errors.name && <span className="adm-err">{errors.name}</span>}
        </div>

        <div className="adm-field">
          <label htmlFor="p-price">Price (R)</label>
          <input id="p-price" type="number" min="0" step="0.01" className={`adm-in${errors.price ? " bad" : ""}`} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="299.00" />
          {errors.price && <span className="adm-err">{errors.price}</span>}
        </div>

        <div className="adm-field">
          <label htmlFor="p-available">Available (quantity)</label>
          <input id="p-available" type="number" min="0" step="1" className={`adm-in${errors.available ? " bad" : ""}`} value={available} onChange={(e) => setAvailable(e.target.value)} placeholder="25" />
          {errors.available && <span className="adm-err">{errors.available}</span>}
        </div>

        <div className="adm-field">
          <label htmlFor="p-brand">Brand</label>
          <select id="p-brand" className={`adm-sel${errors.brand ? " bad" : ""}`} value={brand} onChange={(e) => pickBrand(e.target.value)}>
            <option value="">Choose a brand</option>
            {brandOptions.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          {!brands.length && <span className="adm-hint">No brands yet. Add one under “New brand” first.</span>}
          {errors.brand && <span className="adm-err">{errors.brand}</span>}
        </div>

        <div className="adm-field">
          <label htmlFor="p-sub">Sub</label>
          <input id="p-sub" list="adm-product-subs" className={`adm-in${errors.sub ? " bad" : ""}`} value={sub} onChange={(e) => setSub(e.target.value)} placeholder="Pick or type a new one" />
          <datalist id="adm-product-subs">{subs.map((s) => <option key={s} value={s} />)}</datalist>
          {errors.sub && <span className="adm-err">{errors.sub}</span>}
        </div>

        <div className="adm-field full">
          <label htmlFor="p-sizes">Available sizes</label>
          <ChipPicker id="p-sizes" value={sizes} onChange={setSizes} presets={SIZE_PRESETS} placeholder="Other size? Type it and press Enter" bad={errors.sizes} />
          {errors.sizes && <span className="adm-err">{errors.sizes}</span>}
        </div>

        <div className="adm-field full">
          <label htmlFor="p-colors">Colors</label>
          <ChipPicker id="p-colors" value={colors} onChange={setColors} presets={COLOR_PRESETS} placeholder="Other color? Type it and press Enter" bad={errors.colors} />
          {errors.colors && <span className="adm-err">{errors.colors}</span>}
        </div>

        <div className="adm-field full" style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
          <button className="adm-btn" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create product"}</button>
          <button type="button" className="adm-btn ghost" onClick={onCancel}>Cancel</button>
        </div>
      </form>

      <aside className="adm-preview">
        <p className="mono adm-hint">LIVE PREVIEW</p>
        <div className="adm-pcard">
          <div className="im"><img src={cover} alt="" onError={onImgError} /></div>
          <div className="bd">
            <div className="ct">{[brand || "Brand", sub || "Sub"].join(" · ")}</div>
            <div className="nm">{name || "Product name"}</div>
            <div className="pr">{money(price)}</div>
            <div className="adm-hint">{sizes.join(", ") || "Sizes"} · {colors.join(", ") || "Colors"}</div>
          </div>
        </div>
      </aside>
    </div>
  );
}
