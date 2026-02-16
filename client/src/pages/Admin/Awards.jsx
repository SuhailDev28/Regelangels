import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api.js";

export default function Awards() {
  const [participants, setParticipants] = useState([]);
  const [participantId, setParticipantId] = useState("");
  const [type, setType] = useState("MEDAL");
  const [title, setTitle] = useState("Gold Medal");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const ps = await api.participants();
      setParticipants(ps);
      setParticipantId(ps[0]?._id || "");
    })();
  }, []);

  const selected = useMemo(() => participants.find(p => p._id === participantId), [participants, participantId]);

  async function issue() {
    setMsg(""); setErr("");
    try {
      await api.issueAward({ participantId, type, title });
      setMsg("Award issued ✅");
    } catch (e) {
      setErr(e.message);
    }
  }

  const certUrl = selected?._id
    ? `${import.meta.env.VITE_API_BASE}/admin/certificate/${selected._id}.pdf`
    : null;

  return (
    <section style={card}>
      <h3>Awards & Certificates</h3>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
        <select style={inp} value={participantId} onChange={(e) => setParticipantId(e.target.value)}>
          {participants.map(p => (
            <option key={p._id} value={p._id}>
              {p.userId?.name} — {p.groupId?.name}{p.groupId?.level ? ` (${p.groupId.level})` : ""}
            </option>
          ))}
        </select>

        <select style={inpSmall} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="MEDAL">MEDAL</option>
          <option value="CERTIFICATE">CERTIFICATE</option>
        </select>

        <input style={inp} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title e.g. Gold Medal / Participation" />

        <button onClick={issue} disabled={!participantId}>Issue</button>
      </div>

      {msg && <div style={{ color: "green", marginBottom: 8 }}>{msg}</div>}
      {err && <div style={{ color: "crimson", marginBottom: 8 }}>{err}</div>}

      {certUrl && (
        <div style={{ marginTop: 10 }}>
          <a href={certUrl} target="_blank" rel="noreferrer">Open Certificate PDF for selected participant</a>
        </div>
      )}
    </section>
  );
}

const card = { border: "1px solid #eee", borderRadius: 12, padding: 14, marginBottom: 12 };
const inp = { padding: 10, borderRadius: 10, border: "1px solid #ddd", minWidth: 320 };
const inpSmall = { padding: 10, borderRadius: 10, border: "1px solid #ddd", minWidth: 160 };
