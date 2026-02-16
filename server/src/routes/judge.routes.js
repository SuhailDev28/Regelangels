import express from "express";
import { z } from "zod";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";
import JudgeAssignment from "../models/JudgeAssignment.js";
import Participant from "../models/Participant.js";
import Score from "../models/Score.js";

const router = express.Router();
router.use(auth, requireRole("JUDGE"));

router.get("/me/assignments", async (req, res) => {
  const asg = await JudgeAssignment.findOne({ judgeUserId: req.user.id })
    .populate("activityIds", "name maxScore")
    .populate("groupIds", "name level")
    .lean();
  res.json(asg || null);
});

router.get("/participants", async (req, res) => {
  const asg = await JudgeAssignment.findOne({ judgeUserId: req.user.id }).lean();
  if (!asg) return res.json([]);

  const rows = await Participant.find({ groupId: { $in: asg.groupIds } })
    .populate("userId", "name")
    .populate("groupId", "name level")
    .lean();
  res.json(rows);
});

router.post("/score", async (req, res) => {
  const schema = z.object({
    participantId: z.string().min(1),
    activityId: z.string().min(1),
    value: z.number().min(0).max(10),
    notes: z.string().optional()
  });
  const { participantId, activityId, value, notes } = schema.parse(req.body);

  const asg = await JudgeAssignment.findOne({ judgeUserId: req.user.id }).lean();
  if (!asg) return res.status(403).json({ message: "No assignments" });

  if (!asg.activityIds.map(String).includes(activityId)) {
    return res.status(403).json({ message: "Not assigned to this activity" });
  }

  const participant = await Participant.findById(participantId).lean();
  if (!participant) return res.status(404).json({ message: "Participant not found" });

  if (!asg.groupIds.map(String).includes(String(participant.groupId))) {
    return res.status(403).json({ message: "Not assigned to this group" });
  }

  const doc = await Score.findOneAndUpdate(
    { participantId, judgeUserId: req.user.id, activityId },
    { value, notes: notes ?? "" },
    { upsert: true, new: true }
  );

  res.json(doc);
});

export default router;
