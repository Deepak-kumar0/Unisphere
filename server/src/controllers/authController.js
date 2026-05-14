import jwt from "jsonwebtoken";
import { Attendance } from "../models/Attendance.js";
import { Faculty } from "../models/Faculty.js";
import { Query } from "../models/Query.js";
import { Result } from "../models/Result.js";
import { Student } from "../models/Student.js";
import { Task } from "../models/Task.js";
import { Timetable } from "../models/Timetable.js";
import { User } from "../models/User.js";
import { ensureProfilesFromUsers } from "./roleController.js";

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "7d"
  });

export const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({ name, email, password, role });

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createSuperAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: "super_admin"
    });

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    await ensureProfilesFromUsers();

    const { email, password, role } = req.body;
    const user = await User.findOne({ email });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (role && user.role !== role) {
      return res.status(401).json({ message: "Selected role does not match this account" });
    }

    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getCurrentUser = async (req, res) => {
  return res.json(req.user);
};

export const bootstrapDemoData = async (_req, res) => {
  try {
    await Promise.all([
      User.deleteMany({ role: { $ne: "super_admin" } }),
      Faculty.deleteMany({}),
      Student.deleteMany({}),
      Task.deleteMany({}),
      Query.deleteMany({}),
      Attendance.deleteMany({}),
      Result.deleteMany({}),
      Timetable.deleteMany({})
    ]);

    const adminEmail = "nehakapoor.admin@gmail.com";
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      await User.create({
        name: "Dr. Neha Kapoor",
        email: adminEmail,
        password: "admin123",
        role: "super_admin",
        referenceId: null
      });
    }

    return res.json({
      message: "Only super admin data is available",
      credentials: {
        superAdmin: {
          email: "nehakapoor.admin@gmail.com",
          password: "admin123"
        }
      }
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
