import { prisma } from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { generateAccessToken, generateRefreshToken } from "../utils/generateToken.js";
import { verifyGoogleIdToken } from "../utils/verifyGoogleIdToken.js";
import { sendEmail, templates } from "../utils/sendEmail.js";
import { v4 as uuidv4 } from "uuid";
import { Secret, TOTP } from "@otp-lib/authenticator";
import QRCode from 'qrcode';
import crypto from "crypto";
import { sendSuccess, sendError, sendBadRequest, sendUnauthorized, sendForbidden } from "../utils/response.js";

const TOTP_ISSUER = "intern-onboarding";

const cookieOpts = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
};

const clearAuthCookies = (res) => {
  res.cookie("jwt", "", { ...cookieOpts, expires: new Date(0) });
  res.cookie("refreshToken", "", { ...cookieOpts, expires: new Date(0) });
};

const sendAuthSuccess = async (res, user, req, { needsPasswordSetup = false } = {}) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = await generateRefreshToken(user, req);
  const displayName = user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.email ? user.email.split("@")[0] : "";
  res.cookie("jwt", accessToken, {
    ...cookieOpts,
    maxAge: 15 * 60 * 1000,
  });
  res.cookie("refreshToken", refreshToken, {
    ...cookieOpts,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return {
    accessToken,
    refreshToken,
    needsPasswordSetup,
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      name: displayName,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
  };
};

const register = async (req, res) => {
  const {  email, password, firstName, lastName } = req.body || {};
  if ( !email || !password || !firstName || !lastName) {
    return res.status(400).json({ message: "Email, password, first name, and last name are required" });
  }
  
  const existingUser = await prisma.user.findUnique({
    where: { email: email }
  });

  if (existingUser) {
    return res.status(400).json({ message: "User already exists" });
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);
  
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      role: "INTERN",
    }
  });

  
 // Generate a verification token
  const token =uuidv4();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  await prisma.emailVerificationToken.create({
    data: {
      token,
      userId: user.id,
      expiresAt,
    },
  });

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${token}`;
  await sendEmail({
    to: email,
    subject: "Verify your email",
    html: `<a href="${verifyUrl}">Verify Email</a>`
  });

  return sendSuccess(
    res,
    {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    },
    `User registered successfully. Please check your email to verify your account. This link will expire on ${expiresAt.toLocaleString()}.`,
    201
  );
};

const createAdminAccount = async (req, res) => {
  const { email, password, firstName, lastName } = req.body || {};

  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ message: "Email, password, first name, and last name are required" });
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    return res.status(400).json({ message: "User already exists" });
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      role: "ADMIN",
    },
  });

  const token = uuidv4();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await prisma.emailVerificationToken.create({
    data: {
      token,
      userId: user.id,
      expiresAt,
    },
  });

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${token}`;
  await sendEmail({
    to: email,
    subject: "Verify your admin email",
    html: `<a href="${verifyUrl}">Verify Email</a>`
  });

  return sendSuccess(
    res,
    {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    },
    "Admin account created. Please verify the email before first login.",
    201
  );
};
const verifyEmail = async (req, res) => {
  const { token } = req.params;

  // Find the verification token
  const verification = await prisma.emailVerificationToken.findUnique({
    where: { token },
  });

  if (!verification || verification.expiresAt < new Date()) {
    return res.status(400).json({ message: "Invalid or expired token" });
  }

  // Update the user
  await prisma.user.update({
    where: { id: verification.userId },
    data: {
      emailVerified: true,
    },
  });

  // Delete the token
  await prisma.emailVerificationToken.delete({
    where: { token },
  });

  return sendSuccess(res, null, "Email verified successfully");
};

const verifyGoogleAccessToken = async (accessToken) => {
  const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    return null;
  }

  return response.json();
};

const googleLogin = async (req, res) => {
  try {
    const { idToken, accessToken } = req.body || {};
    if (!idToken && !accessToken) {
      return res.status(400).json({ message: "Google token is required" });
    }
    
    // 1. Verify token and get user info from Google
    let payload = null;

    if (idToken) {
      payload = await verifyGoogleIdToken(idToken);
    } else if (accessToken) {
      payload = await verifyGoogleAccessToken(accessToken);
    }

    if (!payload || !payload.email) {
      return res.status(400).json({ message: "Invalid Google token" });
    }

    const { email, given_name, family_name, sub: googleId } = payload;

    // 2. Check if user already exists
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      // 3. Register as a new user if they don't exist
      user = await prisma.user.create({
        data: {
          email,
          firstName: given_name || "",
          lastName: family_name || "",
          googleId,
          emailVerified: true, // Google emails are already verified
        },
      });
    } else if (!user.googleId) {
      // 4. If user exists but registered with email/pass, link their Google ID
      if (!user.emailVerified) {
        return res.status(403).json({ message: "Please verify your email before logging in." });
      }
      user = await prisma.user.update({
        where: { email },
        data: { googleId, emailVerified: true }
      });
    }

    // 5. Generate tokens and set cookies (using your existing helper)
    const data = await sendAuthSuccess(res, user, req);

    res.status(200).json({
      status: "success",
      message: "Logged in with Google successfully",
      data
    });
  } catch (error) {
    console.error("Google auth error:", error);
    return sendError(res, "Google authentication failed");
  }
};
const login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ message: "email and password are required" });
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: email }
  });

  if (!existingUser) {
    return res.status(401).json({ message: "User not found" });
  }

 

