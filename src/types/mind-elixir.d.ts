declare module 'mind-elixir' {
    export interface MindElixirNode {
        id: string;
        topic: string;
        children?: MindElixirNode[];
        expanded?: boolean;
        parent?: MindElixirNode;
    }

    export interface MindElixirData {
        nodeData: MindElixirNode;
    }

    export interface Options {
        el: HTMLElement;
        direction?: number;
        draggable?: boolean;
        editable?: boolean;
        contextMenu?: boolean;
        toolBar?: boolean;
        keypress?: boolean;
    }

    export default class MindElixir {
        static LEFT: number;
        static RIGHT: number;
        static SIDE: number;

        constructor(options: Options);

        init(data: MindElixirData): void;
        refresh(data: MindElixirData): void;
        destroy(): void;

        getData(): MindElixirData;
        toCenter(): void;
        scale(factor: number): void;
        reshapeNode(nodeId: string, styles: { background?: string; color?: string }): void;
        reshapeNode(nodeId: string, data: { topic: string }): void;
        beginEdit(ele: Element): void;
        findEle(id: string): Element | null;

        bus: {
            addListener(event: string, callback: (operation: unknown) => void): void;
            removeListener(event: string, callback: (operation: unknown) => void): void;
        };

        container: HTMLElement;
    }
}
