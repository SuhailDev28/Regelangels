import mongoose from "mongoose";

const ActivitySchema = new mongoose.Schema(
  { name: { type: String, required: true, trim: true }, maxScore: { type: Number, default: 10 } },
  { timestamps: true }
);

export default mongoose.model("Activity", ActivitySchema);
