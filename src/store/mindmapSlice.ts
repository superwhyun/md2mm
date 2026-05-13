import type { StateCreator } from 'zustand';
import type { MindMapData, MindMapNode } from '../types/index.js';
import { storageGet, storageSet, STORAGE_KEYS } from '../lib/storage.js';

const MAX_HISTORY_SIZE = 50;

export interface MindmapSlice {
    data: MindMapData | null;
    isDirty: boolean;
    undoStack: MindMapNode[];
    redoStack: MindMapNode[];
    selectedNodeIds: string[];
    mergePending: boolean;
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
    confirmPendingNodes: () => void;
    removePendingNodes: () => void;
    mergeNodeInto: (targetNodeId: string, mergedTopic: string, additionalChildren: MindMapNode[]) => void;
    toggleNodeSelection: (id: string) => { ok: true } | { error: 'DIFFERENT_PARENT' };
    clearNodeSelection: () => void;
    setMergePending: (pending: boolean) => void;
    replaceMergeResult: (
        nodeIdsToRemove: string[],
        parentId: string,
        newParentTopic: string,
        newChildren: MindMapNode[],
    ) => void;
}

export function countPendingNodes(data: MindMapData): number {
    let count = 0;
    function walk(node: MindMapNode) {
        if (node.pending) count++;
        if (node.children) {
            for (const child of node.children) {
                walk(child);
            }
        }
    }
    walk(data.nodeData);
    return count;
}

const initialState = {
    data: storageGet<MindMapData | null>(STORAGE_KEYS.MINDMAP, null),
    isDirty: false,
    undoStack: [] as MindMapNode[],
    redoStack: [] as MindMapNode[],
    selectedNodeIds: [] as string[],
    mergePending: false,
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

function findParentId(root: MindMapNode, childId: string): string | null {
    if (root.children) {
        for (const child of root.children) {
            if (child.id === childId) return root.id;
            const found = findParentId(child, childId);
            if (found !== null) return found;
        }
    }
    return null;
}

function removeNodesFromTree(node: MindMapNode, ids: Set<string>): MindMapNode | null {
    if (ids.has(node.id)) return null;
    if (node.children) {
        const newChildren = node.children
            .map((child) => removeNodesFromTree(child, ids))
            .filter((child): child is MindMapNode => child !== null);
        return { ...node, children: newChildren.length > 0 ? newChildren : undefined };
    }
    return node;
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

    confirmPendingNodes: () => {
        const { data } = get();
        if (!data) return;

        function unmarkPending(node: MindMapNode): MindMapNode {
            const newNode: MindMapNode = {
                id: node.id,
                topic: node.topic,
            };
            if (node.children) {
                newNode.children = node.children.map(unmarkPending);
            }
            return newNode;
        }

        const updatedNodeData = unmarkPending(data.nodeData);
        const updatedData = { ...data, nodeData: updatedNodeData };
        set({ data: updatedData, isDirty: false });
        storageSet(STORAGE_KEYS.MINDMAP, updatedData);
    },

    removePendingNodes: () => {
        const { data } = get();
        if (!data) return;

        function removePending(node: MindMapNode): MindMapNode | null {
            const cleanChildren = (node.children || [])
                .map(removePending)
                .filter((c): c is MindMapNode => c !== null);
            if (node.pending) return null;
            return { ...node, children: cleanChildren.length > 0 ? cleanChildren : undefined };
        }

        const updatedNodeData = removePending(data.nodeData);
        if (!updatedNodeData) return;
        const updatedData = { ...data, nodeData: updatedNodeData };
        set({ data: updatedData, isDirty: true, redoStack: [] });
        storageSet(STORAGE_KEYS.MINDMAP, updatedData);
    },

    mergeNodeInto: (targetNodeId: string, mergedTopic: string, additionalChildren: MindMapNode[]) => {
        const { data, _pushUndo } = get();
        if (!data) return;

        _pushUndo(data.nodeData);

        // 기존 노드 topic 교체 + children 추가, pending 상태로
        function markPending(node: MindMapNode): MindMapNode {
            return {
                ...node,
                pending: true,
                children: (node.children || []).map(markPending),
            };
        }

        const pendingChildren = additionalChildren.map(markPending);

        let updatedNodeData = updateNodeInTree(data.nodeData, targetNodeId, { topic: mergedTopic });
        updatedNodeData = {
            ...updatedNodeData,
            children: [...(updatedNodeData.children || []), ...pendingChildren],
        };

        const updatedData = { ...data, nodeData: updatedNodeData };
        set({ data: updatedData, isDirty: true, redoStack: [] });
        storageSet(STORAGE_KEYS.MINDMAP, updatedData);
    },

    toggleNodeSelection: (id: string) => {
        const { data, selectedNodeIds } = get();
        if (!data) return { error: 'DIFFERENT_PARENT' as const };

        const alreadySelected = selectedNodeIds.includes(id);

        if (alreadySelected) {
            // toggle off
            set({ selectedNodeIds: selectedNodeIds.filter((nid) => nid !== id) });
            return { ok: true as const };
        }

        // toggle on: check same-parent constraint
        if (selectedNodeIds.length > 0) {
            const firstParent = findParentId(data.nodeData, selectedNodeIds[0]);
            const newParent = findParentId(data.nodeData, id);
            if (firstParent !== newParent) {
                return { error: 'DIFFERENT_PARENT' as const };
            }
        }

        set({ selectedNodeIds: [...selectedNodeIds, id] });
        return { ok: true as const };
    },

    clearNodeSelection: () => {
        set({ selectedNodeIds: [] });
    },

    setMergePending: (pending: boolean) => {
        set({ mergePending: pending });
    },

    replaceMergeResult: (
        nodeIdsToRemove: string[],
        parentId: string,
        newParentTopic: string,
        newChildren: MindMapNode[],
    ) => {
        const { data, _pushUndo } = get();
        if (!data) return;

        _pushUndo(data.nodeData);

        const idsToRemoveSet = new Set(nodeIdsToRemove);

        // 1. Remove selected nodes from tree
        let updatedNodeData = removeNodesFromTree(data.nodeData, idsToRemoveSet);
        if (!updatedNodeData) return;

        // 2. Update parent topic
        updatedNodeData = updateNodeInTree(updatedNodeData, parentId, { topic: newParentTopic });

        // 3. Add new children with pending: true
        function markPending(node: MindMapNode): MindMapNode {
            return {
                ...node,
                pending: true,
                children: (node.children || []).map(markPending),
            };
        }

        function appendChildren(node: MindMapNode, pid: string, childNodes: MindMapNode[]): MindMapNode {
            if (node.id === pid) {
                return {
                    ...node,
                    children: [...(node.children || []), ...childNodes],
                };
            }
            if (node.children) {
                return {
                    ...node,
                    children: node.children.map((c) => appendChildren(c, pid, childNodes)),
                };
            }
            return node;
        }

        const pendingChildren = newChildren.map(markPending);
        updatedNodeData = appendChildren(updatedNodeData, parentId, pendingChildren);

        const updatedData = { ...data, nodeData: updatedNodeData };
        set({
            data: updatedData,
            selectedNodeIds: [],
            mergePending: true,
            isDirty: true,
            redoStack: [],
        });
        storageSet(STORAGE_KEYS.MINDMAP, updatedData);
    },
});
