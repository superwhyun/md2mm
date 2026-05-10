import { useState } from 'react';
import { ArrowsClockwise, WarningCircle, Spinner, X } from '@phosphor-icons/react';
import type { SynthesisLanguage, SynthesisDepth } from '../../types/index.js';
import { useStore } from '../../store/index.js';
import { SettingsModal } from '../settings/SettingsModal.js';
import { ErrorBanner } from '../ui/ErrorBanner.js';
import { useRateLimitCountdown } from '../../hooks/useRateLimitCountdown.js';

export function SynthesisConfig() {
    const {
        inputs,
        providers,
        settings,
        status,
        error,
        streamingText,
        updateSettings,
        startSynthesis,
        cancelSynthesis,
        clearError,
    } = useStore();

    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const countdown = useRateLimitCountdown(
        error?.retryAfter,
        clearError
    );

    const hasInputs = inputs.length > 0;
    const hasProviders = providers.length > 0;
    const canSynthesize = hasInputs && hasProviders && status !== 'loading';
    const isLoading = status === 'loading';

    const handleProviderChange = (providerId: string) => {
        updateSettings({ defaultProviderId: providerId });
    };

    const handleLanguageChange = (language: SynthesisLanguage) => {
        updateSettings({ synthesisLanguage: language });
    };

    const handleDepthChange = (depth: SynthesisDepth) => {
        updateSettings({ synthesisDepth: depth });
    };

    const handleSynthesize = () => {
        if (isLoading) {
            cancelSynthesis();
        } else {
            startSynthesis();
        }
    };

    const getButtonTooltip = () => {
        if (!hasInputs) return '입력을 먼저 추가하세요';
        if (!hasProviders) return 'LLM을 먼저 등록하세요';
        return '';
    };

    // 스트리밍 텍스트 미리보기 (최대 200자)
    const streamingPreview = streamingText
        ? streamingText.length > 200
            ? streamingText.slice(0, 200) + '...'
            : streamingText
        : null;

    return (
        <>
            <div className="p-4 space-y-4 border-t border-zinc-200/50 bg-zinc-50/30">
                <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider">
                    취합 설정
                </h3>

                {/* Model Dropdown */}
                <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-600">모델</label>
                    {hasProviders ? (
                        <select
                            value={settings.defaultProviderId || ''}
                            onChange={(e) => handleProviderChange(e.target.value)}
                            disabled={isLoading}
                            className="w-full px-3 py-2 bg-white border border-zinc-200/50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:opacity-50"
                        >
                            {providers.map((provider) => (
                                <option key={provider.id} value={provider.id}>
                                    {provider.name} ({provider.model})
                                </option>
                            ))}
                        </select>
                    ) : (
                        <div className="flex items-center gap-2 p-2 bg-amber-50/50 border border-amber-200/50 rounded-lg">
                            <WarningCircle size={16} className="text-amber-500 shrink-0" />
                            <span className="text-xs text-amber-700">등록된 LLM이 없습니다</span>
                            <button
                                onClick={() => setIsSettingsOpen(true)}
                                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                            >
                                설정 열기
                            </button>
                        </div>
                    )}
                </div>

                {/* Language Dropdown */}
                <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-600">언어</label>
                    <select
                        value={settings.synthesisLanguage}
                        onChange={(e) =>
                            handleLanguageChange(e.target.value as SynthesisLanguage)
                        }
                        disabled={isLoading}
                        className="w-full px-3 py-2 bg-white border border-zinc-200/50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:opacity-50"
                    >
                        <option value="ko">한국어</option>
                        <option value="en">English</option>
                        <option value="auto">입력 언어 자동 감지</option>
                    </select>
                </div>

                {/* Depth Dropdown */}
                <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-600">깊이</label>
                    <select
                        value={settings.synthesisDepth}
                        onChange={(e) =>
                            handleDepthChange(e.target.value as SynthesisDepth)
                        }
                        disabled={isLoading}
                        className="w-full px-3 py-2 bg-white border border-zinc-200/50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:opacity-50"
                    >
                        <option value="shallow">얕게 (핵심만, 2단계)</option>
                        <option value="medium">보통 (일반, 3단계)</option>
                        <option value="deep">깊게 (상세, 4단계)</option>
                    </select>
                </div>

                {/* Error Banner */}
                {error && (
                    <ErrorBanner
                        error={error}
                        countdown={countdown}
                        onDismiss={clearError}
                        onRetry={error.code !== 'rate_limit' ? startSynthesis : undefined}
                    />
                )}

                {/* Streaming Progress */}
                {isLoading && streamingPreview && (
                    <div className="p-3 bg-blue-50/50 border border-blue-200/50 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                            <Spinner size={14} className="animate-spin text-blue-500" />
                            <span className="text-xs text-blue-700 font-medium">
                                응답 수신 중... ({streamingText?.length.toLocaleString() ?? 0}자)
                            </span>
                        </div>
                        <div className="relative overflow-hidden">
                            <p className="text-xs text-blue-600 leading-relaxed opacity-80">
                                {streamingPreview}
                            </p>
                            <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-blue-50/50 to-transparent" />
                        </div>
                    </div>
                )}

                {/* Synthesize Button */}
                <div className="pt-2 space-y-2">
                    <button
                        onClick={handleSynthesize}
                        disabled={!canSynthesize && !isLoading}
                        title={getButtonTooltip()}
                        className={`
              w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium text-sm transition-all
              ${isLoading
                                ? 'bg-amber-500 text-white hover:bg-amber-600'
                                : canSynthesize
                                    ? 'bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.98]'
                                    : 'bg-zinc-200 text-zinc-400 cursor-not-allowed'
                            }
            `}
                    >
                        {isLoading ? (
                            <>
                                <Spinner size={18} className="animate-spin" />
                                취합 중... ({streamingText?.length.toLocaleString() ?? 0}자)
                            </>
                        ) : (
                            <>
                                <ArrowsClockwise size={18} />
                                Synthesize
                            </>
                        )}
                    </button>

                    {/* Cancel button when loading */}
                    {isLoading && (
                        <button
                            onClick={cancelSynthesis}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm text-zinc-500 hover:text-zinc-700 hover:bg-zinc-100 rounded-xl transition-all"
                        >
                            <X size={16} />
                            취소
                        </button>
                    )}

                    {!canSynthesize && !isLoading && (
                        <p className="text-xs text-center text-zinc-400">
                            {getButtonTooltip()}
                        </p>
                    )}
                </div>
            </div>

            <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
        </>
    );
}
