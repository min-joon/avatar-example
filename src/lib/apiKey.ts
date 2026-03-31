const STORAGE_KEY = 'GOOGLE_API_KEY';

export const getApiKey = (): string | null =>
  localStorage.getItem(STORAGE_KEY);

export const setApiKey = (key: string): void =>
  localStorage.setItem(STORAGE_KEY, key);

export const clearApiKey = (): void =>
  localStorage.removeItem(STORAGE_KEY);

// Returns true if the string looks like a valid Google API key
export const isValidKeyFormat = (key: string): boolean =>
  key.trim().startsWith('AIza') && key.trim().length > 20;
