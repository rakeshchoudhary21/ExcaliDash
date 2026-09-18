const LIBRARY_STORAGE_KEY = "excalidash-library";

export const loadLibraryFromLocalStorage = (): any[] => {
  try {
    const stored = localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (!stored) return [];
    const items = JSON.parse(stored);
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
};

export const saveLibraryToLocalStorage = (items: any[]): void => {
  try {
    localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.error("[Editor] Failed to save library to localStorage", err);
  }
};
