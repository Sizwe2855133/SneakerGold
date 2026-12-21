import { useState, useRef } from "react";
import { api, money } from "./api";

// Small CSV parser (handles quoted fields, escaped quotes, CRLF)
function parseCSV(text) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); cur = ""; rows.push(row); row = [];
    } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const HEADER_ALIASES = { title: "name", quantity: "available", qty: "available", size: "sizes", color: "colors", colour: "colors", colours: "colors", image: "images" };

/* several values in one cell are separated with | */
const split = (s) => String(s || "").split("|").map((x) => x.trim()).filter(Boolean);
const isUrl = (s) => /^(https?:)?\/\//.test(s);

function csvToProducts(text) {
  const [head, ...body] = parseCSV(text.replace(/^\uFEFF/, "")); // Excel adds a BOM
  if (!head) return [];
  const keys = head.map((h) => { const k = h.trim().toLowerCase(); return HEADER_ALIASES[k] || k; });
  return body.map((cells, i) => {
    const r = {};
    keys.forEach((k, idx) => { r[k] = (cells[idx] ?? "").trim(); });
    return {
      row: i + 2,
      data: {
        name: r.name || "", price: r.price || "", available: r.available || "",
        sizes: split(r.sizes), colors: split(r.colors),
        brand: r.brand || "", sub: r.sub || "", images: split(r.images),
      },
    };
  });
}

const rowErrors = (d, brandNames, fileNames) => {
  const errors = [];
  if (!d.name) errors.push("name missing");
  if (!(Number(d.price) > 0)) errors.push("price invalid");
  if (d.available === "" || !Number.isInteger(Number(d.available)) || Number(d.available) < 0) errors.push("available invalid");
  if (!d.sizes.length) errors.push("sizes missing");
  if (!d.colors.length) errors.push("colors missing");
  if (!brandNames.has(d.brand)) errors.push(d.brand ? "unknown brand" : "brand missing");
  if (!d.sub) errors.push("sub missing");
  if (!d.images.length) errors.push("images missing");
  const missing = d.images.filter((n) => !isUrl(n) && !fileNames.has(n));
  if (missing.length) errors.push(`not selected: ${missing.join(", ")}`);
  return errors;
};

const TEMPLATE = 'name,price,available,sizes,colors,brand,sub,images\n"Oversized Hoodie",499.00,20,S|M|L,Black|Grey,Nike,Tops,hoodie-front.jpg|hoodie-back.jpg\n';

export function BulkImport({ brands, onDone, onError }) {
  const [rows, setRows] = useState([]);
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const csvRef = useRef(null);
  const imgRef = useRef(null);

  const brandNames = new Set(brands.map((b) => b.name));
  const fileNames = new Set(images.map((f) => f.name));
  const checked = rows.map((r) => ({ ...r, errors: rowErrors(r.data, brandNames, fileNames) }));
  const valid = checked.filter((r) => !r.errors.length);

  const readCSV = async (f) => { if (f) setRows(csvToProducts(await f.text())); };

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "products-template.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const submit = async () => {
    const fd = new FormData();
    fd.append("rows", JSON.stringify(valid.map((r) => r.data)));
    const used = new Set(valid.flatMap((r) => r.data.images));
    images.filter((f) => used.has(f.name)).forEach((f) => fd.append("images", f, f.name));
    setBusy(true);
    try {
      const data = await api("/admin/products/bulk", { method: "POST", body: fd });
      setRows([]); setImages([]);
      onDone(`Imported ${data?.created ?? valid.length} products`);
    } catch (err) { onError(err); } finally { setBusy(false); }
  };

  return (
    <div>
      <p className="adm-hint" style={{ marginBottom: 16, maxWidth: 640 }}>
        CSV columns: <code>name</code>, <code>price</code>, <code>available</code>, <code>sizes</code>, <code>colors</code>, <code>brand</code>, <code>sub</code>, <code>images</code>.
        Separate several sizes, colors or images with <code>|</code>. Images can be filenames (select the files below) or full URLs. Brands must already exist.
      </p>
      <div className="adm-toolbar">
        <button className="adm-btn ghost" onClick={() => csvRef.current?.click()}>1 · Choose CSV</button>
        <button className="adm-btn ghost" onClick={() => imgRef.current?.click()}>2 · Add images {images.length > 0 && `(${images.length})`}</button>
        <button className="adm-link" onClick={downloadTemplate}>Download template</button>
        <input ref={csvRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { readCSV(e.target.files?.[0]); e.target.value = ""; }} />
        <input ref={imgRef} type="file" accept="image/*" multiple hidden onChange={(e) => { setImages([...e.target.files]); e.target.value = ""; }} />
      </div>

      {checked.length === 0 ? (
        <div className="adm-empty">No CSV loaded yet.</div>
      ) : (
        <>
          <div className="adm-table-wrap" style={{ marginBottom: 16 }}>
            <table className="adm-table">
              <thead><tr><th>Row</th><th>Name</th><th>Brand</th><th>Price</th><th>Qty</th><th>Images</th><th>Status</th></tr></thead>
              <tbody>
                {checked.map(({ row, data, errors }) => (
                  <tr key={row}>
                    <td className="mono">{row}</td>
                    <td>{data.name}</td><td>{data.brand}</td>
                    <td>{money(data.price)}</td>
                    <td>{data.available}</td>
                    <td>{data.images.length}</td>
                    <td className={errors.length ? "adm-bad" : "adm-ok"}>{errors.length ? errors.join(", ") : "Ready"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="adm-btn" disabled={busy || valid.length === 0} onClick={submit}>
            {busy ? "Importing…" : `Import ${valid.length} of ${checked.length} products`}
          </button>
        </>
      )}
    </div>
  );
}
