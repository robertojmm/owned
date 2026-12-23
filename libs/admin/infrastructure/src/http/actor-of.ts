import type { SessionUser } from '@owned/auth';

export function actorOf(user: SessionUser) {
  return { adminId: user.id, adminName: user.displayUsername ?? user.username ?? user.name };
}
