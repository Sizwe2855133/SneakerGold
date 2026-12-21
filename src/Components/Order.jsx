import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { PacmanLoader } from "react-spinners";
import "./Order.css";

const API = import.meta.env.VITE_API_URL;

const BAGS = {
  1: { time: "7-9 Business days", price: 59.95 },
  2: { time: "3-5 Business days", price: 109.95 },
};

const STEPS = [
  { id: "choose", label: "Partner" },
  { id: "stores", label: "Store" },
  { id: "type", label: "Speed" },
  { id: "summary", label: "Review" },
];

const rand = (n) => `R${Number(n).toFixed(2)}`;

const getToken = () => {
  try { return JSON.parse(localStorage.getItem("UserToken")); }
  catch { return null; }
};

const withToken = (path) => `${API}${path}?token=${encodeURIComponent(getToken() ?? "")}`;

// Google Places sends displayName as { text, languageCode }
const storeName = (s) => s.displayName?.text ?? s.displayName;

const getUserLocation = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Your browser does not support location"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy }),
      () => reject(new Error("We couldn't get your location. Please allow location access and try again.")),
      { timeout: 15000 }
    );
  });

const Steps = ({ current }) => {
  const active = STEPS.findIndex((s) => s.id === current);
  return (
    <ol className="order-steps">
      {STEPS.map((s, i) => (
        <li key={s.id} className={i <= active ? "is-done" : ""} aria-current={i === active ? "step" : undefined}>
          {s.label}
        </li>
      ))}
    </ol>
  );
};

export const Order = () => {
  const { order_id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [tab, setTab] = useState("choose");
  const [stores, setStores] = useState([]);
  const [delivery, setDelivery] = useState({ partner: "", store: "", storeName: "", type: "" });

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);

    fetch(withToken(`/get-order/${order_id}`), { credentials: "include", signal: ctrl.signal })
      .then((res) => res.json())
      .then((data) => {
        if (data.status) {
          setOrder([].concat(data.orders ?? [])[0] ?? null);
        } else if (data.reason === "NotAuthenticated") {
          window.location.href = "/login";
          return;
        } else {
          alert(data.reason);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        console.error(err);
        alert("Something went wrong. Try again later");
        setLoading(false);
      });

    return () => ctrl.abort();
  }, [order_id]);

  async function findNearestStore() {
    setLoading(true);
    try {
      // use the value returned here: state would not be updated yet
      const coordinates = await getUserLocation();

      const res = await fetch(withToken("/get-store"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(coordinates),
      });
      const data = await res.json();

      if (data.status) {
        setStores(data.stores ?? data.places ?? []);
        setDelivery((prev) => ({ ...prev, partner: "paxi" }));
        setTab("stores");
      } else if (data.reason === "NotAuthenticated") {
        window.location.href = "/login";
        return;
      } else {
        alert(data.reason || "Couldn't find stores. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert(err.message || "Something went wrong. Try again later");
    }
    setLoading(false);
  }

  function chooseStore(s) {
    setDelivery((prev) => ({ ...prev, store: s.googleMapsUri, storeName: storeName(s) }));
    setTab("type");
  }

  function chooseType(type) {
    setDelivery((prev) => ({ ...prev, type }));
    setTab("summary");
  }

  async function pay() {
    setPaying(true);
    try {
      const res = await fetch(withToken(`/complete/order/${order_id}`), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delivery }),
      });
      const data = await res.json();

      if (data.status) {
        window.location.href = data.payment_url;
        return;
      }
      if (data.reason === "NotAuthenticated") {
        window.location.href = "/login";
        return;
      }
      alert(data.reason || "Couldn't start payment. Please try again.");
    } catch (err) {
      console.error(err);
      alert("Something went wrong, please try again later");
    }
    setPaying(false);
  }

  if (loading)
    return (
      <div className="order-center">
        <PacmanLoader color="#36d7b7" size={40} />
      </div>
    );
  if (!order) return <div className="order-center"><p>Order not found.</p></div>;
  if (order.status !== "CREATED")
    return <div className="order-center"><p>Order status: <strong>{order.status}</strong></p></div>;

  const bag = BAGS[delivery.type];
  const itemsTotal = Number(order.TotalCostBeforeDelivery);

  return (
    <main className="order">
      <Steps current={tab} />

      <section className="order-card">
        {tab === "choose" && (
          <>
            <h2>Choose a delivery partner</h2>
            <p className="order-muted">We'll use your location to find stores near you.</p>
            <button className="order-option" onClick={findNearestStore}>
              <span>
                <strong>Paxi</strong>
                <small>Collect your parcel at a Pep store</small>
              </span>
              <span className="order-arrow" aria-hidden="true">›</span>
            </button>
          </>
        )}

        {tab === "stores" && (
          <>
            <h2>{stores.length ? "Choose a Pep store" : "No stores near you"}</h2>
            {stores.length > 0 && <p className="order-muted">Your parcel will be sent here.</p>}
            <div className="order-list">
              {stores.map((store, index) => (
                <button
                  key={store.googleMapsUri ?? index}
                  className="order-option"
                  onClick={() => chooseStore(store)}
                >
                  <span>
                    <strong>{storeName(store)}</strong>
                    {store.formattedAddress && <small>{store.formattedAddress}</small>}
                  </span>
                  <span className="order-arrow" aria-hidden="true">›</span>
                </button>
              ))}
            </div>
            <button className="order-back" onClick={() => setTab("choose")}>← Back</button>
          </>
        )}

        {tab === "type" && (
          <>
            <h2>Standard bag</h2>
            <p className="order-muted">Store-to-Store. Pick a delivery speed.</p>
            <div className="order-list">
              {Object.entries(BAGS).map(([type, option]) => (
                <button
                  key={type}
                  className={`order-option${delivery.type === Number(type) ? " is-selected" : ""}`}
                  onClick={() => chooseType(Number(type))}
                >
                  <span>
                    <strong>{option.time}</strong>
                    <small>Store-to-Store</small>
                  </span>
                  <span className="order-price">{rand(option.price)}</span>
                </button>
              ))}
            </div>
            <button className="order-back" onClick={() => setTab("stores")}>← Back</button>
          </>
        )}

        {tab === "summary" && bag && (
          <>
            <h2>Delivery summary</h2>
            <dl className="order-summary">
              <div><dt>Partner</dt><dd>Paxi</dd></div>
              <div>
                <dt>Store</dt>
                <dd>
                  <a href={delivery.store} target="_blank" rel="noreferrer">{delivery.storeName}</a>
                </dd>
              </div>
              <div><dt>Delivery time</dt><dd>{bag.time}</dd></div>
              <div><dt>Items</dt><dd>{rand(itemsTotal)}</dd></div>
              <div><dt>Delivery fee</dt><dd>{rand(bag.price)}</dd></div>
              <div className="order-total"><dt>Total</dt><dd>{rand(itemsTotal + bag.price)}</dd></div>
            </dl>
            <button className="order-pay" onClick={pay} disabled={paying}>
              {paying ? "Redirecting…" : `Complete checkout · ${rand(itemsTotal + bag.price)}`}
            </button>
            <button className="order-back" onClick={() => setTab("type")} disabled={paying}>← Back</button>
          </>
        )}
      </section>
    </main>
  );
};

export default Order;