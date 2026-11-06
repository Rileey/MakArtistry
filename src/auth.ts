import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { verify } from "otplib";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { decryptMfaSecret } from "@/lib/auth/secret-vault";

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
  mfaCode: z.string().trim().regex(/^\d{6}$/).optional().or(z.literal("")),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt", maxAge: 8 * 60 * 60, updateAge: 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        mfaCode: { label: "Authenticator code", type: "text" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
        if (!user?.passwordHash || user.status !== "ACTIVE") return null;
        if (user.lockedUntil && user.lockedUntil > new Date()) return null;

        const passwordMatches = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!passwordMatches) {
          const failures = user.failedLoginAttempts + 1;
          await prisma.user.update({
            where: { id: user.id },
            data: {
              failedLoginAttempts: failures >= 5 ? 0 : failures,
              lockedUntil: failures >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null,
            },
          });
          return null;
        }

        if (user.userType === "STAFF" && !user.emailVerified) return null;
        if (user.mfaEnabled) {
          if (!user.mfaSecret || !parsed.data.mfaCode) return null;
          const result = await verify({ secret: decryptMfaSecret(user.mfaSecret), token: parsed.data.mfaCode });
          if (!result.valid) return null;
        }

        if (user.failedLoginAttempts || user.lockedUntil) {
          await prisma.user.update({
            where: { id: user.id },
            data: { failedLoginAttempts: 0, lockedUntil: null },
          });
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          userType: user.userType,
          status: user.status,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        const appUser = user as typeof user & {
          userType: "CUSTOMER" | "STAFF";
          status: "ACTIVE" | "INVITED" | "SUSPENDED";
        };
        token.userType = appUser.userType;
        token.status = appUser.status;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.userType = token.userType === "STAFF" ? "STAFF" : "CUSTOMER";
        session.user.status = token.status === "ACTIVE" || token.status === "INVITED" ? token.status : "SUSPENDED";
      }
      return session;
    },
  },
});
