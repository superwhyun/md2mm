import { useRef } from 'react';
import type { MindMapData } from '../../types/index.js';
import { useNodePosition } from '../../hooks/useNodePosition.js';
import { CalloutBubble } from './CalloutBubble.js';

interface CalloutOverlayProps {
    data: MindMapData;
    mindRef: React.RefObject<{
        bus: {
            addListener: (event: string, callback: () => void) => void;
            removeListener: (event: string, callback: () => void) => void;
        };
        container: HTMLElement;
    } | null>;
    updateCallout: (nodeId: string, text: string) => void;
    deleteCallout: (nodeId: string) => void;
    visible: boolean;
    editingCalloutId: string | null;
    onEditEnd: () => void;
}

function SingleCallout({
    nodeId,
    text,
    mindRef,
    containerRef,
    updateCallout,
    deleteCallout,
    isEditing,
    onEditEnd,
}: {
    nodeId: string;
    text: string;
    mindRef: CalloutOverlayProps['mindRef'];
    containerRef: React.RefObject<HTMLDivElement | null>;
    updateCallout: (nodeId: string, text: string) => void;
    deleteCallout: (nodeId: string) => void;
    isEditing: boolean;
    onEditEnd: () => void;
}) {
    const position = useNodePosition({
        nodeId,
        containerRef,
        mindRef,
    });

    if (!position) return null;

    return (
        <CalloutBubble
            text={text}
            x={position.x}
            y={position.y}
            nodeWidth={position.width}
            onSave={(newText) => updateCallout(nodeId, newText)}
            onDelete={() => deleteCallout(nodeId)}
            isEditing={isEditing}
            onEditEnd={onEditEnd}
        />
    );
}

export function CalloutOverlay({
    data,
    mindRef,
    updateCallout,
    deleteCallout,
    visible,
    editingCalloutId,
    onEditEnd,
}: CalloutOverlayProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    if (!visible || !data.callouts || Object.keys(data.callouts).length === 0) {
        return null;
    }

    return (
        <div
            ref={containerRef}
            className="absolute inset-0 pointer-events-none"
            style={{ zIndex: 50 }}
        >
            {Object.entries(data.callouts).map(([nodeId, callout]) => (
                <SingleCallout
                    key={nodeId}
                    nodeId={nodeId}
                    text={callout.text}
                    mindRef={mindRef}
                    containerRef={containerRef}
                    updateCallout={updateCallout}
                    deleteCallout={deleteCallout}
                    isEditing={editingCalloutId === nodeId}
                    onEditEnd={onEditEnd}
                />
            ))}
        </div>
    );
}
