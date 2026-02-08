const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const User = require('../models/User');
const Patient = require('../models/Patient');
const DiaryEntry = require('../models/DiaryEntry');
const Message = require('../models/Message');

const DAY_MS = 1000 * 60 * 60 * 24;
const GESTATION_DAYS = 280;

const computeGestationalWeek = (pregnancyStartDate) => {
  const startMs = new Date(pregnancyStartDate).getTime();
  if (!Number.isFinite(startMs)) return 0;
  const elapsedDays = Math.max(0, Math.floor((Date.now() - startMs) / DAY_MS));
  return Math.min(40, Math.floor(elapsedDays / 7) + 1);
};

const withComputedPregnancyFields = (patientDoc) => {
  const patient = patientDoc.toObject ? patientDoc.toObject() : patientDoc;
  const gestationalWeek = computeGestationalWeek(patient.pregnancyStartDate);
  const dueDate = Number.isFinite(new Date(patient.pregnancyStartDate).getTime())
    ? new Date(new Date(patient.pregnancyStartDate).getTime() + GESTATION_DAYS * DAY_MS)
    : null;
  const assignedDoctorName =
    patient.doctorId && typeof patient.doctorId === 'object' && patient.doctorId.name
      ? patient.doctorId.name
      : null;
  const doctorId =
    patient.doctorId && typeof patient.doctorId === 'object' && patient.doctorId._id
      ? patient.doctorId._id
      : patient.doctorId;

  return {
    ...patient,
    doctorId,
    assignedDoctorName,
    gestationalWeek: gestationalWeek || patient.gestationalWeek || 0,
    dueDate,
  };
};

const normalizeExperience = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `${value} Years`;
  }

  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed;
};

const isValidEntryDate = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

const resolveDoctorNameFromRef = async (doctorRef) => {
  if (!doctorRef) return null;

  if (typeof doctorRef === 'object' && doctorRef.name) {
    return doctorRef.name;
  }

  const rawRef =
    typeof doctorRef === 'object' && doctorRef._id
      ? doctorRef._id
      : doctorRef;
  const ref = String(rawRef).trim();

  let doctor = null;
  if (mongoose.Types.ObjectId.isValid(ref)) {
    doctor = await User.findById(ref).select('name');
  }

  if (!doctor) {
    doctor = await User.findOne({ email: ref, role: 'doctor' }).select('name');
  }

  if (!doctor) {
    doctor = await User.findOne({ name: ref, role: 'doctor' }).select('name');
  }

  return doctor?.name || null;
};

const isOngoingPatient = (pregnancyStartDate) => {
  const startMs = new Date(pregnancyStartDate).getTime();
  if (!Number.isFinite(startMs)) return false;
  const dueMs = startMs + GESTATION_DAYS * DAY_MS;
  return Date.now() <= dueMs;
};

const toMessageDto = (messageDoc) => ({
  _id: messageDoc._id,
  doctorId: messageDoc.doctorId,
  patientId: messageDoc.patientId,
  senderId: messageDoc.senderId,
  receiverId: messageDoc.receiverId,
  senderRole: messageDoc.senderRole,
  content: messageDoc.content,
  readByDoctor: Boolean(messageDoc.readByDoctor),
  readByPatient: Boolean(messageDoc.readByPatient),
  createdAt: messageDoc.createdAt,
  updatedAt: messageDoc.updatedAt,
});

const {
  login,
  createDoctorByAdmin,
  createPatientByDoctor,
} = require("../controllers/authController");

// ================= AUTH =================
router.post("/login", login);

// ================= ADMIN =================
router.post("/admin/create-doctor", createDoctorByAdmin);

// ✅ GET ALL DOCTORS WITH PATIENT COUNT (ADMIN)
router.get('/admin/doctors', async (req, res) => {
  try {
    const doctors = await User.find({ role: 'doctor' }).select('-password');

    // 🔥 Attach patient count to each doctor
    const doctorsWithCounts = await Promise.all(
      doctors.map(async (doctor) => {
        const patientCount = await Patient.countDocuments({
          doctorId: doctor._id,
        });

        return {
          _id: doctor._id,
          name: doctor.name,
          email: doctor.email,
          specialty: doctor.specialty,
          phone: doctor.phone,
          patientCount,
        };
      })
    );

    res.status(200).json({
      success: true,
      doctors: doctorsWithCounts,
    });
  } catch (error) {
    console.error('Error fetching doctors:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctors',
    });
  }
});

// ================= DOCTOR =================
router.post("/doctor/create-patient", createPatientByDoctor);

