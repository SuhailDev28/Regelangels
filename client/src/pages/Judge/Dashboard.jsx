import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api.js";

const RED = "#e11d2e";

export default function JudgeDashboard({ onLogout }) {
  const [asg, setAsg] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [activityId, setActivityId] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setErr("");
      try {
        const a = await api.myAssignments();
        setAsg(a || null);
        setActivityId(a?.activityIds?.[0]?._id || "");
        const ps = await api.judgeParticipants();
        setParticipants(ps || []);
      } catch (e) {
        setErr(e?.message || "Failed to load judge dashboard");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const selectedActivity = useMemo(
    () => asg?.activityIds?.find((x) => String(x._id) === String(activityId)),
    [asg, activityId]
  );

  const groupIdSet = useMemo(() => {
    const ids = (asg?.groupIds || []).map((g) => String(g._id));
    return new Set(ids);
  }, [asg]);

  const filteredParticipants = useMemo(() => {
    const s = q.trim().toLowerCase();
    const base = (participants || []).filter((p) => {
      const gid = String(p.groupId?._id || "");
      // if assignments exist, enforce group filtering
      if (asg?.groupIds?.length && !groupIdSet.has(gid)) return false;
      return true;
    });

    if (!s) return base;

    return base.filter((p) => {
      const name = (p.userId?.name || "").toLowerCase();
      const group = (p.groupId?.name || "").toLowerCase();
      const level = (p.groupId?.level || "").toLowerCase();
      return [name, group, level].some((x) => x.includes(s));
    });
  }, [participants, q, asg, groupIdSet]);

  function toast(text, type = "ok") {
    setMsg("");
    setErr("");
    if (type === "err") setErr(text);
    else setMsg(text);
    window.clearTimeout(window.__ra_toast);
    window.__ra_toast = window.setTimeout(() => {
      setMsg("");
      setErr("");
    }, 1800);
  }

  const maxScore = selectedActivity?.maxScore ?? 10;

  return (
    <div style={wrap}>
      <StyleTag />

      {/* Top bar */}
      <div className="raTop">
        <div className="raBrand">
          <img src="/logo.png" alt="Logo" className="raLogo" />
          <div>
            <div className="raTitle">Judge Dashboard</div>
            <div className="raSub">
              Activities: <b>{asg?.activityIds?.length ?? 0}</b> · Groups:{" "}
              <b>{asg?.groupIds?.length ?? 0}</b>
            </div>
          </div>
        </div>

        <button className="raLogout" onClick={onLogout} type="button">
          Logout
        </button>
      </div>

      {(msg || err) && (
        <div className={`raToast ${err ? "raToastErr" : "raToastOk"}`}>
          {err || msg}
        </div>
      )}

      {loading ? (
        <div className="raCard raPad" style={{ marginTop: 14 }}>
          Loading…
        </div>
      ) : null}

      {!loading && !asg ? (
        <div className="raCard raPad" style={{ marginTop: 14 }}>
          <div className="raCardTitle">No Assignment Found</div>
          <div className="raCardSub">
            Ask admin to assign groups & activities to your account.
          </div>
        </div>
      ) : null}

      {/* Activity selector */}
      <div className="raCard raPad" style={{ marginTop: 14 }}>
        <div className="raHeadRow">
          <div>
            <div className="raCardTitle">Select Activity</div>
            <div className="raCardSub">
              Choose an activity to score · Max: <b>{maxScore}</b>
            </div>
          </div>

          <div className="raMetaPill">
            Participants: <b style={{ marginLeft: 6 }}>{filteredParticipants.length}</b>
          </div>
        </div>

        <div className="raChips" style={{ marginTop: 12 }}>
          {(asg?.activityIds || []).map((a) => {
            const active = String(a._id) === String(activityId);
            return (
              <button
                key={a._id}
                type="button"
                className={`raChip ${active ? "raChipOn" : ""}`}
                onClick={() => setActivityId(String(a._id))}
                title={`Max ${a.maxScore ?? 10}`}
              >
                {a.name}
                <span className="raChipMax">max {a.maxScore ?? 10}</span>
              </button>
            );
          })}
          {!asg?.activityIds?.length ? (
            <div className="raEmptyLine">No activities assigned.</div>
          ) : null}
        </div>
      </div>

      {/* Participants */}
      <div className="raCard raPad" style={{ marginTop: 14 }}>
        <div className="raHeadRow">
          <div>
            <div className="raCardTitle">Participants</div>
            <div className="raCardSub">
              Enter a score and save. Only assigned groups are shown.
            </div>
          </div>

          <div className="raSearchWrap">
            <input
              className="raInput"
              placeholder="Search participant / group…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>

        {!activityId ? (
          <div className="raEmptyState">
            Select an activity above to start scoring.
          </div>
        ) : null}

        {activityId && filteredParticipants.length === 0 ? (
          <div className="raEmptyState">
            No participants found. Check admin assignments (groups).
          </div>
        ) : null}

        {activityId && filteredParticipants.length > 0 ? (
          <div className="raGrid" style={{ marginTop: 14 }}>
            {filteredParticipants.map((p) => (
              <ScoreCard
                key={p._id}
                participant={p}
                activityId={activityId}
                maxScore={maxScore}
                onSaved={() => toast("Saved ✅", "ok")}
                onError={(m) => toast(m || "Save failed", "err")}
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* Assignments (collapsible) */}
      <details className="raDetails" style={{ marginTop: 14 }}>
        <summary className="raSummary">My Assignments</summary>
        <div className="raCard raPad" style={{ marginTop: 10 }}>
          <div className="raTwoCol">
            <div>
              <div className="raCardTitleSm">Activities</div>
              <div className="raList">
                {(asg?.activityIds || []).map((a) => (
                  <div key={a._id} className="raListItem">
                    <span className="raDot" />
                    <span style={{ fontWeight: 900 }}>{a.name}</span>
                    <span className="raDim">max {a.maxScore ?? 10}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="raCardTitleSm">Groups</div>
              <div className="raList">
                {(asg?.groupIds || []).map((g) => (
                  <div key={g._id} className="raListItem">
                    <span className="raDot" />
                    <span style={{ fontWeight: 900 }}>
                      {g.name} {g.level ? `(${g.level})` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}

/* --------------------------- Score Card --------------------------- */

function ScoreCard({ participant, activityId, maxScore, onSaved, onError }) {
  const [val, setVal] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedTick, setSavedTick] = useState(false);
  const [localErr, setLocalErr] = useState("");

  const name = participant.userId?.name || "—";
  const group = participant.groupId?.name || "—";
  const level = participant.groupId?.level || "";

  async function save() {
    setLocalErr("");
    const n = Number(val);
    if (Number.isNaN(n)) {
      setLocalErr("Enter a number");
      onError?.("Enter a valid score");
      return;
    }
    if (n < 0) {
      setLocalErr("Minimum 0");
      onError?.("Minimum 0");
      return;
    }
    if (n > Number(maxScore ?? 10)) {
      setLocalErr(`Max ${maxScore}`);
      onError?.(`Max score is ${maxScore}`);
      return;
    }

    try {
      setSaving(true);
      await api.upsertScore({
        participantId: participant._id,
        activityId,
        value: n
      });

      setSavedTick(true);
      window.setTimeout(() => setSavedTick(false), 1200);
      onSaved?.();
    } catch (e) {
      setLocalErr(e?.message || "Save failed");
      onError?.(e?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="raCardItem">
      <div className="raCardItemTop">
        <div>
          <div className="raName">{name}</div>
          <div className="raMeta">
            <span className="raBadge">
              {group} {level ? `· ${level}` : ""}
            </span>
          </div>
        </div>

        <div className={`raSaved ${savedTick ? "raSavedOn" : ""}`}>✓</div>
      </div>

      <div className="raScoreRow">
        <div className="raScoreBox">
          <div className="raScoreLbl">Score</div>
          <input
            className="raScoreInput"
            type="number"
            min="0"
            max={maxScore}
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder={`0 - ${maxScore}`}
          />
          <div className="raHint">Range: 0 to {maxScore}</div>
        </div>

        <button className="raSaveBtn" onClick={save} disabled={saving || !activityId}>
          {saving ? (
            <span className="raSpin" aria-hidden="true" />
          ) : (
            "Save"
          )}
        </button>
      </div>

      {localErr ? <div className="raErrLine">{localErr}</div> : null}
    </div>
  );
}

/* --------------------------- Styles --------------------------- */

function StyleTag() {
  return (
    <style>{`
      .raTop{
        position: sticky;
        top: 0;
        z-index: 5;
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap:12px;
        padding: 12px 14px;
        border-radius: 22px;
        background: rgba(255,255,255,0.70);
        border: 1px solid rgba(17,24,39,0.10);
        backdrop-filter: blur(14px);
        box-shadow: 0 16px 40px rgba(2,8,23,0.08);
      }
      .raBrand{ display:flex; align-items:center; gap:12px; min-width: 0; }
      .raLogo{ width: 54px; height: 54px; border-radius: 16px; object-fit: cover; background: #fff; border: 1px solid rgba(17,24,39,0.10); }
      .raTitle{ font-weight: 950; font-size: 18px; color: #0b1220; line-height:1.1; }
      .raSub{ margin-top: 4px; font-size: 12px; opacity: .72; }

      .raLogout{
        height: 40px;
        padding: 0 14px;
        border-radius: 14px;
        border: 1px solid rgba(225,29,46,0.30);
        background: rgba(255,241,242,0.90);
        color: ${RED};
        font-weight: 950;
        cursor: pointer;
        transition: transform .15s ease, box-shadow .2s ease;
      }
      .raLogout:hover{ box-shadow: 0 14px 30px rgba(225,29,46,0.12); }
      .raLogout:active{ transform: translateY(1px) scale(0.99); }

      .raToast{
        margin-top: 12px;
        padding: 12px 14px;
        border-radius: 16px;
        font-weight: 900;
        border: 1px solid rgba(17,24,39,0.10);
        background: rgba(255,255,255,0.70);
      }
      .raToastOk{ color: rgba(22,101,52,0.95); border-color: rgba(34,197,94,0.20); background: rgba(236,253,245,0.85); }
      .raToastErr{ color: ${RED}; border-color: rgba(225,29,46,0.18); background: rgba(255,241,242,0.90); }

      .raCard{
        background: rgba(255,255,255,0.86);
        border: 1px solid rgba(17,24,39,0.10);
        border-radius: 22px;
        box-shadow: 0 18px 52px rgba(2,8,23,0.10);
        backdrop-filter: blur(14px);
      }
      .raPad{ padding: 16px; }
      .raHeadRow{ display:flex; justify-content:space-between; gap: 12px; flex-wrap:wrap; align-items:flex-start; }
      .raCardTitle{ font-weight: 950; font-size: 16px; color:#0b1220; }
      .raCardSub{ margin-top: 6px; font-size: 12px; opacity: 0.72; }
      .raMetaPill{
        padding: 10px 14px;
        border-radius: 999px;
        background: rgba(255,241,242,0.65);
        border: 1px solid rgba(225,29,46,0.18);
        font-weight: 900;
        color: ${RED};
        box-shadow: 0 10px 26px rgba(225,29,46,0.10);
      }

      .raChips{ display:flex; gap: 10px; flex-wrap:wrap; align-items:center; }
      .raChip{
        border-radius: 999px;
        border: 1px solid rgba(17,24,39,0.12);
        background: rgba(255,255,255,0.88);
        padding: 10px 12px;
        font-weight: 950;
        cursor:pointer;
        display:flex;
        gap:10px;
        align-items:center;
        transition: transform .15s ease, box-shadow .2s ease, border-color .2s ease;
      }
      .raChip:hover{ border-color: rgba(225,29,46,0.22); box-shadow: 0 12px 28px rgba(2,8,23,0.08); }
      .raChip:active{ transform: translateY(1px) scale(0.99); }
      .raChipOn{ border-color: rgba(225,29,46,0.30); box-shadow: 0 14px 34px rgba(225,29,46,0.12); }
      .raChipMax{
        font-size: 11px;
        font-weight: 950;
        padding: 6px 10px;
        border-radius: 999px;
        color: ${RED};
        border: 1px solid rgba(225,29,46,0.18);
        background: rgba(255,241,242,0.70);
      }

      .raSearchWrap{ min-width: 260px; flex: 1; max-width: 520px; }
      .raInput{
        width: 100%;
        box-sizing: border-box;
        height: 46px;
        padding: 12px 14px;
        border-radius: 14px;
        border: 1px solid rgba(17,24,39,0.12);
        background: rgba(255,255,255,0.85);
        outline:none;
        font-weight: 800;
        font-size: 14px;
      }
      .raInput:focus{
        border-color: rgba(225,29,46,0.35);
        box-shadow: 0 0 0 6px rgba(225,29,46,0.12);
      }

      .raGrid{
        display:grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      @media (max-width: 920px){ .raGrid{ grid-template-columns: 1fr; } }

      .raCardItem{
        border-radius: 20px;
        border: 1px solid rgba(17,24,39,0.10);
        background: rgba(255,255,255,0.72);
        box-shadow: 0 14px 40px rgba(2,8,23,0.08);
        padding: 14px;
        transition: transform .2s ease, box-shadow .2s ease;
      }
      .raCardItem:hover{ transform: translateY(-1px); box-shadow: 0 18px 52px rgba(2,8,23,0.10); }

      .raCardItemTop{ display:flex; justify-content:space-between; gap: 10px; align-items:flex-start; }
      .raName{ font-weight: 950; font-size: 16px; color:#0b1220; }
      .raMeta{ margin-top: 6px; }
      .raBadge{
        display:inline-flex;
        align-items:center;
        gap: 6px;
        padding: 8px 10px;
        border-radius: 999px;
        border: 1px solid rgba(17,24,39,0.10);
        background: rgba(255,255,255,0.86);
        font-weight: 900;
        font-size: 12px;
        opacity: 0.85;
      }
      .raSaved{
        width: 34px;
        height: 34px;
        border-radius: 14px;
        border: 1px solid rgba(17,24,39,0.10);
        background: rgba(255,255,255,0.85);
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight: 950;
        opacity: 0.25;
        transform: scale(0.96);
        transition: opacity .2s ease, transform .2s ease, background .2s ease, border-color .2s ease;
      }
      .raSavedOn{
        opacity: 1;
        transform: scale(1);
        background: rgba(236,253,245,0.90);
        border-color: rgba(34,197,94,0.22);
        color: rgba(22,101,52,0.95);
      }

      .raScoreRow{
        margin-top: 12px;
        display:flex;
        gap: 10px;
        align-items: stretch;
      }
      .raScoreBox{
        flex: 1;
        border-radius: 18px;
        border: 1px solid rgba(17,24,39,0.10);
        background: rgba(255,255,255,0.78);
        padding: 12px;
      }
      .raScoreLbl{ font-size: 12px; opacity: .75; font-weight: 900; }
      .raScoreInput{
        width: 100%;
        box-sizing: border-box;
        height: 46px;
        margin-top: 8px;
        border-radius: 14px;
        border: 1px solid rgba(17,24,39,0.12);
        padding: 10px 12px;
        font-weight: 950;
        font-size: 16px;
        outline:none;
        font-variant-numeric: tabular-nums;
      }
      .raScoreInput:focus{
        border-color: rgba(225,29,46,0.35);
        box-shadow: 0 0 0 6px rgba(225,29,46,0.12);
      }
      .raHint{ margin-top: 8px; font-size: 12px; opacity: .65; }

      .raSaveBtn{
        width: 110px;
        border-radius: 18px;
        border: 1px solid rgba(225,29,46,0.30);
        background: rgba(255,241,242,0.92);
        color: ${RED};
        font-weight: 950;
        cursor:pointer;
        transition: transform .15s ease, box-shadow .2s ease;
        display:flex;
        align-items:center;
        justify-content:center;
        gap: 10px;
      }
      .raSaveBtn:hover{ box-shadow: 0 14px 34px rgba(225,29,46,0.18); }
      .raSaveBtn:active{ transform: translateY(1px) scale(0.99); }
      .raSaveBtn:disabled{ opacity: .55; cursor:not-allowed; box-shadow:none; }

      .raSpin{
        width: 18px;
        height: 18px;
        border-radius: 999px;
        border: 2px solid rgba(225,29,46,0.20);
        border-top-color: rgba(225,29,46,0.95);
        animation: raSpin 0.8s linear infinite;
      }
      @keyframes raSpin{ to { transform: rotate(360deg); } }

      .raErrLine{
        margin-top: 10px;
        color: ${RED};
        font-weight: 900;
        font-size: 12px;
      }

      .raEmptyState{
        margin-top: 14px;
        padding: 16px;
        border-radius: 18px;
        border: 1px dashed rgba(17,24,39,0.18);
        background: rgba(255,255,255,0.60);
        opacity: 0.8;
        font-weight: 900;
      }

      .raDetails{ border-radius: 22px; }
      .raSummary{
        cursor:pointer;
        padding: 14px 16px;
        border-radius: 22px;
        border: 1px solid rgba(17,24,39,0.10);
        background: rgba(255,255,255,0.72);
        font-weight: 950;
        box-shadow: 0 14px 40px rgba(2,8,23,0.06);
        list-style: none;
      }
      .raSummary::-webkit-details-marker{ display:none; }

      .raTwoCol{
        display:grid;
        grid-template-columns: repeat(2, minmax(0,1fr));
        gap: 14px;
      }
      @media (max-width: 900px){ .raTwoCol{ grid-template-columns: 1fr; } }

      .raCardTitleSm{ font-weight: 950; font-size: 14px; color:#0b1220; }
      .raList{ margin-top: 10px; display:flex; flex-direction:column; gap: 10px; }
      .raListItem{
        display:flex;
        align-items:center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 16px;
        border: 1px solid rgba(17,24,39,0.08);
        background: rgba(255,255,255,0.65);
      }
      .raDot{
        width: 10px;
        height: 10px;
        border-radius: 999px;
        background: ${RED};
        box-shadow: 0 10px 20px rgba(225,29,46,0.20);
      }
      .raDim{ opacity: .65; font-weight: 900; font-size: 12px; margin-left: auto; }

      .raEmptyLine{ opacity: .75; padding: 8px 0; }

    `}</style>
  );
}

/* --------------------------- Inline Layout --------------------------- */

const wrap = {
  padding: 18,
  fontFamily: "system-ui",
  maxWidth: 1100,
  margin: "0 auto",
  borderRadius: 22,
  border: "1px solid rgba(17,24,39,0.10)",
  background:
    "linear-gradient(135deg, rgba(255,241,242,0.75), rgba(255,255,255,0.88) 45%, rgba(248,250,252,0.94))"
};
