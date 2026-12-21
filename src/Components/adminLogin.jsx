import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "./api";
import { styles, useAdminFonts } from "./adminStyles";

export const AdminLogin = () => {
  useAdminFonts();
  const navigate = useNavigate();
  const [login, setLogin] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // already signed in? go straight to the dashboard
  useEffect(() => {
    let alive = true;
    api("/admin/me").then(() => { if (alive) navigate("/admin", { replace: true }); }).catch(() => {});
    return () => { alive = false; };
  }, [navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(login) });
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.status === 401 ? "Wrong email or password." : err.message);
      setBusy(false);
    }
  };

  return (
    <div className="adm"><style>{styles}</style>
      <form className="adm-login" onSubmit={submit}>
        <div className="disp adm-logo" style={{ fontSize: 44, marginBottom: 6 }}>WHOLE<em>LOT</em></div>
        <p className="adm-hint" style={{ marginBottom: 28 }}>Store admin — sign in to manage products.</p>
        <div className="adm-field"><label htmlFor="l-email">Email</label>
          <input id="l-email" type="email" className="adm-in" autoComplete="username" value={login.email} onChange={(e) => setLogin({ ...login, email: e.target.value })} required /></div>
        <div className="adm-field"><label htmlFor="l-pw">Password</label>
          <input id="l-pw" type="password" className="adm-in" autoComplete="current-password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} required /></div>
        {error && <p className="adm-err" style={{ marginBottom: 12 }}>{error}</p>}
        <button className="adm-btn" style={{ width: "100%" }} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
};

export default AdminLogin;