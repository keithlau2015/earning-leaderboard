import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/db';
import { users } from '@/lib/db/schema/users';
import { loadUserAccess } from '@/lib/user-privileges';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) {
          return null;
        }

        const [row] = await db
          .select({
            id: users.id,
            passwordHash: users.passwordHash,
            isActive: users.isActive
          })
          .from(users)
          .where(eq(users.email, credentials.email.toLowerCase().trim()))
          .limit(1);

        if (!row || !row.isActive) {
          return null;
        }

        const valid = await bcrypt.compare(credentials.password, row.passwordHash);
        if (!valid) {
          return null;
        }

        const access = await loadUserAccess(row.id);
        if (!access) {
          return null;
        }

        return access;
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      const userId = user?.id || token.id;
      if (!userId) {
        return token;
      }

      const access = await loadUserAccess(Number(userId));
      if (!access) {
        return token;
      }

      token.id = access.id;
      token.roleId = access.roleId;
      token.roleName = access.roleName;
      token.privileges = access.privileges;
      token.name = access.name;
      token.email = access.email;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.roleId = token.roleId;
        session.user.roleName = token.roleName;
        session.user.privileges = token.privileges;
        if (token.name) {
          session.user.name = token.name as string;
        }
        if (token.email) {
          session.user.email = token.email as string;
        }
      }
      return session;
    }
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/signin'
  },
  session: {
    strategy: 'jwt'
  },
  secret: process.env.NEXTAUTH_SECRET
};
