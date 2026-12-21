import { useEffect, useState } from "react";
import dayjs from "dayjs";

const API = import.meta.env.VITE_API_URL;
const FONT = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap";

const money = (n) => `R${Number(n || 0).toFixed(2)}`;
const readJSON = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

// Colour can be a string, a JSON string, a comma list or an array
const listOf = (value) => {
  let v = value;
  if (typeof v === "string") { try { v = JSON.parse(v); } catch { v = v.split(","); } }
  return [].concat(v ?? []).map((x) => String(x).trim()).filter(Boolean);
};

const statusClass = (s) => String(s ?? "").toLowerCase().replace(/[^a-z]+/g, "-");

const styles = `
*,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
:root{--ink:#fff;--cream:#121317;--volt:#2138e0;--ember:#c92a10;--muted:#62656d;--border:#e3e4e8;--card-bg:#f4f5f7;--font-display:'Archivo',sans-serif;--font-body:'Archivo',sans-serif;--ok:#15803d;--warn:#b45309}
body{background:var(--ink);color:var(--cream);font-family:var(--font-body);line-height:1.5;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
:focus-visible{outline:2px solid var(--volt);outline-offset:2px}
.o-header{position:sticky;top:0;z-index:10;background:rgba(255,255,255,.92);backdrop-filter:saturate(1.4) blur(12px);-webkit-backdrop-filter:saturate(1.4) blur(12px);border-bottom:1px solid var(--border);padding:14px 4%;display:flex;justify-content:space-between;align-items:center;gap:12px}
.o-logo,.o-title,.o-id{font-family:var(--font-display);font-stretch:125%;font-weight:850;line-height:1.05;letter-spacing:-.01em}
.o-logo{font-size:24px}
.o-back{font-size:13px;font-weight:600;padding:8px 14px;border-radius:99px;transition:background .2s}
.o-back:hover{background:var(--card-bg)}
.o-wrap{max-width:860px;margin:0 auto;padding:40px 4% 72px}
.o-title{font-size:clamp(28px,4vw,40px);margin-bottom:6px}
.o-sub{color:var(--muted);margin-bottom:28px}
.o-list{display:flex;flex-direction:column;gap:20px}
.o-card{border:1px solid var(--border);border-radius:16px;overflow:hidden;background:#fff}
.o-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px 20px;padding:18px 22px;background:var(--card-bg)}
.o-id{font-size:18px}
.o-date{color:var(--muted);font-size:13px;margin-top:2px}
.o-status{font-size:12px;font-weight:700;padding:4px 12px;border-radius:99px;background:#fff;border:1px solid var(--border);text-transform:capitalize}
.o-status.paid,.o-status.delivered,.o-status.completed{color:var(--ok);border-color:rgba(21,128,61,.3);background:rgba(21,128,61,.07)}
.o-status.pending,.o-status.processing,.o-status.shipped{color:var(--warn);border-color:rgba(180,83,9,.3);background:rgba(180,83,9,.07)}
.o-status.cancelled,.o-status.failed{color:var(--ember);border-color:rgba(201,42,16,.3);background:rgba(201,42,16,.07)}
.o-items{list-style:none;padding:6px 22px}
.o-item{display:flex;justify-content:space-between;gap:16px;padding:14px 0;border-bottom:1px solid var(--border)}
.o-item:last-child{border-bottom:0}
.o-name{font-weight:600}
.o-meta{color:var(--muted);font-size:13px;margin-top:2px}
.o-colors{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.o-colors span{font-size:12px;font-weight:600;padding:3px 10px;border-radius:99px;background:var(--card-bg)}
.o-line{font-weight:700;white-space:nowrap}
.o-foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;padding:18px 22px;border-top:1px solid var(--border)}
.o-sums{font-size:14px;color:var(--muted);display:flex;flex-direction:column;gap:2px}
.o-sums b{color:var(--cream);font-size:18px;font-weight:800}
.o-btn{display:inline-block;background:var(--volt);color:#fff;border-radius:99px;padding:12px 24px;font-weight:700;font-size:14px;transition:background .2s}
.o-btn:hover{background:#1a2cb8}
.o-note{text-align:center;color:var(--muted);padding:56px 0}
.o-note .o-btn{margin-top:16px}
.o-skel{height:190px;border-radius:16px;background:linear-gradient(100deg,var(--card-bg) 30%,#fff 50%,var(--card-bg) 70%);background-size:200% 100%;animation:o-shimmer 1.4s linear infinite}
@keyframes o-shimmer{to{background-position:-200% 0}}
@media(prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}
@media(max-width:560px){.o-top,.o-items,.o-foot{padding-left:16px;padding-right:16px}.o-item{flex-direction:column;gap:6px}}
`;

