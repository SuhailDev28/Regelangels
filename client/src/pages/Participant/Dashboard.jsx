import React, { useEffect, useState } from "react";
import { api } from "../../lib/api.js";

export default function ParticipantDashboard({ onLogout }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => setData(await api.meParticipant()))();
  }, []);

  const certUrl = `${import.meta.env.VITE_API_BASE}/participant/certificate/me.pdf`;

  return (
    <div style={{ padding: 18, fontFamily: "system-ui", maxWidth: 980, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h2>Participant Dashboard</h2>
        <button onClick={onLogout}>Logout</button>
      </div>

      {!data ? (
        <div>Loading...</div>
      ) : (
        <>
          <section style={card}>
            <h3>My Summary</h3>
            <div>Name: <b>{data.participant?.userId?.name}</b></div>
            <div>Group: {data.participant?.groupId?.name} {data.participant?.groupId?.level ? `(${data.participant.groupId.level})` : ""}</div>
            <div>Age: {data.participant?.age ?? "-"}</div>
            <div>Total: <b>{Number(data.total).toFixed(2)}</b></div>
            <div style={{ marginTop: 10 }}>
              <a href={certUrl} target="_blank" rel="noreferrer">Open My Certificate PDF</a>
            </div>
          </section>

          <section style={card}>
            <h3>Scores</h3>
            <ul>
              {data.scores.map(s => (
                <li key={s._id}>
                  {s.activityId?.name} — <b>{s.value}</b> (Judge: {s.judgeUserId?.name})
                </li>
              ))}
            </ul>
          </section>

          <section style={card}>
            <h3>Awards</h3>
            <ul>{data.awards.map(a => <li key={a._id}>{a.type}: {a.title || "-"}</li>)}</ul>
          </section>
        </>
      )}
    </div>
  );
}

const card = { border: "1px solid #eee", borderRadius: 12, padding: 14, marginBottom: 12 };
