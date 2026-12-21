import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

const API = import.meta.env.VITE_API_URL;

export const Verify = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token"); // reads /verify?token=...
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const sent = useRef(false); // StrictMode runs effects twice in development

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;

    if (!token) {
      setError("This link is missing its token.");
      return;
    }

    fetch(`${API}/verify?token=${encodeURIComponent(token)}`, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.status) {
          localStorage.setItem("UserToken",JSON.stringify(data.token))
          navigate("/", { replace: true });
        } else {
          setError(data.reason || "This link is invalid or has expired.");
        }
      })
      .catch((err) => {
        console.error(err);
        setError("Something went wrong while verifying your email. Please try again.");
      });
  }, [token, navigate]);

  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 24, textAlign: "center", background: "#0C0C0C", color: "#F7F4EF", fontFamily: "Outfit, sans-serif" }}>
      <p role="status">{error || "Verifying your account…"}</p>
      {error && <Link to="/" style={{ color: "#D4FF00" }}>Back to the store</Link>}
    </main>
  );
};

export default Verify;