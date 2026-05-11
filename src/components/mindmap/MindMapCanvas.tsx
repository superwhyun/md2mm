import { useEffect, useRef, useState, useCallback } from 'react';
import MindElixir from 'mind-elixir';
import type { MindMapData } from '../../types/index.js';
import { toMindElixirFull } from '../../lib/mindmap/transform.js';
import { useStore } from '../../store/index.js';
import { toast } from '../../lib/toast.js';
interface MindMapCanvasProps {
    data: MindMapData;
    mindRef?: React.MutableRefObject<InstanceType<typeof MindElixir> | null>;
}

export function MindMapCanvas({ data, mindRef: externalMindRef }: MindMapCanvasProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const internalMindRef = useRef<InstanceType<typeof MindElixir> | null>(null);
    const mindRef = externalMindRef || internalMindRef;
    const previousTopicRef = useRef<string>('');
    // 현재 선택된 노드 (우클릭 컨텍스트 메뉴용)
    const selectedNodeRef = useRef<{ id: string; topic: string } | null>(null);
    // mind-elixir 네이티브 조작으로 store를 동기화할 때 refresh를 건너뛰기 위한 플래그
    const skipRefreshRef = useRef(false);
    const prevNodeDataRef = useRef<any>(null);
    const { updateNode, addChildNode, deleteNode, setIsDirty, syncAddChildNode } = useStore();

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

        // 노드 선택 이벤트 (선택 노드 추적)
        mind.bus.addListener('selectNode', (nodeObj: unknown) => {
            const node = nodeObj as { id: string; topic: string };
            previousTopicRef.current = node.topic;
            selectedNodeRef.current = { id: node.id, topic: node.topic };
        });

        // 작업 완료 이벤트
        mind.bus.addListener('operation', (operation: unknown) => {
            const op = operation as { name: string; obj?: { id: string; topic: string } };
            console.log('[MindMap] operation:', op.name, op.obj);

            if (op.name === 'finishEdit' && op.obj) {
                const { id, topic } = op.obj;
                console.log('[MindMap] finishEdit id:', id, 'topic:', JSON.stringify(topic));

                // 빈 텍스트 방지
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
            } else if (op.name === 'moveNode') {
                setIsDirty(true);
            } else if ((op.name === 'addChild' || op.name === 'insertSibling') && op.obj) {
                // Tab(addChild)/Enter(insertSibling) 등 mind-elixir 네이티브 노드 추가 → store 역동기화
                const { id, topic, parent } = op.obj as { id: string; topic: string; parent?: { id: string } };
                if (parent?.id) {
                    skipRefreshRef.current = true;
                    syncAddChildNode(parent.id, id, topic);
                    setIsDirty(true);
                }
            } else if (op.name === 'removeNode' && op.obj) {
                // Delete 키 등 mind-elixir 네이티브 삭제 → store에 역동기화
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

    // 데이터 변경 감지 (mind-elixir 네이티브 조작 동기화 시엔 refresh 건너뜀)
    useEffect(() => {
        if (mindRef.current) {
            if (skipRefreshRef.current) {
                skipRefreshRef.current = false;
                prevNodeDataRef.current = data.nodeData;
                return;
            }
            
            // nodeData 구조가 동일하다면 DOM 전체를 재생성(refresh)하지 않음.
            if (prevNodeDataRef.current === data.nodeData) {
                return;
            }

            mindRef.current.refresh(toMindElixirFull(data));
            prevNodeDataRef.current = data.nodeData;
        }
    }, [data]);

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
