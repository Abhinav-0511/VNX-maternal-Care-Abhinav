const User = require("../models/User");
const Patient = require("../models/Patient");
const bcrypt = require("bcryptjs");

// ADMIN credentials (temporary hardcoded)
const ADMIN_EMAIL = "admin@vnx.com";
const ADMIN_PASSWORD = "admin123";

const normalizeEmail = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

const normalizeRole = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isBcryptHash = (value) =>
  typeof value === "string" && /^\$2[aby]\$\d{2}\$/.test(value);

const passwordMatches = async (storedPassword, incomingPassword) => {
  if (typeof storedPassword !== "string" || typeof incomingPassword !== "string") {
    return false;
  }

  if (isBcryptHash(storedPassword)) {
    try {
      return await bcrypt.compare(incomingPassword, storedPassword);
    } catch {
      return false;
    }
  }

  if (storedPassword === incomingPassword) return true;

  // Allow accidental leading/trailing spaces from input fields.
  return incomingPassword.trim() !== incomingPassword && storedPassword === incomingPassword.trim();
};

/* ========================= LOGIN ========================= */
const login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    const normalizedEmail = normalizeEmail(email);
    const normalizedRole = normalizeRole(role);
    const emailRegex = normalizedEmail
      ? new RegExp(`^${escapeRegex(normalizedEmail)}$`, "i")
      : null;
    const incomingPassword = typeof password === "string" ? password : "";

    // ADMIN LOGIN
    if (normalizedEmail === ADMIN_EMAIL && (await passwordMatches(ADMIN_PASSWORD, incomingPassword))) {
      return res.status(200).json({
        success: true,
        role: "admin",
        user: {
          id: "admin",
          email: ADMIN_EMAIL,
          name: "Admin",
        },
        message: "Admin login successful",
      });
    }

    if (!emailRegex) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    if (!["doctor", "patient"].includes(normalizedRole)) {
      return res.status(400).json({ success: false, message: "Invalid role selected" });
    }

    const tryDoctorLogin = async () => {
      const doctor = await User.findOne({ email: emailRegex, role: "doctor" });
      if (!doctor || !(await passwordMatches(doctor.password, incomingPassword))) return null;

      return {
        success: true,
        role: "doctor",
        user: {
          id: doctor._id,
          name: doctor.name,
          email: doctor.email,
          role: doctor.role,
          specialty: doctor.specialty,
        },
      };
    };

    const tryPatientLogin = async () => {
      const patient = await Patient.findOne({ email: emailRegex });
      if (!patient || !(await passwordMatches(patient.password, incomingPassword))) return null;

      return {
        success: true,
        role: "patient",
        user: {
          id: patient._id,
          name: patient.name,
          email: patient.email,
          role: "patient",
        },
      };
    };

    // Try selected role first, then fallback to the other role.
    const primary = normalizedRole === "doctor" ? await tryDoctorLogin() : await tryPatientLogin();
    if (primary) {
      return res.status(200).json(primary);
    }

    const fallback = normalizedRole === "doctor" ? await tryPatientLogin() : await tryDoctorLogin();
    if (fallback) {
      return res.status(200).json(fallback);
    }

    return res.status(401).json({ success: false, message: "Invalid credentials" });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/* ========================= ADMIN CREATE DOCTOR ========================= */
const createDoctorByAdmin = async (req, res) => {
  try {
    const { adminEmail, adminPassword, name, email, password, specialty, phone } = req.body;

    const normalizedAdminEmail = normalizeEmail(adminEmail);
    const normalizedDoctorEmail = normalizeEmail(email);

    // Verify admin
    if (
      normalizedAdminEmail !== ADMIN_EMAIL ||
      !(await passwordMatches(ADMIN_PASSWORD, typeof adminPassword === "string" ? adminPassword : ""))
    ) {
      return res.status(403).json({ success: false, message: "Only admin can create doctors" });
    }

    const existing = await User.findOne({
      email: new RegExp(`^${escapeRegex(normalizedDoctorEmail)}$`, "i"),
    });

    if (existing) {
      return res.status(400).json({ success: false, message: "Doctor already exists" });
    }

    const doctor = await User.create({
      name,
      email: normalizedDoctorEmail,
      password,
      role: "doctor",
      specialty,
      phone,
    });

    res.status(201).json({
      success: true,
      message: "Doctor created successfully",
      doctor,
    });
  } catch (error) {
    console.error("Admin create doctor error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/* ========================= DOCTOR CREATE PATIENT ========================= */
const createPatientByDoctor = async (req, res) => {
  try {
    const {
      doctorId,
      name,
      email,
      password,
      age,
      pregnancyStartDate,
      phone,
      notes,
    } = req.body;

    const normalizedPatientEmail = normalizeEmail(email);

    console.log("Incoming doctorId:", doctorId); // debug line

    // Validate doctorId
    const doctor = await User.findById(doctorId);

    if (!doctor || doctor.role !== "doctor") {
      return res.status(403).json({ success: false, message: "Only doctors can create patients" });
    }

    // Check existing patient
    const existing = await Patient.findOne({
      email: new RegExp(`^${escapeRegex(normalizedPatientEmail)}$`, "i"),
    });

    if (existing) {
      return res.status(400).json({ success: false, message: "Patient already exists" });
    }

    // Create patient
    const startDate = new Date(pregnancyStartDate);
    const startMs = startDate.getTime();
    if (!Number.isFinite(startMs)) {
      return res.status(400).json({ success: false, message: "Invalid pregnancy start date" });
    }

    const elapsedDays = Math.max(0, Math.floor((Date.now() - startMs) / (1000 * 60 * 60 * 24)));
    const computedGestationalWeek = Math.min(40, Math.floor(elapsedDays / 7) + 1);

    const patient = await Patient.create({
      name,
      email: normalizedPatientEmail,
      password,
      age,
      pregnancyStartDate,
      contactPhone: phone,
      medicalNotes: notes,
      doctorId: doctor._id,
      riskStatus: "normal",
      gestationalWeek: computedGestationalWeek,
    });

    res.status(201).json({
      success: true,
      message: "Patient created successfully",
      patient,
    });
  } catch (error) {
    console.error("Doctor create patient error:", error);
    res.status(500).json({ success: false, message: "Server error while creating patient" });
  }
};

module.exports = {
  login,
  createDoctorByAdmin,
  createPatientByDoctor,
};
