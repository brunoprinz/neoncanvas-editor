import { create } from 'zustand';
import { Layer, createTextLayer, createImageLayer } from '@/types';

interface AppState {
  layers: Layer[];
  selectedId: string | null;
  tool: 'select' | 'eraser' | 'hand' | 'magic-wand' | 'protection-brush' | 'protection-eraser' | 'paint-bucket';
  eraserSize: number;
  brushSize: number;
  magicWandTolerance: number;
  fillColor: string;
  zoom: number;
  
  past: Layer[][];
  future: Layer[][];
  
  setLayers: (layers: Layer[]) => void;
  addLayer: (layer: Layer) => void;
  updateLayer: (id: string, updates: Partial<Layer>) => void;
  selectLayer: (id: string | null) => void;
  setTool: (tool: 'select' | 'eraser' | 'hand' | 'magic-wand' | 'protection-brush' | 'protection-eraser' | 'paint-bucket') => void;
  setEraserSize: (size: number) => void;
  setBrushSize: (size: number) => void;
  setMagicWandTolerance: (tolerance: number) => void;
  setFillColor: (color: string) => void;
  setZoom: (zoom: number) => void;
  
  saveHistory: () => void;
  undo: () => void;
  redo: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  layers: [],
  selectedId: null,
  tool: 'select',
  eraserSize: 20,
  brushSize: 20,
  magicWandTolerance: 20,
  fillColor: '#ffffff',
  zoom: 1,
  past: [],
  future: [],

  setLayers: (layers) => set({ layers }),
  addLayer: (layer) => set((state) => ({ 
    layers: [...state.layers, layer],
    selectedId: layer.id 
  })),
  updateLayer: (id, updates) => set((state) => ({
    layers: state.layers.map((l) => l.id === id ? { ...l, ...updates } : l)
  })),
  selectLayer: (id) => set({ selectedId: id }),
  setTool: (tool) => set({ tool }),
  setEraserSize: (size) => set({ eraserSize: size }),
  setBrushSize: (size) => set({ brushSize: size }),
  setMagicWandTolerance: (tolerance) => set({ magicWandTolerance: tolerance }),
  setFillColor: (color) => set({ fillColor: color }),
  setZoom: (zoom) => set({ zoom }),

  saveHistory: () => set((state) => {
    // Limit history size to 50
    const newPast = [...state.past, state.layers].slice(-50);
    return {
      past: newPast,
      future: []
    };
  }),

  undo: () => set((state) => {
    if (state.past.length === 0) return {};
    const previous = state.past[state.past.length - 1];
    const newPast = state.past.slice(0, -1);
    return {
      layers: previous,
      past: newPast,
      future: [state.layers, ...state.future]
    };
  }),

  redo: () => set((state) => {
    if (state.future.length === 0) return {};
    const next = state.future[0];
    const newFuture = state.future.slice(1);
    return {
      layers: next,
      past: [...state.past, state.layers],
      future: newFuture
    };
  }),
}));
