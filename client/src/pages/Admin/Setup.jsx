import React, { useEffect, useState } from "react";
import { api } from "../../lib/api.js";
import { UI } from "./ui.js";

export default function Setup() {
  const [groups, setGroups] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const [gName, setGName] = useState("");
  const [gLevel, setGLevel] = useState("");

  const [aName, setAName] = useState("");
  const [aMax, setAMax] = useState(10);

  async function load() {
    setLoading(true);
    try {
      const [gs, as] = await Promise.all([api.groups(), api.activities()]);
      setGroups(gs || []);
      setActivities(as || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function addGroup() {
    if (!gName.trim()) return;
    await api.createGroup({ name: gName.trim(), level: gLevel.trim() || "" });
    setGName(""); setGLevel("");
    load();
  }

  async function editGroup(g) {
    const name = prompt("Group name", g.name);
    if (name == null) return;
    const level = prompt("Level (optional)", g.level || "");
    if (level == null) return;
    await api.updateGroup(g._id, { name, level });
    load();
  }

  async function deleteGroup(id) {
    if (!confirm("Delete this group?")) return;
    await api.deleteGroup(id);
    load();
  }

  async function addActivity() {
    if (!aName.trim()) return;
    await api.createActivity({ name: aName.trim(), maxScore: Number(aMax || 10) });
    setAName(""); setAMax(10);
    load();
  }

  async function editActivity(a) {
    const name = prompt("Activity name", a.name);
    if (name == null) return;
    const maxScore = prompt("Max point", String(a.maxScore ?? 10));
    if (maxScore == null) return;
    await api.updateActivity(a._id, { name, maxScore: Number(maxScore) });
    load();
  }

  async function deleteActivity(id) {
    if (!confirm("Delete this activity?")) return;
    await api.deleteActivity(id);
    load();
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* GROUPS */}
      <section style={UI.card}>
        <Header title="Groups" subtitle="Create / Edit / Delete groups (level optional)" total={groups.length} />

        <div style={{ ...UI.row, marginTop: 12, marginBottom: 14 }}>
          <input style={{ ...UI.input, flex: 1, minWidth: 240 }} placeholder="Group name" value={gName} onChange={(e) => setGName(e.target.value)} />
          <input style={{ ...UI.input, flex: 1, minWidth: 240 }} placeholder="Level (optional)" value={gLevel} onChange={(e) => setGLevel(e.target.value)} />
          <button style={UI.btnPrimary} onClick={addGroup} disabled={!gName.trim() || loading}>
            + Add
          </button>
        </div>

        <div style={tableWrap}>
          <div style={{ ...UI.thead, ...gridCols }}>
            <div>Name</div>
            <div>Level</div>
            <div style={{ textAlign: "right" }}>Actions</div>
          </div>

          {groups.map((g) => (
            <div key={g._id} style={{ ...UI.trow, ...gridCols }}>
              <div style={{ fontWeight: 900 }}>{g.name}</div>
              <div style={{ opacity: 0.75, textTransform: "uppercase" }}>{g.level || "—"}</div>
              <div style={actions}>
                <button style={UI.btnGhost} onClick={() => editGroup(g)}>Edit</button>
                <button style={UI.btnDanger} onClick={() => deleteGroup(g._id)}>Delete</button>
              </div>
            </div>
          ))}

          {!groups.length && <div style={UI.empty}>No groups yet. Create one above.</div>}
        </div>
      </section>

      {/* ACTIVITIES */}
      <section style={UI.card}>
        <Header title="Activities" subtitle="Create / Edit / Delete apparatus activities" total={activities.length} />

        <div style={{ ...UI.row, marginTop: 12, marginBottom: 14 }}>
          <input style={{ ...UI.input, flex: 1, minWidth: 260 }} placeholder="Activity name (Vault, Bar...)" value={aName} onChange={(e) => setAName(e.target.value)} />
          <input style={{ ...UI.input, width: 140, minWidth: 140 }} type="number" min="1" value={aMax} onChange={(e) => setAMax(e.target.value)} />
          <button style={UI.btnPrimary} onClick={addActivity} disabled={!aName.trim() || loading}>
            + Add
          </button>
        </div>

        <div style={tableWrap}>
          <div style={{ ...UI.thead, ...gridCols }}>
            <div>Name</div>
            <div>Max</div>
            <div style={{ textAlign: "right" }}>Actions</div>
          </div>

          {activities.map((a) => (
            <div key={a._id} style={{ ...UI.trow, ...gridCols }}>
              <div style={{ fontWeight: 950, textTransform: "uppercase" }}>{a.name}</div>
              <div style={{ opacity: 0.8 }}>{a.maxScore ?? 10}</div>
              <div style={actions}>
                <button style={UI.btnGhost} onClick={() => editActivity(a)}>Edit</button>
                <button style={UI.btnDanger} onClick={() => deleteActivity(a._id)}>Delete</button>
              </div>
            </div>
          ))}

          {!activities.length && <div style={UI.empty}>No activities yet. Create one above.</div>}
        </div>
      </section>
    </div>
  );
}

function Header({ title, subtitle, total }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
      <div>
        <h3 style={UI.h3}>{title}</h3>
        <div style={UI.sub}>{subtitle}</div>
      </div>
      <div style={pill}>Total: {total}</div>
    </div>
  );
}

/* ✅ FIX: keep table inside card, prevent huge empty spacing */
const tableWrap = {
  ...UI.table,
  width: "100%",
  maxWidth: "100%",
  overflowX: "auto"
};

/* ✅ FIX: responsive columns instead of spreading to edges */
const gridCols = {
  gridTemplateColumns: "2fr 1fr auto",
  columnGap: 16
};

/* ✅ FIX: keep action buttons aligned and not floating far away */
const actions = {
  display: "flex",
  justifyContent: "flex-end",
  gap: 8,
  flexWrap: "wrap",
  minWidth: 180
};

const pill = {
  padding: "8px 12px",
  borderRadius: 999,
  background: "rgba(255,241,242,0.70)",
  border: "1px solid rgba(225,29,46,0.25)",
  fontWeight: 950,
  fontSize: 12,
  color: UI.RED
};
