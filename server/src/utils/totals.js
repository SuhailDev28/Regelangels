import Score from "../models/Score.js";
import Participant from "../models/Participant.js";
import Activity from "../models/Activity.js";

// ✅ Threshold medal rule:
// < 8  => Bronze
// 8-9.99 => Silver
// >= 10 => Gold
function medalByScore(score) {
  const s = Number(score ?? 0);
  if (s >= 10) return "G";
  if (s >= 8) return "S";
  return "B";
}

export async function computeTotalsForGroup(groupId) {
  const activities = await Activity.find().select("name").lean();

  const participants = await Participant.find({ groupId })
    .populate("userId", "name")
    .lean();

  const participantIds = participants.map((p) => p._id);

  // total per participant+activity (sum of judges)
  const agg = await Score.aggregate([
    { $match: { participantId: { $in: participantIds } } },
    {
      $group: {
        _id: { participantId: "$participantId", activityId: "$activityId" },
        total: { $sum: "$value" }
      }
    }
  ]);

  // map: participantId -> byActivity[activityId] = score
  const byParticipant = new Map();
  for (const row of agg) {
    const pid = String(row._id.participantId);
    const aid = String(row._id.activityId);
    if (!byParticipant.has(pid)) byParticipant.set(pid, {});
    byParticipant.get(pid)[aid] = row.total;
  }

  // base rows
  const rows = participants.map((p) => {
    const pid = String(p._id);
    const byActivity = byParticipant.get(pid) || {};
    const total = Object.values(byActivity).reduce((s, v) => s + (v || 0), 0);
    return {
      participantId: pid,
      name: p.userId?.name || "—",
      byActivity,
      total
    };
  });

  // ✅ medals per activity by SCORE THRESHOLD (not rank)
  const medalsByActivity = {}; // activityId -> { participantId: "G"|"S"|"B" }
  for (const a of activities) {
    const aid = String(a._id);
    medalsByActivity[aid] = {};

    for (const r of rows) {
      const pid = String(r.participantId);
      const score = r.byActivity?.[aid] ?? 0;
      medalsByActivity[aid][pid] = medalByScore(score);
    }
  }

  // medals tally per participant (across all activities)
  const medalTally = {}; // participantId -> { G,S,B,total }
  for (const r of rows) {
    const pid = String(r.participantId);
    medalTally[pid] = { G: 0, S: 0, B: 0, total: 0 };
  }

  for (const aid of Object.keys(medalsByActivity)) {
    const map = medalsByActivity[aid];
    for (const pid of Object.keys(map)) {
      const m = map[pid]; // "G" | "S" | "B"
      medalTally[pid][m] += 1;
      medalTally[pid].total += 1;
    }
  }

  // sort leaderboard by TOTAL POINTS (keep as-is)
  rows.sort((a, b) => b.total - a.total);

  return {
    groupId: String(groupId),
    activities: activities.map((a) => ({ _id: String(a._id), name: a.name })),
    rows: rows.map((r, idx) => ({
      ...r,
      rank: idx + 1,
      medals: medalTally[String(r.participantId)] || { G: 0, S: 0, B: 0, total: 0 }
    })),
    medalsByActivity
  };
}
