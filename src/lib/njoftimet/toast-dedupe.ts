const DEDUPE_MS = 5_000;

const kohëtEFundit = new Map<string, number>();

function pastroTeVjetrat(tani: number): void {
  if (kohëtEFundit.size < 32) return;
  for (const [key, when] of kohëtEFundit) {
    if (tani - when > DEDUPE_MS) {
      kohëtEFundit.delete(key);
    }
  }
}

/** Kthen true nëse lejohet toast për të njëjtën porosi+status (~5 s). */
export function lejoToastPorosiStatus(orderId: string, status: string): boolean {
  const key = `${orderId}:${status}`;
  const tani = Date.now();
  pastroTeVjetrat(tani);
  const last = kohëtEFundit.get(key);
  if (last !== undefined && tani - last < DEDUPE_MS) {
    return false;
  }
  kohëtEFundit.set(key, tani);
  return true;
}