import { useState, useEffect, useRef, useCallback } from 'react';

interface NodePosition {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface UseNodePositionOptions {
    nodeId: string;
    containerRef: React.RefObject<HTMLElement | null>;
    mindRef: React.RefObject<{
        bus: {
            addListener: (event: string, callback: () => void) => void;
            removeListener: (event: string, callback: () => void) => void;
        };
        container: HTMLElement;
    } | null>;
}

export function useNodePosition({
    nodeId,
    containerRef,
    mindRef
}: UseNodePositionOptions): NodePosition | null {
    const [position, setPosition] = useState<NodePosition | null>(null);
    const resizeObserverRef = useRef<ResizeObserver | null>(null);

    const calculatePosition = useCallback(() => {
        if (!containerRef.current || !mindRef.current) return;

        const nodeEl = mindRef.current.container.querySelector(`[data-nodeid="${nodeId}"]`);
        if (!nodeEl) {
            setPosition(null);
            return;
        }

        const nodeRect = nodeEl.getBoundingClientRect();
        const containerRect = containerRef.current.getBoundingClientRect();

        setPosition({
            x: nodeRect.left - containerRect.left,
            y: nodeRect.top - containerRect.top,
            width: nodeRect.width,
            height: nodeRect.height,
        });
    }, [nodeId, containerRef, mindRef]);

    useEffect(() => {
        if (!mindRef.current || !containerRef.current) return;

        // 초기 위치 계산
        calculatePosition();

        // mind-elixir 이벤트 리스닝
        const handleOperation = () => {
            calculatePosition();
        };

        mindRef.current.bus.addListener('operation', handleOperation);

        // ResizeObserver로 캔버스 크기 변경 감지
        resizeObserverRef.current = new ResizeObserver(() => {
            calculatePosition();
        });
        resizeObserverRef.current.observe(containerRef.current);

        return () => {
            mindRef.current?.bus.removeListener('operation', handleOperation);
            resizeObserverRef.current?.disconnect();
        };
    }, [calculatePosition, mindRef, containerRef]);

    return position;
}
