import mongoose from "mongoose";

const courseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    department: { type: String, required: true },
    credits: { type: Number, required: true },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: "Faculty" }
  },
  { timestamps: true }
);

export const Course = mongoose.model("Course", courseSchema);
