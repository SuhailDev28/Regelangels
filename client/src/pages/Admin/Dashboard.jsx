import React, { useMemo, useState } from "react";

import Judges from "./Judges.jsx";
import Participants from "./Participants.jsx";
import Assignments from "./Assignments.jsx";
import Leaderboard from "./Leaderboard.jsx";
import Awards from "./Awards.jsx";
import Setup from "./Setup.jsx";

const RED = "#e11d2e";

export default function AdminDashboard({ onLogout }) {
  const [tab, setTab] = useState("setup");

  const Active = useMemo(() => {
    if (tab === "setup") return Setup;
    if (tab === "participants") return Participants;
    if (tab === "judges") return Judges;
    if (tab === "assignments") return Assignments;
    if (tab === "leaderboard") return Leaderboard;
    if (tab === "awards") return Awards;
    return Setup;
  }, [tab]);

  return (
    <div style={page}>
      {/* Top Bar */}
      <div style={topBar}>
        <div style={brand}>
          <div style={logoWrap}>
            <img src="/logo.png" alt="Rebel Angels" style={logo} />
          </div>

          <div>
            <div style={title}>Admin Panel</div>
            <div style={subtitle}>Rebel Angels · Gymnastics Scoring</div>
          </div>
        </div>

        <button onClick={onLogout} style={logoutBtn}>
          Logout
        </button>
      </div>

      {/* Tabs */}
      <div style={tabsCard}>
        <div style={tabsRow}>
          <Tab label="Setup" icon="⚙️" active={tab === "setup"} onClick={() => setTab("setup")} />
          <Tab label="Participants" icon="👥" active={tab === "participants"} onClick={() => setTab("participants")} />
          <Tab label="Judges" icon="👨‍⚖️" active={tab === "judges"} onClick={() => setTab("judges")} />
          <Tab label="Assignments" icon="🧩" active={tab === "assignments"} onClick={() => setTab("assignments")} />
          <Tab label="Leaderboard" icon="🏆" active={tab === "leaderboard"} onClick={() => setTab("leaderboard")} />
          <Tab label="Awards" icon="🎖️" active={tab === "awards"} onClick={() => setTab("awards")} />
        </div>
      </div>

      {/* Content */}
      <div style={contentCard}>
        <Active />
      </div>
    </div>
  );
}

function Tab({ label, icon, active, onClick }) {
  return (
    <button type="button" onClick={onClick} style={tabBtn(active)}>
      <span style={{ fontSize: 16 }}>{icon}</span>
      <span style={{ fontWeight: 900 }}>{label}</span>
      <span style={underline(active)} />
    </button>
  );
}

/* ---------------- styles ---------------- */

const page = {
  minHeight: "100vh",
  padding: 20,
  fontFamily: "system-ui",
  maxWidth: 1250,
  margin: "0 auto",
  background:
    "radial-gradient(1200px 500px at 20% 0%, rgba(225,29,46,0.10), transparent 60%), radial-gradient(900px 400px at 90% 10%, rgba(17,24,39,0.08), transparent 55%)"
};

const topBar = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 14,
  flexWrap: "wrap",
  marginBottom: 14
};

const brand = { display: "flex", alignItems: "center", gap: 14 };

const logoWrap = {
  width: 64,
  height: 64,
  borderRadius: 18,
  background: "rgba(255,255,255,0.85)",
  border: "1px solid rgba(255,255,255,0.7)",
  boxShadow: "0 18px 40px rgba(17,24,39,0.10)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  backdropFilter: "blur(10px)"
};

const logo = { height: 46, width: "auto" };

const title = { fontSize: 22, fontWeight: 950, lineHeight: 1.1 };
const subtitle = { fontSize: 12, opacity: 0.7, marginTop: 4 };

const logoutBtn = {
  padding: "10px 14px",
  borderRadius: 14,
  border: "1px solid rgba(17,24,39,0.12)",
  background: "rgba(255,255,255,0.85)",
  backdropFilter: "blur(10px)",
  cursor: "pointer",
  fontWeight: 900,
  transition: "transform 120ms ease"
};

const tabsCard = {
  background: "rgba(255,255,255,0.75)",
  border: "1px solid rgba(17,24,39,0.08)",
  borderRadius: 22,
  padding: 10,
  backdropFilter: "blur(12px)",
  boxShadow: "0 18px 45px rgba(17,24,39,0.08)",
  marginBottom: 14
};

const tabsRow = { display: "flex", gap: 10, flexWrap: "wrap" };

const tabBtn = (active) => ({
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: 8,
  padding: "10px 14px",
  borderRadius: 16,
  border: active ? "1px solid rgba(225,29,46,0.25)" : "1px solid rgba(17,24,39,0.10)",
  background: active ? "rgba(255,241,242,0.95)" : "rgba(255,255,255,0.9)",
  color: active ? RED : "#111827",
  cursor: "pointer",
  fontWeight: 900,
  transition: "transform 120ms ease, box-shadow 120ms ease, background 120ms ease",
  boxShadow: active ? "0 14px 28px rgba(225,29,46,0.12)" : "none",
  overflow: "hidden"
});

const underline = (active) => ({
  position: "absolute",
  left: 12,
  right: 12,
  bottom: 7,
  height: 3,
  borderRadius: 999,
  background: RED,
  transform: active ? "scaleX(1)" : "scaleX(0)",
  transformOrigin: "left",
  transition: "transform 180ms ease"
});

const contentCard = {
  background: "rgba(255,255,255,0.92)",
  border: "1px solid rgba(17,24,39,0.08)",
  borderRadius: 24,
  padding: 16,
  boxShadow: "0 18px 55px rgba(17,24,39,0.08)",
  backdropFilter: "blur(10px)"
};
