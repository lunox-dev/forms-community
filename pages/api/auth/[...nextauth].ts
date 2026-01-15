// pages/api/auth/[...nextauth].ts
import NextAuth, { AuthOptions } from "next-auth"
import EmailProvider from "next-auth/providers/email"
import GoogleProvider from "next-auth/providers/google"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import prisma from "../../../lib/prisma"
import nodemailer from "nodemailer"
import { html, text } from "../../../lib/emailTemplates"
import bcrypt from "bcryptjs"

async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash)
}

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    EmailProvider({
      server: {
        host: process.env.SMTP_HOST!,
        port: Number(process.env.SMTP_PORT),
        auth: {
          user: process.env.SMTP_USERNAME!,
          pass: process.env.SMTP_PASSWORD!,
        },
      },
      from: process.env.SMTP_USERNAME!,
      async sendVerificationRequest({ identifier, url, provider }) {
        const transport = nodemailer.createTransport(provider.server)
        await transport.sendMail({
          to: identifier,
          from: provider.from,
          subject: `Sign in to Form Builder`,
          text: text({ url }),
          html: html({ url, email: identifier }),
        })
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) {
          throw new Error("Email and password are required")
        }
        const user = await prisma.user.findUnique({ where: { email: credentials.email } })
        if (!user || !user.password || !(await verifyPassword(credentials.password, user.password))) {
          throw new Error("Invalid email or password")
        }
        return { id: user.id, name: user.name, email: user.email, image: user.image }
      },
    }),
  ],
  pages: {
    signIn: "/login",
    verifyRequest: "/auth/verify-request",
    newUser: "/auth/set-password",
  },
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id
      return token
    },
    async session({ session, token }) {
      if (session.user) session.user.id = token.id as string
      return session
    },
    async redirect({ url, baseUrl }) {
      // If the URL is relative, prepend the baseUrl
      if (url.startsWith("/")) return `${baseUrl}${url}`
      // Allow URLs with the same origin as the baseUrl
      else if (new URL(url).origin === baseUrl) return url
      // Otherwise, fallback to the baseUrl
      return baseUrl
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
}

export default NextAuth(authOptions)
