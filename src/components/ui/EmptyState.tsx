import { Article, TreeStructure } from '@phosphor-icons/react';

interface EmptyStateProps {
    variant: 'input' | 'mindmap';
    title: string;
    description: string[];
}

export function EmptyState({ variant, title, description }: EmptyStateProps) {
    const Icon = variant === 'input' ? Article : TreeStructure;
    const iconColor = variant === 'input' ? 'text-blue-500' : 'text-emerald-500';

    return (
        <div
            className="flex flex-col items-center justify-center h-full p-8 text-center"
            style={{ color: 'var(--color-text-muted)' }}
        >
            <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${iconColor} bg-white border border-zinc-200/50 shadow-[0_4px_12px_-4px_rgba(0,0,0,0.05)]`}
            >
                <Icon size={32} weight="duotone" />
            </div>
            <h3
                className="text-base font-semibold mb-2 tracking-tight"
                style={{ color: 'var(--color-text)' }}
            >
                {title}
            </h3>
            <div className="space-y-1">
                {description.map((line, index) => (
                    <p key={index} className="text-sm leading-relaxed">
                        {line}
                    </p>
                ))}
            </div>
        </div>
    );
}
