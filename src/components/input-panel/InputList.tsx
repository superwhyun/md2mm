import { Trash } from '@phosphor-icons/react';
import { useStore } from '../../store/index.js';
import { InputItem } from './InputItem.js';

export function InputList() {
    const { inputs, removeInput, updateLabel, toggleCollapse, clearAll } = useStore();

    const handleClearAll = () => {
        if (inputs.length === 0) return;

        const confirmed = window.confirm('모든 입력을 삭제하시겠습니까?');
        if (confirmed) {
            clearAll();
        }
    };

    if (inputs.length === 0) {
        return (
            <div className="flex-1 flex items-center justify-center p-8">
                <div className="text-center">
                    <p className="text-sm text-zinc-400 mb-1">입력된 내용이 없습니다</p>
                    <p className="text-xs text-zinc-300">위 텍스트 영역에 붙여넣기하세요</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col min-h-0">
            {/* Counter */}
            <div className="px-4 py-2 bg-zinc-50/50 border-b border-zinc-200/50">
                <span className="text-xs font-medium text-zinc-500">
                    {inputs.length}개 입력됨
                </span>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {inputs.map((input) => (
                    <InputItem
                        key={input.id}
                        input={input}
                        onToggleCollapse={toggleCollapse}
                        onUpdateLabel={updateLabel}
                        onRemove={removeInput}
                    />
                ))}
            </div>

            {/* Clear All Button */}
            {inputs.length > 0 && (
                <div className="p-4 border-t border-zinc-200/50">
                    <button
                        onClick={handleClearAll}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors"
                    >
                        <Trash size={16} />
                        전체 삭제
                    </button>
                </div>
            )}
        </div>
    );
}