// Get all patients for a doctor
router.get('/doctor/patients/:doctorId', async (req, res) => {
  try {
    const { doctorId } = req.params;

    const patients = await Patient.find({ doctorId });
    const normalizedPatients = patients.map(withComputedPregnancyFields);

    res.status(200).json({
      success: true,
      patients: normalizedPatients,
    });
  } catch (error) {
    console.error('Fetch patients error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch patients',
    });
  }
});

// Get a single patient by patient ID
router.get('/patient/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;
    const patient = await Patient.findById(patientId)
      .select('-password')
      .populate('doctorId', 'name email');

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    const normalizedPatient = withComputedPregnancyFields(patient);

    // Fallback: resolve doctor name even if populate does not hydrate older records.
    if (!normalizedPatient.assignedDoctorName && normalizedPatient.doctorId) {
      const doctorName = await resolveDoctorNameFromRef(normalizedPatient.doctorId);
      if (doctorName) {
        normalizedPatient.assignedDoctorName = doctorName;
      }
    }

    res.status(200).json({
      success: true,
      patient: normalizedPatient,
    });
  } catch (error) {
    console.error('Fetch patient profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch patient profile',
    });
  }
});

// Update a patient profile by patient ID
router.patch('/patient/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;
    const {
      name,
      email,
      age,
      contactPhone,
      husbandName,
      pregnancyStartDate,
    } = req.body;

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    if (typeof name === 'string') patient.name = name.trim();
    if (typeof age !== 'undefined') patient.age = Number(age) || 0;
    if (typeof contactPhone === 'string') patient.contactPhone = contactPhone.trim();
    if (typeof husbandName === 'string') patient.husbandName = husbandName.trim();

    if (typeof email === 'string' && email.trim() && email.trim() !== patient.email) {
      const existingEmail = await Patient.findOne({ email: email.trim(), _id: { $ne: patient._id } });
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: 'Email is already in use by another patient',
        });
      }
      patient.email = email.trim();
    }

    if (typeof pregnancyStartDate === 'string' && pregnancyStartDate.trim()) {
      const parsedStartDate = new Date(pregnancyStartDate);
      if (!Number.isFinite(parsedStartDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid pregnancy start date',
        });
      }
      patient.pregnancyStartDate = parsedStartDate;
      patient.gestationalWeek = computeGestationalWeek(parsedStartDate);
    }

    await patient.save();
    const updatedPatient = await Patient.findById(patientId)
      .select('-password')
      .populate('doctorId', 'name email');

    const normalizedPatient = withComputedPregnancyFields(updatedPatient);
    if (!normalizedPatient.assignedDoctorName && normalizedPatient.doctorId) {
      const doctorName = await resolveDoctorNameFromRef(normalizedPatient.doctorId);
      if (doctorName) {
        normalizedPatient.assignedDoctorName = doctorName;
      }
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      patient: normalizedPatient,
    });
  } catch (error) {
    console.error('Update patient profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update patient profile',
    });
  }
});

// Get patient diary entry by date
router.get('/patient/diary/:patientId/:entryDate', async (req, res) => {
  try {
    const { patientId, entryDate } = req.params;

    if (!isValidEntryDate(entryDate)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD.',
      });
    }

    const patient = await Patient.findById(patientId).select('_id');
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    const entry = await DiaryEntry.findOne({ patientId, entryDate }).select('-__v');

    res.status(200).json({
      success: true,
      entry: entry || null,
    });
  } catch (error) {
    console.error('Fetch diary entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch diary entry',
    });
  }
});

// Upsert patient diary entry by date
router.put('/patient/diary/:patientId/:entryDate', async (req, res) => {
  try {
    const { patientId, entryDate } = req.params;
    const { mood, text, photos } = req.body;

    if (!isValidEntryDate(entryDate)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD.',
      });
    }

    const patient = await Patient.findById(patientId).select('_id');
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    const safeMoodValues = ['happy', 'calm', 'tired', 'sad', ''];
    const normalizedMood =
      typeof mood === 'string' && safeMoodValues.includes(mood.trim())
        ? mood.trim()
        : '';
    const normalizedText = typeof text === 'string' ? text : '';
    const normalizedPhotos = Array.isArray(photos)
      ? photos.filter((photo) => typeof photo === 'string' && photo.trim()).slice(0, 8)
      : [];

    const entry = await DiaryEntry.findOneAndUpdate(
      { patientId, entryDate },
      {
        patientId,
        entryDate,
        mood: normalizedMood,
        text: normalizedText,
        photos: normalizedPhotos,
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
        runValidators: true,
      }
    ).select('-__v');

    res.status(200).json({
      success: true,
      message: 'Diary entry saved successfully',
      entry,
    });
  } catch (error) {
    console.error('Save diary entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save diary entry',
    });
  }
});

