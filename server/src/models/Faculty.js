import mongoose from "mongoose";

const facultySchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    facultyId: { type: String, required: true, unique: true },
    department: { type: String, required: true },
    designation: { type: String, default: "Teacher" },
    phone: { type: String, default: "" },
    qualification: { type: String, default: "" }
  },
  { timestamps: true }
);

export const Faculty = mongoose.model("Faculty", facultySchema);
