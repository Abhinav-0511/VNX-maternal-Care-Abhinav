const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    senderRole: {
      type: String,
      enum: ["doctor", "patient"],
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
    },
    readByDoctor: {
      type: Boolean,
      default: false,
    },
    readByPatient: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

messageSchema.index({ doctorId: 1, patientId: 1, createdAt: -1 });
messageSchema.index({ doctorId: 1, senderRole: 1, readByDoctor: 1 });
messageSchema.index({ patientId: 1, senderRole: 1, readByPatient: 1 });

module.exports = mongoose.model("Message", messageSchema);