if (!existingUser.password && existingUser.googleId) {
  return res.status(401).json({ 
    message: "This account uses Google Login. Please sign in with Google." 
  });
}

  const isPasswordCorrect = await bcrypt.compare(password, existingUser.password);
  if (!isPasswordCorrect) {
    return res.status(401).json({ message: "Invalid Email or password" });
  }

  if (!existingUser.emailVerified) {
    return res.status(403).json({ message: "Please verify your email before logging in." });
  }
if (existingUser.twoFactorEnabled) {
  return res.status(200).json({
    status: "2FA_REQUIRED",
    message: "Please enter your 2FA code",
    userId: existingUser.id // Frontend will use this for the next step
  });
  }

  const data = await sendAuthSuccess(res, existingUser, req);
   // SEND NOTIFICATION (Don't 'await' this so the user isn't slowed down)
const { subject, html } = templates.loginAlert(
  existingUser.name, 
  req.headers["user-agent"], 
  req.ip
);

sendEmail({ to: existingUser.email, subject, html }).catch(err => console.error(err));
  return sendSuccess(
    res,
    {
      user: {
        ...data.user,
        device: req.headers["user-agent"],
        ip: req.ip
      },
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      needsPasswordSetup: false,
    },
    "Login successful",
    200
  );
};

const logout = async (req, res) => {
  let userPayload = null;
  const refreshToken = req.cookies?.refreshToken;

  if (refreshToken) {
    const hashedRefreshToken = crypto.createHash("sha256").update(refreshToken).digest("hex");
    const stored = await prisma.refreshToken.findUnique({
      where: { token: hashedRefreshToken },
      include: { user: true },
    });
    if (stored) {
      await prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });
      userPayload = {
        id: stored.user.id,
        name: stored.user.name,
        email: stored.user.email,
        role: stored.user.role,
        device: stored.device,
        ip: stored.ip
      };
    }
  }

  if (!userPayload && req.cookies?.jwt) {
    try {
      const decoded = jwt.verify(req.cookies.jwt, process.env.JWT_SECRET);
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
      });
      if (user) {
        userPayload = {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      }
    } catch {
      // Token invalid
    }
  }

  clearAuthCookies(res);

  return sendSuccess(res, userPayload ? { user: userPayload } : {}, "Logged out successfully");
};

const refreshTokenHandler = async (req, res) => {
  const oldtToken = req.cookies?.refreshToken;

  if (!oldtToken) {
    return res.status(401).json({ message: "No refresh token" });
  }
 const hashedToken = crypto.createHash("sha256").update(oldtToken).digest("hex")
  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: hashedToken },
    include: { user: true },
  });

  if (!storedToken || storedToken.revoked) {
    return res.status(403).json({ message: "Invalid token" });
  }

  if (storedToken.expiresAt < new Date()) {
    return res.status(403).json({ message: "Token expired" });
  }

  await prisma.refreshToken.update({
    where: { id: storedToken.id },
    data: { revoked: true },
  });

  const newRefreshToken = await generateRefreshToken(storedToken.user, req);
  res.cookie("refreshToken", newRefreshToken, {
    ...cookieOpts,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  const newAccessToken = generateAccessToken(storedToken.user);
  res.cookie("jwt", newAccessToken, {
    ...cookieOpts,
    maxAge: 15 * 60 * 1000,
  });

  return sendSuccess(res, { accessToken: newAccessToken, refreshToken: newRefreshToken }, "Token refreshed");
};

const getSessions = async (req, res) => {
  const userId = req.user.id;
  const refreshToken = req.cookies?.refreshToken;
  const currentTokenHash = refreshToken
    ? crypto.createHash("sha256").update(refreshToken).digest("hex")
    : null;
  
  // Get user information
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      twoFactorEnabled: true,
      createdAt: true,
    },
  });

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  // Get sessions
  const sessions = await prisma.refreshToken.findMany({
    where: { userId, revoked: false },
    select: {
      id: true,
      token: true,
      device: true,
      ip: true,
      createdAt: true,
      expiresAt: true,
    },
  });

  const serializedSessions = sessions.map(({ token, ...session }) => ({
    ...session,
    isCurrent: currentTokenHash ? token === currentTokenHash : false,
  }));

  const displayName = user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.email ? user.email.split("@")[0] : "";

  return sendSuccess(res, {
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      name: displayName,
      email: user.email,
      role: user.role,
      required2FA: user.twoFactorEnabled,
      createdAt: user.createdAt,
    },
    sessions: serializedSessions
  }, "Sessions retrieved");
};

