import type { StateCreator } from 'zustand';
import type { SynthesisStatus, MindMapData } from '../types/index.js';
import type { LLMError } from '../lib/llm/errors.js';

export interface SynthesisError {
    message: string;
    code: LLMError['code'];
    retryAfter?: number;
}

export interface SynthesisSlice {
    status: SynthesisStatus;
    rawResponse: string | null;
    parsedResult: MindMapData | null;
    parseError: string | null;
    error: SynthesisError | null;
    abortController: AbortController | null;
    setStatus: (status: SynthesisStatus) => void;
    setRawResponse: (response: string | null) => void;
    setParsedResult: (result: MindMapData | null) => void;
    setParseError: (error: string | null) => void;
    setError: (error: SynthesisError | null) => void;
    setAbortController: (controller: AbortController | null) => void;
    cancelSynthesis: () => void;
    clearError: () => void;
    reset: () => void;
}

const initialState = {
    status: 'idle' as SynthesisStatus,
    rawResponse: null,
    parsedResult: null,
    parseError: null,
    error: null,
    abortController: null,
};

export const createSynthesisSlice: StateCreator<SynthesisSlice> = (set, get) => ({
    ...initialState,

    setStatus: (status: SynthesisStatus) => set({ status }),

    setRawResponse: (rawResponse: string | null) => set({ rawResponse }),

    setParsedResult: (parsedResult: MindMapData | null) => set({ parsedResult }),

    setParseError: (parseError: string | null) => set({ parseError }),

    setError: (error: SynthesisError | null) => set({ error }),

    setAbortController: (abortController: AbortController | null) =>
        set({ abortController }),

    cancelSynthesis: () => {
        const { abortController } = get();
        if (abortController) {
            abortController.abort();
        }
        set({
            status: 'idle',
            abortController: null,
        });
    },

    clearError: () => set({ error: null, status: 'idle' }),

    reset: () => set({ ...initialState }),
});
