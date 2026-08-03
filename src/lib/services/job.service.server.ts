import type { JobRecord } from "@/lib/dto";
import type { Db } from "@/lib/repositories/base.server";
import { jobRepository } from "@/lib/repositories/job.repository.server";
import type { JobDescriptionInput } from "@/lib/schemas";

function normalise(input: JobDescriptionInput) {
  return {
    title: input.title,
    company: input.company ? input.company : null,
    description: input.description,
  };
}

export const jobService = {
  list(db: Db, userId: string): Promise<JobRecord[]> {
    return jobRepository.listByUser(db, userId);
  },

  create(db: Db, userId: string, input: JobDescriptionInput): Promise<JobRecord> {
    return jobRepository.create(db, userId, normalise(input));
  },

  update(db: Db, userId: string, id: string, input: JobDescriptionInput): Promise<void> {
    return jobRepository.update(db, userId, id, normalise(input));
  },

  remove(db: Db, userId: string, id: string): Promise<void> {
    return jobRepository.remove(db, userId, id);
  },
};
