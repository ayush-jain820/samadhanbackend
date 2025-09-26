import express from "express";
import twilio from "twilio";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import usermodel from "../models/usermodel.js";

dotenv.config(); // Load .env variables

const router = express.Router();

// Twilio credentials from .env
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const serviceSid = process.env.TWILIO_SERVICE_SID;
const twilioNumber = process.env.TWILIO_NUMBER;

const client = twilio(accountSid, authToken);

// JWT secrets from .env
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_PASSWORD_KEY = process.env.JWT_PASSWORD_KEY;

// Temporary in-memory OTP store
let otpStore = {}; // { phone: { otp, otpExpiry, name, email, password } }

/**
 * -------------------------
 * Send OTP
 * -------------------------
 */
router.post("/send-otp", async (req, res) => {
  try {
    const { phone, name, email, password } = req.body;

    if (!phone || !name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password and phone are required",
      });
    }

    const formattedPhone = phone.startsWith("+") ? phone : `+91${phone}`;

    // Check if user already exists
    const existingUser = await usermodel.findOne({ phone: formattedPhone });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists. Please login.",
      });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = Date.now() + 5 * 60 * 1000; // 5 min

    // Store hashed OTP in memory
    otpStore[formattedPhone] = {
      otp: await bcrypt.hash(otp, 10),
      otpExpiry,
      name,
      email,
      password: await bcrypt.hash(password, 10),
    };

    console.log("Stored keys in otpStore:", Object.keys(otpStore));
    console.log("Looking for:", formattedPhone);

    // Send OTP via Twilio
    await client.messages.create({
      body: `Your OTP is ${otp}. It will expire in 5 minutes.`,
      from: twilioNumber,
      to: formattedPhone,
    });

    return res.json({ success: true, message: "OTP sent successfully" });
  } catch (error) {
    console.error("Error sending OTP:", error.message, error.code, error.stack);
    return res
      .status(500)
      .json({ success: false, message: error.message || "Server error sending OTP" });
  }
});

/**
 * -------------------------
 * Verify OTP
 * -------------------------
 */
router.post("/verify-otp", async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "Phone and OTP are required" });
    }

    const formattedPhone = phone.startsWith("+") ? phone : `+91${phone}`;
    const tempData = otpStore[formattedPhone];

    if (!tempData) {
      return res
        .status(400)
        .json({ success: false, message: "No OTP request found for this number" });
    }

    if (Date.now() > tempData.otpExpiry) {
      delete otpStore[formattedPhone];
      return res.status(400).json({ success: false, message: "OTP expired" });
    }

    const isMatch = await bcrypt.compare(otp, tempData.otp);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    // Save user to MongoDB
    const newUser = new usermodel({
      name: tempData.name,
      email: tempData.email,
      password: tempData.password,
      phone: formattedPhone,
      isVerified: true,
    });

    await newUser.save();

    // Remove from memory
    delete otpStore[formattedPhone];

    // Generate JWT
    const token = jwt.sign(
      { id: newUser._id, phone: newUser.phone },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      success: true,
      message: "OTP verified and user registered successfully",
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        isVerified: newUser.isVerified,
      },
    });
  } catch (error) {
    console.error("Error verifying OTP:", error);
    return res
      .status(500)
      .json({ success: false, message: "Server error verifying OTP" });
  }
});

/**
 * -------------------------
 * Login
 * -------------------------
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const exist = await usermodel.findOne({ email });
    if (!exist) {
      return res.status(400).json({ msg: "User not found" });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, exist.password);
    if (!isMatch) {
      return res.status(400).json({ msg: "Incorrect password" });
    }

    // Generate token
    const token = jwt.sign({ id: exist._id }, JWT_PASSWORD_KEY, { expiresIn: "1h" });

    // Optional: save token if you want persistent session
    exist.token = token;
    await exist.save();

    // Exclude password in response
    const { password: pwd, ...userData } = exist._doc;

    res.status(200).json({ token, ...userData });

    console.log("Generated Token:", token);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: "Server error" });
  }
});

router.get("/login", (req, res) => {
  res.json({ msg: "login route" });
});

export default router;
