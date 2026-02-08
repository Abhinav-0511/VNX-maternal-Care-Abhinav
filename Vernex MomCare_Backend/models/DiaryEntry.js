const mongoose = require("mongoose");

const diaryEntrySchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    entryDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    mood: {
      type: String,
      enum: ["happy", "calm", "tired", "sad", ""],
      default: "",
    },
    text: {
      type: String,
      default: "",
    },
    photos: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

diaryEntrySchema.index({ patientId: 1, entryDate: 1 }, { unique: true });

module.exports = mongoose.model("DiaryEntry", diaryEntrySchema);
