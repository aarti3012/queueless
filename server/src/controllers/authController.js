import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { clearAuthCookie, setAuthCookie } from "../middleware/auth.js";
import {
  HttpError,
  validateLoginPayload,
  validateRegisterPayload,
} from "../utils/validators.js";

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizationId: user.organizationId || null,
    createdAt: user.createdAt,
  };
}

export async function register(req, res) {
  const { name, email, password } = validateRegisterPayload(req.body);

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new HttpError(409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await User.create({
    name,
    email,
    passwordHash,
    role: "customer",
  });

  setAuthCookie(res, created);
  res.status(201).json({ user: sanitizeUser(created) });
}

export async function login(req, res) {
  const { email, password } = validateLoginPayload(req.body);

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) {
    throw new HttpError(401, "Invalid email or password.");
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    throw new HttpError(401, "Invalid email or password.");
  }

  setAuthCookie(res, user);
  res.json({ user: sanitizeUser(user) });
}

export async function logout(req, res) {
  clearAuthCookie(res);
  res.json({ message: "Logged out successfully." });
}

export async function getMe(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}
