import mongoose from "mongoose";

const AwardSchema = new mongoose.Schema(
  {
    participantId: { type: mongoose.Schema.Types.ObjectId, ref: "Participant", required: true },
    type: { type: String, enum: ["MEDAL", "CERTIFICATE"], required: true },
    title: { type: String, default: "" },
    issuedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export default mongoose.model("Award", AwardSchema);
