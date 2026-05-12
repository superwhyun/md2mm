import { useEffect, useRef } from 'react';
import MindElixir from 'mind-elixir';
import type { MindMapData, MindMapNode } from '../../types/index.js';
import { toMindElixirFull, fromMindElixirData } from '../../lib/mindmap/transform.js';
import { collectNodes } from '../../lib/mindmap/traverse.js';
import { useStore } from '../../store/index.js';
import { toast } from '../../lib/toast.js';
interface MindMapCanvasProps {
    data: MindMapData;
    mindRef?: React.MutableRefObject<InstanceType<typeof MindElixir> | null>;
}

function mergePendingFlags(newTree: MindMapNode, oldTree: MindMapNode): void {
    if (oldTree.pending) {
        newTree.pending = true;
    }
    const newChildren = newTree.children || [];
    const oldChildren = oldTree.children || [];
    for (let i = 0; i < Math.min(newChildren.length, oldChildren.length); i++) {
        mergePendingFlags(newChildren[i], oldChildren[i]);
    }
}

export function MindMapCanvas({ data, mindRef: externalMindRef }: MindMapCanvasProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const internalMindRef = useRef<InstanceType<typeof MindElixir> | null>(null);
    const mindRef = externalMindRef || internalMindRef;
    const previousTopicRef = useRef<string>('');
    const selectedNodeRef = useRef<{ id: string; topic: string } | null>(null);
    const skipRefreshRef = useRef(false);
    const prevNodeDataRef = useRef<MindMapData['nodeData'] | null>(null);
    // 편집 완료 직후 발생하는 insertSibling을 무시하기 위한 플래그
    const justFinishedEditRef = useRef(false);
    const shiftPressedRef = useRef(false);
    const mergePendingRef = useRef(false);
    const {
        updateNode, deleteNode, setIsDirty, syncAddChildNode, setMindMap, data: storeData,
        toggleNodeSelection, clearNodeSelection, selectedNodeIds, mergePending,
    } = useStore();

    useEffect(() => {
        if (mindRef.current) {
            (window as unknown as { __mindElixir: InstanceType<typeof MindElixir> | null }).__mindElixir = mindRef.current;
        }
        return () => {
            (window as unknown as { __mindElixir: null }).__mindElixir = null;
        };
    }, []);

    // mergePending 값 ref 동기화 (selectNode 클로저에서 최신값 참조용)
    useEffect(() => {
        mergePendingRef.current = mergePending;
    }, [mergePending]);

    // Shift 키 상태 추적
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Shift') shiftPressedRef.current = true;
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'Shift') shiftPressedRef.current = false;
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    useEffect(() => {
        if (!containerRef.current) return;

        const mind = new MindElixir({
            el: containerRef.current,
            direction: MindElixir.RIGHT,
            draggable: true,
            editable: true,
            contextMenu: false,
            toolBar: false,
            keypress: true,
        });

        const mindData = toMindElixirFull(data);
        mind.init(mindData);
        mindRef.current = mind;

        mind.bus.addListener('selectNode', (nodeObj: unknown) => {
            const node = nodeObj as { id: string; topic: string; children?: unknown[] };
            previousTopicRef.current = node.topic;
            selectedNodeRef.current = { id: node.id, topic: node.topic };

            // mergePending 상태에서는 선택 무시 (ref로 최신값 참조)
            if (mergePendingRef.current) return;

            if (shiftPressedRef.current) {
                const isLeaf = !node.children || (node.children as unknown[]).length === 0;
                if (isLeaf) {
                    toast.info('리프 노드는 선택할 수 없습니다. 상위 노드를 선택하세요.');
                    return;
                }
                const result = toggleNodeSelection(node.id);
                if ('error' in result && result.error === 'DIFFERENT_PARENT') {
                    toast.error('같은 부모 노드를 가진 노드끼리만 선택할 수 있습니다.');
                }
            } else {
                clearNodeSelection();
            }
        });

        mind.bus.addListener('operation', (operation: unknown) => {
            const op = operation as { name: string; obj?: { id: string; topic: string; parent?: { id: string } } };

            if (op.name === 'finishEdit' && op.obj) {
                const { id, topic } = op.obj;
                if (!topic || topic.trim() === '') {
                    const prevTopic = previousTopicRef.current || '노드';
                    if (mind.container.querySelector(`[data-id="${id}"]`)) {
                        mind.reshapeNode(id, { topic: prevTopic });
                    }
                    toast.error('노드 텍스트는 비워둘 수 없습니다.');
                    return;
                }
                skipRefreshRef.current = true;
                updateNode(id, topic);
                setIsDirty(true);
                // 편집 완료 직후 insertSibling 무시
                justFinishedEditRef.current = true;
            } else if (op.name === 'insertSibling') {
                // 편집 완료 직후의 insertSibling은 무시 (Enter로 편집 완료만 하고 sibling 생성은 원치 않음)
                if (justFinishedEditRef.current) {
                    justFinishedEditRef.current = false;
                    return;
                }
                // 선택 상태에서 Enter → sibling 생성 (정상 동작)
                if (op.obj) {
                    const { id, topic, parent } = op.obj as { id: string; topic: string; parent?: { id: string } };
                    if (parent?.id) {
                        skipRefreshRef.current = true;
                        syncAddChildNode(parent.id, id, topic);
                        setIsDirty(true);
                    }
                }
            } else if (op.name === 'moveNode') {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const raw = mind.getData() as any;
                const newNodeData = fromMindElixirData(raw);
                if (storeData?.nodeData) {
                    mergePendingFlags(newNodeData, storeData.nodeData);
                }
                skipRefreshRef.current = true;
                setMindMap({ nodeData: newNodeData });
                setIsDirty(true);
            } else if (op.name === 'addChild' && op.obj) {
                const { id, topic, parent } = op.obj as { id: string; topic: string; parent?: { id: string } };
                if (parent?.id) {
                    skipRefreshRef.current = true;
                    syncAddChildNode(parent.id, id, topic);
                    setIsDirty(true);
                }
            } else if (op.name === 'removeNode' && op.obj) {
                const { id } = op.obj as { id: string };
                skipRefreshRef.current = true;
                deleteNode(id);
                setIsDirty(true);
            }
        });

        return () => {
            mind.destroy();
            mindRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (mindRef.current) {
            if (skipRefreshRef.current) {
                skipRefreshRef.current = false;
                prevNodeDataRef.current = data.nodeData;
                return;
            }
            if (prevNodeDataRef.current === data.nodeData) {
                return;
            }
            mindRef.current.refresh(toMindElixirFull(data));
            prevNodeDataRef.current = data.nodeData;
        }
    }, [data]);

    // 선택된 노드 하이라이트 동기화
    useEffect(() => {
        if (!mindRef.current || !data) return;
        const mind = mindRef.current;
        const allNodes = collectNodes(data.nodeData);
        allNodes.forEach((n) => {
            const isSelected = selectedNodeIds.includes(n.id);
            const el = mind.container.querySelector(`[data-id="${n.id}"]`);
            if (!el) return;
            if (isSelected) {
                mind.reshapeNode(n.id, { background: 'rgba(99, 102, 241, 0.15)' });
                (el as HTMLElement).style.outline = '2px solid rgb(99, 102, 241)';
                (el as HTMLElement).style.borderRadius = '4px';
            } else {
                mind.reshapeNode(n.id, { background: '' });
                (el as HTMLElement).style.outline = '';
            }
        });
    }, [selectedNodeIds, data]);

    return (
        <>
            <div
                ref={containerRef}
                className="w-full h-full"
                style={{ background: 'var(--color-bg)', minHeight: '400px', width: '100%' }}
                onContextMenu={(e) => {
                    e.preventDefault();
                }}
            />
        </>
    );
}
