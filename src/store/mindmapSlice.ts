import type { StateCreator } from 'zustand';
import type { MindMapData, MindMapNode } from '../types/index.js';
import { storageGet, storageSet, STORAGE_KEYS } from '../lib/storage.js';

const MAX_HISTORY_SIZE = 50;

export interface MindmapSlice {
    data: MindMapData | null;
    isDirty: boolean;
    undoStack: MindMapNode[];
    redoStack: MindMapNode[];
    setMindMap: (data: MindMapData) => void;
    updateNode: (id: string, topic: string) => void;
    addChildNode: (parentId: string) => string | undefined;
    syncAddChildNode: (parentId: string, nodeId: string, topic: string) => void;
    deleteNode: (id: string) => void;
    setIsDirty: (dirty: boolean) => void;
    undo: () => void;
    redo: () => void;
    reset: () => void;
    _pushUndo: (snapshot: MindMapNode) => void;
    addPendingSubtree: (parentId: string, subtree: MindMapNode) => void;
}

const initialState = {
    data: storageGet<MindMapData | null>(STORAGE_KEYS.MINDMAP, null),
    isDirty: false,
    undoStack: [] as MindMapNode[],
    redoStack: [] as MindMapNode[],
};

const generateId = () => Math.random().toString(36).substring(2, 15);

function updateNodeInTree(node: MindMapNode, id: string, updates: Partial<MindMapNode>): MindMapNode {
    if (node.id === id) {
        return { ...node, ...updates };
    }
    if (node.children) {
        return {
            ...node,
            children: node.children.map((child) => updateNodeInTree(child, id, updates)),
        };
    }
    return node;
}

function addChildToNode(node: MindMapNode, parentId: string, newChild: MindMapNode): MindMapNode {
    if (node.id === parentId) {
        return {
            ...node,
            children: [...(node.children || []), newChild],
        };
    }
    if (node.children) {
        return {
            ...node,
            children: node.children.map((child) => addChildToNode(child, parentId, newChild)),
        };
    }
    return node;
}

function deleteNodeFromTree(node: MindMapNode, id: string): MindMapNode | null {
    if (node.id === id) return null;
    if (node.children) {
        const newChildren = node.children
            .map((child) => deleteNodeFromTree(child, id))
            .filter((child): child is MindMapNode => child !== null);
        return {
            ...node,
            children: newChildren,
        };
    }
    return node;
}

function deepClone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj));
}

export const createMindmapSlice: StateCreator<MindmapSlice> = (set, get) => ({
    ...initialState,

    setMindMap: (data: MindMapData) => {
        set({ data, isDirty: false, undoStack: [], redoStack: [] });
        storageSet(STORAGE_KEYS.MINDMAP, data);
    },

    _pushUndo: (snapshot: MindMapNode) => {
        const { undoStack } = get();
        const newStack = [...undoStack, deepClone(snapshot)];
        if (newStack.length > MAX_HISTORY_SIZE) {
            newStack.shift(); // 가장 오래된 항목 제거
        }
        set({ undoStack: newStack });
    },

    updateNode: (id: string, topic: string) => {
        const { data, _pushUndo } = get();
        if (!data) return;

        // undo 스택에 현재 상태 저장
        _pushUndo(data.nodeData);

        const updatedNodeData = updateNodeInTree(data.nodeData, id, { topic });
        const updatedData = { ...data, nodeData: updatedNodeData };
        set({ data: updatedData, isDirty: true, redoStack: [] });
        storageSet(STORAGE_KEYS.MINDMAP, updatedData);
    },

    addChildNode: (parentId: string) => {
        const { data, _pushUndo } = get();
        if (!data) return undefined;

        _pushUndo(data.nodeData);

        const newChild: MindMapNode = {
            id: generateId(),
            topic: '새 항목',
            children: [],
        };

        const updatedNodeData = addChildToNode(data.nodeData, parentId, newChild);
        const updatedData = { ...data, nodeData: updatedNodeData };
        set({ data: updatedData, isDirty: true, redoStack: [] });
        storageSet(STORAGE_KEYS.MINDMAP, updatedData);

        return newChild.id;
    },

    // mind-elixir 네이티브 조작(Tab 키 등)으로 추가된 노드를 store에 역동기화
    syncAddChildNode: (parentId: string, nodeId: string, topic: string) => {
        const { data, _pushUndo } = get();
        if (!data) return;

        _pushUndo(data.nodeData);

        const newChild: MindMapNode = { id: nodeId, topic, children: [] };
        const updatedNodeData = addChildToNode(data.nodeData, parentId, newChild);
        const updatedData = { ...data, nodeData: updatedNodeData };
        set({ data: updatedData, isDirty: true, redoStack: [] });
        storageSet(STORAGE_KEYS.MINDMAP, updatedData);
    },

    deleteNode: (id: string) => {
        const { data, _pushUndo } = get();
        if (!data) return;

        // undo 스택에 현재 상태 저장
        _pushUndo(data.nodeData);

        const updatedNodeData = deleteNodeFromTree(data.nodeData, id);
        if (!updatedNodeData) return;

        const updatedData = { ...data, nodeData: updatedNodeData };
        set({ data: updatedData, isDirty: true, redoStack: [] });
        storageSet(STORAGE_KEYS.MINDMAP, updatedData);
    },

    setIsDirty: (isDirty: boolean) => {
        set({ isDirty });
    },

    undo: () => {
        const { data, undoStack, redoStack } = get();
        if (!data || undoStack.length === 0) return;

        // 현재 상태를 redo 스택에 저장
        const currentSnapshot = deepClone(data.nodeData);
        const newUndoStack = [...undoStack];
        const restoredSnapshot = newUndoStack.pop()!;

        set({
            data: { ...data, nodeData: restoredSnapshot },
            undoStack: newUndoStack,
            redoStack: [currentSnapshot, ...redoStack],
            isDirty: true,
        });
        storageSet(STORAGE_KEYS.MINDMAP, { ...data, nodeData: restoredSnapshot });
    },

    redo: () => {
        const { data, undoStack, redoStack } = get();
        if (!data || redoStack.length === 0) return;

        // 현재 상태를 undo 스택에 저장
        const currentSnapshot = deepClone(data.nodeData);
        const [restoredSnapshot, ...newRedoStack] = redoStack;

        set({
            data: { ...data, nodeData: restoredSnapshot },
            undoStack: [...undoStack, currentSnapshot],
            redoStack: newRedoStack,
            isDirty: true,
        });
        storageSet(STORAGE_KEYS.MINDMAP, { ...data, nodeData: restoredSnapshot });
    },

    reset: () => {
        set({ data: null, isDirty: false, undoStack: [], redoStack: [] });
        storageSet(STORAGE_KEYS.MINDMAP, null);
    },

    addPendingSubtree: (parentId: string, subtree: MindMapNode) => {
        const { data, _pushUndo } = get();
        if (!data) return;

        _pushUndo(data.nodeData);

        // 서브트리 모든 노드에 pending: true 설정
        function markPending(node: MindMapNode): MindMapNode {
            return {
                ...node,
                pending: true,
                children: (node.children || []).map(markPending),
            };
        }

        const pendingSubtree = markPending(subtree);
        const updatedNodeData = addChildToNode(data.nodeData, parentId, pendingSubtree);
        const updatedData = { ...data, nodeData: updatedNodeData };
        set({ data: updatedData, isDirty: true, redoStack: [] });
        storageSet(STORAGE_KEYS.MINDMAP, updatedData);
    },
});
