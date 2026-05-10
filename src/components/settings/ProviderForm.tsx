import { useState } from 'react';
import { Eye, EyeSlash } from '@phosphor-icons/react';
import type { LLMProvider, LLMProviderType } from '../../types/index.js';

interface ProviderFormProps {
    initialData?: Partial<LLMProvider>;
    onSave: (data: Omit<LLMProvider, 'id'>) => void;
    onCancel: () => void;
}

type FormErrors = {
    name?: string;
    apiKey?: string;
    model?: string;
    baseUrl?: string;
};

export function ProviderForm({ initialData, onSave, onCancel }: ProviderFormProps) {
    const [formData, setFormData] = useState({
        name: initialData?.name ?? '',
        type: (initialData?.type ?? 'anthropic') as LLMProviderType,
        apiKey: initialData?.apiKey ?? '',
        model: initialData?.model ?? '',
        baseUrl: initialData?.baseUrl ?? '',
        reasoningEffort: initialData?.reasoningEffort as 'low' | 'high' | undefined,
    });
    const [showApiKey, setShowApiKey] = useState(false);
    const [errors, setErrors] = useState<FormErrors>({});

    const validate = (): boolean => {
        const newErrors: FormErrors = {};

        if (!formData.name.trim()) {
            newErrors.name = '이름을 입력해주세요';
        }
        if (!formData.apiKey.trim()) {
            newErrors.apiKey = 'API Key를 입력해주세요';
        }
        if (!formData.model.trim()) {
            newErrors.model = '모델명을 입력해주세요';
        }
        if (formData.type === 'compatible') {
            if (!formData.baseUrl.trim()) {
                newErrors.baseUrl = 'Base URL을 입력해주세요';
            } else {
                try {
                    new URL(formData.baseUrl);
                } catch {
                    newErrors.baseUrl = '올바른 URL 형식이 아닙니다';
                }
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (validate()) {
            onSave(formData);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 p-4 bg-zinc-50/50 rounded-xl border border-zinc-200/50">
            {/* Name */}
            <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                    이름
                </label>
                <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="예: 내 Claude"
                    className="w-full px-3 py-2 bg-white border border-zinc-200/50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                {errors.name && (
                    <p className="mt-1 text-xs text-red-500">{errors.name}</p>
                )}
            </div>

            {/* Type */}
            <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                    타입
                </label>
                <select
                    value={formData.type}
                    onChange={(e) =>
                        setFormData({ ...formData, type: e.target.value as LLMProviderType })
                    }
                    className="w-full px-3 py-2 bg-white border border-zinc-200/50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                    <option value="anthropic">Anthropic (Claude)</option>
                    <option value="openai">OpenAI (GPT)</option>
                    <option value="grok">Grok (xAI)</option>
                    <option value="compatible">Compatible (Custom)</option>
                </select>
            </div>

            {/* API Key */}
            <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                    API Key
                </label>
                <div className="relative">
                    <input
                        type={showApiKey ? 'text' : 'password'}
                        value={formData.apiKey}
                        onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                        placeholder="sk-..."
                        className="w-full px-3 py-2 pr-10 bg-white border border-zinc-200/50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                    <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-600"
                    >
                        {showApiKey ? <EyeSlash size={16} /> : <Eye size={16} />}
                    </button>
                </div>
                {errors.apiKey && (
                    <p className="mt-1 text-xs text-red-500">{errors.apiKey}</p>
                )}
            </div>

            {/* Model */}
            <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                    모델명
                </label>
                <input
                    type="text"
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    placeholder={
                        formData.type === 'anthropic'
                            ? 'claude-3-opus-20240229'
                            : formData.type === 'openai'
                                ? 'gpt-4o'
                                : formData.type === 'grok'
                                    ? 'grok-3-mini'
                                    : 'model-name'
                    }
                    className="w-full px-3 py-2 bg-white border border-zinc-200/50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                {errors.model && (
                    <p className="mt-1 text-xs text-red-500">{errors.model}</p>
                )}
            </div>

            {/* Base URL (Compatible only) */}
            {formData.type === 'compatible' && (
                <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                        Base URL
                    </label>
                    <input
                        type="text"
                        value={formData.baseUrl}
                        onChange={(e) =>
                            setFormData({ ...formData, baseUrl: e.target.value })
                        }
                        placeholder="https://api.example.com"
                        className="w-full px-3 py-2 bg-white border border-zinc-200/50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                    {errors.baseUrl && (
                        <p className="mt-1 text-xs text-red-500">{errors.baseUrl}</p>
                    )}
                </div>
            )}

            {/* Reasoning Effort (Grok, Anthropic, Compatible) */}
            {(formData.type === 'grok' || formData.type === 'anthropic' || formData.type === 'compatible') && (
                <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-2">
                        Reasoning (추론)
                    </label>
                    <div className="flex gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="reasoningEffort"
                                checked={!formData.reasoningEffort}
                                onChange={() => setFormData({ ...formData, reasoningEffort: undefined })}
                                className="w-4 h-4 text-blue-600 border-zinc-300 focus:ring-blue-500"
                            />
                            <span className="text-sm text-zinc-600">사용 안 함</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="reasoningEffort"
                                checked={formData.reasoningEffort === 'low'}
                                onChange={() => setFormData({ ...formData, reasoningEffort: 'low' })}
                                className="w-4 h-4 text-blue-600 border-zinc-300 focus:ring-blue-500"
                            />
                            <span className="text-sm text-zinc-600">Low</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="reasoningEffort"
                                checked={formData.reasoningEffort === 'high'}
                                onChange={() => setFormData({ ...formData, reasoningEffort: 'high' })}
                                className="w-4 h-4 text-blue-600 border-zinc-300 focus:ring-blue-500"
                            />
                            <span className="text-sm text-zinc-600">High</span>
                        </label>
                    </div>
                    {formData.type === 'anthropic' && (
                        <p className="mt-1 text-[10px] text-zinc-400">
                            * Anthropic의 경우 현재 UI 설정만 지원하며, 추후 Extended Thinking으로 연동 예정입니다.
                        </p>
                    )}
                </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-2">
                <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:scale-[0.98] transition-all"
                >
                    {initialData?.id ? '수정' : '추가'}
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    className="px-4 py-2 bg-white text-zinc-700 border border-zinc-200/50 rounded-lg text-sm font-medium hover:bg-zinc-50 active:scale-[0.98] transition-all"
                >
                    취소
                </button>
            </div>
        </form>
    );
}