// Get patient-doctor chat thread for a patient
router.get('/patient/chat/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;

    const patient = await Patient.findById(patientId).select('name doctorId riskStatus');
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    const doctor = await User.findById(patient.doctorId).select('name email role');
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({
        success: false,
        message: 'Assigned doctor not found',
      });
    }

    const messages = await Message.find({
      doctorId: doctor._id,
      patientId: patient._id,
    })
      .sort({ createdAt: 1 })
      .select('-__v');

    await Message.updateMany(
      {
        doctorId: doctor._id,
        patientId: patient._id,
        senderRole: 'doctor',
        readByPatient: false,
      },
      { $set: { readByPatient: true } }
    );

    res.status(200).json({
      success: true,
      chat: {
        doctor: {
          _id: doctor._id,
          name: doctor.name,
          email: doctor.email,
        },
        patient: {
          _id: patient._id,
          name: patient.name,
          ongoing: isOngoingPatient(patient.pregnancyStartDate),
        },
        messages: messages.map(toMessageDto),
      },
    });
  } catch (error) {
    console.error('Fetch patient chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch patient chat',
    });
  }
});

// Send message from patient to assigned doctor
router.post('/patient/chat/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;
    const { content } = req.body;

    const normalizedContent = typeof content === 'string' ? content.trim() : '';
    if (!normalizedContent) {
      return res.status(400).json({
        success: false,
        message: 'Message content is required',
      });
    }

    const patient = await Patient.findById(patientId).select('_id doctorId');
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    const doctor = await User.findById(patient.doctorId).select('_id role');
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({
        success: false,
        message: 'Assigned doctor not found',
      });
    }

    const message = await Message.create({
      doctorId: doctor._id,
      patientId: patient._id,
      senderId: patient._id,
      receiverId: doctor._id,
      senderRole: 'patient',
      content: normalizedContent,
      readByDoctor: false,
      readByPatient: true,
    });

    res.status(201).json({
      success: true,
      message: 'Message sent',
      data: toMessageDto(message),
    });
  } catch (error) {
    console.error('Send patient message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
    });
  }
});

// Get doctor chat list with unread counts, latest first
router.get('/doctor/chat/list/:doctorId', async (req, res) => {
  try {
    const { doctorId } = req.params;

    const doctor = await User.findById(doctorId).select('_id role');
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    const patients = await Patient.find({ doctorId: doctor._id })
      .select('_id name riskStatus pregnancyStartDate')
      .lean();

    const patientIds = patients.map((patient) => patient._id);

    const [unreadByPatientRows, latestRows] = await Promise.all([
      Message.aggregate([
        {
          $match: {
            doctorId: doctor._id,
            senderRole: 'patient',
            readByDoctor: false,
          },
        },
        {
          $group: {
            _id: '$patientId',
            count: { $sum: 1 },
          },
        },
      ]),
      Message.aggregate([
        {
          $match: {
            doctorId: doctor._id,
            patientId: { $in: patientIds },
          },
        },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: '$patientId',
            messageId: { $first: '$_id' },
            content: { $first: '$content' },
            senderRole: { $first: '$senderRole' },
            createdAt: { $first: '$createdAt' },
          },
        },
      ]),
    ]);

    const unreadByPatientMap = new Map(
      unreadByPatientRows.map((row) => [String(row._id), row.count])
    );
    const latestByPatientMap = new Map(
      latestRows.map((row) => [String(row._id), row])
    );

    const chats = patients
      .map((patient) => {
        const latest = latestByPatientMap.get(String(patient._id)) || null;
        return {
          patientId: patient._id,
          patientName: patient.name,
          ongoing: isOngoingPatient(patient.pregnancyStartDate),
          unreadCount: unreadByPatientMap.get(String(patient._id)) || 0,
          lastMessage: latest
            ? {
                _id: latest.messageId,
                content: latest.content,
                senderRole: latest.senderRole,
                createdAt: latest.createdAt,
              }
            : null,
          lastMessageAt: latest?.createdAt || null,
        };
      })
      .sort((a, b) => {
        const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        return bTime - aTime;
      });

    const totalUnreadCount = chats.reduce((sum, chat) => sum + chat.unreadCount, 0);

    res.status(200).json({
      success: true,
      totalUnreadCount,
      chats,
    });
  } catch (error) {
    console.error('Fetch doctor chat list error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctor chat list',
    });
  }
});

