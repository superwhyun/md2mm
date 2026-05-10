export type LLMProviderType = 'anthropic' | 'openai' | 'compatible' | 'grok';

export type LLMProvider = {
    id: string;
    name: string;
    type: LLMProviderType;
    apiKey: string;
    model: string;
    baseUrl?: string;
    reasoningEffort?: 'low' | 'high';
};

export type LLMInput = {
    id: string;
    label: string;
    content: string;
    createdAt: number;
    collapsed: boolean;
};

export type Callout = {
    nodeId: string;
    text: string;
    updatedAt: number;
};

export type MindMapNode = {
    id: string;
    topic: string;
    children?: MindMapNode[];
};

export type MindMapData = {
    nodeData: MindMapNode;
    callouts: Record<string, Callout>;
};

export type SynthesisLanguage = 'ko' | 'en' | 'auto';
export type SynthesisDepth = 'shallow' | 'medium' | 'deep';

export type AppSettings = {
    defaultProviderId: string | null;
    synthesisLanguage: SynthesisLanguage;
    synthesisDepth: SynthesisDepth;
    customPrompt?: string;
};

export type SynthesisStatus = 'idle' | 'loading' | 'success' | 'error';

export type SynthesisState = {
    status: SynthesisStatus;
    error: string | null;
    lastResult: MindMapData | null;
};

export type MindMapHistoryItem = {
    data: MindMapData;
    timestamp: number;
};

export type MindMapHistory = {
    past: MindMapHistoryItem[];
    present: MindMapData;
    future: MindMapHistoryItem[];
};
