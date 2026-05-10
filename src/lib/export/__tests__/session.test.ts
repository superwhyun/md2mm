import { describe, it, expect } from 'vitest';
import { exportSession, importSession } from '../session.js';
import type { MindMapData, LLMInput } from '../../../types/index.js';

const mockMindMap: MindMapData = {
    nodeData: {
        id: 'root',
        topic: '주제',
        children: [{ id: 'n1', topic: '하위', children: [] }],
    },
    callouts: {
        n1: { nodeId: 'n1', text: '메모', updatedAt: 1000 },
    },
};

const mockInputs: LLMInput[] = [
    {
        id: 'input1',
        label: '입력 1',
        content: '테스트 내용',
        createdAt: 1234567890,
        collapsed: false,
    },
];

describe('exportSession', () => {
    it('유효한 SessionData JSON 문자열을 반환한다', () => {
        const result = exportSession(mockMindMap, mockInputs);
        const parsed = JSON.parse(result);
        expect(parsed).toBeDefined();
        expect(parsed.version).toBe('1.0');
    });

    it('version이 "1.0"으로 포함된다', () => {
        const result = exportSession(mockMindMap, mockInputs);
        const parsed = JSON.parse(result);
        expect(parsed.version).toBe('1.0');
    });

    it('exportedAt이 현재 timestamp로 포함된다', () => {
        const before = Date.now();
        const result = exportSession(mockMindMap, mockInputs);
        const after = Date.now();
        const parsed = JSON.parse(result);
        expect(parsed.exportedAt).toBeGreaterThanOrEqual(before);
        expect(parsed.exportedAt).toBeLessThanOrEqual(after);
    });

    it('mindmap과 inputs가 모두 포함된다', () => {
        const result = exportSession(mockMindMap, mockInputs);
        const parsed = JSON.parse(result);
        expect(parsed.mindmap).toBeDefined();
        expect(parsed.inputs).toHaveLength(1);
    });
});

describe('importSession', () => {
    it('유효한 SessionData JSON을 파싱한다', () => {
        const json = exportSession(mockMindMap, mockInputs);
        const result = importSession(json);
        expect(result.version).toBe('1.0');
        expect(result.mindmap.nodeData.topic).toBe('주제');
    });

    it('version이 "1.0"인 데이터를 허용한다', () => {
        const json = exportSession(mockMindMap, mockInputs);
        const result = importSession(json);
        expect(result.version).toBe('1.0');
    });

    it('mindmap 필드가 없으면 Error를 throw한다', () => {
        const bad = JSON.stringify({ version: '1.0', exportedAt: 0, inputs: [] });
        expect(() => importSession(bad)).toThrow('올바른 세션 파일이 아닙니다.');
    });

    it('inputs 필드가 없으면 Error를 throw한다', () => {
        const bad = JSON.stringify({ version: '1.0', exportedAt: 0, mindmap: {} });
        expect(() => importSession(bad)).toThrow('올바른 세션 파일이 아닙니다.');
    });

    it('완전히 잘못된 JSON은 Error를 throw한다', () => {
        expect(() => importSession('not json')).toThrow('올바른 세션 파일이 아닙니다.');
    });

    it('빈 문자열은 Error를 throw한다', () => {
        expect(() => importSession('')).toThrow('올바른 세션 파일이 아닙니다.');
    });

    it('export → import 왕복 후 동일한 데이터가 복원된다', () => {
        const json = exportSession(mockMindMap, mockInputs);
        const result = importSession(json);
        expect(result.mindmap.nodeData.topic).toBe('주제');
        expect(result.mindmap.callouts.n1.text).toBe('메모');
        expect(result.inputs[0].content).toBe('테스트 내용');
    });
});
