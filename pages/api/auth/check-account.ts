// pages/api/auth/check-account.ts

import { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../lib/prisma";
import nodemailer from "nodemailer";
import { html, text } from "../../../lib/emailTemplates";
import crypto from "crypto";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log("Received Request Method:", req.method);
  console.log("Received Request Body:", req.body); // Debugging log

  if (req.method !== "POST") {
    return res.status(405).end();
  }

  if (!req.body) {
    return res.status(400).json({ message: "Request body is missing" });
  }

  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  // Look up the user by email
  let user = await prisma.user.findUnique({
    where: { email },
  });

  // If the user does not exist, create a new record.
  if (!user) {
    user = await prisma.user.create({
      data: { email },
    });
  }

  // Check if the user has a Google account linked.
  const googleAccount = await prisma.account.findFirst({
    where: { userId: user.id, provider: "google" },
  });
  if (googleAccount) {
    return res.status(200).json({
      accountStatus: "google",
      message: "This account is linked with Google authentication. Please sign in using Google.",
    });
  }

  // If the user is fully set up (email verified and password set), prompt for password.
  if (user.emailVerified && user.password) {
    return res.status(200).json({
      accountStatus: "valid",
      message: "Please enter your password to sign in.",
    });
  }

  // Otherwise, generate a token to complete registration (set credentials)
  const token = crypto.randomBytes(32).toString("hex");

  // Store the verification token with a 1-hour expiration.
  await prisma.verificationToken.create({
    data: {
      identifier: email,
      token,
      expires: new Date(Date.now() + 3600000),
    },
  });

  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  const url = `${baseUrl}/auth/set-password?token=${token}&email=${encodeURIComponent(email)}`;
  const { host } = new URL(baseUrl);

  // Set up the email transporter.
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    auth: {
      user: process.env.SMTP_USERNAME,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  try {
    await transporter.sendMail({
      to: email,
      from: process.env.SMTP_USERNAME,
      subject: `Complete Registration for Lunox Forms`,
      text: text({ url, host }),
      html: html({ url, host, email }),
    });
  } catch (error) {
    console.error("Error sending email:", error); // Debugging log for email issues
    return res.status(500).json({ message: "Error sending email" });
  }

  return res.status(200).json({
    accountStatus: "incomplete",
    message: "A link to complete your registration has been sent to your email.",
  });
}
