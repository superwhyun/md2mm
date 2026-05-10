import { useEffect, useRef, useState, useCallback } from 'react';
import MindElixir from 'mind-elixir';
import type { MindMapData } from '../../types/index.js';
import { toMindElixirFull } from '../../lib/mindmap/transform.js';
import { useStore } from '../../store/index.js';
import { NodeContextMenu } from './NodeContextMenu.js';
import { toast } from '../../lib/toast.js';

interface MindMapCanvasProps {
    data: MindMapData;
    onEditCallout?: (nodeId: string) => void;
}

interface ContextMenuState {
    nodeId: string;
    x: number;
    y: number;
}

export function MindMapCanvas({ data, onEditCallout }: MindMapCanvasProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const mindRef = useRef<InstanceType<typeof MindElixir> | null>(null);
    const previousTopicRef = useRef<string>('');
    const { updateNode, addChildNode, deleteNode, updateCallout, setIsDirty } = useStore();

    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

    // mind-elixir 인스턴스에 접근할 수 있도록 ref 설정
    useEffect(() => {
        if (mindRef.current) {
            // 부모 컴포넌트에서 접근할 수 있도록 window에 임시 설정
            (window as unknown as { __mindElixir: InstanceType<typeof MindElixir> | null }).__mindElixir = mindRef.current;
        }
        return () => {
            (window as unknown as { __mindElixir: null }).__mindElixir = null;
        };
    }, []);

    // 초기화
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
        console.log('[MindMap] init with data:', mindData);
        mind.init(mindData);
        mindRef.current = mind;

        // 노드 선택 이벤트 (편집 전 토픽 저장)
        mind.bus.addListener('selectNode', (nodeObj: unknown, e?: unknown) => {
            const node = nodeObj as { id: string; topic: string };
            previousTopicRef.current = node.topic;

            // 우클릭 시 컨텍스트 메뉴
            const mouseEvent = e as MouseEvent | undefined;
            if (mouseEvent && mouseEvent.button === 2) {
                mouseEvent.preventDefault();
                setContextMenu({
                    nodeId: node.id,
                    x: mouseEvent.clientX,
                    y: mouseEvent.clientY,
                });
            }
        });

        // 작업 완료 이벤트
        mind.bus.addListener('operation', (operation: unknown) => {
            const op = operation as { name: string; obj?: { id: string; topic: string } };

            if (op.name === 'finishEdit' && op.obj) {
                const { id, topic } = op.obj;

                // 빈 텍스트 방지
                if (!topic || topic.trim() === '') {
                    (mind as unknown as { reshapeNode: (id: string, data: { topic: string }) => void }).reshapeNode(id, { topic: previousTopicRef.current });
                    toast.error('노드 텍스트는 비워둘 수 없습니다.');
                    return;
                }

                updateNode(id, topic);
                setIsDirty(true);
            } else if (op.name === 'moveNode') {
                // 드래그 완료
                setIsDirty(true);
            }
        });

        return () => {
            mind.destroy();
            mindRef.current = null;
        };
    }, []);

    // 데이터 변경 감지
    useEffect(() => {
        if (mindRef.current) {
            mindRef.current.refresh(toMindElixirFull(data));
        }
    }, [data]);

    // 컨텍스트 메뉴 핸들러
    const handleEdit = useCallback(() => {
        if (contextMenu && mindRef.current) {
            const nodeEle = mindRef.current.container.querySelector(`[data-id="${contextMenu.nodeId}"]`);
            if (nodeEle) {
                (mindRef.current as unknown as { beginEdit: (ele: Element) => void }).beginEdit(nodeEle);
            }
        }
    }, [contextMenu]);

    const handleAddChild = useCallback(() => {
        if (contextMenu) {
            addChildNode(contextMenu.nodeId);
            setIsDirty(true);

            // 새 노드 추가 후 편집 모드 진입
            setTimeout(() => {
                if (mindRef.current) {
                    const mindData = mindRef.current.getData();
                    const findLastAddedNode = (node: { id: string; children?: { id: string }[] }): string | null => {
                        if (node.children && node.children.length > 0) {
                            return node.children[node.children.length - 1].id;
                        }
                        return null;
                    };
                    const newNodeId = findLastAddedNode(mindData.nodeData);
                    if (newNodeId) {
                        const nodeEle = mindRef.current.container.querySelector(`[data-id="${newNodeId}"]`);
                        if (nodeEle) {
                            (mindRef.current as unknown as { beginEdit: (ele: Element) => void }).beginEdit(nodeEle);
                        }
                    }
                }
            }, 100);
        }
    }, [contextMenu, addChildNode, setIsDirty]);

    const handleAddCallout = useCallback(() => {
        if (contextMenu) {
            const hasCallout = data.callouts[contextMenu.nodeId];
            if (hasCallout) {
                // 메모 편집
                onEditCallout?.(contextMenu.nodeId);
            } else {
                // 새 메모 추가
                updateCallout(contextMenu.nodeId, '');
                onEditCallout?.(contextMenu.nodeId);
            }
            setIsDirty(true);
        }
    }, [contextMenu, data.callouts, onEditCallout, updateCallout, setIsDirty]);

    const handleDelete = useCallback(() => {
        if (contextMenu) {
            deleteNode(contextMenu.nodeId);
            setIsDirty(true);
        }
    }, [contextMenu, deleteNode, setIsDirty]);

    const isRoot = contextMenu?.nodeId === data.nodeData.id;

    return (
        <>
            <div
                ref={containerRef}
                className="w-full h-full"
                style={{ background: 'var(--color-bg)', minHeight: '400px', width: '100%' }}
                onContextMenu={(e) => e.preventDefault()}
            />

            {contextMenu && (
                <NodeContextMenu
                    nodeId={contextMenu.nodeId}
                    isRoot={isRoot}
                    x={contextMenu.x}
                    y={contextMenu.y}
                    onEdit={handleEdit}
                    onAddChild={handleAddChild}
                    onAddCallout={handleAddCallout}
                    onDelete={handleDelete}
                    onClose={() => setContextMenu(null)}
                />
            )}
        </>
    );
}
