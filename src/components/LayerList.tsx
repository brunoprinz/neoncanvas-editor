import React from 'react';
import { Layer } from '@/types';
import { useStore } from '@/store'; // We'll create this next
import { Trash2, Eye, EyeOff, Lock, Unlock, MoveUp, MoveDown, Copy } from 'lucide-react';

interface LayerListProps {
  layers: Layer[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChange: (layers: Layer[]) => void;
}

export const LayerList: React.FC<LayerListProps> = ({ layers, selectedId, onSelect, onChange }) => {
  const { saveHistory } = useStore();
  
  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData('layerIndex', index.toString());
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    const dragIndex = parseInt(e.dataTransfer.getData('layerIndex'));
    if (dragIndex === dropIndex) return;
    
    saveHistory();
    const newLayers = [...layers];
    const [removed] = newLayers.splice(dragIndex, 1);
    newLayers.splice(dropIndex, 0, removed);
    onChange(newLayers);
  };

  const toggleVisibility = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    saveHistory();
    onChange(layers.map(l => l.id === id ? { ...l, visible: !l.visible } : l));
  };

  const toggleLock = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    saveHistory();
    onChange(layers.map(l => l.id === id ? { ...l, locked: !l.locked } : l));
  };

  const deleteLayer = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    saveHistory();
    onChange(layers.filter(l => l.id !== id));
  };
  
  const duplicateLayer = (e: React.MouseEvent, layer: Layer) => {
      e.stopPropagation();
      saveHistory();
      const newLayer = { ...layer, id: crypto.randomUUID(), name: layer.name + ' (Copy)', x: layer.x + 20, y: layer.y + 20 };
      onChange([newLayer, ...layers]);
  }

  return (
    <div className="flex flex-col gap-2 p-2">
      {layers.slice().reverse().map((layer, index) => {
        // Reverse index for display since canvas renders 0 at bottom
        const realIndex = layers.length - 1 - index;
        
        return (
          <div
            key={layer.id}
            draggable
            onDragStart={(e) => handleDragStart(e, realIndex)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDrop(e, realIndex)}
            onClick={() => onSelect(layer.id)}
            className={`
              flex items-center gap-2 p-3 rounded-lg cursor-pointer border transition-all
              ${selectedId === layer.id 
                ? 'bg-zinc-800 border-zinc-600 shadow-md' 
                : 'bg-zinc-900 border-transparent hover:bg-zinc-800 hover:border-zinc-700'}
            `}
          >
            <div className="flex-1 truncate">
              <span className="text-xs font-mono text-zinc-500 mr-2">{layer.type.toUpperCase()}</span>
              <span className="text-sm font-medium">{layer.name}</span>
            </div>

            <div className="flex items-center gap-1">
               <button onClick={(e) => duplicateLayer(e, layer)} className="p-1.5 hover:bg-zinc-700 rounded text-zinc-400 hover:text-white" title="Duplicate">
                <Copy size={14} />
              </button>
              <button onClick={(e) => toggleVisibility(e, layer.id)} className="p-1.5 hover:bg-zinc-700 rounded text-zinc-400 hover:text-white">
                {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button onClick={(e) => toggleLock(e, layer.id)} className="p-1.5 hover:bg-zinc-700 rounded text-zinc-400 hover:text-white">
                {layer.locked ? <Lock size={14} /> : <Unlock size={14} />}
              </button>
              <button onClick={(e) => deleteLayer(e, layer.id)} className="p-1.5 hover:bg-red-900/50 rounded text-zinc-400 hover:text-red-400">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        );
      })}
      
      {layers.length === 0 && (
        <div className="text-center py-8 text-zinc-600 text-sm italic">
          No layers. Add an image or text to start.
        </div>
      )}
    </div>
  );
};
