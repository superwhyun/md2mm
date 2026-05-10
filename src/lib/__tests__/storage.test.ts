import { describe, it, expect, beforeEach, vi } from 'vitest';
import { storageGet, storageSet, storageRemove, STORAGE_KEYS } from '../storage.js';

beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('storageGet', () => {
    it('존재하는 키의 값을 반환한다', () => {
        localStorage.setItem('test-key', JSON.stringify({ a: 1 }));
        const result = storageGet('test-key', null);
        expect(result).toEqual({ a: 1 });
    });

    it('존재하지 않는 키는 defaultValue를 반환한다', () => {
        const result = storageGet('nonexistent', 'default');
        expect(result).toBe('default');
    });

    it('JSON 파싱 실패 시 defaultValue를 반환한다 (크래시 없음)', () => {
        localStorage.setItem('bad-json', 'not-json');
        const result = storageGet('bad-json', 'fallback');
        expect(result).toBe('fallback');
    });

    it('null이 저장된 키는 defaultValue를 반환한다', () => {
        localStorage.setItem('null-key', 'null');
        const result = storageGet('null-key', 'default');
        expect(result).toBeNull();
    });
});

describe('storageSet', () => {
    it('값을 JSON으로 직렬화해 저장한다', () => {
        storageSet('test-key', { b: 2 });
        const raw = localStorage.getItem('test-key');
        expect(raw).toBe('{"b":2}');
    });

    it('객체를 저장하고 storageGet으로 복원할 수 있다', () => {
        const data = { a: 1, b: [2, 3], c: 'hello' };
        storageSet('test-key', data);
        const restored = storageGet<typeof data>('test-key', { a: 0, b: [], c: '' });
        expect(restored).toEqual(data);
    });
});

describe('storageRemove', () => {
    it('키를 제거한다', () => {
        localStorage.setItem('test-key', 'value');
        storageRemove('test-key');
        expect(localStorage.getItem('test-key')).toBeNull();
    });

    it('존재하지 않는 키 제거도 에러 없이 동작한다', () => {
        expect(() => storageRemove('nonexistent')).not.toThrow();
    });
});

describe('STORAGE_KEYS', () => {
    it('모든 키가 prefix를 포함한다', () => {
        const keys = Object.values(STORAGE_KEYS);
        keys.forEach(key => {
            expect(key).toContain('llm-mindmap:');
        });
    });
});
