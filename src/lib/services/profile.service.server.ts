import type { AdminOverview, AdminUserRow, ProfileRecord } from "@/lib/dto";
import { adminRepository } from "@/lib/repositories/admin.repository.server";
import type { Db } from "@/lib/repositories/base.server";
import { profileRepository } from "@/lib/repositories/profile.repository.server";

export const profileService = {
  get(db: Db, userId: string): Promise<ProfileRecord> {
    return profileRepository.find(db, userId);
  },

  updateName(db: Db, userId: string, fullName: string): Promise<void> {
    return profileRepository.updateName(db, userId, fullName ? fullName : null);
  },
};

async function assertAdmin(db: Db, userId: string) {
  if (!(await profileRepository.isAdmin(db, userId))) throw new Error("Forbidden");
}

export const adminService = {
  async overview(db: Db, userId: string): Promise<AdminOverview> {
    await assertAdmin(db, userId);
    return adminRepository.overview(db);
  },

  async users(db: Db, userId: string): Promise<AdminUserRow[]> {
    await assertAdmin(db, userId);
    return adminRepository.users(db);
  },
};
