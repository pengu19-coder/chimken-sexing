import type { ChickRecord, ShotType } from "./types";
import { meanEmbedding } from "./model";

export const MIN_REFS = 3;

export function referenceCount(records: ChickRecord[], shot?: ShotType) {
  return records.filter((r) => r.reference && r.embedding && (!shot || r.shot === shot)).length;
}

/** Mean MobileNetV2 embedding of verified reference photos for a given shot type. */
export function getProfile(records: ChickRecord[], shot: ShotType) {
  const list = records
    .filter((r) => r.reference && r.embedding && r.shot === shot)
    .map((r) => r.embedding as number[]);
  if (list.length < MIN_REFS) return null;
  return meanEmbedding(list);
}
