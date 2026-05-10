export const STORAGE_KEYS = {
    INPUTS: 'llm-mindmap:inputs',
    PROVIDERS: 'llm-mindmap:providers',
    SETTINGS: 'llm-mindmap:settings',
    MINDMAP: 'llm-mindmap:mindmap',
} as const;

export function storageGet<T>(key: string, defaultValue: T): T {
    try {
        const item = localStorage.getItem(key);
        if (item === null) {
            return defaultValue;
        }
        return JSON.parse(item) as T;
    } catch {
        return defaultValue;
    }
}

export function storageSet<T>(key: string, value: T): void {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Silently fail if localStorage is not available or quota exceeded
    }
}

export function storageRemove(key: string): void {
    try {
        localStorage.removeItem(key);
    } catch {
        // Silently fail if localStorage is not available
    }
}
