import { useState, useEffect, useCallback } from 'react';
import { X, PencilSimple, Trash, Plus, Warning } from '@phosphor-icons/react';
import type { LLMProvider } from '../../types/index.js';
import { useStore } from '../../store/index.js';
import { ProviderForm } from './ProviderForm.js';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

type EditingState =
    | { type: 'none' }
    | { type: 'add' }
    | { type: 'edit'; provider: LLMProvider };

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
    const { providers, addProvider, updateProvider, removeProvider, settings, setDefaultProvider, updateSettings } = useStore();
    const [editing, setEditing] = useState<EditingState>({ type: 'none' });

    // 모달 닫힐 때 editing 상태 초기화
    useEffect(() => {
        if (!isOpen) {
            setEditing({ type: 'none' });
        }
    }, [isOpen]);

    // Esc 키 핸들러
    const handleKeyDown = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        },
        [onClose]
    );

    useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
            return () => document.removeEventListener('keydown', handleKeyDown);
        }
    }, [isOpen, handleKeyDown]);

    const handleAdd = (data: Omit<LLMProvider, 'id'>) => {
        addProvider(data);
        setEditing({ type: 'none' });
    };

    const handleEdit = (data: Omit<LLMProvider, 'id'>) => {
        if (editing.type === 'edit') {
            updateProvider(editing.provider.id, data);
            setEditing({ type: 'none' });
        }
    };

    const handleDelete = (id: string) => {
        if (window.confirm('이 Provider를 삭제하시겠습니까?')) {
            removeProvider(id);
        }
    };

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={handleBackdropClick}
        >
            <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200/50">
                    <h2 className="text-lg font-semibold tracking-tight text-zinc-900 flex items-center gap-2">
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                        설정
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-zinc-100 transition-colors"
                    >
                        <X size={20} className="text-zinc-500" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-4">
                    <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider">
                        LLM Providers
                    </h3>

                    {/* Provider List */}
                    <div className="space-y-2">
                        {providers.map((provider) => (
                            <div
                                key={provider.id}
                                className={`flex items-center justify-between p-3 rounded-xl border transition-all ${settings.defaultProviderId === provider.id
                                        ? 'bg-blue-50/50 border-blue-200'
                                        : 'bg-white border-zinc-200/50 hover:border-zinc-300'
                                    }`}
                            >
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="font-medium text-zinc-900 truncate">
                                            {provider.name}
                                        </span>
                                        {settings.defaultProviderId === provider.id && (
                                            <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                                                기본
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-xs text-zinc-500">{provider.type}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    {settings.defaultProviderId !== provider.id && (
                                        <button
                                            onClick={() => setDefaultProvider(provider.id)}
                                            className="px-2 py-1 text-xs text-zinc-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                        >
                                            기본 설정
                                        </button>
                                    )}
                                    <button
                                        onClick={() => setEditing({ type: 'edit', provider })}
                                        className="p-1.5 rounded-md hover:bg-zinc-100 transition-colors"
                                    >
                                        <PencilSimple size={14} className="text-zinc-400" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(provider.id)}
                                        className="p-1.5 rounded-md hover:bg-red-50 transition-colors"
                                    >
                                        <Trash size={14} className="text-zinc-400 hover:text-red-500" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Add Button */}
                    {editing.type !== 'add' && editing.type !== 'edit' && (
                        <button
                            onClick={() => setEditing({ type: 'add' })}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-zinc-300 rounded-xl text-zinc-600 hover:border-zinc-400 hover:bg-zinc-50 transition-all"
                        >
                            <Plus size={18} />
                            Provider 추가
                        </button>
                    )}

                    {/* Provider Form */}
                    {editing.type === 'add' && (
                        <ProviderForm
                            onSave={handleAdd}
                            onCancel={() => setEditing({ type: 'none' })}
                        />
                    )}
                    {editing.type === 'edit' && (
                        <ProviderForm
                            initialData={editing.provider}
                            onSave={handleEdit}
                            onCancel={() => setEditing({ type: 'none' })}
                        />
                    )}

                    <div className="pt-4 mt-4 border-t border-zinc-200/50">
                        <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-3">
                            추가 프롬프트 설정
                        </h3>
                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-zinc-700">
                                사용자 정의 지시사항
                            </label>
                            <textarea
                                value={settings.customPrompt || ''}
                                onChange={(e) => updateSettings({ customPrompt: e.target.value })}
                                placeholder="LLM에 전달할 추가 지시사항을 입력하세요..."
                                className="w-full h-24 px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                            />
                            <p className="text-xs text-zinc-500">
                                입력된 내용은 마인드맵 취합 시 시스템 프롬프트 끝에 추가됩니다.
                            </p>
                        </div>
                    </div>

                    {/* Security Warning */}
                    <div className="flex items-start gap-2 p-3 bg-amber-50/50 border border-amber-200/50 rounded-xl">
                        <Warning size={16} className="text-amber-500 mt-0.5 shrink-0" />
                        <p className="text-xs text-amber-700 leading-relaxed">
                            API Key는 브라우저 localStorage에 저장됩니다. 공용 PC에서 주의하세요.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
