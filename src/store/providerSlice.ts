import type { StateCreator } from 'zustand';
import type { LLMProvider, AppSettings } from '../types/index.js';
import { storageGet, storageSet, STORAGE_KEYS } from '../lib/storage.js';

export interface ProviderSlice {
    providers: LLMProvider[];
    settings: AppSettings;
    addProvider: (provider: Omit<LLMProvider, 'id'>) => void;
    updateProvider: (id: string, updates: Partial<LLMProvider>) => void;
    removeProvider: (id: string) => void;
    setDefaultProvider: (id: string | null) => void;
    updateSettings: (settings: Partial<AppSettings>) => void;
}

const generateId = () => Math.random().toString(36).substring(2, 15);

const defaultSettings: AppSettings = {
    defaultProviderId: null,
    synthesisLanguage: 'ko',
    synthesisDepth: 'medium',
    customPrompt: '',
    strongModelId: null,
    lightModelId: null,
    embeddingMode: 'auto',
    embeddingApiKey: '',
    embeddingModel: 'text-embedding-3-small',
    similarityMergeThreshold: 0.88,
    similarityAttachThreshold: 0.60,
};

export const createProviderSlice: StateCreator<ProviderSlice> = (set, get) => ({
    providers: storageGet<LLMProvider[]>(STORAGE_KEYS.PROVIDERS, []),
    settings: storageGet<AppSettings>(STORAGE_KEYS.SETTINGS, defaultSettings),

    addProvider: (provider: Omit<LLMProvider, 'id'>) => {
        const newProvider: LLMProvider = {
            ...provider,
            id: generateId(),
        };
        const updated = [...get().providers, newProvider];
        set({ providers: updated });
        storageSet(STORAGE_KEYS.PROVIDERS, updated);

        // 첫 번째 Provider면 기본값으로 설정
        if (updated.length === 1) {
            get().setDefaultProvider(newProvider.id);
        }
    },

    updateProvider: (id: string, updates: Partial<LLMProvider>) => {
        const updated = get().providers.map((p) =>
            p.id === id ? { ...p, ...updates } : p
        );
        set({ providers: updated });
        storageSet(STORAGE_KEYS.PROVIDERS, updated);
    },

    removeProvider: (id: string) => {
        const updated = get().providers.filter((p) => p.id !== id);
        set({ providers: updated });
        storageSet(STORAGE_KEYS.PROVIDERS, updated);

        // 삭제된게 기본 Provider면 null로 설정
        if (get().settings.defaultProviderId === id) {
            get().setDefaultProvider(null);
        }
    },

    setDefaultProvider: (id: string | null) => {
        const updated = { ...get().settings, defaultProviderId: id };
        set({ settings: updated });
        storageSet(STORAGE_KEYS.SETTINGS, updated);
    },

    updateSettings: (settings: Partial<AppSettings>) => {
        const updated = { ...get().settings, ...settings };
        set({ settings: updated });
        storageSet(STORAGE_KEYS.SETTINGS, updated);
    },
});
