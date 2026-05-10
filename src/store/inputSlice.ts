import type { StateCreator } from 'zustand';
import type { LLMInput } from '../types/index.js';
import { storageGet, storageSet, STORAGE_KEYS } from '../lib/storage.js';

export interface InputSlice {
    inputs: LLMInput[];
    addInput: (content: string) => void;
    removeInput: (id: string) => void;
    updateLabel: (id: string, label: string) => void;
    toggleCollapse: (id: string) => void;
    clearAll: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 15);

export const createInputSlice: StateCreator<InputSlice> = (set, get) => ({
    inputs: storageGet<LLMInput[]>(STORAGE_KEYS.INPUTS, []),

    addInput: (content: string) => {
        const trimmed = content.trim();
        if (!trimmed) return;

        const { inputs } = get();

        // 중복 감지
        const isDuplicate = inputs.some(
            (input) => input.content.trim() === trimmed
        );
        if (isDuplicate) {
            throw new Error('DUPLICATE_CONTENT');
        }

        const newInput: LLMInput = {
            id: generateId(),
            label: `입력 ${inputs.length + 1}`,
            content: trimmed,
            createdAt: Date.now(),
            collapsed: false,
        };

        const updated = [newInput, ...inputs];
        set({ inputs: updated });
        storageSet(STORAGE_KEYS.INPUTS, updated);
    },

    removeInput: (id: string) => {
        const { inputs } = get();
        const updated = inputs.filter((input) => input.id !== id);
        set({ inputs: updated });
        storageSet(STORAGE_KEYS.INPUTS, updated);
    },

    updateLabel: (id: string, label: string) => {
        const { inputs } = get();
        const updated = inputs.map((input) =>
            input.id === id ? { ...input, label: label.trim() || input.label } : input
        );
        set({ inputs: updated });
        storageSet(STORAGE_KEYS.INPUTS, updated);
    },

    toggleCollapse: (id: string) => {
        const { inputs } = get();
        const updated = inputs.map((input) =>
            input.id === id ? { ...input, collapsed: !input.collapsed } : input
        );
        set({ inputs: updated });
        storageSet(STORAGE_KEYS.INPUTS, updated);
    },

    clearAll: () => {
        set({ inputs: [] });
        storageSet(STORAGE_KEYS.INPUTS, []);
    },
});
