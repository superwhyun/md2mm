import { describe, it, expect } from 'vitest';
import { buildCreationPrompt } from '../prompt.js';

describe('buildCreationPrompt', () => {
    it('입력 텍스트가 user 필드에 포함된다', () => {
        const result = buildCreationPrompt('테스트 내용입니다', 'ko', 3);
        expect(result.user).toContain('테스트 내용입니다');
    });

    it('language=ko 이면 한국어 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko', 3);
        expect(result.system).toContain('한국어');
    });

    it('language=en 이면 영어 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'en', 3);
        expect(result.system).toContain('English');
    });

    it('language=auto 이면 자동 감지 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'auto', 3);
        expect(result.system).toContain('입력 텍스트와 동일한 언어');
    });

    it('system에는 마인드맵 JSON 출력 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko', 3);
        expect(result.system).toContain('마인드맵');
        expect(result.system).toContain('JSON');
    });

    it('system과 user가 모두 반환된다', () => {
        const result = buildCreationPrompt('hello', 'en', 3);
        expect(result.system).toBeDefined();
        expect(result.system.length).toBeGreaterThan(0);
        expect(result.user).toBeDefined();
        expect(result.user.length).toBeGreaterThan(0);
    });

    it('문서체(평서문) 작성 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko', 3);
        expect(result.system).toContain('문서체');
        expect(result.system).toContain('평서문');
    });

    it('경어체 사용 금지 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko', 3);
        expect(result.system).toContain('경어체');
        expect(result.system).toContain('존댓말');
    });

    it('루트는 제목(타이틀), 리프는 설명문장 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko', 3);
        expect(result.system).toContain('소제목');
        expect(result.system).toContain('리프');
        expect(result.system).toContain('설명 문장');
    });

    it('depth 단계 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko', 3);
        expect(result.system).toContain('2단계'); // maxDepth 3 => root 제외 2단계
    });

    it('작성 순서(제목 우선 도출) 지시가 포함된다', () => {
        const result = buildCreationPrompt('test', 'ko', 3);
        expect(result.system).toContain('작성 순서');
        expect(result.system).toContain('대표 제목');
    });
});
