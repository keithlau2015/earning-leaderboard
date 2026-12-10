export const PRIVILEGES = {
  DASHBOARD_READ: 'dashboard:read',
  LEADERBOARD_READ: 'leaderboard:read',
  EARNINGS_READ: 'earnings:read',
  EARNINGS_WRITE: 'earnings:write',
  EARNINGS_WRITE_ALL: 'earnings:write:all',
  USERS_READ: 'users:read',
  USERS_WRITE: 'users:write',
  USERS_EDIT: 'users:edit',
  ROLES_READ: 'roles:read',
  ROLES_WRITE: 'roles:write'
} as const;

export type PrivilegeKey = (typeof PRIVILEGES)[keyof typeof PRIVILEGES];

export const ALL_PRIVILEGES: { key: PrivilegeKey; name: string }[] = [
  { key: PRIVILEGES.DASHBOARD_READ, name: 'View Dashboard' },
  { key: PRIVILEGES.LEADERBOARD_READ, name: 'View Leaderboard' },
  { key: PRIVILEGES.EARNINGS_READ, name: 'View Earnings' },
  { key: PRIVILEGES.EARNINGS_WRITE, name: 'Manage Own Earnings (create/edit/view own)' },
  { key: PRIVILEGES.EARNINGS_WRITE_ALL, name: 'Manage All Earnings Data' },
  { key: PRIVILEGES.USERS_READ, name: 'View Users' },
  { key: PRIVILEGES.USERS_WRITE, name: 'Create Users' },
  { key: PRIVILEGES.USERS_EDIT, name: 'Edit Users' },
  { key: PRIVILEGES.ROLES_READ, name: 'View Roles' },
  { key: PRIVILEGES.ROLES_WRITE, name: 'Manage Roles' }
];

export const SUPERADMIN_ROLE_NAMES = ['superadmin', 'admin'] as const;
