import { PasteArea } from '../input-panel/PasteArea.js';
import { useStore } from '../../store/index.js';

export function LeftPanel() {
    const { inputText, setInputText } = useStore();

    const handleSubmit = () => {
        // step4에서 실제 로직 연결
        console.log('Submit:', inputText);
    };

    return (
        <div className="flex flex-col h-full">
            <PasteArea
                value={inputText}
                onChange={setInputText}
                onSubmit={handleSubmit}
                placeholder="텍스트를 입력하고 제출하면 마인드맵이 생성됩니다..."
            />
        </div>
    );
}