const Order = ({ order }) => {
  const items = Array.isArray(order.items) ? order.items : [];
  return (
    <article className="o-card">
      <div className="o-top">
        <div>
          <div className="o-id">Order #{order.order_id}</div>
          <div className="o-date">{order.ordered ? dayjs(order.ordered).format("DD MMM YYYY, HH:mm") : ""}</div>
        </div>
        {order.status && <span className={`o-status ${statusClass(order.status)}`}>{order.status}</span>}
      </div>

      <ul className="o-items">
        {items.map((item, i) => {
          const colors = listOf(item.color);
          const qty = Number(item.quantity ?? item.qty ?? 1);
          const price = Number(item.product?.price ?? item.price ?? 0);
          return (
            <li className="o-item" key={`${item.product?.id ?? item.id ?? "item"}-${i}`}>
              <div>
                <div className="o-name">{item.product?.name ?? item.name ?? "Item"}</div>
                <div className="o-meta">
                  {[item.size && `Size ${item.size}`, `Qty ${qty}`, `${money(price)} each`].filter(Boolean).join(" · ")}
                </div>
                {colors.length > 0 && (
                  <div className="o-colors" aria-label="Colours">
                    {colors.map((c) => <span key={c}>{c}</span>)}
                  </div>
                )}
              </div>
              <div className="o-line">{money(price * qty)}</div>
            </li>
          );
        })}
      </ul>

      <div className="o-foot">
        <div className="o-sums">
          <span>Delivery: {Number(order.delivery_cost) ? money(order.delivery_cost) : "Free"}</span>
          <b>Total: {money(order.total)}</b>
        </div>
        <a className="o-btn" href={`/order/${order.order_id}`}>View order</a>
      </div>
    </article>
  );
};

export const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!document.querySelector(`link[href="${FONT}"]`)) {
      document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONT }));
    }
  }, []);

  useEffect(() => {
    const token = readJSON("UserToken");
    if (!token) {
      setError("Sign in to see your orders.");
      setLoading(false);
      return;
    }

    const ctrl = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${API}/get-orders?token=${encodeURIComponent(token)}`, {
          credentials: "include",
          signal: ctrl.signal,
        });
        const data = await res.json();
        if (!data.status) throw new Error(data.reason || "Couldn’t load your orders.");
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message || "Something went wrong. Please try again later.");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, []);

  return (
    <div>
      <style>{styles}</style>
      <header className="o-header">
        <a href="/" className="o-logo">SneakerGold</a>
        <a href="/" className="o-back">Keep shopping</a>
      </header>

      <main className="o-wrap">
        <h1 className="o-title">Your orders</h1>
        <p className="o-sub">{!loading && !error && orders.length ? `${orders.length} order${orders.length === 1 ? "" : "s"}` : "Track what you’ve bought."}</p>

        {loading && (
          <div className="o-list" aria-hidden="true">
            <div className="o-skel" /><div className="o-skel" />
          </div>
        )}

        {!loading && error && <div className="o-note" role="alert">{error}<br /><a className="o-btn" href="/">Back to shop</a></div>}

        {!loading && !error && !orders.length && (
          <div className="o-note">You haven’t placed any orders yet.<br /><a className="o-btn" href="/">Shop sneakers</a></div>
        )}

        {!loading && !error && orders.length > 0 && (
          <div className="o-list">
            {orders.map((order, i) => <Order key={`${order.order_id}-${i}`} order={order} />)}
          </div>
        )}
      </main>
    </div>
  );
};

export default Orders;