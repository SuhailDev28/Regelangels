import mongoose from "mongoose";

const ScoreSchema = new mongoose.Schema(
  {
    participantId: { type: mongoose.Schema.Types.ObjectId, ref: "Participant", required: true },
    judgeUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    activityId: { type: mongoose.Schema.Types.ObjectId, ref: "Activity", required: true },
    value: { type: Number, required: true },
    notes: { type: String, default: "" }
  },
  { timestamps: true }
);

ScoreSchema.index({ participantId: 1, judgeUserId: 1, activityId: 1 }, { unique: true });

export default mongoose.model("Score", ScoreSchema);
