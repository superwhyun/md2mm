import { describe, it, expect } from 'vitest';
import { buildSynthesisPrompt } from '../prompt.js';
import type { LLMInput } from '../../../types/index.js';

const makeInput = (label: string, content: string): LLMInput => ({
    id: Math.random().toString(36),
    label,
    content,
    createdAt: Date.now(),
    collapsed: false,
});

describe('buildSynthesisPrompt', () => {
    it('inputs가 번호 붙여 나열된다', () => {
        const inputs = [makeInput('입력 1', '첫 번째 내용'), makeInput('입력 2', '두 번째 내용')];
        const result = buildSynthesisPrompt(inputs, 'ko', 'medium');
        expect(result.user).toContain('[입력 1]');
        expect(result.user).toContain('첫 번째 내용');
        expect(result.user).toContain('[입력 2]');
        expect(result.user).toContain('두 번째 내용');
    });

    it('language=ko 이면 한국어 지시가 포함된다', () => {
        const result = buildSynthesisPrompt([], 'ko', 'medium');
        expect(result.system).toContain('한국어');
    });

    it('language=en 이면 영어 지시가 포함된다', () => {
        const result = buildSynthesisPrompt([], 'en', 'medium');
        expect(result.system).toContain('English');
    });

    it('language=auto 이면 자동 감지 지시가 포함된다', () => {
        const result = buildSynthesisPrompt([], 'auto', 'medium');
        expect(result.system).toContain('입력 텍스트와 동일한 언어');
    });

    it('depth=shallow 이면 2단계 지시가 포함된다', () => {
        const result = buildSynthesisPrompt([], 'ko', 'shallow');
        expect(result.system).toContain('2단계');
    });

    it('depth=medium 이면 3단계 지시가 포함된다', () => {
        const result = buildSynthesisPrompt([], 'ko', 'medium');
        expect(result.system).toContain('3단계');
    });

    it('depth=deep 이면 4단계 지시가 포함된다', () => {
        const result = buildSynthesisPrompt([], 'ko', 'deep');
        expect(result.system).toContain('4단계');
    });

    it('inputs가 비어있어도 크래시 없이 동작한다', () => {
        const result = buildSynthesisPrompt([], 'ko', 'medium');
        expect(result.user).toBeDefined();
        expect(result.system).toBeDefined();
    });

    it('inputs가 여러 개이면 모두 포함된다', () => {
        const inputs = Array.from({ length: 5 }, (_, i) => makeInput(`label${i}`, `content${i}`));
        const result = buildSynthesisPrompt(inputs, 'ko', 'medium');
        for (let i = 0; i < 5; i++) {
            expect(result.user).toContain(`content${i}`);
        }
    });

    it('{{language}}, {{depth}}, {{inputs}} 치환 문자열이 남아있지 않다', () => {
        const result = buildSynthesisPrompt([makeInput('a', 'b')], 'ko', 'medium');
        expect(result.system).not.toContain('{{language}}');
        expect(result.system).not.toContain('{{depth}}');
        expect(result.user).not.toContain('{{inputs}}');
    });
});
