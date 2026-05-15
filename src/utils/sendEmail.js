// utils/sendEmail.js
import nodemailer from "nodemailer";
import "dotenv/config";
export const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendEmail = async ({ to, subject, html }) => {
  await transporter.sendMail({
    from: `"intern onboarding" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
};

export const templates = {
  loginAlert: (name, device, ip) => ({
    subject: "New Login Detected",
    html: `<h1>Security Alert</h1>
           <p>Hi ${name}, a new login was detected on your account.</p>
           <p><b>Device:</b> ${device}</p>
           <p><b>IP Address:</b> ${ip}</p>
           <p>If this wasn't you, please reset your password immediately.</p>`
  }),
  passwordChanged: (name) => ({
    subject: "Your password was changed",
    html: `<p>Hi ${name}, this is a confirmation that your password has been successfully changed.</p>`
  })
};
