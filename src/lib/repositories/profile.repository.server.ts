import type { ProfileRecord } from "@/lib/dto";
import { nullableStr, str, type Db, type Row } from "@/lib/repositories/base.server";

export const profileRepository = {
  async find(db: Db, userId: string): Promise<ProfileRecord> {
    const [{ data: profile }, { data: roles }] = await Promise.all([
      db.from("profiles").select("id, full_name, avatar_url, created_at").eq("id", userId).maybeSingle(),
      db.from("user_roles").select("role").eq("user_id", userId),
    ]);

    const row = (profile ?? {}) as Row;
    return {
      id: userId,
      fullName: nullableStr(row, "full_name") ?? "",
      avatarUrl: nullableStr(row, "avatar_url"),
      createdAt: nullableStr(row, "created_at"),
      isAdmin: ((roles ?? []) as Row[]).some((entry) => str(entry, "role") === "admin"),
    };
  },

  async updateName(db: Db, userId: string, fullName: string | null): Promise<void> {
    const { error } = await db.from("profiles").update({ full_name: fullName }).eq("id", userId);
    if (error) throw new Error(error.message);
  },

  async isAdmin(db: Db, userId: string): Promise<boolean> {
    const { data, error } = await db.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (error) throw new Error(error.message);
    return data === true;
  },
};
