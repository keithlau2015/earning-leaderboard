import 'server-only';

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as roles from '@/lib/db/schema/roles';
import * as privileges from '@/lib/db/schema/privileges';
import * as rolePrivileges from '@/lib/db/schema/role_privileges';
import * as users from '@/lib/db/schema/users';
import * as earningCategories from '@/lib/db/schema/earning_categories';
import * as earningRecords from '@/lib/db/schema/earning_records';

const connectionString = process.env.POSTGRES_URL;

if (!connectionString) {
  throw new Error('POSTGRES_URL is not set');
}

export const db = drizzle(neon(connectionString), {
  schema: {
    ...roles,
    ...privileges,
    ...rolePrivileges,
    ...users,
    ...earningCategories,
    ...earningRecords
  }
});
