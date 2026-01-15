import { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../lib/prisma";
import bcrypt from "bcryptjs";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).end();
  }
  const { token, email, password, name } = req.body;

  // Check that the token exists and belongs to this email
  const verificationToken = await prisma.verificationToken.findUnique({
    where: { token },
  });
  if (!verificationToken || verificationToken.identifier !== email) {
    return res.status(400).json({ message: "Invalid or expired token" });
  }

  // Hash the new password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Update the user with the new password, mark email as verified, and update the name if provided
  await prisma.user.update({
    where: { email },
    data: { 
      password: hashedPassword, 
      emailVerified: new Date(),
      name: name, // update the user's name
    },
  });

  // Delete the token after successful use
  await prisma.verificationToken.delete({ where: { token } });

  res.status(200).json({ message: "Password set successfully" });
}
