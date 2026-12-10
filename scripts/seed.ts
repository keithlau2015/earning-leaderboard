import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { eq } from 'drizzle-orm';
import { ALL_PRIVILEGES, PRIVILEGES } from '../lib/privileges';
import { roles } from '../lib/db/schema/roles';
import { privileges } from '../lib/db/schema/privileges';
import { rolePrivileges } from '../lib/db/schema/role_privileges';
import { users } from '../lib/db/schema/users';
import { earningCategories } from '../lib/db/schema/earning_categories';
import { earningRecords } from '../lib/db/schema/earning_records';
import {
  grantAllPrivilegesToSuperadminRoles,
  syncPrivilegesCatalog
} from '../lib/sync-privileges';

async function main() {
  if (!process.env.POSTGRES_URL) {
    throw new Error('POSTGRES_URL is required');
  }

  const db = drizzle(neon(process.env.POSTGRES_URL));

  for (const item of ALL_PRIVILEGES) {
    const existing = await db.select().from(privileges).where(eq(privileges.key, item.key)).limit(1);
    if (existing.length === 0) {
      await db.insert(privileges).values({
        key: item.key,
        name: item.name,
        description: item.name
      });
    } else if (existing[0].name !== item.name) {
      await db
        .update(privileges)
        .set({ name: item.name, description: item.name })
        .where(eq(privileges.id, existing[0].id));
    }
  }

  const privilegeRows = await db.select().from(privileges);
  const privilegeIdByKey = Object.fromEntries(privilegeRows.map((row) => [row.key, row.id]));

  async function ensureRole(
    name: string,
    description: string,
    keys: string[],
    excludeFromRanking = false
  ) {
    let [role] = await db.select().from(roles).where(eq(roles.name, name)).limit(1);
    if (!role) {
      [role] = await db
        .insert(roles)
        .values({ name, description, excludeFromRanking })
        .returning();
    } else {
      await db
        .update(roles)
        .set({ description, excludeFromRanking })
        .where(eq(roles.id, role.id));
    }

    await db.delete(rolePrivileges).where(eq(rolePrivileges.roleId, role.id));
    await db.insert(rolePrivileges).values(
      keys.map((key) => ({
        roleId: role.id,
        privilegeId: privilegeIdByKey[key]
      }))
    );
    return role;
  }

  let [superadminRole] = await db.select().from(roles).where(eq(roles.name, 'superadmin')).limit(1);
  if (!superadminRole) {
    superadminRole = await ensureRole(
      'superadmin',
      'Full system access, hidden from ranking',
      ALL_PRIVILEGES.map((item) => item.key),
      true
    );
  }

  const memberRole = await ensureRole('member', 'Standard member access', [
    PRIVILEGES.DASHBOARD_READ,
    PRIVILEGES.LEADERBOARD_READ,
    PRIVILEGES.EARNINGS_READ,
    PRIVILEGES.EARNINGS_WRITE
  ]);

  const syncedRoles = await grantAllPrivilegesToSuperadminRoles(db as never);

  async function ensureUser(name: string, email: string, password: string, roleId: number) {
    const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      if (existing.roleId !== roleId) {
        await db.update(users).set({ roleId, updatedAt: new Date() }).where(eq(users.id, existing.id));
      }
      return existing;
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const [created] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        roleId,
        isActive: true
      })
      .returning();
    return created;
  }

  const [latestSuperadmin] = await db.select().from(roles).where(eq(roles.name, 'superadmin')).limit(1);
  const adminRoleId = latestSuperadmin?.id || superadminRole.id;

  const admin = await ensureUser('Admin', 'admin@example.com', 'admin123', adminRoleId);
  const alice = await ensureUser('Alice Chen', 'alice@example.com', 'member123', memberRole.id);
  const bob = await ensureUser('Bob Lee', 'bob@example.com', 'member123', memberRole.id);
  const cara = await ensureUser('Cara Ng', 'cara@example.com', 'member123', memberRole.id);

  const categoryNames = ['Salary', 'Freelance', 'Investment', 'Bonus', 'Side Project'];
  for (const name of categoryNames) {
    const existing = await db.select().from(earningCategories).where(eq(earningCategories.name, name)).limit(1);
    if (existing.length === 0) {
      await db.insert(earningCategories).values({ name });
    }
  }

  const categories = await db.select().from(earningCategories);
  const categoryId = Object.fromEntries(categories.map((row) => [row.name, row.id]));

  const existingRecords = await db.select().from(earningRecords).limit(1);
  if (existingRecords.length === 0) {
    await db.insert(earningRecords).values([
      { userId: alice.id, categoryId: categoryId.Salary, amount: '4200.00', note: 'March salary' },
      { userId: alice.id, categoryId: categoryId.Salary, amount: '4200.00', note: 'April salary' },
      { userId: alice.id, categoryId: categoryId.Freelance, amount: '800.00', note: 'Logo design' },
      { userId: bob.id, categoryId: categoryId.Salary, amount: '3900.00', note: 'March salary' },
      { userId: bob.id, categoryId: categoryId.Investment, amount: '650.00', note: 'Dividend' },
      { userId: bob.id, categoryId: categoryId.Bonus, amount: '1200.00', note: 'Quarter bonus' },
      { userId: cara.id, categoryId: categoryId.Freelance, amount: '1500.00', note: 'Web project' },
      { userId: cara.id, categoryId: categoryId['Side Project'], amount: '420.00', note: 'Template sales' },
      { userId: cara.id, categoryId: categoryId.Freelance, amount: '900.00', note: 'Bugfix sprint' },
      { userId: admin.id, categoryId: categoryId.Salary, amount: '5000.00', note: 'Admin salary' }
    ]);
  }

  await syncPrivilegesCatalog(db as never);

  console.log('Seed completed');
  console.log(`Superadmin privileges synced for roles: ${syncedRoles.join(', ') || 'none'}`);
  console.log('Admin login: admin@example.com / admin123');
  console.log('Member login: alice@example.com / member123');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
