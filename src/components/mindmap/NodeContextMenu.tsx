import { PencilSimple, Plus, Chat, Trash } from '@phosphor-icons/react';

interface ContextMenuItem {
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    disabled?: boolean;
    divider?: boolean;
}

interface NodeContextMenuProps {
    nodeId: string;
    isRoot: boolean;
    x: number;
    y: number;
    onEdit: () => void;
    onAddChild: () => void;
    onAddCallout: () => void;
    onDelete: () => void;
    onClose: () => void;
}

export function NodeContextMenu({
    isRoot,
    x,
    y,
    onEdit,
    onAddChild,
    onAddCallout,
    onDelete,
    onClose,
}: NodeContextMenuProps) {
    const items: ContextMenuItem[] = [
        {
            id: 'edit',
            label: '텍스트 편집',
            icon: <PencilSimple size={16} />,
            onClick: onEdit,
        },
        {
            id: 'addChild',
            label: '하위 노드 추가',
            icon: <Plus size={16} />,
            onClick: onAddChild,
        },
        {
            id: 'callout',
            label: '메모 추가/편집',
            icon: <Chat size={16} />,
            onClick: onAddCallout,
        },
        {
            id: 'divider',
            label: '',
            icon: null,
            onClick: () => { },
            divider: true,
        },
        {
            id: 'delete',
            label: '노드 삭제',
            icon: <Trash size={16} />,
            onClick: onDelete,
            disabled: isRoot,
        },
    ];

    // 메뉴가 화면 밖으로 나가지 않도록 조정
    const menuStyle: React.CSSProperties = {
        position: 'fixed',
        left: x,
        top: y,
        zIndex: 1000,
    };

    return (
        <>
            {/* 배경 클릭 시 닫기 */}
            <div
                className="fixed inset-0 z-[999]"
                onClick={onClose}
            />

            {/* 메뉴 */}
            <div
                style={menuStyle}
                className="bg-white border border-zinc-200/50 rounded-xl shadow-[0_8px_24px_-8px_rgba(0,0,0,0.15)] py-1 min-w-[160px]"
            >
                {items.map((item) =>
                    item.divider ? (
                        <div key={item.id} className="my-1 border-t border-zinc-200/50" />
                    ) : (
                        <button
                            key={item.id}
                            onClick={() => {
                                item.onClick();
                                onClose();
                            }}
                            disabled={item.disabled}
                            className={`
                w-full flex items-center gap-2 px-3 py-2 text-sm text-left
                ${item.disabled
                                    ? 'text-zinc-300 cursor-not-allowed'
                                    : 'text-zinc-700 hover:bg-zinc-50'
                                }
                transition-colors
              `}
                        >
                            <span className={item.disabled ? 'text-zinc-300' : 'text-zinc-500'}>
                                {item.icon}
                            </span>
                            {item.label}
                        </button>
                    )
                )}
            </div>
        </>
    );
}
