import express from "express";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";
import Participant from "../models/Participant.js";
import Score from "../models/Score.js";
import Award from "../models/Award.js";
import { buildCertificatePdf } from "../utils/certificatePdf.js";

const router = express.Router();
router.use(auth, requireRole("PARTICIPANT"));

router.get("/me", async (req, res) => {
  const participant = await Participant.findOne({ userId: req.user.id })
    .populate("groupId", "name level")
    .populate("userId", "name email")
    .lean();
  if (!participant) return res.status(404).json({ message: "Participant profile missing" });

  const scores = await Score.find({ participantId: participant._id })
    .populate("activityId", "name")
    .populate("judgeUserId", "name")
    .lean();

  const total = scores.reduce((s, x) => s + (x.value || 0), 0);
  const awards = await Award.find({ participantId: participant._id }).lean();

  res.json({ participant, scores, total, awards });
});

router.get("/certificate/me.pdf", async (req, res) => {
  const participant = await Participant.findOne({ userId: req.user.id })
    .populate("userId", "name")
    .populate("groupId", "name level")
    .lean();
  if (!participant) return res.status(404).json({ message: "Participant profile missing" });

  const totals = await Score.aggregate([
    { $match: { participantId: participant._id } },
    { $group: { _id: "$participantId", total: { $sum: "$value" } } }
  ]);

  const total = totals?.[0]?.total ?? 0;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="certificate-${participant._id}.pdf"`);

  const doc = buildCertificatePdf({
    appName: process.env.APP_NAME,
    signatory: process.env.CERT_SIGNATORY,
    participantName: participant.userId.name,
    groupName: participant.groupId.name,
    level: participant.groupId.level,
    total
  });

  doc.pipe(res);
  doc.end();
});

export default router;
