import React, { useMemo, useState } from "react";
import { api } from "../lib/api.js";
import { setToken, setUser } from "../lib/auth.js";
import "./login.css";

export default function Login({ onLoggedIn }) {
  const [rolePick, setRolePick] = useState("ADMIN");
  const [email, setEmail] = useState("admin@demo.com");
  const [password, setPassword] = useState("Admin@12345");
  const [showPass, setShowPass] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const particles = useMemo(() => makeParticles(14), []);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const { token, user } = await api.login(email, password);
      setToken(token);
      setUser(user);
      onLoggedIn?.(user);
    } catch (e) {
      setErr(e.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ra-page">
      {/* Animated background particles */}
      <div className="ra-particles" aria-hidden="true">
        {particles.map((p) => (
          <span
            key={p.id}
            className="ra-particle"
            style={{
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
              opacity: p.opacity,
            }}
          />
        ))}
      </div>

      <div className="ra-shell">
        <div className="ra-left">
          <div className="ra-card ra-border-anim ra-glow-pulse">
            <img src="/logo.png" alt="Rebel Angels" className="ra-logo" />
            <h1 className="ra-title">Rebel Angels Scoring System</h1>
            <p className="ra-subtitle">
              Sign in as Admin / Judge / Participant
            </p>

            <form onSubmit={submit} className="ra-form">
              <label className="ra-label">Sign in as</label>
              <select
                className="ra-control"
                value={rolePick}
                onChange={(e) => {
                  const r = e.target.value;
                  setRolePick(r);

                  // Optional demo autofill — update these if you use different demo creds
                  if (r === "ADMIN") {
                    setEmail("admin@demo.com");
                    setPassword("Admin@12345");
                  }
                  if (r === "JUDGE") {
                    setEmail("judge1@demo.com");
                    setPassword("Judge@12345");
                  }
                  if (r === "PARTICIPANT") {
                    setEmail("child1@demo.com");
                    setPassword("Child@12345");
                  }
                }}
              >
                <option value="ADMIN">Admin</option>
                <option value="JUDGE">Judge</option>
                <option value="PARTICIPANT">Participant</option>
              </select>

              <label className="ra-label">Email</label>
              <input
                className="ra-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                autoComplete="username"
              />

              <label className="ra-label">Password</label>

              <div className="ra-password-wrap">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="ra-control ra-password-field"
                />

                <button
                  type="button"
                  className="ra-eye-btn"
                  onClick={() => setShowPass((s) => !s)}
                >
                  {showPass ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              <div className="ra-forgot-wrap">
                <button
                  type="button"
                  className="ra-forgot-btn"
                  onClick={() => alert("Forgot Password page coming soon")}
                >
                  Forgot Password?
                </button>
              </div>

              {err && <div className="ra-error">{err}</div>}

              <button type="submit" className="ra-submit" disabled={loading}>
                {loading ? (
                  <>
                    <span className="ra-spinner" /> Signing in...
                  </>
                ) : (
                  "Sign in"
                )}
              </button>

              <div className="ra-demo">
                Demo Admin: <b>admin@demo.com</b> / <b>Admin@12345</b>
              </div>
            </form>
          </div>
        </div>

        {/* Right side image (desktop only; CSS hides on mobile) */}
        <div className="ra-right">
          <div className="ra-image-frame">
            <img src="/loginside.jpg" alt="Gymnastics" className="ra-image" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* Icons */
function EyeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M3 3l18 18" stroke="currentColor" strokeWidth="2" />
      <path
        d="M10.6 5.2A9.9 9.9 0 0 1 12 5c6 0 9.5 7 9.5 7a17.6 17.6 0 0 1-3.2 4.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M6.2 6.2A17 17 0 0 0 2.5 12s3.5 7 9.5 7c1.2 0 2.3-.2 3.3-.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9.9 9.9A3 3 0 0 0 14.1 14.1"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

/* Helpers */
function makeParticles(n = 12) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    arr.push({
      id: i,
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: 6 + Math.random() * 18,
      dur: 10 + Math.random() * 14,
      delay: -(Math.random() * 10),
      opacity: 0.12 + Math.random() * 0.18,
    });
  }
  return arr;
}
