import type { StateCreator } from 'zustand';

export interface InputSlice {
    inputText: string;
    setInputText: (text: string) => void;
    clearInputText: () => void;
    /** 스트리밍 생성 중 누적 텍스트 */
    streamingText: string;
    /** 스트리밍 생성 중 여부 */
    isStreaming: boolean;
    setStreamingText: (text: string) => void;
    setIsStreaming: (v: boolean) => void;
}

export const createInputSlice: StateCreator<InputSlice> = (set) => ({
    inputText: '',
    streamingText: '',
    isStreaming: false,

    setInputText: (text: string) => {
        set({ inputText: text });
    },

    clearInputText: () => {
        set({ inputText: '' });
    },

    setStreamingText: (text: string) => {
        set({ streamingText: text });
    },

    setIsStreaming: (v: boolean) => {
        set({ isStreaming: v, ...(v ? {} : { streamingText: '' }) });
    },
});
