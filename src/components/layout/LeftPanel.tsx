import { PasteArea } from '../input-panel/PasteArea.js';
import { InputList } from '../input-panel/InputList.js';
import { SynthesisConfig } from '../input-panel/SynthesisConfig.js';

export function LeftPanel() {
    return (
        <div className="flex flex-col h-full">
            {/* Paste Area */}
            <PasteArea />

            {/* Input List */}
            <div className="flex-1 min-h-0 overflow-hidden">
                <InputList />
            </div>

            {/* Synthesis Config */}
            <SynthesisConfig />
        </div>
    );
}
