import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api.js";
import { UI } from "./ui.js";

export default function Assignments() {
  const [judges, setJudges] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activities, setActivities] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [judgeUserId, setJudgeUserId] = useState("");
  const [groupIds, setGroupIds] = useState([]);
  const [activityIds, setActivityIds] = useState([]);

  const [editingId, setEditingId] = useState(""); // ✅ NEW
  const [gQuery, setGQuery] = useState("");
  const [aQuery, setAQuery] = useState("");
  const [showGroups, setShowGroups] = useState(true);
  const [showActivities, setShowActivities] = useState(true);

  async function refresh() {
    setLoading(true);
    try {
      const [j, g, a, asg] = await Promise.all([
        api.judges(),
        api.groups(),
        api.activities(),
        api.judgeAssignments()
      ]);
      setJudges(j || []);
      setGroups(g || []);
      setActivities(a || []);
      setAssignments(asg || []);

      if (!judgeUserId && (j?.[0]?.userId?._id || j?.[0]?._id)) {
        setJudgeUserId(j?.[0]?.userId?._id || j?.[0]?._id);
      }
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, []);

  function toggle(list, setList, id) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  function clearForm() {
    setEditingId("");
    setGroupIds([]);
    setActivityIds([]);
    setMsg("");
  }

  // ✅ EDIT: load assignment into form
  function startEdit(asg) {
    setEditingId(asg._id);

    // judgeUserId may be populated object or string
    setJudgeUserId(asg?.judgeUserId?._id || asg?.judgeUserId || "");

    // groupIds/activityIds may be populated objects or strings
    setGroupIds((asg.groupIds || []).map((g) => g?._id || g).filter(Boolean));
    setActivityIds((asg.activityIds || []).map((a) => a?._id || a).filter(Boolean));

    setMsg("Editing… make changes and click Save ✅");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save() {
    setMsg("");
    try {
      setLoading(true);

      // ✅ Backend expects these keys (your Zod)
      await api.assignJudge({ judgeUserId, groupIds, activityIds });

      await refresh();
      setEditingId("");
      setMsg("Saved ✅");
      setTimeout(() => setMsg(""), 2000);
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function remove(asgId) {
    if (!confirm("Delete this assignment?")) return;
    try {
      setLoading(true);
      await api.deleteAssignment(asgId);
      if (editingId === asgId) clearForm();
      await refresh();
      setMsg("Deleted ✅");
      setTimeout(() => setMsg(""), 2000);
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }

  const canSave = judgeUserId && groupIds.length && activityIds.length;

  const selectedGroups = useMemo(
    () => groups.filter((g) => groupIds.includes(g._id)),
    [groups, groupIds]
  );

  const selectedActivities = useMemo(
    () => activities.filter((a) => activityIds.includes(a._id)),
    [activities, activityIds]
  );

  const filteredGroups = useMemo(() => {
    const q = gQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) =>
      `${g.name} ${g.level || ""}`.toLowerCase().includes(q)
    );
  }, [groups, gQuery]);

  const filteredActivities = useMemo(() => {
    const q = aQuery.trim().toLowerCase();
    if (!q) return activities;
    return activities.filter((a) =>
      `${a.name} ${a.maxScore ?? ""}`.toLowerCase().includes(q)
    );
  }, [activities, aQuery]);

  return (
    <section style={UI.card}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h3 style={UI.h3}>Assignments</h3>
          <div style={UI.sub}>Choose a judge, then assign groups + activities.</div>
          {msg ? <div style={{ marginTop: 8, color: UI.RED, fontWeight: 900 }}>{msg}</div> : null}
          {editingId ? <div style={{ marginTop: 6, fontSize: 12, opacity: 0.75 }}>Editing ID: {editingId}</div> : null}
        </div>

        <div style={pill}>Total: {assignments.length}</div>
      </div>

      {/* TOP: Judge + Save */}
      <div style={{ ...UI.row, marginTop: 14, justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ minWidth: 280 }}>
            <div style={UI.lbl}>Judge</div>
            <select
              style={{ ...UI.input, width: "100%" }}
              value={judgeUserId}
              onChange={(e) => setJudgeUserId(e.target.value)}
            >
              <option value="">Select Judge</option>
              {judges.map((j) => (
                <option key={j._id} value={j?.userId?._id || j._id}>
                  {j?.name || j?.userId?.name || j?.email || j?.userId?.email || "—"}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 18 }}>
            <MiniStat label="Groups" value={groupIds.length} />
            <MiniStat label="Activities" value={activityIds.length} />
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
          {editingId ? (
            <button style={UI.btnGhost} onClick={clearForm} disabled={loading}>
              Cancel Edit
            </button>
          ) : (
            <button
              style={UI.btnGhost}
              onClick={() => { setGroupIds([]); setActivityIds([]); }}
              disabled={loading}
            >
              Clear
            </button>
          )}

          <button
            style={{ ...UI.btnPrimary, opacity: canSave && !loading ? 1 : 0.6 }}
            onClick={save}
            disabled={!canSave || loading}
          >
            {loading ? "Saving..." : editingId ? "Update" : "Save"}
          </button>
        </div>
      </div>

      {/* TWO PANELS */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
        <Panel
          title="Groups"
          subtitle="Select which groups the judge can see"
          query={gQuery}
          setQuery={setGQuery}
          open={showGroups}
          setOpen={setShowGroups}
          selected={selectedGroups}
          selectedCount={groupIds.length}
          rightHint={`${filteredGroups.length} available`}
        >
          {showGroups && (
            <div style={listBox}>
              {filteredGroups.map((g) => {
                const active = groupIds.includes(g._id);
                return (
                  <RowItem
                    key={g._id}
                    active={active}
                    title={g.name}
                    meta={g.level ? `Level: ${g.level}` : ""}
                    onClick={() => toggle(groupIds, setGroupIds, g._id)}
                  />
                );
              })}
              {!groups.length && <div style={UI.empty}>No groups yet. Add in Setup.</div>}
            </div>
          )}
        </Panel>

        <Panel
          title="Activities"
          subtitle="Select what this judge can score"
          query={aQuery}
          setQuery={setAQuery}
          open={showActivities}
          setOpen={setShowActivities}
          selected={selectedActivities}
          selectedCount={activityIds.length}
          rightHint={`${filteredActivities.length} available`}
        >
          {showActivities && (
            <div style={listBox}>
              {filteredActivities.map((a) => {
                const active = activityIds.includes(a._id);
                return (
                  <RowItem
                    key={a._id}
                    active={active}
                    title={a.name}
                    meta={`Max: ${a.maxScore ?? 10}`}
                    onClick={() => toggle(activityIds, setActivityIds, a._id)}
                  />
                );
              })}
              {!activities.length && <div style={UI.empty}>No activities yet. Add in Setup.</div>}
            </div>
          )}
        </Panel>
      </div>

      {/* EXISTING ASSIGNMENTS with Actions */}
      <div style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <h4 style={{ margin: 0, fontSize: 14, fontWeight: 950, color: "#111827" }}>
            Existing Assignments
          </h4>
          <div style={tinyPill}>Total: {assignments.length}</div>
        </div>

        <div style={{ ...UI.table, marginTop: 10, overflowX: "auto" }}>
          <div style={{ ...UI.thead, gridTemplateColumns: "1fr 1.2fr 1.6fr 220px" }}>
            <div>Judge</div>
            <div>Groups</div>
            <div>Activities</div>
            <div style={{ textAlign: "right" }}>Actions</div>
          </div>

          {assignments.map((a) => (
            <div key={a._id} style={{ ...UI.trow, gridTemplateColumns: "1fr 1.2fr 1.6fr 220px" }}>
              <div style={{ fontWeight: 950 }}>
                {a?.judgeUserId?.name || a?.judgeUserId?.email || "—"}
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {(a.groupIds || []).slice(0, 3).map((g) => (
                  <span key={g?._id || g?.name} style={tagRed}>{g?.name || "—"}</span>
                ))}
                {(a.groupIds || []).length > 3 && <span style={moreTag}>+{a.groupIds.length - 3}</span>}
                {!a.groupIds?.length && <span style={{ opacity: 0.6 }}>—</span>}
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {(a.activityIds || []).slice(0, 4).map((x) => (
                  <span key={x?._id || x?.name} style={tagSoft}>{x?.name || "—"}</span>
                ))}
                {(a.activityIds || []).length > 4 && <span style={moreTag}>+{a.activityIds.length - 4}</span>}
                {!a.activityIds?.length && <span style={{ opacity: 0.6 }}>—</span>}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  style={UI.btnGhost}
                  onClick={() => startEdit(a)}
                  disabled={loading}
                >
                  Edit
                </button>
                <button
                  type="button"
                  style={UI.btnDanger}
                  onClick={() => remove(a._id)}
                  disabled={loading}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}

          {!assignments.length && <div style={UI.empty}>No assignments yet.</div>}
        </div>
      </div>
    </section>
  );
}

/* ---------- Small UI components ---------- */

function Panel({ title, subtitle, query, setQuery, open, setOpen, selected, selectedCount, rightHint, children }) {
  return (
    <div style={panel}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
        <div>
          <div style={{ fontWeight: 950, color: "#111827" }}>{title}</div>
          <div style={{ fontSize: 12, opacity: 0.7 }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={miniPill}><b>{selectedCount}</b> selected</span>
          <button style={linkBtn} onClick={() => setOpen(!open)} type="button">
            {open ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      {selectedCount > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {selected.slice(0, 4).map((x) => (
            <span key={x._id} style={tagSoft}>{x.name}</span>
          ))}
          {selectedCount > 4 && <span style={moreTag}>+{selectedCount - 4}</span>}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 10 }}>
        <input
          style={{ ...UI.input, width: "100%" }}
          placeholder={`Search ${title.toLowerCase()}...`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div style={{ fontSize: 12, opacity: 0.65, alignSelf: "center", whiteSpace: "nowrap" }}>{rightHint}</div>
      </div>

      <div style={{ marginTop: 10 }}>{children}</div>
    </div>
  );
}

function RowItem({ active, title, meta, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        ...rowItem,
        borderColor: active ? "rgba(225,29,46,0.25)" : "rgba(17,24,39,0.10)",
        background: active ? "rgba(255,241,242,0.75)" : "rgba(255,255,255,0.9)"
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, width: "100%" }}>
        <div style={{ textAlign: "left" }}>
          <div style={{ fontWeight: 950, color: active ? UI.RED : "#111827" }}>{title}</div>
          {meta ? <div style={{ fontSize: 12, opacity: 0.7 }}>{meta}</div> : null}
        </div>

        <div style={{ alignSelf: "center", fontWeight: 950, color: active ? UI.RED : "#111827", opacity: 0.9 }}>
          {active ? "Selected" : "Select"}
        </div>
      </div>
    </button>
  );
}

function MiniStat({ label, value }) {
  return (
    <span style={miniPill}>
      <span style={{ opacity: 0.7 }}>{label}:</span> <b>{value}</b>
    </span>
  );
}

/* ---------- Styles ---------- */

const pill = {
  padding: "8px 12px",
  borderRadius: 999,
  background: "rgba(255,241,242,0.70)",
  border: "1px solid rgba(225,29,46,0.25)",
  fontWeight: 950,
  fontSize: 12,
  color: UI.RED
};

const tinyPill = {
  padding: "6px 10px",
  borderRadius: 999,
  background: "rgba(255,241,242,0.60)",
  border: "1px solid rgba(225,29,46,0.18)",
  fontWeight: 950,
  fontSize: 12,
  color: UI.RED
};

const miniPill = {
  padding: "6px 10px",
  borderRadius: 999,
  background: "rgba(255,255,255,0.85)",
  border: "1px solid rgba(17,24,39,0.10)",
  fontWeight: 900,
  fontSize: 12,
  color: "#111827",
  whiteSpace: "nowrap"
};

const panel = {
  borderRadius: 16,
  border: "1px solid rgba(17,24,39,0.08)",
  background: "rgba(255,255,255,0.75)",
  boxShadow: "0 10px 30px rgba(17,24,39,0.06)",
  padding: 12
};

const listBox = {
  borderRadius: 14,
  border: "1px solid rgba(17,24,39,0.08)",
  background: "rgba(255,255,255,0.65)",
  padding: 10,
  maxHeight: 260,
  overflow: "auto",
  display: "grid",
  gap: 10
};

const rowItem = {
  width: "100%",
  borderRadius: 14,
  border: "1px solid rgba(17,24,39,0.10)",
  padding: 12,
  cursor: "pointer",
  background: "rgba(255,255,255,0.9)",
  textAlign: "left"
};

const tagRed = {
  display: "inline-flex",
  alignItems: "center",
  padding: "6px 10px",
  borderRadius: 999,
  background: "rgba(255,241,242,0.85)",
  border: "1px solid rgba(225,29,46,0.22)",
  color: UI.RED,
  fontWeight: 900,
  fontSize: 12,
  whiteSpace: "nowrap"
};

const tagSoft = {
  display: "inline-flex",
  alignItems: "center",
  padding: "6px 10px",
  borderRadius: 999,
  background: "rgba(255,255,255,0.85)",
  border: "1px solid rgba(17,24,39,0.10)",
  color: "#111827",
  fontWeight: 900,
  fontSize: 12,
  whiteSpace: "nowrap"
};

const moreTag = {
  display: "inline-flex",
  alignItems: "center",
  padding: "6px 10px",
  borderRadius: 999,
  background: "rgba(17,24,39,0.06)",
  border: "1px solid rgba(17,24,39,0.10)",
  color: "#111827",
  fontWeight: 900,
  fontSize: 12,
  whiteSpace: "nowrap"
};

const linkBtn = {
  border: "1px solid rgba(17,24,39,0.12)",
  background: "rgba(255,255,255,0.9)",
  borderRadius: 999,
  padding: "6px 10px",
  cursor: "pointer",
  fontWeight: 900,
  fontSize: 12
};
