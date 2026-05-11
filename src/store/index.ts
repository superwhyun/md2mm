import { create } from 'zustand';
import { createInputSlice, type InputSlice } from './inputSlice.js';
import { createProviderSlice, type ProviderSlice } from './providerSlice.js';
import { createMindmapSlice, type MindmapSlice } from './mindmapSlice.js';

interface Store extends InputSlice, ProviderSlice, MindmapSlice { }

export const useStore = create<Store>((set, get, api) => ({
    ...createInputSlice(set, get, api),
    ...createProviderSlice(set, get, api),
    ...createMindmapSlice(set, get, api),
}));
