import { useState, useEffect, useRef } from "react";
import { api, asset, onImgError, checkImage, FALLBACK_IMG, MAX_IMG_MB } from "./api";

export function BrandForm({ initial, subs, onSaved, onCancel, onError }) {
  const editing = Boolean(initial);
  const [name, setName] = useState(initial?.name ?? "");
  const [sub, setSub] = useState(initial?.sub ?? "");
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState(null);
  const [over, setOver] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pickLogo = (f) => {
    if (!f) return;
    const problem = checkImage(f);
    setErrors((e) => ({ ...e, logo: problem || undefined }));
    if (problem) return;
    setLogo(f);
    setPreview(URL.createObjectURL(f));
  };

  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = "Brand name is required.";
    if (!sub.trim()) e.sub = "Sub is required.";
    if (!editing && !logo) e.logo = "Add the brand logo.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    const fd = new FormData();
    fd.append("name", name.trim());
    fd.append("sub", sub.trim());
    if (logo) fd.append("logo", logo);
    setSaving(true);
    try {
      await api(editing ? `/admin/brands/${initial.id}` : "/admin/brands", { method: editing ? "PUT" : "POST", body: fd });
      onSaved(editing ? `Updated “${name.trim()}”` : `Created “${name.trim()}”`);
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  };

  const shownLogo = preview || (initial?.logo ? asset(initial.logo) : null);

  return (
    <div className="adm-grid">
      <form className="adm-form" onSubmit={submit} noValidate>
        <div className="adm-field full">
          <label>Brand logo {editing && "(leave empty to keep current)"}</label>
          <div
            className={`adm-drop${over ? " over" : ""}${errors.logo ? " bad" : ""}`}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); pickLogo(e.dataTransfer.files?.[0]); }}
          >
            <i className="fas fa-cloud-arrow-up"></i>
            {logo ? logo.name : "Drop the logo here or click to browse"}
            <div className="adm-hint">One image · up to {MAX_IMG_MB}MB · a transparent PNG looks best</div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pickLogo(e.target.files?.[0]); e.target.value = ""; }} />
          {errors.logo && <span className="adm-err">{errors.logo}</span>}
        </div>

        <div className="adm-field">
          <label htmlFor="b-name">Brand name</label>
          <input id="b-name" className={`adm-in${errors.name ? " bad" : ""}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Nike" />
          {errors.name && <span className="adm-err">{errors.name}</span>}
        </div>

        <div className="adm-field">
          <label htmlFor="b-sub">Sub</label>
          <input id="b-sub" list="adm-brand-subs" className={`adm-in${errors.sub ? " bad" : ""}`} value={sub} onChange={(e) => setSub(e.target.value)} placeholder="Pick or type a new one" />
          <datalist id="adm-brand-subs">{subs.map((s) => <option key={s} value={s} />)}</datalist>
          {errors.sub && <span className="adm-err">{errors.sub}</span>}
        </div>

        <div className="adm-field full" style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
          <button className="adm-btn" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create brand"}</button>
          <button type="button" className="adm-btn ghost" onClick={onCancel}>Cancel</button>
        </div>
      </form>

      <aside className="adm-preview">
        <p className="mono adm-hint">LIVE PREVIEW</p>
        <div className="adm-pcard">
          <div className="im logo"><img src={shownLogo || FALLBACK_IMG} alt="" onError={onImgError} /></div>
          <div className="bd">
            <div className="ct">{sub || "Sub"}</div>
            <div className="nm">{name || "Brand name"}</div>
          </div>
        </div>
      </aside>
    </div>
  );
}
