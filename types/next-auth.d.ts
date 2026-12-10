import { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      roleId: number;
      roleName: string;
      privileges: string[];
    } & DefaultSession['user'];
  }

  interface User {
    id: string;
    roleId: number;
    roleName: string;
    privileges: string[];
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    roleId: number;
    roleName: string;
    privileges: string[];
  }
}
