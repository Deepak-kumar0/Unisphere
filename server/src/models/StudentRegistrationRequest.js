import mongoose from "mongoose";

const studentRegistrationRequestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    department: { type: String, required: true },
    course: { type: String, default: "" },
    section: { type: String, default: "" },
    rollNo: { type: String, default: "" },
    semester: { type: Number, default: 1 },
    phone: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },
    reviewedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

export const StudentRegistrationRequest = mongoose.model(
  "StudentRegistrationRequest",
  studentRegistrationRequestSchema
);
