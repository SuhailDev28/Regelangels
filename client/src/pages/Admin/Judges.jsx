import React, { useEffect, useState } from "react";
import { api } from "../../lib/api.js";
import { UI } from "./ui.js";

export default function Judges() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("Judge@12345");

  async function load() {
    setLoading(true);
    try {
      const js = await api.judges();
      setItems(js || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function add() {
    if (!email.trim()) return;
    await api.createUser({
      name: name.trim() || "Judge",
      email: email.trim(),
      password,
      role: "JUDGE"
    });
    setName(""); setEmail(""); setPassword("Judge@12345");
    load();
  }

  async function edit(j) {
    const userId = j.userId?._id || j._id; // depending your backend response
    const newName = prompt("Judge name", j.userId?.name || j.name || "");
    if (newName == null) return;
    await api.updateUser(userId, { name: newName.trim() });
    load();
  }

  async function del(j) {
    const userId = j.userId?._id || j._id;
    if (!confirm("Deactivate this judge user?")) return;
    await api.deactivateUser(userId);
    load();
  }

  return (
    <section style={UI.card}>
      <Header title="Judges" subtitle="Create judge accounts (role: JUDGE)" total={items.length} />

      <div style={{ ...UI.row, marginTop: 12, marginBottom: 12 }}>
        <input style={UI.input} placeholder="Judge name" value={name} onChange={(e) => setName(e.target.value)} />
        <input style={UI.input} placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input style={UI.input} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button style={UI.btnPrimary} onClick={add} disabled={loading || !email.trim()}>+ Add</button>
      </div>

      <div style={UI.table}>
        <div style={{ ...UI.thead, gridTemplateColumns: "1fr 1.3fr 220px" }}>
          <div>Name</div><div>Email</div><div style={{ textAlign: "right" }}>Actions</div>
        </div>

        {items.map((j) => (
          <div key={j._id} style={{ ...UI.trow, gridTemplateColumns: "1fr 1.3fr 220px" }}>
            <div style={{ fontWeight: 900 }}>{j.userId?.name || j.name || "-"}</div>
            <div style={{ opacity: 0.75 }}>{j.userId?.email || j.email || "-"}</div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button style={UI.btnGhost} onClick={() => edit(j)}>Edit</button>
              <button style={UI.btnDanger} onClick={() => del(j)}>Deactivate</button>
            </div>
          </div>
        ))}

        {!items.length && <div style={UI.empty}>No judges yet. Create one above.</div>}
      </div>
    </section>
  );
}

function Header({ title, subtitle, total }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
      <div>
        <h3 style={UI.h3}>{title}</h3>
        <div style={UI.sub}>{subtitle}</div>
      </div>
      <div style={pill}>Total: {total}</div>
    </div>
  );
}

const pill = {
  padding: "8px 12px",
  borderRadius: 999,
  background: "rgba(255,241,242,0.70)",
  border: "1px solid rgba(225,29,46,0.25)",
  fontWeight: 950,
  fontSize: 12,
  color: UI.RED
};
