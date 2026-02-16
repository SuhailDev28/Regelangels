import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./db.js";

import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import judgeRoutes from "./routes/judge.routes.js";
import participantRoutes from "./routes/participant.routes.js";

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_, res) => res.json({ ok: true }));
app.get("/", (req, res) => res.send("API running ✅"));


app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/judge", judgeRoutes);
app.use("/api/participant", participantRoutes);


const port = process.env.PORT || 8080;

await connectDB(process.env.MONGODB_URI);

app.listen(port, () => console.log(`🚀 Server running on :${port}`));
