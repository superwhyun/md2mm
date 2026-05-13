import { useEffect, useRef } from 'react';
import MindElixir from 'mind-elixir';
import type { MindMapData, MindMapNode } from '../../types/index.js';
import { toMindElixirFull, fromMindElixirData } from '../../lib/mindmap/transform.js';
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
    // capture-phase keydown 인터셉터가 Enter 직전에 true로 설정, setTimeout(0)으로 리셋
    const justFinishedEditRef = useRef(false);
    const justFinishedEditTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const shiftPressedRef = useRef(false);
    const mergePendingRef = useRef(false);
    // non-Shift 클릭으로 마지막 선택된 노드 ID (멀티셀렉트 첫 진입 시 포함용)
    const lastNormalClickNodeRef = useRef<string | null>(null);
    const {
        updateNode, deleteNode, setIsDirty, syncAddChildNode, setMindMap,
        toggleNodeSelection, clearNodeSelection, mergePending,
    } = useStore();

    useEffect(() => {
        if (mindRef.current) {
            (window as unknown as { __mindElixir: InstanceType<typeof MindElixir> | null }).__mindElixir = mindRef.current;
        }
        return () => {
            (window as unknown as { __mindElixir: null }).__mindElixir = null;
        };
    }, [mindRef]);

    // mergePending / data ref 동기화 (selectNode 클로저에서 최신값 참조용)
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

        // 초기 데이터 로드 (mount 시 1회)
        const initialData = useStore.getState().data;
        if (initialData) {
            mind.init(toMindElixirFull(initialData));
        }
        mindRef.current = mind;

        // [IME 대응] contentEditable 편집 중 Enter/Tab -> blur 직전에 flag 설정
        // capture phase로 Mind-Elixir 핸들러보다 먼저 실행되어 flag가 확실히 세팅됨
        const handleEditKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (!target) return;
            if ((e.key !== 'Enter' && e.key !== 'Tab') || e.shiftKey) return;
            // contentEditable 편집 중일 때만
            if (target.contentEditable !== 'true') return;
            justFinishedEditRef.current = true;
            if (justFinishedEditTimerRef.current) clearTimeout(justFinishedEditTimerRef.current);
            justFinishedEditTimerRef.current = setTimeout(() => {
                justFinishedEditRef.current = false;
            }, 0);
        };
        // Mind-Elixir container에 capture phase로 등록 (Mind-Elixir 내부 blur 핸들러보다 먼저 실행)
        mind.container.addEventListener('keydown', handleEditKeyDown, true);

        mind.bus.addListener('selectNode', (...args: unknown[]) => {
            const nodeObj = args[0] as { id: string; topic: string; children?: unknown[] };
            const clickEvent = args[1] as MouseEvent | undefined;
            previousTopicRef.current = nodeObj.topic;
            selectedNodeRef.current = { id: nodeObj.id, topic: nodeObj.topic };

            if (mergePendingRef.current) return;

            // clickEvent.shiftKey 가 가장 신뢰할 수 있음, 없으면 ref fallback
            const isShift = clickEvent?.shiftKey ?? shiftPressedRef.current;

            if (isShift) {
                // children 확인: 1차 이벤트 nodeObj, 2차 mind.getData() fallback
                const hasChildren = (() => {
                    if (Array.isArray(nodeObj.children) && nodeObj.children.length > 0) return true;
                    try {
                        const raw = mind.getData() as { nodeData: { id: string; topic: string; children?: unknown[] } };
                        const search = (n: { id: string; topic: string; children?: unknown[] }, targetId: string): boolean => {
                            if (n.id === targetId) return Array.isArray(n.children) && n.children.length > 0;
                            if (n.children) {
                                for (const c of n.children) {
                                    if (search(c as { id: string; topic: string; children?: unknown[] }, targetId)) return true;
                                }
                            }
                            return false;
                        };
                        return search(raw.nodeData, nodeObj.id);
                    } catch {
                        return false;
                    }
                })();
                if (!hasChildren) {
                    toast.info('리프 노드는 선택할 수 없습니다. 상위 노드를 선택하세요.');
                    return;
                }

                // 멀티셀렉트 첫 진입: 직전 non-Shift 클릭 노드도 선택에 포함
                const preState = useStore.getState();
                if (preState.selectedNodeIds.length === 0 && lastNormalClickNodeRef.current) {
                    toggleNodeSelection(lastNormalClickNodeRef.current);
                }

                const result = toggleNodeSelection(nodeObj.id);
                if ('error' in result && result.error === 'DIFFERENT_PARENT') {
                    toast.error('같은 부모 노드를 가진 노드끼리만 선택할 수 있습니다.');
                    return;
                }

                // Mind-Elixir 시각적 선택 동기화
                const updatedIds = useStore.getState().selectedNodeIds;
                const elems = updatedIds
                    .map((id) => mind.findEle(id))
                    .filter((el): el is Element => el !== null);
                if (elems.length > 0) {
                    mind.selectNodes(elems);
                } else {
                    mind.unselectNodes();
                }
                lastNormalClickNodeRef.current = null;
            } else {
                lastNormalClickNodeRef.current = nodeObj.id;
                clearNodeSelection();
                // Mind-Elixir 네이티브 단일 선택을 그대로 유지 (unselectNodes 호출 안 함)
            }
        });

        mind.bus.addListener('operation', (operation: unknown) => {
            const op = operation as { name: string; obj?: { id: string; topic: string; parent?: { id: string } } };

            if (op.name === 'finishEdit' && op.obj) {
                const { id, topic } = op.obj;
                if (!topic || topic.trim() === '') {
                    const prevTopic = previousTopicRef.current || '노드';
                    const ele = mind.findEle(id);
                    if (ele) {
                        mind.reshapeNode(ele, { topic: prevTopic });
                    }
                    toast.error('노드 텍스트는 비워둘 수 없습니다.');
                    return;
                }
                skipRefreshRef.current = true;
                updateNode(id, topic);
                setIsDirty(true);
                // flag는 capture-phase keydown 인터셉터가 설정/리셋 관리
            } else if (op.name === 'insertSibling') {
                // 편집 완료 직후 Enter/Tab으로 인한 insertSibling 무시
                if (justFinishedEditRef.current) {
                    return;
                }
                // 선택 상태에서 Enter → sibling 생성 (정상 동작)
                if (op.obj) {
                    const { id, topic, parent } = op.obj as { id: string; topic: string; parent?: { id: string } };
                    if (parent?.id) {
                        skipRefreshRef.current = true;
                        // setTimeout(0): Mind-Elixir editTopic 완료 후 store 갱신 (편집 방해 방지)
                        const pid = parent.id;
                        setTimeout(() => syncAddChildNode(pid, id, topic), 0);
                    }
                }
            } else if (op.name === 'moveNode') {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const raw = mind.getData() as any;
                const newNodeData = fromMindElixirData(raw);
                const currentData = useStore.getState().data;
                if (currentData?.nodeData) {
                    mergePendingFlags(newNodeData, currentData.nodeData);
                }
                skipRefreshRef.current = true;
                setMindMap({ nodeData: newNodeData });
                setIsDirty(true);
            } else if (op.name === 'addChild' && op.obj) {
                const { id, topic, parent } = op.obj as { id: string; topic: string; parent?: { id: string } };
                if (parent?.id) {
                    skipRefreshRef.current = true;
                    // setTimeout(0): Mind-Elixir editTopic 완료 후 store 갱신 (편집 방해 방지)
                    const pid = parent.id;
                    setTimeout(() => syncAddChildNode(pid, id, topic), 0);
                }
            } else if (op.name === 'removeNode' && op.obj) {
                const { id } = op.obj as { id: string };
                skipRefreshRef.current = true;
                deleteNode(id);
                setIsDirty(true);
            }
        });

        return () => {
            if (justFinishedEditTimerRef.current) clearTimeout(justFinishedEditTimerRef.current);
            mind.container.removeEventListener('keydown', handleEditKeyDown, true);
            mind.destroy();
            mindRef.current = null;
        };
    }, [mindRef, updateNode, deleteNode, setIsDirty, syncAddChildNode, setMindMap, toggleNodeSelection, clearNodeSelection]);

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
    }, [data, mindRef]);

    // 마인드맵 데이터 변경(리프레시) 후 멀티셀렉트 시각 복원
    useEffect(() => {
        const mind = mindRef.current;
        if (!mind) return;
        // useStore.getState()로 최신 selectedNodeIds 참조 (클로저 staleness 방지)
        const ids = useStore.getState().selectedNodeIds;
        if (ids.length === 0) return;

        const elems = ids
            .map((id) => mind.findEle(id))
            .filter((el): el is Element => el !== null);

        if (elems.length > 0) {
            mind.selectNodes(elems);
        }
    }, [data, mindRef]);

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
