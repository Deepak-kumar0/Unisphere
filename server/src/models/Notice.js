import mongoose from "mongoose";

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    audience: {
      type: String,
      enum: ["all", "students", "teachers"],
      default: "students"
    },
    course: { type: String, default: "" },
    section: { type: String, default: "" },
    semester: { type: Number, default: 0 },
    createdByRole: {
      type: String,
      enum: ["super_admin", "teacher"],
      required: true
    },
    createdByName: { type: String, required: true, trim: true },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      default: null
    }
  },
  { timestamps: true }
);

export const Notice = mongoose.model("Notice", noticeSchema);
