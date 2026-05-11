import { useState, useEffect, useCallback } from 'react';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import MindElixir from 'mind-elixir';
import { useStore } from '../../store/index.js';
import { collectNodes } from '../../lib/mindmap/traverse.js';

interface MindMapSearchProps {
    mindRef: React.RefObject<InstanceType<typeof MindElixir> | null>;
}

export function MindMapSearch({ mindRef }: MindMapSearchProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [matchCount, setMatchCount] = useState(0);
    const { data } = useStore();

    // 검색 실행 및 하이라이트
    const performSearch = useCallback((searchQuery: string) => {
        const mind = mindRef.current;
        if (!mind || !data) return;

        const allNodes = collectNodes(data.nodeData);

        const nodeExists = (id: string) =>
            !!mind.container.querySelector(`[data-id="${id}"]`);

        if (!searchQuery.trim()) {
            // 검색어 없으면 모든 노드 스타일 초기화
            allNodes.forEach((node) => {
                if (nodeExists(node.id)) mind.reshapeNode(node.id, { background: '' });
            });
            setMatchCount(0);
            return;
        }

        const lowerQuery = searchQuery.toLowerCase();
        let matches = 0;

        allNodes.forEach((node) => {
            if (!nodeExists(node.id)) return;
            const isMatch = node.topic.toLowerCase().includes(lowerQuery);
            if (isMatch) {
                matches++;
                mind.reshapeNode(node.id, { background: '#fef3c7' });
            } else {
                mind.reshapeNode(node.id, { background: '#e4e4e7' });
            }
        });

        setMatchCount(matches);
    }, [mindRef, data]);

    // 검색어 변경 시 실행
    useEffect(() => {
        performSearch(query);
    }, [query, performSearch]);

    // ESC 키 핸들러
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                handleClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    // 검색창 닫기
    const handleClose = () => {
        setIsOpen(false);
        setQuery('');
        // 모든 노드 스타일 초기화
        const mind = mindRef.current;
        if (mind && data) {
            const allNodes = collectNodes(data.nodeData);
            allNodes.forEach((node) => {
                if (mind.container.querySelector(`[data-id="${node.id}"]`)) {
                    mind.reshapeNode(node.id, { background: '' });
                }
            });
        }
        setMatchCount(0);
    };

    // 검색창 열기
    const handleOpen = () => {
        setIsOpen(true);
    };

    if (!isOpen) {
        return (
            <button
                onClick={handleOpen}
                className="absolute top-4 right-4 p-2 bg-white border border-zinc-200/50 rounded-xl shadow-[0_4px_12px_-4px_rgba(0,0,0,0.1)] hover:bg-zinc-50 transition-colors"
                title="검색"
            >
                <MagnifyingGlass size={20} className="text-zinc-600" />
            </button>
        );
    }

    return (
        <div className="absolute top-4 right-4 flex items-center gap-2 bg-white border border-zinc-200/50 rounded-xl shadow-[0_4px_12px_-4px_rgba(0,0,0,0.1)] p-2">
            <MagnifyingGlass size={18} className="text-zinc-400 ml-2" />
            <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="검색어 입력..."
                autoFocus
                className="w-48 px-2 py-1 text-sm bg-transparent border-none outline-none placeholder:text-zinc-400"
            />

            {/* 검색 결과 카운터 */}
            {query.trim() && (
                <span className={`text-xs ${matchCount > 0 ? 'text-zinc-500' : 'text-red-500'}`}>
                    {matchCount > 0 ? `${matchCount}개 발견` : '결과 없음'}
                </span>
            )}

            <button
                onClick={handleClose}
                className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
            >
                <X size={16} className="text-zinc-400" />
            </button>
        </div>
    );
}
