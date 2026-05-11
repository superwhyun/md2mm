export type LLMProviderType = 'anthropic' | 'openai' | 'compatible' | 'grok';

export type LLMProvider = {
    id: string;
    name: string;
    type: LLMProviderType;
    apiKey: string;
    model: string;
    baseUrl?: string;
    reasoningEffort?: 'none' | 'low' | 'medium' | 'high';
};

export type MindMapNode = {
    id: string;
    topic: string;
    children?: MindMapNode[];
    pending?: boolean;
};

export type MindMapData = {
    nodeData: MindMapNode;
};

export type AppSettings = {
    defaultProviderId: string | null;
    strongModelId: string | null;
    lightModelId: string | null;
    embeddingMode: 'auto' | 'openai' | 'local';
    embeddingApiKey: string;
    embeddingModel: string;
    similarityMergeThreshold: number;
    similarityAttachThreshold: number;
    maxDepth: number;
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

export type NodeEmbedding = {
    nodeId: string;
    vector: number[];
};
