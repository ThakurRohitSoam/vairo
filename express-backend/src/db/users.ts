import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export type DbUser = typeof users.$inferSelect;

export async function getOrCreateUser(
  uid: string,
  email: string,
  defaults?: {
    firstName?: string;
    lastName?: string;
    avatar?: string;
    role?: 'customer' | 'vendor';
    businessName?: string;
  }
): Promise<DbUser> {
  try {
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing[0]) {
      if (existing[0].email !== email && email) {
        const updated = await db
          .update(users)
          .set({ email, updatedAt: new Date() })
          .where(eq(users.uid, uid))
          .returning();
        return updated[0];
      }
      return existing[0];
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        role: defaults?.role === 'vendor' ? 'vendor' : 'customer',
        firstName: defaults?.firstName ?? '',
        lastName: defaults?.lastName ?? '',
        avatar: defaults?.avatar ?? '',
        businessName: defaults?.businessName ?? '',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserByUid(uid: string): Promise<DbUser | null> {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateDbUserProfile(
  uid: string,
  patch: {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    avatar?: string;
    bio?: string;
    businessName?: string;
    role?: 'customer' | 'vendor';
  }
): Promise<DbUser | null> {
  try {
    const updatePayload: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (patch.firstName !== undefined) updatePayload.firstName = patch.firstName;
    if (patch.lastName !== undefined) updatePayload.lastName = patch.lastName;
    if (patch.phoneNumber !== undefined) updatePayload.phoneNumber = patch.phoneNumber;
    if (patch.avatar !== undefined) updatePayload.avatar = patch.avatar;
    if (patch.bio !== undefined) updatePayload.bio = patch.bio;
    if (patch.businessName !== undefined) updatePayload.businessName = patch.businessName;
    if (patch.role === 'customer' || patch.role === 'vendor') {
      updatePayload.role = patch.role;
    }

    const rows = await db
      .update(users)
      .set(updatePayload)
      .where(eq(users.uid, uid))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database profile update failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
