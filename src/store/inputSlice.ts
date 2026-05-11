import type { StateCreator } from 'zustand';

export interface InputSlice {
    inputText: string;
    setInputText: (text: string) => void;
    clearInputText: () => void;
}

export const createInputSlice: StateCreator<InputSlice> = (set) => ({
    inputText: '',

    setInputText: (text: string) => {
        set({ inputText: text });
    },

    clearInputText: () => {
        set({ inputText: '' });
    },
});
