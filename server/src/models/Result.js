import mongoose from "mongoose";

const resultSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      default: null
    },
    teacherName: { type: String, required: true },
    semester: { type: Number, required: true },
    examName: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    assessmentType: {
      type: String,
      enum: ["Class Test", "Mid Term", "End Term"],
      required: true
    },
    marksObtained: { type: Number, required: true },
    totalMarks: { type: Number, required: true },
    grade: { type: String, default: "" },
    examDate: { type: Date, required: true }
  },
  { timestamps: true }
);

export const Result = mongoose.model("Result", resultSchema);
