// src/pages/Admin/Participants.jsx
import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api.js";
import { UI } from "./ui.js";

/**
 * Participants.jsx (Full + FIXED layout)
 * ✅ Fixes ZodError "userId Required" by creating USER first, then PARTICIPANT profile
 * ✅ Fixes top-section layout overlap by using a proper responsive GRID (not flex-wrap)
 * ✅ Modern UI + Search + Edit + Delete Profile + Full Delete
 */

export default function Participants() {
  const [groups, setGroups] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // create form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("Participant@12345");
  const [groupId, setGroupId] = useState("");
  const [age, setAge] = useState("");
  const [bibNo, setBibNo] = useState("");

  // search
  const [q, setQ] = useState("");

  // edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [editGroupId, setEditGroupId] = useState("");
  const [editAge, setEditAge] = useState("");
  const [editBibNo, setEditBibNo] = useState("");

  async function load() {
    setLoading(true);
    setErr("");
    try {
      const [gs, ps] = await Promise.all([api.groups(), api.participants()]);
      setGroups(gs || []);
      setRows(ps || []);
      if (!groupId && (gs || [])?.[0]?._id) setGroupId((gs || [])?.[0]?._id);
    } catch (e) {
      setErr(e?.message || "Failed to load participants");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return (rows || []).filter((r) => {
      const n = (r.userId?.name || "").toLowerCase();
      const em = (r.userId?.email || "").toLowerCase();
      const g = (r.groupId?.name || "").toLowerCase();
      const lv = (r.groupId?.level || "").toLowerCase();
      const b = (r.bibNo || "").toLowerCase();
      const a = String(r.age ?? "").toLowerCase();
      return [n, em, g, lv, b, a].some((x) => x.includes(s));
    });
  }, [rows, q]);

  async function createParticipant() {
    setMsg("");
    setErr("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) return setErr("Name is required");
    if (!cleanEmail) return setErr("Email is required");
    if (!password || password.length < 6) return setErr("Password must be at least 6 characters");
    if (!groupId) return setErr("Please select a group");

    try {
      setLoading(true);

      // ✅ STEP 1: create user (role PARTICIPANT)
      const u = await api.createUser({
        name: cleanName,
        email: cleanEmail,
        password,
        role: "PARTICIPANT"
      });

      // your backend returns { id, name, email, role, isActive }
      const userId = u?.id;
      if (!userId) throw new Error("User created but missing id in response");

      // ✅ STEP 2: create participant profile
      await api.createParticipantProfile({
        userId,
        groupId,
        age: age === "" ? undefined : Number(age),
        bibNo: (bibNo || "").trim()
      });

      setName("");
      setEmail("");
      setAge("");
      setBibNo("");
      setPassword("Participant@12345");

      setMsg("Participant created ✅");
      await load();
    } catch (e) {
      setErr(e?.message || "Failed to create participant");
    } finally {
      setLoading(false);
    }
  }

  function openEdit(r) {
    setEditRow(r);
    setEditGroupId(r.groupId?._id || "");
    setEditAge(r.age ?? "");
    setEditBibNo(r.bibNo ?? "");
    setEditOpen(true);
    setMsg("");
    setErr("");
  }

  async function saveEdit() {
    if (!editRow?._id) return;
    if (!editGroupId) return setErr("Group is required");

    try {
      setLoading(true);
      setErr("");
      await api.updateParticipantProfile(editRow._id, {
        groupId: editGroupId,
        age: editAge === "" ? undefined : Number(editAge),
        bibNo: (editBibNo || "").trim()
      });
      setEditOpen(false);
      setEditRow(null);
      setMsg("Updated ✅");
      await load();
    } catch (e) {
      setErr(e?.message || "Failed to update");
    } finally {
      setLoading(false);
    }
  }

  async function deleteProfile(r) {
    if (!r?._id) return;
    const ok = window.confirm("Delete participant profile only? (User account stays active)");
    if (!ok) return;

    try {
      setLoading(true);
      setErr("");
      await api.deleteParticipantProfile(r._id);
      setMsg("Profile deleted ✅");
      await load();
    } catch (e) {
      setErr(e?.message || "Failed to delete profile");
    } finally {
      setLoading(false);
    }
  }

  async function deleteFull(r) {
    if (!r?._id) return;
    const ok = window.confirm("FULL DELETE: delete profile + deactivate user. Continue?");
    if (!ok) return;

    try {
      setLoading(true);
      setErr("");
      await api.deleteParticipantFull(r._id);
      setMsg("Full delete done ✅");
      await load();
    } catch (e) {
      setErr(e?.message || "Failed to full delete");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section style={UI.wrap}>
      <StyleTag />

      <div style={UI.headRow}>
        <div>
          <h3 style={UI.h3}>Participants</h3>
          <div style={UI.sub}>Create participants, assign group, and manage profiles</div>
        </div>
        <div style={UI.pill}>Total: {rows.length}</div>
      </div>

      {err ? <div style={UI.err}>{err}</div> : null}
      {msg ? <div style={UI.ok}>{msg}</div> : null}

      {/* ✅ FIXED: top area is GRID, prevents overlap */}
      <div className="raTopGrid" style={{ marginTop: 14 }}>
        {/* Add Participant */}
        <div className="raCard raCard2">
          <div className="raCardTitle">Add Participant</div>
          <div className="raCardSub">
            Tip: This creates the <b>User</b> first, then the <b>Participant Profile</b>.
          </div>

          <div className="raGrid2" style={{ marginTop: 14 }}>
            <Field label="Name">
              <input
                className="raInput"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Participant name"
              />
            </Field>

            <Field label="Email">
              <input
                className="raInput"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
              />
            </Field>

            <Field label="Password">
              <input className="raInput" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>

            <Field label="Group">
              <select className="raInput" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="">Select group</option>
                {(groups || []).map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name}
                    {g.level ? ` (${g.level})` : ""}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Age (optional)">
              <input
                className="raInput"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 9"
                inputMode="numeric"
              />
            </Field>

            <Field label="BIB No (optional)">
              <input
                className="raInput"
                value={bibNo}
                onChange={(e) => setBibNo(e.target.value)}
                placeholder="e.g. A-12"
              />
            </Field>
          </div>

          <div className="raFormFooter">
            <button className="raBtnPrimary" onClick={createParticipant} disabled={loading}>
              {loading ? "Creating..." : "Create Participant"}
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="raCard raCard2 raSearchCard">
          <div className="raCardTitle">Search</div>
          <div className="raCardSub">Search name, email, group, bib, age…</div>

          <input
            className="raInput"
            style={{ marginTop: 14 }}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search..."
          />

          <div style={{ marginTop: 10, fontSize: 12, opacity: 0.75 }}>
            Showing <b>{filtered.length}</b> participant(s)
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="raCard" style={{ marginTop: 14, padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontWeight: 950, fontSize: 16 }}>Participants</div>
            <div style={{ fontSize: 12, opacity: 0.72 }}>Manage participant profiles</div>
          </div>
          <div className="raPill">
            Total: <b style={{ marginLeft: 6 }}>{rows.length}</b>
          </div>
        </div>

        <div style={{ marginTop: 12, overflowX: "auto" }}>
          <div className="raTable">
            <div className="raThead" style={{ gridTemplateColumns: tableCols }}>
              <div>#</div>
              <div>Participant</div>
              <div>Email</div>
              <div>Group</div>
              <div>Age</div>
              <div>BIB</div>
              <div style={{ textAlign: "right" }}>Actions</div>
            </div>

            {filtered.map((r, i) => (
              <div key={r._id} className="raTrow" style={{ gridTemplateColumns: tableCols }}>
                <div style={{ fontWeight: 900 }}>{i + 1}</div>

                <div>
                  <div style={{ fontWeight: 950 }}>{r.userId?.name || "—"}</div>
                  <div style={{ fontSize: 12, opacity: 0.7 }}>
                    {r.userId?.isActive === false ? "Inactive" : "Active"}
                  </div>
                </div>

                <div style={{ opacity: 0.85 }}>{r.userId?.email || "—"}</div>

                <div>
                  <div style={{ fontWeight: 850 }}>{r.groupId?.name || "—"}</div>
                  <div style={{ fontSize: 12, opacity: 0.7 }}>{r.groupId?.level || ""}</div>
                </div>

                <div style={{ fontWeight: 850 }}>{r.age ?? "—"}</div>
                <div style={{ fontWeight: 850 }}>{r.bibNo || "—"}</div>

                <div className="raActions">
                  <button className="raBtn" type="button" onClick={() => openEdit(r)}>
                    Edit
                  </button>
                  <button className="raBtnWarn" type="button" onClick={() => deleteProfile(r)}>
                    Delete Profile
                  </button>
                  <button className="raBtnDanger" type="button" onClick={() => deleteFull(r)}>
                    Full Delete
                  </button>
                </div>
              </div>
            ))}

            {!loading && filtered.length === 0 ? <div className="raEmpty">No participants found.</div> : null}
            {loading ? <div className="raEmpty">Loading…</div> : null}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editOpen ? (
        <div className="raModalOverlay" onMouseDown={() => setEditOpen(false)}>
          <div className="raModal" onMouseDown={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 950, fontSize: 16 }}>Edit Participant</div>
                <div style={{ fontSize: 12, opacity: 0.72 }}>{editRow?.userId?.name || "—"}</div>
              </div>
              <button className="raIconClose" onClick={() => setEditOpen(false)} aria-label="Close">
                ✕
              </button>
            </div>

            <div className="raGrid2" style={{ marginTop: 14 }}>
              <Field label="Group">
                <select className="raInput" value={editGroupId} onChange={(e) => setEditGroupId(e.target.value)}>
                  <option value="">Select group</option>
                  {(groups || []).map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.name}
                      {g.level ? ` (${g.level})` : ""}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Age (optional)">
                <input
                  className="raInput"
                  value={editAge}
                  onChange={(e) => setEditAge(e.target.value)}
                  placeholder="e.g. 9"
                  inputMode="numeric"
                />
              </Field>

              <Field label="BIB No (optional)">
                <input
                  className="raInput"
                  value={editBibNo}
                  onChange={(e) => setEditBibNo(e.target.value)}
                  placeholder="e.g. A-12"
                />
              </Field>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
              <button className="raBtn" onClick={() => setEditOpen(false)}>
                Cancel
              </button>
              <button className="raBtnPrimary" onClick={saveEdit} disabled={loading}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

/* ---------------------- UI Helpers ---------------------- */

function Field({ label, children }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div className="raLabel">{label}</div>
      {children}
    </div>
  );
}

/* ---------------------- Layout Constants ---------------------- */

const tableCols = "60px 1.4fr 1.6fr 1.4fr 80px 100px 280px";

/* ---------------------- Styles ---------------------- */

function StyleTag() {
  const RED = UI?.RED || "#e11d2e";
  return (
    <style>{`
      /* ✅ Top section layout fix */
      .raTopGrid{
        display:grid;
        grid-template-columns: minmax(560px, 1.6fr) minmax(320px, 0.9fr);
        gap: 14px;
        align-items:start;
      }
      @media (max-width: 980px){
        .raTopGrid{ grid-template-columns: 1fr; }
      }
      .raSearchCard{
        position: relative;
        z-index: 0;
      }

      .raCard{
        background: rgba(255,255,255,0.86);
        border: 1px solid rgba(17,24,39,0.10);
        border-radius: 22px;
        box-shadow: 0 18px 52px rgba(2,8,23,0.10); /* slightly reduced shadow */
        backdrop-filter: blur(14px);
      }
      .raCard2{
        padding: 18px;
        overflow: hidden; /* prevents any visual spill */
      }
      .raCardTitle{
        font-weight: 950;
        font-size: 16px;
        color: #0b1220;
      }
      .raCardSub{
        margin-top: 6px;
        font-size: 12px;
        opacity: 0.72;
      }

      .raGrid2{
        display:grid;
        grid-template-columns: repeat(2, minmax(0,1fr));
        gap:16px;
      }
      @media (max-width: 900px){
        .raGrid2{ grid-template-columns: 1fr; }
      }

      .raLabel{
        font-size: 12px;
        opacity: 0.75;
        margin-bottom: 6px;
        font-weight: 800;
      }

      .raInput{
        width: 100%;
        box-sizing: border-box;
        height:46px;
        padding: 12px 14px;
        border-radius: 14px;
        border: 1px solid rgba(17,24,39,0.12);
        background: rgba(255,255,255,0.85);
        outline: none;
        font-weight: 800;
        font-size: 14px;
      }
      .raInput:focus{
        border-color: rgba(225,29,46,0.35);
        box-shadow: 0 0 0 6px rgba(225,29,46,0.12);
      }

      .raFormFooter{
        display:flex;
        justify-content:flex-end;
        margin-top:20px;
      }

      .raBtnPrimary{
        padding: 12px 16px;
        border-radius: 14px;
        border: 1px solid rgba(225,29,46,0.30);
        background: rgba(255,241,242,0.92);
        color: ${RED};
        font-weight: 950;
        cursor: pointer;
        transition: transform .15s ease, box-shadow .2s ease, background .2s ease;
      }
      .raBtnPrimary:hover{ box-shadow: 0 14px 34px rgba(225,29,46,0.18); }
      .raBtnPrimary:active{ transform: translateY(1px) scale(0.99); }

      .raBtn{
        height:38px;
        padding:0 14px;
        border-radius:12px;
        border: 1px solid rgba(17,24,39,0.14);
        background: rgba(255,255,255,0.9);
        font-weight: 950;
        cursor: pointer;
        transition: transform .15s ease, box-shadow .2s ease, border-color .2s ease;
      }
      .raBtn:hover{
        border-color: rgba(225,29,46,0.22);
        box-shadow: 0 12px 28px rgba(2,8,23,0.08);
      }
      .raBtn:active{ transform: translateY(1px) scale(0.99); }

      .raBtnWarn{
        height:38px;
        padding:0 14px;
        border-radius:12px;
        border: 1px solid rgba(245,158,11,0.35);
        background: rgba(255,247,237,0.95);
        color: #9a3412;
        font-weight: 950;
        cursor: pointer;
      }
      .raBtnDanger{
        height:38px;
        padding:0 14px;
        border-radius:12px;
        border: 1px solid rgba(225,29,46,0.32);
        background: rgba(255,241,242,0.95);
        color: ${RED};
        font-weight: 950;
        cursor: pointer;
      }

      .raTable{
        min-width: 980px;
        border-radius: 16px;
        overflow: hidden;
        border: 1px solid rgba(17,24,39,0.08);
      }
      .raThead{
        display:grid;
        padding: 12px 14px;
        background: rgba(255,255,255,0.75);
        border-bottom: 1px solid rgba(17,24,39,0.08);
        font-weight: 950;
        font-size: 12px;
        color: rgba(11,18,32,0.75);
      }
      .raTrow{
        display:grid;
        padding: 14px 14px;
        background: rgba(255,255,255,0.55);
        border-bottom: 1px solid rgba(17,24,39,0.06);
        align-items: center;
        transition: box-shadow .2s ease, transform .2s ease, background .2s ease;
      }
      .raTrow:hover{
        background: rgba(255,255,255,0.72);
        box-shadow: inset 0 0 0 1px rgba(225,29,46,0.12), 0 18px 50px rgba(2,8,23,0.08);
        transform: translateY(-1px);
      }
      .raEmpty{
        padding: 18px;
        text-align: center;
        opacity: .75;
        background: rgba(255,255,255,0.55);
      }
      .raActions{
        display:flex;
        gap:8px;
        justify-content:flex-end;
        flex-wrap:wrap;
      }

      /* Modal */
      .raModalOverlay{
        position: fixed;
        inset: 0;
        background: rgba(2,8,23,0.45);
        display:flex;
        align-items:center;
        justify-content:center;
        padding: 16px;
        z-index: 50;
      }
      .raModal{
        width: 100%;
        max-width: 720px;
        border-radius: 22px;
        background: rgba(255,255,255,0.92);
        border: 1px solid rgba(17,24,39,0.12);
        box-shadow: 0 35px 90px rgba(2,8,23,0.20);
        backdrop-filter: blur(14px);
        padding: 16px;
      }
      .raIconClose{
        width: 38px;
        height: 38px;
        border-radius: 14px;
        border: 1px solid rgba(17,24,39,0.12);
        background: rgba(255,255,255,0.9);
        cursor:pointer;
        font-weight: 950;
      }
    `}</style>
  );
}
