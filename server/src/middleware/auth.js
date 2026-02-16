import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Missing token" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.sub).lean();
    if (!user || !user.isActive) return res.status(401).json({ message: "Invalid user" });
    req.user = { id: user._id.toString(), role: user.role, name: user.name, email: user.email };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}
