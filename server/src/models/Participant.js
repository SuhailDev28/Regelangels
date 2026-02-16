import mongoose from "mongoose";

const ParticipantSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true },
    age: { type: Number, default: null },
    bibNo: { type: String, default: "" }
  },
  { timestamps: true }
);

export default mongoose.model("Participant", ParticipantSchema);
