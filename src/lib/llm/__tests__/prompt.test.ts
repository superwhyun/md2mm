import { describe, it, expect } from 'vitest';
import { buildCreationPrompt } from '../prompt.js';

describe('buildCreationPrompt', () => {
    it('입력 텍스트가 user 필드에 포함된다', () => {
        const result = buildCreationPrompt('테스트 내용입니다', 'ko');
        expect(result.user).toContain('테스트 내용입니다');
    });

    it('language=ko 이면 한국어 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko');
        expect(result.system).toContain('한국어');
    });

    it('language=en 이면 영어 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'en');
        expect(result.system).toContain('English');
    });

    it('language=auto 이면 자동 감지 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'auto');
        expect(result.system).toContain('입력 텍스트와 동일한 언어');
    });

    it('system에는 마인드맵 JSON 출력 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko');
        expect(result.system).toContain('마인드맵');
        expect(result.system).toContain('JSON');
    });

    it('system과 user가 모두 반환된다', () => {
        const result = buildCreationPrompt('hello', 'en');
        expect(result.system).toBeDefined();
        expect(result.system.length).toBeGreaterThan(0);
        expect(result.user).toBeDefined();
        expect(result.user.length).toBeGreaterThan(0);
    });

    it('문서체(평서문) 작성 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko');
        expect(result.system).toContain('문서체');
        expect(result.system).toContain('평서문');
    });

    it('경어체 사용 금지 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko');
        expect(result.system).toContain('경어체');
        expect(result.system).toContain('존댓말');
    });

    it('루트 노드에 제목 배치 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko');
        expect(result.system).toContain('root');
        expect(result.system).toContain('제목');
    });

    it('작성 순서(제목 우선 도출) 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko');
        expect(result.system).toContain('작성 순서');
        expect(result.system).toContain('대표 제목');
        expect(result.system).toContain('전체를 아우르는');
    });

    it('첫 문장을 단순 복사하지 말라는 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko');
        expect(result.system).toContain('첫 문장을 복사하지 마세요');
    });
});
