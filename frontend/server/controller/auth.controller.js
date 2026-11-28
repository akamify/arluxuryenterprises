import crypto from "crypto";
import { loadEnv } from "../config/env.js";
import Profile from "../model/profile.model.js";
import OtpToken from "../model/otp.model.js";
import UserSession from "../model/session.model.js";
import {
  fireAndForgetEmail,
  sendOtpEmail,
  sendUserLoginEmail,
  sendUserWelcomeEmail,
} from "../config/mailer.js";
const uuidv4 = () => crypto.randomUUID();

loadEnv();

const OTP_SECRET = process.env.OTP_SECRET || "";
const OTP_TTL_MIN = Number(process.env.OTP_TTL_MIN || 10);
const SESSION_TTL_DAYS = Number(process.env.SESSION_TTL_DAYS || 15);
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isBlockedProfile = (profile) => String(profile?.status || "").toUpperCase() === "BLOCKED";
const GOOGLE_CLIENT_ID =
  process.env.GOOGLE_CLIENT_ID ||
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "";

const hashOtp = (email, otp) => {
  if (OTP_SECRET.length < 32) throw Object.assign(new Error('OTP is not configured.'), { statusCode: 503 });
  return crypto
    .createHmac("sha256", OTP_SECRET)
    .update(`${email}:${otp}`)
    .digest("hex");
};

const createUserSession = async (email) => {
  const token = uuidv4();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await UserSession.create({ email, token, expiresAt });
  return token;
};

export const sendUserOtp = async (req, res) => {
  try {
    const email = (req.body?.email || "").trim().toLowerCase();
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ status: false, message: "Valid email required" });
    }

    const profile = await Profile.findOne({ email }).select("status").lean();
    if (isBlockedProfile(profile)) {
      return res.status(403).json({
        status: false,
        message: "Your account is blocked. Please contact support.",
      });
    }

    const otp = crypto.randomInt(1000, 10000).toString();
    const expiresAt = new Date(Date.now() + OTP_TTL_MIN * 60 * 1000);
    const otpHash = hashOtp(email, otp);

    await OtpToken.findOneAndUpdate(
      { email },
      { email, otpHash, expiresAt, attempts: 0 },
      { upsert: true, returnDocument: "after" }
    );

    await sendOtpEmail(email, otp);
    return res.status(200).json({
      status: true,
      message: "OTP sent",
      expiresIn: OTP_TTL_MIN * 60,
    });
  } catch (error) {
    console.error("sendUserOtp error:", error);
    return res.status(500).json({ status: false, message: error.message || "Failed to send OTP" });
  }
};

export const verifyUserOtp = async (req, res) => {
  try {
    const email = (req.body?.email || "").trim().toLowerCase();
    const otp = (req.body?.otp || "").trim();
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ status: false, message: "Valid email required" });
    }
    if (!otp || otp.length !== 4) {
      return res.status(400).json({ status: false, message: "4-digit OTP required" });
    }

    const record = await OtpToken.findOne({ email });
    if (!record) {
      return res.status(400).json({ status: false, message: "OTP expired. Request a new one." });
    }
    if (record.expiresAt.getTime() < Date.now()) {
      await OtpToken.deleteOne({ email });
      return res.status(400).json({ status: false, message: "OTP expired. Request a new one." });
    }
    if (record.attempts >= 5) {
      await OtpToken.deleteOne({ email });
      return res.status(400).json({ status: false, message: "Too many attempts. Request a new OTP." });
    }

    const providedHash = hashOtp(email, otp);
    if (providedHash !== record.otpHash) {
      await OtpToken.updateOne({ email }, { $inc: { attempts: 1 } });
      return res.status(400).json({ status: false, message: "Invalid OTP" });
    }

    const consumed = await OtpToken.findOneAndDelete({
      _id: record._id, otpHash: providedHash, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() },
    });
    if (!consumed) return res.status(400).json({ status: false, message: 'OTP expired or already used.' });

    let profile = await Profile.findOne({ email });
    const isNew = !profile;
    if (isBlockedProfile(profile)) {
      return res.status(403).json({
        status: false,
        message: "Your account is blocked. Please contact support.",
      });
    }

    if (!profile) {
      profile = await Profile.create({ email, name: "", lastLoginAt: new Date() });
    } else {
      profile.lastLoginAt = new Date();
      await profile.save();
    }

    const token = await createUserSession(email);
    fireAndForgetEmail(
      isNew
        ? sendUserWelcomeEmail({ email, name: profile.name || email.split("@")[0] })
        : sendUserLoginEmail({ email, name: profile.name || email.split("@")[0] }),
      isNew ? "welcome email" : "login email",
    );

    return res.status(200).json({
      status: true,
      token,
      email,
      profile,
      isNew,
    });
  } catch (error) {
    console.error("verifyUserOtp error:", error);
    return res.status(500).json({ status: false, message: "OTP verification failed" });
  }
};

export const loginWithGoogle = async (req, res) => {
  try {
    const credential = String(req.body?.credential || "").trim();
    if (!GOOGLE_CLIENT_ID) {
      return res.status(503).json({ status: false, message: "Google login is not configured." });
    }
    if (!credential) {
      return res.status(400).json({ status: false, message: "Google credential required" });
    }

    const tokenInfoUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`;
    const googleResponse = await fetch(tokenInfoUrl, { signal: AbortSignal.timeout(10000) });
    const googleUser = await googleResponse.json();

    if (!googleResponse.ok) {
      return res.status(401).json({ status: false, message: "Google login verification failed." });
    }
    if (googleUser.aud !== GOOGLE_CLIENT_ID) {
      return res.status(401).json({ status: false, message: "Google login client mismatch." });
    }
    if (googleUser.email_verified !== "true" && googleUser.email_verified !== true) {
      return res.status(401).json({ status: false, message: "Google email is not verified." });
    }

    const email = String(googleUser.email || "").trim().toLowerCase();
    const name = String(googleUser.name || "").trim();
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ status: false, message: "Google account email missing." });
    }

    let profile = await Profile.findOne({ email });
    const isNew = !profile;
    if (isBlockedProfile(profile)) {
      return res.status(403).json({
        status: false,
        message: "Your account is blocked. Please contact support.",
      });
    }

    if (!profile) {
      profile = await Profile.create({ email, name, lastLoginAt: new Date() });
    } else {
      if (!profile.name && name) profile.name = name;
      profile.lastLoginAt = new Date();
      await profile.save();
    }

    const token = await createUserSession(email);
    fireAndForgetEmail(
      isNew
        ? sendUserWelcomeEmail({ email, name: profile.name || name || email.split("@")[0] })
        : sendUserLoginEmail({ email, name: profile.name || name || email.split("@")[0] }),
      isNew ? "welcome email" : "login email",
    );

    return res.status(200).json({
      status: true,
      token,
      email,
      profile,
      isNew,
      provider: "google",
    });
  } catch (error) {
    console.error("loginWithGoogle error:", error);
    return res.status(500).json({ status: false, message: "Google login failed" });
  }
};
