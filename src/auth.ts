import "server-only";
import { eq } from "drizzle-orm";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { consumeCode } from "@/lib/auth/codes";
import { verifyPassword } from "@/lib/auth/password";
import { loginSchema, verifySchema } from "@/lib/auth/validation";
import { isMailConfigured } from "@/lib/mail/send";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {}, code: {} },
      async authorize(credentials) {
        const db = getDb();

        // Вход по коду из письма: так завершается подтверждение почты.
        if (credentials?.code) {
          const parsed = verifySchema.safeParse(credentials);
          if (!parsed.success) return null;
          const [user] = await db
            .select()
            .from(users)
            .where(eq(users.email, parsed.data.email))
            .limit(1);
          if (!user || user.emailVerifiedAt) return null;
          if (!(await consumeCode(user.id, "verify", parsed.data.code))) {
            return null;
          }
          await db
            .update(users)
            .set({ emailVerifiedAt: new Date() })
            .where(eq(users.id, user.id));
          return { id: user.id, email: user.email, name: user.name };
        }

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.email, parsed.data.email))
          .limit(1);
        if (!user) return null;

        const valid = await verifyPassword(
          parsed.data.password,
          user.passwordHash,
        );
        if (!valid) return null;
        // Без подтверждённой почты не пускаем (если почта на сайте настроена).
        if (!user.emailVerifiedAt && isMailConfigured()) return null;

        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
