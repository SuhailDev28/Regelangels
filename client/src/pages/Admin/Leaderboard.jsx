import React, { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../lib/api.js";

/**
 * Leaderboard.jsx — FULL corrected + aligned + ✅ Print-friendly export view + ✅ Level/Group TABS
 *
 * ✅ Tabs:
 * - Level tabs: "All Levels" + each unique Group.level
 * - Group tabs: shows groups filtered by selected level
 * - Selecting a group tab loads totalsByGroup(groupId)
 *
 * Expects totalsByGroup response:
 * {
 *   groupId,
 *   activities:[{_id,name}],
 *   rows:[{participantId,name,byActivity,total,rank,medals:{G,S,B,total}}],
 *   medalsByActivity:{ [activityId]: { [participantId]: "G"|"S"|"B" } }
 * }
 */

const RED = "#e11d2e";

const medalEmoji = (m) => (m === "G" ? "🥇" : m === "S" ? "🥈" : m === "B" ? "🥉" : "");
const medalLabel = (m) => (m === "G" ? "GOLD" : m === "S" ? "SILVER" : m === "B" ? "BRONZE" : "—");
const medalHex = (m) =>
  m === "G"
    ? ["#fff7c2", "#facc15", "#b45309"]
    : m === "S"
    ? ["#ffffff", "#d1d5db", "#6b7280"]
    : ["#f5d0c5", "#b87333", "#7c3f1d"];

export default function Leaderboard() {
  const [groups, setGroups] = useState([]);
  const [levelTab, setLevelTab] = useState("ALL"); // "ALL" | level string
  const [groupId, setGroupId] = useState("");

  const [data, setData] = useState({ activities: [], rows: [], medalsByActivity: {} });
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [printOpen, setPrintOpen] = useState(false);

  const groupTabsRef = useRef(null);

  async function loadGroups() {
    const gs = (await api.groups()) || [];
    setGroups(gs);
    return gs;
  }

  async function loadTotals(gid) {
    if (!gid) {
      setData({ activities: [], rows: [], medalsByActivity: {} });
      return;
    }
    const totals = await api.totalsByGroup(gid);
    setData(totals || { activities: [], rows: [], medalsByActivity: {} });
  }

  async function init() {
    setLoading(true);
    setErr("");
    try {
      const gs = await loadGroups();
      const first = gs?.[0]?._id || "";
      if (first) setGroupId(first);
      await loadTotals(first);
    } catch (e) {
      setErr(e?.message || "Failed to load leaderboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    init();
    // eslint-disable-next-line
  }, []);

  const levels = useMemo(() => {
    const set = new Set();
    for (const g of groups) {
      const lv = (g.level || "").trim();
      if (lv) set.add(lv);
    }
    return ["ALL", ...Array.from(set)];
  }, [groups]);

  const filteredGroups = useMemo(() => {
    if (levelTab === "ALL") return groups;
    return groups.filter((g) => String(g.level || "").trim() === levelTab);
  }, [groups, levelTab]);

  const activeGroup = useMemo(() => groups.find((g) => g._id === groupId) || null, [groups, groupId]);

  const groupLabel = useMemo(() => {
    if (!activeGroup) return "";
    return `${activeGroup.name}${activeGroup.level ? ` (${activeGroup.level})` : ""}`;
  }, [activeGroup]);

  const cols = useMemo(() => data.activities || [], [data.activities]);
  const rows = useMemo(() => data.rows || [], [data.rows]);

  const podium = useMemo(() => {
    const sorted = [...rows].sort((a, b) => Number(b.total ?? 0) - Number(a.total ?? 0));
    return sorted.slice(0, 3);
  }, [rows]);

  // ✅ single source of truth for header/body alignment
  const gridTemplate = useMemo(() => `80px 220px repeat(${cols.length}, 200px) 120px 160px`, [cols.length]);

  function openPrint() {
    setPrintOpen(true);
    setTimeout(() => window.print(), 50);
  }

  function closePrint() {
    setPrintOpen(false);
  }

  async function onPickLevel(lv) {
    setLevelTab(lv);

    // pick first group in this level (or keep if still valid)
    const nextGroups = lv === "ALL" ? groups : groups.filter((g) => String(g.level || "").trim() === lv);
    const stillValid = nextGroups.some((g) => g._id === groupId);
    const nextGid = stillValid ? groupId : nextGroups?.[0]?._id || "";

    setGroupId(nextGid);

    setLoading(true);
    setErr("");
    try {
      await loadTotals(nextGid);
    } catch (e) {
      setErr(e?.message || "Failed to load leaderboard");
    } finally {
      setLoading(false);
    }

    // reset scroll a bit for UX
    if (groupTabsRef.current) groupTabsRef.current.scrollLeft = 0;
  }

  async function onPickGroup(gid) {
    setGroupId(gid);
    setLoading(true);
    setErr("");
    try {
      await loadTotals(gid);
    } catch (e) {
      setErr(e?.message || "Failed to load leaderboard");
    } finally {
      setLoading(false);
    }
  }

  function scrollGroupTabs(dir) {
    const el = groupTabsRef.current;
    if (!el) return;
    const dx = Math.max(240, Math.floor(el.clientWidth * 0.8));
    el.scrollBy({ left: dir === "L" ? -dx : dx, behavior: "smooth" });
  }

  return (
    <>
      <StyleTag />
      <PrintStyles />

      {printOpen ? (
        <PrintView
          onClose={closePrint}
          groupLabel={groupLabel}
          cols={cols}
          rows={rows}
          medalsByActivity={data.medalsByActivity}
          podium={podium}
        />
      ) : null}

      <section style={wrap}>
        {/* Header */}
        <div style={headRow}>
          <div>
            <h3 style={title}>Leaderboard</h3>
            <div style={sub}>Group + level tabs • medals per activity • totals</div>
            {err ? <div style={error}>{err}</div> : null}
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <div className="raPill">
              Total: <b style={{ marginLeft: 6 }}>{rows.length}</b>
            </div>

            <button className="raBtn" type="button" onClick={openPrint} disabled={loading || !rows.length}>
              Print / PDF
            </button>
          </div>
        </div>

        {/* Tabs Card */}
        <div className="raCard" style={{ marginTop: 14, padding: 16 }}>
          <div className="raTabsBlock">
            <div className="raTabsTitle">Level</div>
            <div className="raTabsRow">
              {levels.map((lv) => {
                const active = levelTab === lv;
                return (
                  <button
                    key={lv}
                    type="button"
                    className={`raTab ${active ? "raTabActive" : ""}`}
                    onClick={() => onPickLevel(lv)}
                    disabled={loading}
                    title={lv === "ALL" ? "All Levels" : lv}
                  >
                    {lv === "ALL" ? "All Levels" : lv}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="raTabsDivider" />

          <div className="raTabsBlock">
            <div className="raTabsTitle">Group</div>

            <div className="raGroupTabsShell">
              <button className="raScrollBtn" type="button" onClick={() => scrollGroupTabs("L")} aria-label="Scroll left">
                ‹
              </button>

              <div className="raGroupTabs" ref={groupTabsRef}>
                {filteredGroups.map((g) => {
                  const active = g._id === groupId;
                  return (
                    <button
                      key={g._id}
                      type="button"
                      className={`raTab raGroupTab ${active ? "raTabActive" : ""}`}
                      onClick={() => onPickGroup(g._id)}
                      disabled={loading}
                      title={`${g.name}${g.level ? ` (${g.level})` : ""}`}
                    >
                      <span className="raGroupName">{g.name}</span>
                      {g.level ? <span className="raGroupLevelPill">{g.level}</span> : null}
                    </button>
                  );
                })}
                {!filteredGroups.length ? <div className="raEmptyMini">No groups for this level.</div> : null}
              </div>

              <button className="raScrollBtn" type="button" onClick={() => scrollGroupTabs("R")} aria-label="Scroll right">
                ›
              </button>
            </div>
          </div>
        </div>

        {/* Podium */}
        <div style={podiumWrap}>
          <PodiumCard item={podium[1]} place={2} type="S" groupLabel={groupLabel} cols={cols} medalsByActivity={data.medalsByActivity} />
          <PodiumCard item={podium[0]} place={1} type="G" groupLabel={groupLabel} cols={cols} medalsByActivity={data.medalsByActivity} />
          <PodiumCard item={podium[2]} place={3} type="B" groupLabel={groupLabel} cols={cols} medalsByActivity={data.medalsByActivity} />
        </div>

        {/* Detailed Leaderboard */}
        <div className="raCard" style={{ marginTop: 20, padding: 20 }}>
          <div className="raSectionHeader">
            <div>
              <div className="raSectionTitle">Detailed Leaderboard</div>
              <div className="raSectionSub">
                Showing: <b>{groupLabel || "—"}</b>
              </div>
            </div>

            <div className="raLegend">
              <span>🥇 10+ Gold</span>
              <span>🥈 8–9.99 Silver</span>
              <span>🥉 &lt; 8 Bronze</span>
            </div>
          </div>

          <div className="raScrollX">
            <div className="raTable">
              <div className="raThead raSticky" style={{ gridTemplateColumns: gridTemplate }}>
                <div style={{ textAlign: "center" }}>Rank</div>
                <div>Participant</div>

                {cols.map((a) => (
                  <div key={a._id} className="raActHead">
                    <div className="raActTitle">{a.name}</div>
                    <div className="raActSub">Score • Medal • Export</div>
                  </div>
                ))}

                <div style={{ textAlign: "center" }}>Total</div>
                <div style={{ textAlign: "center" }}>Medals</div>
              </div>

              {rows.map((r) => (
                <div key={r.participantId} className="raTrow" style={{ gridTemplateColumns: gridTemplate }}>
                  <div className="raRank">{r.rank ?? "—"}</div>
                  <div className="raNameMain">{r.name || "—"}</div>

                  {cols.map((a) => {
                    const score = Number(r.byActivity?.[a._id] ?? 0);
                    const medal = data.medalsByActivity?.[a._id]?.[r.participantId];

                    return (
                      <div key={a._id} className="raActivityCellClean">
                        <div className="raScore">{score.toFixed(2)}</div>
                        <MedalIcon type={medal} small />
                        <button
                          className="raIconBtn"
                          type="button"
                          title="Export activity badge"
                          onClick={() =>
                            exportBadgePng({
                              academy: "Rebel Angels",
                              app: "Gymnastics Scoring",
                              groupLabel,
                              participantName: r.name,
                              activityName: a.name,
                              score,
                              medal,
                              dateText: new Date().toLocaleDateString()
                            })
                          }
                        >
                          <DownloadIcon />
                        </button>
                      </div>
                    );
                  })}

                  <div className="raTotal">{Number(r.total ?? 0).toFixed(2)}</div>

                  <div className="raMedalRow">
                    <span>🥇 {r.medals?.G ?? 0}</span>
                    <span>🥈 {r.medals?.S ?? 0}</span>
                    <span>🥉 {r.medals?.B ?? 0}</span>
                  </div>
                </div>
              ))}

              {!loading && rows.length === 0 ? <div className="raEmpty">No scores yet for this group.</div> : null}
              {loading ? <div className="raEmpty">Loading…</div> : null}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* --------------------------- Print View --------------------------- */

function PrintView({ onClose, groupLabel, cols, rows, medalsByActivity, podium }) {
  const dateText = new Date().toLocaleString();

  return (
    <div className="raPrintOverlay" role="dialog" aria-modal="true">
      <div className="raPrintTopbar">
        <div style={{ fontWeight: 950 }}>Print View</div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="raBtn" type="button" onClick={() => window.print()}>
            Print Now
          </button>
          <button className="raBtn raBtnGhost" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="raPrintPage">
        <div className="raPrintHeader">
          <div>
            <div className="raPrintTitle">Leaderboard Report</div>
            <div className="raPrintMeta">
              <span>
                <b>Group:</b> {groupLabel || "—"}
              </span>
              <span>
                <b>Date:</b> {dateText}
              </span>
            </div>
          </div>

          <div className="raPrintLegend">
            <span>🥇 10+ Gold</span>
            <span>🥈 8–9.99 Silver</span>
            <span>🥉 &lt; 8 Bronze</span>
          </div>
        </div>

        <div className="raPrintPodium">
          <PrintPodiumCard item={podium?.[0]} place={1} label="Gold Winner" />
          <PrintPodiumCard item={podium?.[1]} place={2} label="Silver Winner" />
          <PrintPodiumCard item={podium?.[2]} place={3} label="Bronze Winner" />
        </div>

        <div className="raPrintTableWrap">
          <table className="raPrintTable">
            <thead>
              <tr>
                <th style={{ width: 60, textAlign: "center" }}>Rank</th>
                <th style={{ width: 220 }}>Participant</th>
                {cols.map((a) => (
                  <th key={a._id} style={{ width: 140, textAlign: "center" }}>
                    {a.name}
                    <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.7 }}>Score / Medal</div>
                  </th>
                ))}
                <th style={{ width: 100, textAlign: "center" }}>Total</th>
                <th style={{ width: 120, textAlign: "center" }}>Medals</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((r) => (
                <tr key={r.participantId}>
                  <td style={{ textAlign: "center", fontWeight: 800 }}>{r.rank ?? "—"}</td>
                  <td style={{ fontWeight: 800 }}>{r.name || "—"}</td>

                  {cols.map((a) => {
                    const score = Number(r.byActivity?.[a._id] ?? 0);
                    const medal = medalsByActivity?.[a._id]?.[r.participantId];
                    return (
                      <td key={a._id} style={{ textAlign: "center", fontVariantNumeric: "tabular-nums" }}>
                        <div style={{ fontWeight: 800 }}>{score.toFixed(2)}</div>
                        <div style={{ fontSize: 14 }}>{medalEmoji(medal)}</div>
                      </td>
                    );
                  })}

                  <td style={{ textAlign: "center", fontWeight: 900 }}>{Number(r.total ?? 0).toFixed(2)}</td>
                  <td style={{ textAlign: "center", fontWeight: 900 }}>
                    🥇 {r.medals?.G ?? 0} &nbsp; 🥈 {r.medals?.S ?? 0} &nbsp; 🥉 {r.medals?.B ?? 0}
                  </td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td colSpan={2 + cols.length + 2} style={{ textAlign: "center", padding: 18, opacity: 0.7 }}>
                    No data
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="raPrintFooter">Rebel Angels • Gymnastics Scoring • Leaderboard Export</div>
      </div>
    </div>
  );
}

function PrintPodiumCard({ item, place, label }) {
  return (
    <div className="raPrintPodiumCard">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
        <div>
          <div style={{ fontWeight: 950 }}>#{place}</div>
          <div style={{ fontSize: 12, opacity: 0.75 }}>{label}</div>
        </div>
        <div style={{ fontSize: 18 }}>{place === 1 ? "🥇" : place === 2 ? "🥈" : "🥉"}</div>
      </div>
      <div style={{ marginTop: 10, fontWeight: 950, fontSize: 14 }}>{item?.name || "—"}</div>
      <div style={{ marginTop: 6, fontWeight: 900, fontVariantNumeric: "tabular-nums" }}>{Number(item?.total ?? 0).toFixed(2)} pts</div>
    </div>
  );
}

/* --------------------------- Medal UI --------------------------- */

function MedalIcon({ type, small = false }) {
  const [c1, c2, c3] = medalHex(type);
  const size = small ? 28 : 34;
  const ribbonH = small ? 12 : 16;

  if (!type) return null;

  return (
    <div
      className={`raMedal raMedal-${type}`}
      style={{
        width: size,
        height: size,
        "--m1": c1,
        "--m2": c2,
        "--m3": c3,
        "--rH": `${ribbonH}px`
      }}
      title={medalLabel(type)}
    >
      <div className="raMedalCore">
        <span className="raMedalEmoji">{medalEmoji(type)}</span>
      </div>
      <div className="raShine" />
    </div>
  );
}

/* --------------------------- Podium --------------------------- */

function PodiumCard({ item, place, type, groupLabel, cols, medalsByActivity }) {
  if (!item) {
    return (
      <div className="raCard raPodiumCard" style={{ opacity: 0.6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <div style={{ fontWeight: 950 }}>#{place}</div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>No data yet</div>
          </div>
          <MedalIcon type={type} />
        </div>
      </div>
    );
  }

  const topActs = (cols || []).slice(0, 4).map((a) => {
    const medal = medalsByActivity?.[a._id]?.[item.participantId];
    const score = Number(item.byActivity?.[a._id] ?? 0);
    return { name: a.name, medal, score };
  });

  return (
    <div className={`raCard raPodiumCard raPodium-${place}`}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14 }}>
        <div>
          <div className="raPodiumPlace">#{place}</div>
          <div className="raPodiumName">{item.name}</div>
          <div className="raPodiumSub">{groupLabel}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
          <MedalIcon type={type} />
          <div className="raPodiumTotal">{Number(item.total ?? 0).toFixed(2)} pts</div>
        </div>
      </div>

      <div className="raPodiumGrid">
        {topActs.map((x) => (
          <div key={x.name} className="raPodiumMini">
            <div style={{ fontSize: 12, opacity: 0.7 }}>{x.name}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
              <MedalIcon type={x.medal} small />
              <div style={{ fontWeight: 950, fontVariantNumeric: "tabular-nums" }}>{x.score.toFixed(2)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------------------- Badge Export (PNG / No libs) --------------------------- */

function exportBadgePng({ academy, app, groupLabel, participantName, activityName, score, medal, dateText }) {
  const w = 1200;
  const h = 700;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#fff1f2");
  bg.addColorStop(0.35, "#ffffff");
  bg.addColorStop(1, "#f8fafc");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  roundRect(ctx, 70, 60, w - 140, h - 120, 38);
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.fill();
  ctx.strokeStyle = "rgba(225,29,46,0.16)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "rgba(225,29,46,0.14)";
  roundRect(ctx, 100, 95, w - 200, 12, 10);
  ctx.fill();

  ctx.fillStyle = "#0b1220";
  ctx.font = "700 44px system-ui, -apple-system, Segoe UI, Roboto";
  ctx.fillText(academy || "Rebel Angels", 120, 170);

  ctx.fillStyle = "rgba(11,18,32,0.70)";
  ctx.font = "600 22px system-ui, -apple-system, Segoe UI, Roboto";
  ctx.fillText(app || "Gymnastics Scoring", 120, 205);
  ctx.fillText(groupLabel || "", 120, 235);

  ctx.fillStyle = "#0b1220";
  ctx.font = "900 56px system-ui, -apple-system, Segoe UI, Roboto";
  wrapText(ctx, participantName || "—", 120, 320, w - 460, 62);

  ctx.fillStyle = "rgba(11,18,32,0.78)";
  ctx.font = "800 28px system-ui, -apple-system, Segoe UI, Roboto";
  ctx.fillText(`Event: ${activityName || "Activity"}`, 120, 420);

  roundRect(ctx, 120, 455, 360, 110, 24);
  ctx.fillStyle = "rgba(225,29,46,0.08)";
  ctx.fill();
  ctx.strokeStyle = "rgba(225,29,46,0.20)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = RED;
  ctx.font = "900 22px system-ui, -apple-system, Segoe UI, Roboto";
  ctx.fillText("SCORE", 150, 500);

  ctx.fillStyle = "#0b1220";
  ctx.font = "900 48px system-ui, -apple-system, Segoe UI, Roboto";
  ctx.fillText(Number(score ?? 0).toFixed(2), 150, 548);

  drawMedal(ctx, 760, 250, 320, medal);

  ctx.fillStyle = "rgba(11,18,32,0.65)";
  ctx.font = "700 18px system-ui, -apple-system, Segoe UI, Roboto";
  ctx.fillText(`Issued: ${dateText || new Date().toLocaleDateString()}`, 120, 610);

  ctx.fillStyle = "rgba(225,29,46,0.85)";
  ctx.font = "900 20px system-ui, -apple-system, Segoe UI, Roboto";
  ctx.fillText("Rebel Angels — Official Badge", w - 430, 610);

  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  const safeName = `${participantName || "participant"}-${activityName || "badge"}`.replace(/[^\w\-]+/g, "_");
  a.download = `${safeName}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function drawMedal(ctx, x, y, size, type) {
  const [c1, c2, c3] = medalHex(type);

  ctx.save();
  ctx.translate(x, y);

  const ribbonW = size * 0.36;
  const ribbonH = size * 0.46;
  ctx.fillStyle = "#1f78ff";
  roundRect(ctx, size * 0.18, -ribbonH * 0.10, ribbonW, ribbonH, 18);
  ctx.fill();
  ctx.fillStyle = "#1666d8";
  roundRect(ctx, size * 0.46, -ribbonH * 0.10, ribbonW, ribbonH, 18);
  ctx.fill();

  const cx = size * 0.5;
  const cy = size * 0.62;
  const r = size * 0.32;

  const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.55, c2);
  grad.addColorStop(1, c3);

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 10;
  ctx.strokeStyle = "rgba(0,0,0,0.10)";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = "rgba(11,18,32,0.78)";
  ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.font = `900 ${Math.floor(size * 0.18)}px system-ui, -apple-system, Segoe UI, Roboto`;
  ctx.textAlign = "center";
  ctx.fillText(medalEmoji(type), cx, cy + 14);

  const shine = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  shine.addColorStop(0, "rgba(255,255,255,0)");
  shine.addColorStop(0.45, "rgba(255,255,255,0.10)");
  shine.addColorStop(0.55, "rgba(255,255,255,0.45)");
  shine.addColorStop(0.65, "rgba(255,255,255,0.10)");
  shine.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(" ");
  let line = "";
  let yy = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + " ";
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line, x, yy);
      line = words[n] + " ";
      yy += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, yy);
}

function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3v10m0 0 4-4m-4 4-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 17v3h16v-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* --------------------------- Styles --------------------------- */

function StyleTag() {
  return (
    <style>{`
      .raCard{
        background: rgba(255,255,255,0.86);
        border: 1px solid rgba(17,24,39,0.10);
        border-radius: 22px;
        box-shadow: 0 22px 60px rgba(2,8,23,0.10);
        backdrop-filter: blur(14px);
      }
      .raPill{
        padding: 10px 14px;
        border-radius: 999px;
        background: rgba(255,241,242,0.65);
        border: 1px solid rgba(225,29,46,0.18);
        font-weight: 900;
        color: ${RED};
        box-shadow: 0 10px 26px rgba(225,29,46,0.10);
      }

      .raBtn{
        padding: 10px 14px;
        border-radius: 14px;
        border: 1px solid rgba(225,29,46,0.30);
        background: rgba(255,241,242,0.85);
        color: ${RED};
        font-weight: 950;
        cursor: pointer;
        transition: transform .15s ease, box-shadow .2s ease, background .2s ease;
      }
      .raBtn:hover{ box-shadow: 0 14px 34px rgba(225,29,46,0.18); }
      .raBtn:active{ transform: translateY(1px) scale(0.99); }
      .raBtn:disabled{ opacity: .6; cursor: not-allowed; }
      .raBtnGhost{
        background: rgba(255,255,255,0.85);
        border-color: rgba(17,24,39,0.16);
        color: rgba(11,18,32,0.85);
      }

      .raScrollX{ overflow-x:auto; }

      .raTable{
        min-width: 980px;
        border-radius: 18px;
        overflow: hidden;
        border: 1px solid rgba(17,24,39,0.08);
      }
      .raSticky{ position: sticky; top: 0; z-index: 2; }

      .raThead{
        display:grid;
        padding: 12px 14px;
        background: rgba(255,255,255,0.78);
        border-bottom: 1px solid rgba(17,24,39,0.08);
        font-weight: 950;
        font-size: 12px;
        color: rgba(11,18,32,0.75);
        align-items: center;
      }

      .raTrow{
        display:grid;
        padding: 14px 14px;
        background: rgba(255,255,255,0.58);
        border-bottom: 1px solid rgba(17,24,39,0.06);
        align-items: center;
      }
      .raTrow:hover{
        background: rgba(255,255,255,0.74);
        box-shadow: inset 0 0 0 1px rgba(225,29,46,0.10);
      }

      .raEmpty{
        padding: 18px;
        text-align: center;
        opacity: .75;
        background: rgba(255,255,255,0.55);
      }
      .raEmptyMini{
        padding: 10px 12px;
        opacity: .75;
        font-weight: 800;
        white-space: nowrap;
      }

      .raSectionHeader{
        display:flex;
        justify-content:space-between;
        gap:14px;
        flex-wrap:wrap;
        align-items:flex-end;
        margin-bottom: 14px;
      }
      .raSectionTitle{
        font-weight: 950;
        font-size: 16px;
      }
      .raSectionSub{
        font-size: 12px;
        opacity: .72;
        margin-top: 4px;
      }
      .raLegend{
        display:flex;
        gap:10px;
        flex-wrap:wrap;
        align-items:center;
        font-weight: 900;
        font-size: 12px;
        opacity: .85;
      }

      .raActHead{
        display:flex;
        flex-direction:column;
        align-items:center;
        gap:2px;
      }
      .raActTitle{ font-weight: 950; }
      .raActSub{ font-size: 11px; opacity: .6; }

      .raActivityCellClean{
        display:grid;
        grid-template-columns: 70px 34px 40px;
        align-items:center;
        justify-content:center;
        gap:10px;
      }
      .raScore{
        text-align:right;
        font-weight: 900;
        font-variant-numeric: tabular-nums;
      }

      .raRank{ text-align:center; font-weight: 950; }
      .raNameMain{ font-weight: 950; }
      .raTotal{
        text-align:center;
        font-weight: 950;
        color: ${RED};
        font-variant-numeric: tabular-nums;
      }
      .raMedalRow{
        display:flex;
        justify-content:center;
        gap:12px;
        font-weight: 950;
      }

      .raIconBtn{
        width: 36px;
        height: 36px;
        border-radius: 14px;
        border: 1px solid rgba(17,24,39,0.12);
        background: rgba(255,255,255,0.85);
        cursor: pointer;
        display:flex;
        align-items:center;
        justify-content:center;
        transition: transform .15s ease, box-shadow .2s ease, border-color .2s ease;
      }
      .raIconBtn:hover{
        border-color: rgba(225,29,46,0.28);
        box-shadow: 0 12px 30px rgba(225,29,46,0.14);
      }
      .raIconBtn:active{ transform: translateY(1px) scale(0.98); }

      /* Medal */
      .raMedal{
        position: relative;
        border-radius: 999px;
        display:flex;
        align-items:center;
        justify-content:center;
        overflow: hidden;
        box-shadow: 0 10px 22px rgba(2,8,23,0.12);
      }
      .raMedal::before{
        content:"";
        position:absolute;
        top: calc(var(--rH) * -1);
        left: 50%;
        width: 70%;
        height: calc(var(--rH) * 1.55);
        transform: translateX(-50%);
        background: linear-gradient(135deg, rgba(31,120,255,0.95), rgba(22,102,216,0.95));
        border-radius: 16px;
      }
      .raMedalCore{
        width: 100%;
        height: 100%;
        border-radius: 999px;
        background: radial-gradient(circle at 30% 30%, var(--m1), var(--m2), var(--m3));
        border: 2px solid rgba(0,0,0,0.10);
        display:flex;
        align-items:center;
        justify-content:center;
        position: relative;
        z-index: 2;
      }
      .raMedalEmoji{
        font-weight: 900;
        font-size: 14px;
        filter: drop-shadow(0 4px 10px rgba(0,0,0,0.20));
      }
      .raShine{
        position:absolute;
        inset: -40%;
        background: linear-gradient(120deg,
          rgba(255,255,255,0) 40%,
          rgba(255,255,255,0.18) 48%,
          rgba(255,255,255,0.65) 52%,
          rgba(255,255,255,0.18) 56%,
          rgba(255,255,255,0) 64%
        );
        transform: rotate(18deg) translateX(-40%);
        animation: raShine 2.6s ease-in-out infinite;
        z-index: 3;
        pointer-events:none;
        mix-blend-mode: screen;
      }
      @keyframes raShine{
        0%{ transform: rotate(18deg) translateX(-55%); opacity: 0.10;}
        35%{ opacity: 0.55;}
        60%{ opacity: 0.35;}
        100%{ transform: rotate(18deg) translateX(55%); opacity: 0.10;}
      }

      /* Podium */
      .raPodiumCard{
        padding: 16px;
        flex: 1;
        min-width: 260px;
      }
      .raPodium-1{ border: 1px solid rgba(250,204,21,0.25); }
      .raPodium-2{ border: 1px solid rgba(156,163,175,0.25); }
      .raPodium-3{ border: 1px solid rgba(184,115,51,0.22); }
      .raPodiumPlace{ font-weight: 950; color: ${RED}; font-size: 13px; }
      .raPodiumName{ font-weight: 950; font-size: 18px; margin-top: 6px; color: #0b1220; }
      .raPodiumSub{ font-size: 12px; opacity: 0.72; margin-top: 2px; }
      .raPodiumTotal{ font-weight: 950; color: ${RED}; }
      .raPodiumGrid{
        display:grid;
        grid-template-columns: repeat(2, minmax(0,1fr));
        gap: 10px;
        margin-top: 12px;
      }
      .raPodiumMini{
        padding: 12px;
        border-radius: 16px;
        border: 1px solid rgba(17,24,39,0.08);
        background: rgba(255,255,255,0.62);
      }

      /* ✅ Tabs */
      .raTabsBlock{ display:flex; flex-direction:column; gap:10px; }
      .raTabsTitle{
        font-weight: 950;
        font-size: 12px;
        opacity: .78;
      }
      .raTabsRow{
        display:flex;
        gap:10px;
        flex-wrap:wrap;
        align-items:center;
      }
      .raTabsDivider{
        height: 1px;
        background: rgba(17,24,39,0.08);
        margin: 14px 0;
      }
      .raTab{
        padding: 10px 14px;
        border-radius: 999px;
        border: 1px solid rgba(17,24,39,0.12);
        background: rgba(255,255,255,0.80);
        font-weight: 950;
        cursor: pointer;
        transition: box-shadow .2s ease, transform .15s ease, border-color .2s ease;
        white-space: nowrap;
      }
      .raTab:hover{
        border-color: rgba(225,29,46,0.28);
        box-shadow: 0 12px 28px rgba(225,29,46,0.12);
      }
      .raTab:active{ transform: translateY(1px) scale(0.99); }
      .raTab:disabled{ opacity: .6; cursor: not-allowed; }
      .raTabActive{
        border-color: rgba(225,29,46,0.35);
        box-shadow: inset 0 0 0 2px rgba(225,29,46,0.10), 0 12px 30px rgba(225,29,46,0.12);
        background: rgba(255,241,242,0.70);
      }

      .raGroupTabsShell{
        display:flex;
        gap:10px;
        align-items:center;
      }
      .raScrollBtn{
        width: 40px;
        height: 40px;
        border-radius: 14px;
        border: 1px solid rgba(17,24,39,0.12);
        background: rgba(255,255,255,0.85);
        font-weight: 950;
        cursor:pointer;
        transition: box-shadow .2s ease, border-color .2s ease;
      }
      .raScrollBtn:hover{
        border-color: rgba(225,29,46,0.22);
        box-shadow: 0 10px 24px rgba(2,8,23,0.10);
      }

      .raGroupTabs{
        flex: 1;
        display:flex;
        gap:10px;
        overflow-x:auto;
        padding: 2px;
        scroll-behavior:smooth;
      }
      .raGroupTabs::-webkit-scrollbar{ height: 8px; }
      .raGroupTabs::-webkit-scrollbar-thumb{
        background: rgba(17,24,39,0.18);
        border-radius: 999px;
      }

      .raGroupTab{
        display:flex;
        align-items:center;
        gap:10px;
      }
      .raGroupName{ font-weight: 950; }
      .raGroupLevelPill{
        padding: 6px 10px;
        border-radius: 999px;
        background: rgba(255,241,242,0.90);
        border: 1px solid rgba(225,29,46,0.18);
        color: ${RED};
        font-weight: 950;
        font-size: 11px;
      }
    `}</style>
  );
}

function PrintStyles() {
  return (
    <style>{`
      .raPrintOverlay{
        position: fixed;
        inset: 0;
        background: rgba(2,8,23,0.55);
        z-index: 9999;
        display: flex;
        flex-direction: column;
      }
      .raPrintTopbar{
        padding: 12px 14px;
        background: rgba(255,255,255,0.92);
        border-bottom: 1px solid rgba(17,24,39,0.12);
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap: 12px;
      }
      .raPrintPage{
        flex: 1;
        overflow: auto;
        background: #fff;
        padding: 22px;
      }
      .raPrintHeader{
        display:flex;
        justify-content:space-between;
        gap: 18px;
        align-items:flex-end;
        border-bottom: 2px solid #111;
        padding-bottom: 12px;
        margin-bottom: 14px;
      }
      .raPrintTitle{
        font-size: 20px;
        font-weight: 950;
      }
      .raPrintMeta{
        display:flex;
        gap: 14px;
        flex-wrap:wrap;
        margin-top: 8px;
        font-size: 12px;
      }
      .raPrintLegend{
        display:flex;
        gap: 10px;
        flex-wrap:wrap;
        font-size: 12px;
        font-weight: 900;
      }
      .raPrintPodium{
        display:grid;
        grid-template-columns: repeat(3, minmax(0,1fr));
        gap: 12px;
        margin: 14px 0 18px;
      }
      .raPrintPodiumCard{
        border: 1px solid #111;
        border-radius: 10px;
        padding: 12px;
      }

      .raPrintTableWrap{ overflow-x:auto; }
      .raPrintTable{
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
      }
      .raPrintTable th,
      .raPrintTable td{
        border: 1px solid #111;
        padding: 8px 8px;
        vertical-align: middle;
      }
      .raPrintTable thead th{
        background: #f2f2f2;
        font-weight: 950;
      }
      .raPrintFooter{
        margin-top: 14px;
        font-size: 11px;
        opacity: .85;
        border-top: 1px solid #111;
        padding-top: 10px;
      }

      @media print{
        body * { visibility: hidden; }
        .raPrintOverlay, .raPrintOverlay * { visibility: visible; }

        .raPrintOverlay{
          position: static !important;
          inset: auto !important;
          background: #fff !important;
        }
        .raPrintTopbar{ display: none !important; }
        .raPrintPage{ padding: 0 !important; }

        .raPrintPodiumCard{ break-inside: avoid; }
        table, tr, td, th { break-inside: avoid; }
      }
    `}</style>
  );
}

/* --------------------------- Layout --------------------------- */

const wrap = {
  padding: 18,
  borderRadius: 22,
  border: "1px solid rgba(17,24,39,0.10)",
  background:
    "linear-gradient(135deg, rgba(255,241,242,0.75), rgba(255,255,255,0.88) 45%, rgba(248,250,252,0.94))"
};

const headRow = {
  display: "flex",
  justifyContent: "space-between",
  gap: 14,
  flexWrap: "wrap",
  alignItems: "flex-start"
};

const title = { margin: 0, fontWeight: 950, fontSize: 22, color: "#0b1220" };
const sub = { marginTop: 6, fontSize: 12, opacity: 0.75 };
const error = { marginTop: 10, color: "crimson", fontWeight: 900 };

const podiumWrap = {
  marginTop: 14,
  display: "flex",
  gap: 14,
  flexWrap: "wrap",
  alignItems: "stretch"
};
