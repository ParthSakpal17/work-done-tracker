import { getServerConfig } from "@/config/server.config";
import type { Db } from "@/lib/repositories/base.server";

/** Object storage access. Bucket name always comes from configuration. */
export const storageRepository = {
  bucket(): string {
    return getServerConfig().resumeBucket;
  },

  async download(db: Db, path: string): Promise<Uint8Array | null> {
    const { data, error } = await db.storage.from(this.bucket()).download(path);
    if (error || !data) return null;
    return new Uint8Array(await data.arrayBuffer());
  },

  async remove(db: Db, path: string): Promise<void> {
    await db.storage.from(this.bucket()).remove([path]);
  },

  async copy(db: Db, fromPath: string, toPath: string): Promise<void> {
    const { error } = await db.storage.from(this.bucket()).copy(fromPath, toPath);
    if (error) throw new Error(error.message);
  },

  async exists(db: Db, path: string): Promise<boolean> {
    const { data } = await db.storage.from(this.bucket()).download(path);
    return Boolean(data);
  },

  async signedUrl(db: Db, path: string, expiresInSeconds = 60): Promise<string | null> {
    const { data, error } = await db.storage
      .from(this.bucket())
      .createSignedUrl(path, expiresInSeconds);
    if (error || !data) return null;
    return data.signedUrl;
  },
};
