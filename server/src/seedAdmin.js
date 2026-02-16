import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB } from "./db.js";
import User from "./models/User.js";

await connectDB(process.env.MONGODB_URI);

const email = "admin@demo.com";
const exists = await User.findOne({ email });
if (exists) {
  console.log("Admin already exists:", email);
  process.exit(0);
}

const passwordHash = await bcrypt.hash("Admin@12345", 10);
await User.create({ name: "Admin", email, passwordHash, role: "ADMIN" });

console.log("✅ Seeded admin:", email, "password: Admin@12345");
process.exit(0);
