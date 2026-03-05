import React from 'react';
import { useStore } from '@/store';
import { ImageLayer, TextLayer, Layer } from '@/types';
import { Sliders, Type, Image as ImageIcon, Eraser, Hand, MousePointer2, Sun, Moon, Droplet, Layers, Sparkles, Square } from 'lucide-react';

const Slider = ({ label, value, min, max, step, onChange }: { label: string, value: number, min: number, max: number, step: number, onChange: (val: number) => void }) => {
  const { saveHistory } = useStore();
  return (
  <div className="mb-3">
    <div className="flex justify-between text-xs mb-1 text-zinc-400">
      <span>{label}</span>
      <span>{value}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onPointerDown={() => saveHistory()}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
    />
  </div>
)};

const ColorPicker = ({ label, value, onChange }: { label: string, value: string, onChange: (val: string) => void }) => {
  const { saveHistory } = useStore();
  return (
  <div className="mb-3">
    <div className="text-xs mb-1 text-zinc-400">{label}</div>
    <div className="flex gap-2">
      <input
        type="color"
        value={value}
        onPointerDown={() => saveHistory()}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-8 rounded cursor-pointer bg-transparent border-none"
      />
      <input
        type="text"
        value={value}
        onFocus={() => saveHistory()}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 text-xs text-zinc-300"
      />
    </div>
  </div>
)};