const logoutAllDevices = async (req, res) => {
  const userId = req.user.id;
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    return sendBadRequest(res, "Current session could not be identified");
  }

  const currentTokenHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  await prisma.refreshToken.updateMany({
    where: {
      userId,
      revoked: false,
      token: { not: currentTokenHash },
    },
    data: { revoked: true },
  });

  return sendSuccess(res, null, "Logged out from all other devices");
};

 const forgotPassword = async (req, res) => {
  const { email } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    // For security, don't reveal if a user exists. Just say "Check your email"
    return res.status(200).json({ 
      message: "If that email exists, an OTP has been sent.",
      userExists: false 
    });
  }

  // 1. Generate 6-digit OTP
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min expiry

  // 2. Clear old reset OTPs and create new one
  await prisma.otp.deleteMany({ where: { userId: user.id } });
  await prisma.otp.create({
     data: { code, userId: user.id, expiresAt }
  });

  // 3. Send Email
  await sendEmail({
    to: email,
    subject: "Your Password Reset Code",
    html: `<h3>Your password reset code is: <b>${code}</b></h3>
           <p>This code expires in 15 minutes.</p>`
  });

  return sendSuccess(res, { userExists: true }, "OTP sent to email");
};

 const resetPassword = async (req, res) => {
  const { email, code, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

  // 1. Find the valid OTP
  const validOtp = await prisma.otp.findFirst({
    where: { 
        userId: user.id,
      code, 
      expiresAt: { gt: new Date() } 
    }
  });

  if (!validOtp) {
    return res.status(400).json({ message: "Invalid or expired OTP" });
  }

  // 2. Hash new password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  // 3. Update user and delete the used OTP
  await prisma.user.update({
    where: { id: validOtp.userId },
    data: { password: hashedPassword }
  });
const { subject, html } = templates.passwordChanged(user.name);
await sendEmail({ to: user.email, subject, html });
  await prisma.otp.delete({ where: { id: validOtp.id } });

  res.json({ status: "success", message: "Password updated successfully" });
};

 const setup2FA = async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  // 1. Generate a unique secret for the user
  const secret = Secret.create();
  const secretBase32 = secret.toBase32();
  const totp = new TOTP({
    account: user.email,
      issuer: TOTP_ISSUER,
    secret,
  });

  
  // 2. Create an OTP Auth URL (used by Authenticator apps)
  const otpauth = totp.toURI();

  // 3. Save secret temporarily (we don't enable 2FA until they verify once)
  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorSecret: secretBase32 }
  });

  // 4. Generate QR Code image for frontend
  const qrCodeImageUrl = await QRCode.toDataURL(otpauth);

  res.json({ qrCodeImageUrl, secret: secretBase32 }); 
};

 const verifyAndEnable2FA = async (req, res) => {
  const { token } = req.body; // 6-digit code from app
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });

  if (!user || !user.twoFactorSecret) {
    return res.status(400).json({ message: "2FA setup not found" });
  }

  const totp = new TOTP({
    account: user.email,
    issuer: TOTP_ISSUER,
    secret: Secret.fromBase32(user.twoFactorSecret),
  });

  const isValid = await totp.verify(token);

  if (!isValid) {
    return res.status(400).json({ message: "Invalid 2FA token" });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: true }
  });

  res.json({ message: "2FA enabled successfully" });
};

 const login2FA = async (req, res) => {
  const { userId, token } = req.body;
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
    return res.status(400).json({ message: "2FA is not enabled for this user" });
  }

  const totp = new TOTP({
    account: user.email,
    issuer: TOTP_ISSUER,
    secret: Secret.fromBase32(user.twoFactorSecret),
  });

  const isValid = await totp.verify(token);

  if (!isValid) {
    return res.status(400).json({ message: "Invalid 2FA code" });
  }

  const data = await sendAuthSuccess(res, user, req);
  res.json({ status: "success", data });
};



const disable2FA = async (req, res) => {
  const { token } = req.body;
  const userId = req.user.id;

  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
    return res.status(400).json({ message: "2FA is not enabled for this account" });
  }

  const totp = new TOTP({
    account: user.email,
    issuer: TOTP_ISSUER,
    secret: Secret.fromBase32(user.twoFactorSecret),
  });

  const isValid = await totp.verify(token);

  if (!isValid) {
    return res.status(400).json({ message: "Invalid 2FA token. Could not disable." });
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      twoFactorEnabled: false,
      twoFactorSecret: null,
    },
  });

  res.json({ message: "2FA has been disabled successfully" });
};



export {
  register,
  createAdminAccount,
  login,
  logout,
  refreshTokenHandler,
  getSessions,
  logoutAllDevices,
  // googleSignup,
  googleLogin,
    verifyEmail,
  forgotPassword,
  resetPassword,
  setup2FA,
  verifyAndEnable2FA,
  login2FA,
  disable2FA,
  // setPasswordAfterGoogle,
};