import express from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";

import User from "../models/User.js";
import Group from "../models/Group.js";
import Activity from "../models/Activity.js";
import Participant from "../models/Participant.js";
import JudgeAssignment from "../models/JudgeAssignment.js";
import Score from "../models/Score.js";
import Award from "../models/Award.js";
import { computeTotalsForGroup } from "../utils/totals.js";
import { buildCertificatePdf } from "../utils/certificatePdf.js";

const router = express.Router();
router.use(auth, requireRole("ADMIN"));

// ---- Groups ----
router.get("/groups", async (_, res) => res.json(await Group.find().lean()));
router.post("/groups", async (req, res) => {
  const { name, level } = z.object({ name: z.string().min(1), level: z.string().optional() }).parse(req.body);
  res.json(await Group.create({ name, level: level || "" }));
});
router.put("/groups/:id", async (req, res) => {
  const { name, level } = z.object({ name: z.string().min(1), level: z.string().optional() }).parse(req.body);
  res.json(await Group.findByIdAndUpdate(req.params.id, { name, level: level || "" }, { new: true }));
});
router.delete("/groups/:id", async (req, res) => {
  await Group.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// ---- Activities ----
router.get("/activities", async (_, res) => res.json(await Activity.find().lean()));
router.post("/activities", async (req, res) => {
  const { name, maxScore } = z.object({ name: z.string().min(1), maxScore: z.number().optional() }).parse(req.body);
  res.json(await Activity.create({ name, maxScore: maxScore ?? 10 }));
});
router.put("/activities/:id", async (req, res) => {
  const { name, maxScore } = z.object({ name: z.string().min(1), maxScore: z.number().optional() }).parse(req.body);
  res.json(await Activity.findByIdAndUpdate(req.params.id, { name, maxScore: maxScore ?? 10 }, { new: true }));
});
router.delete("/activities/:id", async (req, res) => {
  await Activity.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// ---- Users ----
router.post("/users", async (req, res) => {
  const schema = z.object({
    name: z.string().min(1),
    email: z.string().email().optional(),      // ✅ optional
    password: z.string().min(6),
    role: z.enum(["JUDGE", "PARTICIPANT"])
  });

  const { name, email, password, role } = schema.parse(req.body);

  // ✅ If judge: email MUST exist
  if (role === "JUDGE" && !email) {
    return res.status(400).json({ message: "Email is required for JUDGE" });
  }

  // ✅ If participant: allow missing email by auto-creating a unique internal email
  const safeEmail =
    (email && email.toLowerCase()) ||
    `participant_${Date.now()}_${Math.floor(Math.random() * 1000)}@noemail.local`;

  // ✅ prevent duplicates if email provided
  const exists = await User.findOne({ email: safeEmail });
  if (exists) return res.status(400).json({ message: "Email already in use" });

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email: safeEmail,
    passwordHash,
    role
  });

  res.json({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive
  });
});


// Update user (name/email/isActive). Email must stay unique.
router.put("/users/:id", async (req, res) => {
  const schema = z.object({
    name: z.string().min(1).optional(),
    email: z.string().email().optional(),
    isActive: z.boolean().optional()
  });
  const payload = schema.parse(req.body);

  if (payload.email) payload.email = payload.email.toLowerCase();

  // protect admin users from being edited here
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: "User not found" });
  if (u.role === "ADMIN") return res.status(400).json({ message: "Cannot modify ADMIN user" });

  if (payload.email && payload.email !== u.email) {
    const exists = await User.findOne({ email: payload.email });
    if (exists) return res.status(400).json({ message: "Email already in use" });
  }

  const updated = await User.findByIdAndUpdate(req.params.id, payload, { new: true }).select("-passwordHash");
  res.json(updated);
});

// Soft delete user (deactivate)
router.delete("/users/:id", async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: "User not found" });
  if (u.role === "ADMIN") return res.status(400).json({ message: "Cannot delete ADMIN user" });
  u.isActive = false;
  await u.save();
  res.json({ ok: true });
});

router.get("/judges", async (_, res) =>
  res.json(await User.find({ role: "JUDGE" }).select("-passwordHash").lean())
);

// ---- Participants ----
router.post("/participants", async (req, res) => {
  const schema = z.object({
    userId: z.string().min(1),
    groupId: z.string().min(1),
    age: z.number().optional(),
    bibNo: z.string().optional()
  });
  const { userId, groupId, age, bibNo } = schema.parse(req.body);
  res.json(await Participant.create({ userId, groupId, age: age ?? null, bibNo: bibNo ?? "" }));
});

router.get("/participants", async (_, res) => {
  const rows = await Participant.find()
    .populate("userId", "name email isActive")
    .populate("groupId", "name level")
    .lean();
  res.json(rows);
});

router.put("/participants/:id", async (req, res) => {
  const schema = z.object({
    groupId: z.string().min(1),
    age: z.number().optional(),
    bibNo: z.string().optional()
  });
  const { groupId, age, bibNo } = schema.parse(req.body);
  res.json(await Participant.findByIdAndUpdate(req.params.id, { groupId, age: age ?? null, bibNo: bibNo ?? "" }, { new: true }));
});

// Delete participant profile only
router.delete("/participants/:id", async (req, res) => {
  await Participant.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// Full delete participant: delete profile + deactivate user
router.delete("/participants/:id/full", async (req, res) => {
  const p = await Participant.findById(req.params.id).lean();
  if (!p) return res.status(404).json({ message: "Participant not found" });
  await Participant.findByIdAndDelete(req.params.id);
  await User.findByIdAndUpdate(p.userId, { isActive: false });
  res.json({ ok: true });
});

// ---- Assignments ----
router.post("/judge-assignments", async (req, res) => {
  
  const schema = z.object({
    judgeUserId: z.string().min(1),
    activityIds: z.array(z.string().min(1)).min(1),
    groupIds: z.array(z.string().min(1)).min(1)
  });
  const payload = schema.parse(req.body);

  const doc = await JudgeAssignment.findOneAndUpdate(
    { judgeUserId: payload.judgeUserId },
    payload,
    { upsert: true, new: true }
  );
  res.json(doc);
});

router.get("/judge-assignments", async (_, res) => {
  const rows = await JudgeAssignment.find()
    .populate("judgeUserId", "name email")
    .populate("activityIds", "name")
    .populate("groupIds", "name level")
    .lean();
  res.json(rows);
});



// Delete assignment
router.delete("/judge-assignments/:id", async (req, res) => {
  const doc = await JudgeAssignment.findById(req.params.id);
  if (!doc) return res.status(404).json({ message: "Assignment not found" });

  await JudgeAssignment.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// ---- Totals ----
router.get("/totals/group/:groupId", async (req, res) => {
  res.json(await computeTotalsForGroup(req.params.groupId));
});

// ---- Awards ----
router.post("/awards", async (req, res) => {
  const { participantId, type, title } = z.object({
    participantId: z.string().min(1),
    type: z.enum(["MEDAL", "CERTIFICATE"]),
    title: z.string().optional()
  }).parse(req.body);

  res.json(await Award.create({ participantId, type, title: title ?? "" }));
});

// ---- Certificate PDF (admin) ----
router.get("/certificate/:participantId.pdf", async (req, res) => {
  const participant = await Participant.findById(req.params.participantId)
    .populate("userId", "name")
    .populate("groupId", "name level")
    .lean();
  if (!participant) return res.status(404).json({ message: "Not found" });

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
