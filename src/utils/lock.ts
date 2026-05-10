const locks = new Set<string>();

export async function acquireLock(key: string): Promise<boolean> {

  if (locks.has(key)) {
    return false;
  }

  locks.add(key);

  return true;
}

export async function releaseLock(key: string) {
  locks.delete(key);
}
