import { AdminUntouchableException } from '../exceptions/admin-untouchable.exception';
import { ManagedReaderNotFoundException } from '../exceptions/managed-reader-not-found.exception';
import type { ManagedReader, ManagedReaders } from '../ports/managed-readers';

const ADMIN_ROLE = 'admin';

export interface Actor {
  adminId: string;
  adminName: string;
}

export async function findManageable(
  readers: ManagedReaders,
  userId: string,
): Promise<ManagedReader> {
  const reader = await readers.find(userId);

  if (!reader) {
    throw new ManagedReaderNotFoundException(userId);
  }
  if (reader.role.split(',').includes(ADMIN_ROLE)) {
    throw new AdminUntouchableException();
  }

  return reader;
}

export function cleanReason(reason: string | null | undefined): string | null {
  return reason?.trim() || null;
}
