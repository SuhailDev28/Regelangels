import mongoose from "mongoose";

const JudgeAssignmentSchema = new mongoose.Schema(
  {
    judgeUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    groupIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true }],
    activityIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Activity", required: true }]
  },
  { timestamps: true }
);

// One assignment doc per judge
JudgeAssignmentSchema.index({ judgeUserId: 1 }, { unique: true });

export default mongoose.model("JudgeAssignment", JudgeAssignmentSchema);
