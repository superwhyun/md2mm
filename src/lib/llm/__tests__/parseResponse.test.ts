import { describe, it, expect } from 'vitest';
import { parseMindMapResponse } from '../parseResponse.js';
import { LLMError } from '../errors.js';

describe('parseMindMapResponse', () => {
    it('유효한 JSON 문자열을 파싱한다', () => {
        const input = '{"root":{"id":"root","topic":"중심","children":[]}}';
        const result = parseMindMapResponse(input);
        expect(result.nodeData.id).toBe('root');
        expect(result.nodeData.topic).toBe('중심');
    });

    it('```json 코드블록에 감싸인 JSON을 파싱한다', () => {
        const input = '```json\n{"root":{"id":"root","topic":"test","children":[]}}\n```';
        const result = parseMindMapResponse(input);
        expect(result.nodeData.topic).toBe('test');
    });

    it('``` 코드블록(언어 없음)에 감싸인 JSON을 파싱한다', () => {
        const input = '```\n{"root":{"id":"root","topic":"test","children":[]}}\n```';
        const result = parseMindMapResponse(input);
        expect(result.nodeData.topic).toBe('test');
    });

    it('앞뒤 텍스트가 있어도 JSON 부분만 추출해 파싱한다', () => {
        const input = '여기 결과입니다: {"root":{"id":"root","topic":"주제","children":[]}} 감사합니다.';
        const result = parseMindMapResponse(input);
        expect(result.nodeData.topic).toBe('주제');
    });

    it('중첩된 children 배열을 올바르게 파싱한다', () => {
        const input = '{"root":{"id":"root","topic":"root","children":[{"id":"n1","topic":"child","children":[{"id":"n1-1","topic":"grandchild","children":[]}]}]}}';
        const result = parseMindMapResponse(input);
        expect(result.nodeData.children).toHaveLength(1);
        expect(result.nodeData.children![0].children).toHaveLength(1);
    });

    it('children이 빈 배열인 노드를 허용한다', () => {
        const input = '{"root":{"id":"root","topic":"test","children":[]}}';
        const result = parseMindMapResponse(input);
        expect(result.nodeData.children).toEqual([]);
    });

    it('완전히 잘못된 텍스트는 LLMError(parse)를 throw한다', () => {
        expect(() => parseMindMapResponse('hello world')).toThrow(LLMError);
        try {
            parseMindMapResponse('hello world');
        } catch (e) {
            expect((e as LLMError).code).toBe('parse');
        }
    });

    it('JSON이지만 root 필드가 없으면 LLMError(parse)를 throw한다', () => {
        expect(() => parseMindMapResponse('{"data":{"id":"root"}}')).toThrow(LLMError);
    });

    it('topic이 빈 문자열인 노드는 LLMError(parse)를 throw한다', () => {
        expect(() => parseMindMapResponse('{"root":{"id":"root","topic":"","children":[]}}')).toThrow(LLMError);
    });

    it('빈 문자열 입력은 LLMError(parse)를 throw한다', () => {
        expect(() => parseMindMapResponse('')).toThrow(LLMError);
    });

    it('callouts가 빈 객체로 초기화된다', () => {
        const input = '{"root":{"id":"root","topic":"test","children":[]}}';
        const result = parseMindMapResponse(input);
        expect(result.callouts).toEqual({});
    });
});
