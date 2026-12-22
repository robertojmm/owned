export const DEMO_ROLE = 'demo';

export function isDemo({ role }: { role?: string | null }): boolean {
  return (role ?? '').split(',').includes(DEMO_ROLE);
}
