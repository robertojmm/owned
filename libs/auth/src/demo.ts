export const DEMO_ROLE = 'demo';

export function isDemo({ role }: { role?: string | null }): boolean {
  return (role ?? '').split(',').includes(DEMO_ROLE);
}

export const ADMIN_ROLE = 'admin';

export function isAdmin({ role }: { role?: string | null }): boolean {
  return (role ?? '').split(',').includes(ADMIN_ROLE);
}

export const REVIEWER_ROLE = 'reviewer';
