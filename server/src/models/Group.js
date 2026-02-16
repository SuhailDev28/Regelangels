import mongoose from "mongoose";

const GroupSchema = new mongoose.Schema(
  { name: { type: String, required: true, trim: true }, level: { type: String, default: "" } },
  { timestamps: true }
);

export default mongoose.model("Group", GroupSchema);
