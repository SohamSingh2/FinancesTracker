import { z } from "zod";
import User from "../models/User.js";
import { signToken } from "../utils/jwt.js";

const signupSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

function userPayload(user) {
  return { id: user._id.toString(), name: user.name, email: user.email };
}

export async function signup(req, res, next) {
  try {
    const data = signupSchema.parse(req.body);
    const exists = await User.exists({ email: data.email.toLowerCase() });
    if (exists) return res.status(409).json({ message: "Email already registered" });

    const user = await User.create(data);
    res.status(201).json({ user: userPayload(user), token: signToken(user) });
  } catch (error) {
    error.status = error.name === "ZodError" ? 400 : error.status;
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const data = loginSchema.parse(req.body);
    const user = await User.findOne({ email: data.email.toLowerCase() });
    if (!user || !(await user.comparePassword(data.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json({ user: userPayload(user), token: signToken(user) });
  } catch (error) {
    error.status = error.name === "ZodError" ? 400 : error.status;
    next(error);
  }
}

export function me(req, res) {
  res.json({ user: userPayload(req.user) });
}
