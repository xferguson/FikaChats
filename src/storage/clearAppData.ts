/** Every key this app writes to localStorage starts with this prefix. */
export const STORAGE_PREFIX = 'fikachats:';

/** Remove all app-owned keys from the given storage. Returns the number removed. */
export const clearAppData = (storage: Storage): number => {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(
    (key): key is string => key !== null && key.startsWith(STORAGE_PREFIX),
  );
  keys.forEach((key) => storage.removeItem(key));
  return keys.length;
};