export const PropertiesPanel = () => {
  const { layers, selectedId, updateLayer, saveHistory } = useStore();
  const selectedLayer = layers.find(l => l.id === selectedId);

  if (!selectedLayer) {
    return (
      <div className="p-4 text-zinc-500 text-sm text-center italic">
        Select a layer to edit properties
      </div>
    );
  }

  const isImage = selectedLayer.type === 'image';
  const isText = selectedLayer.type === 'text';

  return (
    <div className="p-4 overflow-y-auto h-full pb-20">
      <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 border-b border-zinc-800 pb-2">
        {selectedLayer.name} Properties
      </h3>

      {/* Common Properties */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
          <Sliders size={14} /> General
        </h4>
        <Slider
          label="Opacity"
          value={selectedLayer.opacity}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => updateLayer(selectedLayer.id, { opacity: v })}
        />
        <div className="mb-3">
          <label className="text-xs text-zinc-400 block mb-1">Blend Mode</label>
          <select
            value={selectedLayer.blendMode}
            onFocus={() => saveHistory()}
            onChange={(e) => updateLayer(selectedLayer.id, { blendMode: e.target.value as any })}
            className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-white"
          >
            <option value="normal">Normal</option>
            <option value="multiply">Multiply</option>
            <option value="screen">Screen</option>
            <option value="overlay">Overlay</option>
            <option value="darken">Darken</option>
            <option value="lighten">Lighten</option>
            <option value="color-dodge">Color Dodge</option>
            <option value="hard-light">Hard Light</option>
            <option value="difference">Difference</option>
          </select>
        </div>
      </div>

      {/* Text Properties */}
      {isText && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
            <Type size={14} /> Typography
          </h4>
          <div className="mb-3">
            <label className="text-xs text-zinc-400 block mb-1">Content</label>
            <textarea
              value={(selectedLayer as TextLayer).text}
              onFocus={() => saveHistory()}
              onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value })}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-white min-h-[60px]"
            />
          </div>
          <div className="mb-3">
            <label className="text-xs text-zinc-400 block mb-1">Font Family</label>
            <select
              value={(selectedLayer as TextLayer).fontFamily}
              onFocus={() => saveHistory()}
              onChange={(e) => updateLayer(selectedLayer.id, { fontFamily: e.target.value })}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-white"
            >
              <option value="Inter">Inter (Sans)</option>
              <option value="JetBrains Mono">JetBrains Mono (Code)</option>
              <option value="Anton">Anton (Display)</option>
              <option value="Pacifico">Pacifico (Hand)</option>
              <option value="Roboto Slab">Roboto Slab (Serif)</option>
              <option value="Cinzel">Cinzel (Cinematic)</option>
              <option value="Orbitron">Orbitron (Sci-Fi)</option>
            </select>
          </div>
          <ColorPicker
            label="Color"
            value={(selectedLayer as TextLayer).fill}
            onChange={(v) => updateLayer(selectedLayer.id, { fill: v })}
          />
          <Slider
            label="Font Size"
            value={(selectedLayer as TextLayer).fontSize}
            min={10}
            max={200}
            step={1}
            onChange={(v) => updateLayer(selectedLayer.id, { fontSize: v })}
          />
        </div>
      )}

      {/* Image Filters */}
      {isImage && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
            <Sun size={14} /> Adjustments
          </h4>
          <Slider
            label="Brightness"
            value={(selectedLayer as ImageLayer).filters.brightness}
            min={-1}
            max={1}
            step={0.05}
            onChange={(v) => updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, brightness: v } })}
          />
          <Slider
            label="Contrast"
            value={(selectedLayer as ImageLayer).filters.contrast}
            min={-100}
            max={100}
            step={1}
            onChange={(v) => updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, contrast: v } })}
          />
          <Slider
            label="Saturation"
            value={(selectedLayer as ImageLayer).filters.saturation}
            min={-2}
            max={2}
            step={0.1}
            onChange={(v) => updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, saturation: v } })}
          />
          <Slider
            label="Blur"
            value={(selectedLayer as ImageLayer).filters.blur}
            min={0}
            max={40}
            step={1}
            onChange={(v) => updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, blur: v } })}
          />
           <Slider
            label="Pixelate"
            value={(selectedLayer as ImageLayer).filters.pixelate}
            min={1}
            max={20}
            step={1}
            onChange={(v) => updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, pixelate: v } })}
          />
           <Slider
            label="Noise"
            value={(selectedLayer as ImageLayer).filters.noise}
            min={0}
            max={1}
            step={0.05}
            onChange={(v) => updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, noise: v } })}
          />
          <div className="flex gap-2 mt-2">
             <button 
                onClick={() => { saveHistory(); updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, grayscale: !(selectedLayer as ImageLayer).filters.grayscale } }) }}
                className={`flex-1 py-1 text-xs rounded border ${ (selectedLayer as ImageLayer).filters.grayscale ? 'bg-indigo-600 border-indigo-500' : 'bg-zinc-800 border-zinc-700' }`}
             >B&W</button>
             <button 
                onClick={() => { saveHistory(); updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, sepia: !(selectedLayer as ImageLayer).filters.sepia } }) }}
                className={`flex-1 py-1 text-xs rounded border ${ (selectedLayer as ImageLayer).filters.sepia ? 'bg-indigo-600 border-indigo-500' : 'bg-zinc-800 border-zinc-700' }`}
             >Sepia</button>
             <button 
                onClick={() => { saveHistory(); updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, invert: !(selectedLayer as ImageLayer).filters.invert } }) }}
                className={`flex-1 py-1 text-xs rounded border ${ (selectedLayer as ImageLayer).filters.invert ? 'bg-indigo-600 border-indigo-500' : 'bg-zinc-800 border-zinc-700' }`}
             >Invert</button>
          </div>
          
          <div className="mt-4 border-t border-zinc-800 pt-4">
             <div className="flex items-center justify-between mb-3">
                <h5 className="text-xs font-medium text-zinc-300">Magic Eraser (Chroma Key)</h5>
                <input
                    type="checkbox"
                    checked={(selectedLayer as ImageLayer).filters.chromaKey?.enabled ?? false}
                    onPointerDown={() => saveHistory()}
                    onChange={(e) => {
                        const currentFilters = (selectedLayer as ImageLayer).filters;
                        const currentChroma = currentFilters.chromaKey || { color: '#00ff00', similarity: 100, smoothness: 0.1 };
                        updateLayer(selectedLayer.id, { 
                            filters: { 
                                ...currentFilters, 
                                chromaKey: { 
                                    ...currentChroma, 
                                    enabled: e.target.checked 
                                } 
                            } 
                        });
                    }}
                    className="accent-indigo-500"
                />
             </div>
             {((selectedLayer as ImageLayer).filters.chromaKey?.enabled) && (
                 <div className="pl-2">
                    <ColorPicker
                        label="Key Color"
                        value={(selectedLayer as ImageLayer).filters.chromaKey?.color || '#00ff00'}
                        onChange={(v) => updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, chromaKey: { ...(selectedLayer as ImageLayer).filters.chromaKey!, color: v } } })}
                    />
                    <Slider
                        label="Similarity"
                        value={(selectedLayer as ImageLayer).filters.chromaKey?.similarity || 100}
                        min={1}
                        max={300}
                        step={1}
                        onChange={(v) => updateLayer(selectedLayer.id, { filters: { ...(selectedLayer as ImageLayer).filters, chromaKey: { ...(selectedLayer as ImageLayer).filters.chromaKey!, similarity: v } } })}
                    />
                 </div>
             )}
          </div>
        </div>
      )}

      {/* Effects: Shadow/Glow */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-medium text-white flex items-center gap-2">
            <Sparkles size={14} /> Glow / Shadow
          </h4>
          <input
            type="checkbox"
            checked={selectedLayer.shadow.enabled}
            onPointerDown={() => saveHistory()}
            onChange={(e) => updateLayer(selectedLayer.id, { shadow: { ...selectedLayer.shadow, enabled: e.target.checked } })}
            className="accent-indigo-500"
          />
        </div>
        {selectedLayer.shadow.enabled && (
          <div className="pl-2 border-l-2 border-zinc-800">
            <ColorPicker
              label="Color"
              value={selectedLayer.shadow.color}
              onChange={(v) => updateLayer(selectedLayer.id, { shadow: { ...selectedLayer.shadow, color: v } })}
            />
            <Slider
              label="Blur (Glow Size)"
              value={selectedLayer.shadow.blur}
              min={0}
              max={100}
              step={1}
              onChange={(v) => updateLayer(selectedLayer.id, { shadow: { ...selectedLayer.shadow, blur: v } })}
            />
            <Slider
              label="Offset X"
              value={selectedLayer.shadow.offsetX}
              min={-50}
              max={50}
              step={1}
              onChange={(v) => updateLayer(selectedLayer.id, { shadow: { ...selectedLayer.shadow, offsetX: v } })}
            />
            <Slider
              label="Offset Y"
              value={selectedLayer.shadow.offsetY}
              min={-50}
              max={50}
              step={1}
              onChange={(v) => updateLayer(selectedLayer.id, { shadow: { ...selectedLayer.shadow, offsetY: v } })}
            />
             <Slider
              label="Opacity"
              value={selectedLayer.shadow.opacity}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => updateLayer(selectedLayer.id, { shadow: { ...selectedLayer.shadow, opacity: v } })}
            />
          </div>
        )}
      </div>
      
      {/* Effects: Border */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-medium text-white flex items-center gap-2">
            <Square size={14} /> Border / Outline
          </h4>
          <input
            type="checkbox"
            checked={selectedLayer.border.enabled}
            onPointerDown={() => saveHistory()}
            onChange={(e) => updateLayer(selectedLayer.id, { border: { ...selectedLayer.border, enabled: e.target.checked } })}
            className="accent-indigo-500"
          />
        </div>
        {selectedLayer.border.enabled && (
          <div className="pl-2 border-l-2 border-zinc-800">
            <ColorPicker
              label="Color"
              value={selectedLayer.border.color}
              onChange={(v) => updateLayer(selectedLayer.id, { border: { ...selectedLayer.border, color: v } })}
            />
            <Slider
              label="Width"
              value={selectedLayer.border.width}
              min={1}
              max={50}
              step={1}
              onChange={(v) => updateLayer(selectedLayer.id, { border: { ...selectedLayer.border, width: v } })}
            />
          </div>
        )}
      </div>

    </div>
  );
};
