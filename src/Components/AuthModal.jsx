import { useState, useEffect, useRef } from "react";

const API = import.meta.env.VITE_API_URL;

const EMPTY = { firstName: "", lastName: "", email: "", password: "", confirmPassword: "" };

const TABS = [
  { id: "login", label: "Sign In" },
  { id: "signup", label: "Sign Up" },
];

const styles = `
.auth-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.85); backdrop-filter: blur(8px); z-index: 1250; display: flex; align-items: center; justify-content: center; padding: 20px; }
.auth-box { position: relative; width: 100%; max-width: 420px; max-height: 90vh; overflow-y: auto; background: var(--card-bg); border: 1px solid #2A2A28; border-radius: 12px; padding: 56px 32px 32px; animation: modalIn 0.3s ease; }
.auth-tabs { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid #2A2A28; margin-bottom: 24px; }
.auth-tab { background: none; border: none; border-bottom: 2px solid transparent; margin-bottom: -1px; padding: 0 0 12px; color: var(--muted); font-family: var(--font-display); font-size: 24px; letter-spacing: 0.04em; cursor: pointer; transition: color 0.2s, border-color 0.2s; }
.auth-tab.active { color: var(--volt); border-bottom-color: var(--volt); }
.auth-notice { font-size: 13px; color: var(--cream); margin-bottom: 18px; }
.auth-form { display: flex; flex-direction: column; gap: 14px; }
.auth-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.auth-field { display: flex; flex-direction: column; gap: 6px; font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); min-width: 0; }
.auth-field input { width: 100%; padding: 11px 14px; background: var(--ink); border: 1px solid #2A2A28; border-radius: 6px; color: var(--cream); font-family: var(--font-body); font-size: 16px; outline: none; transition: border-color 0.2s; }
.auth-field input:focus { border-color: var(--volt); }
.auth-show { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--muted); cursor: pointer; }
.auth-show input { accent-color: var(--volt); }
.auth-error { font-size: 13px; color: var(--ember); }
.auth-form .modal-add-btn { margin-top: 6px; }
.auth-form .modal-add-btn:disabled { opacity: 0.6; cursor: wait; }
@media (max-width: 480px) { .auth-box { padding: 56px 20px 24px; } .auth-row { grid-template-columns: 1fr; } }
`;

export const AuthModal = ({ notice, onClose, onAuthenticated }) => {
  const [tab, setTab] = useState("login");
  const [form, setForm] = useState(EMPTY);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  const pressedOutside = useRef(false);

  // cancel any in-flight request if the modal is closed
  useEffect(() => () => request.current?.abort(), []);

  const isSignup = tab === "signup";

  const field = (name) => ({
    name,
    value: form[name],
    required: true,
    onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
  });

  const switchTab = (next) => {
    if (next === tab || busy) return;
    setTab(next);
    setError("");
    setInfo("");
    setForm((f) => ({ ...EMPTY, email: f.email }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    setInfo("");

    const email = form.email.trim();
    const { password } = form;

    if (isSignup && password !== form.confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    const body = isSignup
      ? { firstName: form.firstName.trim(), lastName: form.lastName.trim(), email, password }
      : { email, password };

    request.current = new AbortController();
    setBusy(true);
    try {
      const res = await fetch(`${API}/${isSignup ? "signup" : "login"}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: request.current.signal,
      });
      const data = await res.json();

      if (!data.status) {
        setError(data.reason || "That didn't work. Please check your details.");
      } else if (data.token) {
        onAuthenticated(data.token);
      } else if (isSignup) {
        // account created but no token returned, so ask them to sign in
        setTab("login");
        setForm({ ...EMPTY, email });
        setInfo("Account created. Sign in to continue.");
      } else {
        setError("Sign in failed. Please try again.");
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error(err);
        setError("Something went wrong. Please try again later.");
      }
    } finally {
      setBusy(false);
    }
  };

  const passwordType = showPassword ? "text" : "password";

  return (
    <div
      className="auth-overlay"
      // only close when the press AND release are both outside the box
      onMouseDown={(e) => { pressedOutside.current = e.target === e.currentTarget; }}
      onClick={(e) => pressedOutside.current && e.target === e.currentTarget && onClose()}
    >
      <style>{styles}</style>
      <div className="auth-box" role="dialog" aria-modal="true" aria-label="Sign in or sign up">
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
          <i className="fas fa-times"></i>
        </button>

        <div className="auth-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`auth-tab${tab === t.id ? " active" : ""}`}
              onClick={() => switchTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(info || notice) && <p className="auth-notice" role="status">{info || notice}</p>}

        {/* key remounts the form on tab change so autoFocus runs again */}
        <form className="auth-form" key={tab} onSubmit={submit}>
          {isSignup && (
            <div className="auth-row">
              <label className="auth-field">
                First name
                <input {...field("firstName")} autoComplete="given-name" autoFocus />
              </label>
              <label className="auth-field">
                Last name
                <input {...field("lastName")} autoComplete="family-name" />
              </label>
            </div>
          )}
          <label className="auth-field">
            Email
            <input {...field("email")} type="email" autoComplete="email" autoFocus={!isSignup} />
          </label>
          <label className="auth-field">
            Password
            <input
              {...field("password")}
              type={passwordType}
              autoComplete={isSignup ? "new-password" : "current-password"}
              minLength={isSignup ? 8 : undefined}
            />
          </label>
          {isSignup && (
            <label className="auth-field">
              Confirm password
              <input {...field("confirmPassword")} type={passwordType} autoComplete="new-password" />
            </label>
          )}

          <label className="auth-show">
            <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
            Show password
          </label>

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button type="submit" className="modal-add-btn" disabled={busy}>
            {busy ? "Please wait…" : isSignup ? "Create Account" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;