// Get doctor-patient chat thread by patient
router.get('/doctor/chat/:doctorId/:patientId', async (req, res) => {
  try {
    const { doctorId, patientId } = req.params;

    const doctor = await User.findById(doctorId).select('_id role name');
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    const patient = await Patient.findOne({ _id: patientId, doctorId: doctor._id })
      .select('_id name riskStatus pregnancyStartDate');
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found for this doctor',
      });
    }

    const messages = await Message.find({
      doctorId: doctor._id,
      patientId: patient._id,
    })
      .sort({ createdAt: 1 })
      .select('-__v');

    await Message.updateMany(
      {
        doctorId: doctor._id,
        patientId: patient._id,
        senderRole: 'patient',
        readByDoctor: false,
      },
      { $set: { readByDoctor: true } }
    );

    res.status(200).json({
      success: true,
      chat: {
        doctor: {
          _id: doctor._id,
          name: doctor.name,
        },
        patient: {
          _id: patient._id,
          name: patient.name,
          ongoing: isOngoingPatient(patient.pregnancyStartDate),
        },
        messages: messages.map(toMessageDto),
      },
    });
  } catch (error) {
    console.error('Fetch doctor chat thread error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctor chat thread',
    });
  }
});

// Send message from doctor to a patient
router.post('/doctor/chat/:doctorId/:patientId', async (req, res) => {
  try {
    const { doctorId, patientId } = req.params;
    const { content } = req.body;

    const normalizedContent = typeof content === 'string' ? content.trim() : '';
    if (!normalizedContent) {
      return res.status(400).json({
        success: false,
        message: 'Message content is required',
      });
    }

    const doctor = await User.findById(doctorId).select('_id role');
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    const patient = await Patient.findOne({ _id: patientId, doctorId: doctor._id }).select('_id');
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found for this doctor',
      });
    }

    const message = await Message.create({
      doctorId: doctor._id,
      patientId: patient._id,
      senderId: doctor._id,
      receiverId: patient._id,
      senderRole: 'doctor',
      content: normalizedContent,
      readByDoctor: true,
      readByPatient: false,
    });

    res.status(201).json({
      success: true,
      message: 'Message sent',
      data: toMessageDto(message),
    });
  } catch (error) {
    console.error('Send doctor message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
    });
  }
});

// Get basic doctor info by doctor ID
router.get('/doctor/basic/:doctorId', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const doctor = await User.findById(doctorId).select('name email specialty');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    res.status(200).json({
      success: true,
      doctor,
    });
  } catch (error) {
    console.error('Fetch doctor profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctor profile',
    });
  }
});

// Get full doctor profile with stats by doctor ID
router.get('/doctor/profile/:doctorId', async (req, res) => {
  try {
    const { doctorId } = req.params;

    const doctor = await User.findById(doctorId).select('-password');
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    const patients = await Patient.find({ doctorId }).select('riskStatus');
    const totalPatients = patients.length;
    const ongoingPatients = patients.filter(
      (patient) => patient.riskStatus !== 'normal'
    ).length;
    const highRiskPatients = patients.filter(
      (patient) => patient.riskStatus === 'high-risk'
    ).length;

    res.status(200).json({
      success: true,
      doctor,
      stats: {
        totalPatients,
        ongoingPatients,
        highRiskPatients,
        appointmentsToday: 0,
      },
    });
  } catch (error) {
    console.error('Fetch doctor full profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctor profile',
    });
  }
});

// Update doctor profile by doctor ID
router.patch('/doctor/profile/:doctorId', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const {
      name,
      email,
      phone,
      specialty,
      qualification,
      experience,
      hospital,
      location,
    } = req.body;

    const doctor = await User.findById(doctorId);
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    if (typeof name === 'string') doctor.name = name.trim();
    if (typeof phone === 'string') doctor.phone = phone.trim();
    if (typeof specialty === 'string') doctor.specialty = specialty.trim();
    if (typeof qualification === 'string') doctor.qualification = qualification.trim();
    if (typeof hospital === 'string') doctor.hospital = hospital.trim();
    if (typeof location === 'string') doctor.location = location.trim();

    const normalizedExperience = normalizeExperience(experience);
    if (typeof normalizedExperience === 'string') {
      doctor.experience = normalizedExperience;
    }

    if (typeof email === 'string' && email.trim() && email.trim() !== doctor.email) {
      const existingEmail = await User.findOne({
        email: email.trim(),
        _id: { $ne: doctor._id },
      });
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: 'Email is already in use by another user',
        });
      }
      doctor.email = email.trim();
    }

    await doctor.save();
    const updatedDoctor = await User.findById(doctorId).select('-password');

    res.status(200).json({
      success: true,
      message: 'Doctor profile updated successfully',
      doctor: updatedDoctor,
    });
  } catch (error) {
    console.error('Update doctor profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update doctor profile',
    });
  }
});

module.exports = router;
