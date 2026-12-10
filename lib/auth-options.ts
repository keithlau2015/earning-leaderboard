import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db/db';
import { users } from '@/lib/db/schema/users';
import { roles } from '@/lib/db/schema/roles';
import { rolePrivileges } from '@/lib/db/schema/role_privileges';
import { privileges } from '@/lib/db/schema/privileges';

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
            name: users.name,
            email: users.email,
            passwordHash: users.passwordHash,
            isActive: users.isActive,
            roleId: users.roleId,
            roleName: roles.name
          })
          .from(users)
          .innerJoin(roles, eq(users.roleId, roles.id))
          .where(eq(users.email, credentials.email.toLowerCase().trim()))
          .limit(1);

        if (!row || !row.isActive) {
          return null;
        }

        const valid = await bcrypt.compare(credentials.password, row.passwordHash);
        if (!valid) {
          return null;
        }

        const privilegeRows = await db
          .select({ key: privileges.key })
          .from(rolePrivileges)
          .innerJoin(privileges, eq(rolePrivileges.privilegeId, privileges.id))
          .where(eq(rolePrivileges.roleId, row.roleId));

        return {
          id: String(row.id),
          name: row.name,
          email: row.email,
          roleId: row.roleId,
          roleName: row.roleName,
          privileges: privilegeRows.map((item) => item.key)
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.roleId = user.roleId;
        token.roleName = user.roleName;
        token.privileges = user.privileges;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.roleId = token.roleId;
        session.user.roleName = token.roleName;
        session.user.privileges = token.privileges;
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
