import React, { useRef, useEffect } from 'react';
import { Stage, Layer as KonvaLayer, Image as KonvaImage, Text as KonvaText, Transformer, Group, Line, Circle as KonvaCircle } from 'react-konva';
import useImage from 'use-image';
import { useStore } from '@/store';
import { Layer, ImageLayer, TextLayer } from '@/types';
import Konva from 'konva';

// Custom Chroma Key Filter
const ChromaKeyFilter = function (this: any, imageData: ImageData) {
  const data = imageData.data;
  const nPixels = data.length;
  
  // Parse hex color to rgb
  const hex = this.chromaKeyColor || '#00ff00';
  const rKey = parseInt(hex.slice(1, 3), 16);
  const gKey = parseInt(hex.slice(3, 5), 16);
  const bKey = parseInt(hex.slice(5, 7), 16);
  
  const similarity = this.chromaKeySimilarity || 100;
  
  // Get protection mask if available
  const protectionData = this.protectionMask;

  for (let i = 0; i < nPixels; i += 4) {
    // Check protection first
    if (protectionData && protectionData[i + 3] > 0) {
        continue; // Skip protected pixels
    }

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    // Euclidean distance
    const dist = Math.sqrt(
      (r - rKey) * (r - rKey) + 
      (g - gKey) * (g - gKey) + 
      (b - bKey) * (b - bKey)
    );

    if (dist < similarity) {
      // Simple hard cut for now
      data[i + 3] = 0;
    }
  }
};

// Register the filter
(Konva.Filters as any).ChromaKey = ChromaKeyFilter;

// Custom component to handle Image rendering with filters and eraser
const URLImage = ({ layer, isSelected, onSelect, onChange, tool, eraserSize, brushSize }: { 
  layer: ImageLayer; 
  isSelected: boolean; 
  onSelect: () => void;
  onChange: (newAttrs: Partial<ImageLayer>) => void;
  tool: string;
  eraserSize: number;
  brushSize: number;
}) => {
  const [image] = useImage(layer.src, 'anonymous');
  const imageRef = useRef<Konva.Image>(null);
  const restoreGroupRef = useRef<Konva.Group>(null);
  const groupRef = useRef<Konva.Group>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const isEraser = tool === 'eraser' && isSelected;

  useEffect(() => {
    if (isSelected && trRef.current && groupRef.current) {
      trRef.current.nodes([groupRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  // Cache the restore group to isolate compositing
  useEffect(() => {
    if (restoreGroupRef.current && image && layer.protectionLines?.length > 0) {
        // We need to cache to isolate the 'source-in' operation
        try {
            restoreGroupRef.current.cache({
                x: 0,
                y: 0,
                width: layer.width,
                height: layer.height,
                pixelRatio: 2
            });
            restoreGroupRef.current.getLayer()?.batchDraw();
        } catch (e) {
            console.error("Failed to cache restore group", e);
        }
    } else if (restoreGroupRef.current) {
        restoreGroupRef.current.clearCache();
    }
  }, [image, layer.protectionLines, layer.width, layer.height, layer.filters]); // Re-cache when these change

  useEffect(() => {
    if (imageRef.current) {
      imageRef.current.cache();
      imageRef.current.getLayer()?.batchDraw();
    }
  }, [image, layer.filters, layer.width, layer.height]);

  const applyFilters = (node: Konva.Image, includeChroma: boolean) => {
    const filters = [];
    const { brightness, contrast, saturation, blur, pixelate, noise, sepia, invert, grayscale, chromaKey } = layer.filters;

    if (brightness !== 0) filters.push(Konva.Filters.Brighten);
    if (contrast !== 0) filters.push(Konva.Filters.Contrast);
    if (saturation !== 0) filters.push(Konva.Filters.HSL); 
    if (blur > 0) filters.push(Konva.Filters.Blur);
    if (pixelate > 1) filters.push(Konva.Filters.Pixelate);
    if (noise > 0) filters.push(Konva.Filters.Noise);
    if (sepia) filters.push(Konva.Filters.Sepia);
    if (invert) filters.push(Konva.Filters.Invert);
    if (grayscale) filters.push(Konva.Filters.Grayscale);
    
    // Only apply ChromaKey if requested
    if (includeChroma && chromaKey?.enabled) {
        filters.push((Konva.Filters as any).ChromaKey);
    }

    node.filters(filters);
    node.brightness(brightness);
    node.contrast(contrast);
    node.saturation(saturation);
    node.blurRadius(blur);
    node.pixelSize(pixelate);
    node.noise(noise);
    
    // Set custom filter props
    if (includeChroma && chromaKey?.enabled) {
        (node as any).chromaKeyColor = chromaKey.color;
        (node as any).chromaKeySimilarity = chromaKey.similarity;
    }
  };

  return (
    <>
      <Group
        ref={groupRef}
        x={layer.x}
        y={layer.y}
        rotation={layer.rotation}
        scaleX={layer.scaleX}
        scaleY={layer.scaleY}
        draggable={!layer.locked && tool === 'select'}
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={(e) => {
          onChange({
            x: e.target.x(),
            y: e.target.y(),
          });
        }}
        onTransformEnd={(e) => {
          const node = groupRef.current;
          if (!node) return;
          const scaleX = node.scaleX();
          const scaleY = node.scaleY();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            x: node.x(),
            y: node.y(),
            rotation: node.rotation(),
            scaleX: scaleX,
            scaleY: scaleY,
          });
        }}
      >
        {/* 1. Main Layer: Image + Eraser + Chroma Key */}
        <Group>
            <KonvaImage
            image={image}
            width={layer.width}
            height={layer.height}
            opacity={layer.opacity}
            globalCompositeOperation={layer.blendMode}
            shadowColor={layer.shadow.enabled ? layer.shadow.color : undefined}
            shadowBlur={layer.shadow.enabled ? layer.shadow.blur : 0}
            shadowOffsetX={layer.shadow.enabled ? layer.shadow.offsetX : 0}
            shadowOffsetY={layer.shadow.enabled ? layer.shadow.offsetY : 0}
            shadowOpacity={layer.shadow.enabled ? layer.shadow.opacity : 0}
            stroke={layer.border.enabled ? layer.border.color : undefined}
            strokeWidth={layer.border.enabled ? layer.border.width : 0}
            ref={(node) => {
                // @ts-ignore
                imageRef.current = node;
                if (node) applyFilters(node, true); // Apply Chroma Key
            }}
            />
            
            {/* Eraser Lines - Applied with destination-out */}
            {layer.eraserLines.map((line, i) => (
            <Line
                key={i}
                points={line.points}
                stroke="#000"
                strokeWidth={line.size}
                tension={0.5}
                lineCap="round"
                lineJoin="round"
                globalCompositeOperation="destination-out"
            />
            ))}
        </Group>

        {/* 2. Protection Restore Layer: Image (No Chroma) + Masked by Protection */}
        {/* We use a separate Group and CACHE it to isolate the compositing */}
        {layer.protectionLines && layer.protectionLines.length > 0 && (
            <Group ref={restoreGroupRef}>
                {/* A. The Mask (Protection Lines) - Destination */}
                {layer.protectionLines.map((line, i) => (
                    <Line
                        key={`prot-mask-${i}`}
                        points={line.points}
                        stroke="#FFFFFF" // Solid color
                        strokeWidth={line.size}
                        tension={0.5}
                        lineCap="round"
                        lineJoin="round"
                        globalCompositeOperation="source-over"
                    />
                ))}

                {/* A.1. Protection Eraser - Cut holes in the mask */}
                {layer.protectionEraserLines && layer.protectionEraserLines.map((line, i) => (
                    <Line
                        key={`prot-erase-${i}`}
                        points={line.points}
                        stroke="#000000"
                        strokeWidth={line.size}
                        tension={0.5}
                        lineCap="round"
                        lineJoin="round"
                        globalCompositeOperation="destination-out"
                    />
                ))}

                {/* B. The Image - Source - Drawn ONLY where lines are (source-in) */}
                <KonvaImage
                    image={image}
                    width={layer.width}
                    height={layer.height}
                    opacity={layer.opacity}
                    globalCompositeOperation="source-in"
                    ref={(node) => {
                        if (node) applyFilters(node, false); // NO Chroma Key
                    }}
                />
            </Group>
        )}

        {/* 3. Visual Indicators for Protection */}
        {layer.protectionLines && layer.protectionLines.length > 0 && (
            <Group>
                {layer.protectionLines.map((line, i) => (
                    <Line
                        key={`prot-vis-${i}`}
                        name="protection-line"
                        points={line.points}
                        stroke="rgba(0, 255, 0, 0.5)"
                        strokeWidth={line.size}
                        tension={0.5}
                        lineCap="round"
                        lineJoin="round"
                        listening={false} // Don't interfere with clicks
                    />
                ))}
                
                {/* Eraser for visual indicator */}
                {layer.protectionEraserLines && layer.protectionEraserLines.map((line, i) => (
                    <Line
                        key={`prot-vis-erase-${i}`}
                        points={line.points}
                        stroke="#000"
                        strokeWidth={line.size}
                        tension={0.5}
                        lineCap="round"
                        lineJoin="round"
                        globalCompositeOperation="destination-out"
                    />
                ))}
            </Group>
        )}
      </Group>
      
      {isSelected && !layer.locked && tool === 'select' && (
        <Transformer
          ref={trRef}
          boundBoxFunc={(oldBox, newBox) => {
            if (newBox.width < 5 || newBox.height < 5) {
              return oldBox;
            }
            return newBox;
          }}
        />
      )}
    </>
  );
};

const EditableText = ({ layer, isSelected, onSelect, onChange, tool }: {
  layer: TextLayer;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (newAttrs: Partial<TextLayer>) => void;
  tool: string;
}) => {
  const shapeRef = useRef<Konva.Text>(null);
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (isSelected && trRef.current && shapeRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  return (
    <>
      <KonvaText
        ref={shapeRef}
        text={layer.text}
        x={layer.x}
        y={layer.y}
        fontSize={layer.fontSize}
        fontFamily={layer.fontFamily}
        fill={layer.fill}
        fontStyle={layer.fontStyle}
        align={layer.align}
        rotation={layer.rotation}
        scaleX={layer.scaleX}
        scaleY={layer.scaleY}
        opacity={layer.opacity}
        draggable={!layer.locked && tool === 'select'}
        onClick={onSelect}
        onTap={onSelect}
        shadowColor={layer.shadow.enabled ? layer.shadow.color : undefined}
        shadowBlur={layer.shadow.enabled ? layer.shadow.blur : 0}
        shadowOffsetX={layer.shadow.enabled ? layer.shadow.offsetX : 0}
        shadowOffsetY={layer.shadow.enabled ? layer.shadow.offsetY : 0}
        shadowOpacity={layer.shadow.enabled ? layer.shadow.opacity : 0}
        stroke={layer.border.enabled ? layer.border.color : undefined}
        strokeWidth={layer.border.enabled ? layer.border.width : 0}
        globalCompositeOperation={layer.blendMode}
        onDragEnd={(e) => {
          onChange({
            x: e.target.x(),
            y: e.target.y(),
          });
        }}
        onTransformEnd={(e) => {
          const node = shapeRef.current;
          if (!node) return;
          const scaleX = node.scaleX();
          const scaleY = node.scaleY();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            x: node.x(),
            y: node.y(),
            rotation: node.rotation(),
            scaleX: scaleX, // Store scale in fontSize for text? Or keep scale. 
            // For text, usually better to keep scale or update fontSize. Let's keep scale for now.
            scaleY: scaleY,
          });
        }}
      />
      {isSelected && !layer.locked && tool === 'select' && (
        <Transformer
          ref={trRef}
          enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
          boundBoxFunc={(oldBox, newBox) => {
            newBox.width = Math.max(30, newBox.width);
            return newBox;
          }}
        />
      )}
    </>
  );
};

interface CanvasStageProps {
  layers: Layer[];
  selectedId: string | null;
  tool: 'select' | 'eraser' | 'hand' | 'magic-wand' | 'protection-brush' | 'protection-eraser' | 'paint-bucket';
  eraserSize: number;
  brushSize: number;
  magicWandTolerance: number;
  fillColor: string;
  onSelect: (id: string | null) => void;
  onChange: (id: string, attrs: Partial<Layer>) => void;
  zoom: number;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({ 
  layers, selectedId, tool, eraserSize, brushSize, magicWandTolerance, fillColor, onSelect, onChange, zoom 
}) => {
  const stageRef = useRef<Konva.Stage>(null);
  const isDrawing = useRef(false);
  const { saveHistory } = useStore();

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    if (tool === 'eraser' || tool === 'protection-brush' || tool === 'protection-eraser') {
      const size = tool === 'eraser' || tool === 'protection-eraser' ? eraserSize : brushSize;
      const cursorSize = size * zoom;
      // Browser cursor size limit is typically 128x128.
      if (cursorSize <= 128) {
          const radius = cursorSize / 2;
          const color = tool === 'protection-brush' ? 'rgba(0, 255, 0, 0.8)' : 'red';
          const svg = `
            <svg width="${cursorSize}" height="${cursorSize}" viewBox="0 0 ${cursorSize} ${cursorSize}" xmlns="http://www.w3.org/2000/svg">
              <circle cx="${radius}" cy="${radius}" r="${Math.max(0.5, radius - 1)}" stroke="${color}" stroke-width="2" fill="none" />
            </svg>
          `;
          const url = `data:image/svg+xml;base64,${btoa(svg)}`;
          stage.container().style.cursor = `url('${url}') ${radius} ${radius}, auto`;
      } else {
          stage.container().style.cursor = 'crosshair';
      }
    } else if (tool === 'magic-wand' || tool === 'paint-bucket') {
       stage.container().style.cursor = 'crosshair';
    } else if (tool === 'hand') {
       stage.container().style.cursor = 'grab';
    } else {
       stage.container().style.cursor = 'default';
    }
  }, [tool, eraserSize, brushSize, zoom]);

  const handleFloodFill = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>, layer: ImageLayer, parent: Konva.Group, mode: 'erase' | 'fill') => {
    const stage = e.target.getStage();
    const pos = stage?.getPointerPosition();
    if (!pos) return;

    const transform = parent.getAbsoluteTransform().copy().invert();
    const localPos = transform.point(pos);
    
    // We need to get the image data
    // The image node is the first child of the group usually, or we can find it
    const imageNode = parent.findOne('Image') as Konva.Image;
    if (!imageNode) return;

    const imageElement = imageNode.image();
    if (!imageElement) return;

    // Create an offscreen canvas to read/write pixel data
    const canvas = document.createElement('canvas');
    canvas.width = layer.width;
    canvas.height = layer.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw the current image (including current transparency if it's a canvas/image source)
    ctx.drawImage(imageElement as CanvasImageSource, 0, 0, layer.width, layer.height);
    
    const imageData = ctx.getImageData(0, 0, layer.width, layer.height);
    const data = imageData.data;

    // --- PROTECTION MASK GENERATION ---
    let protectionData: Uint8ClampedArray | null = null;
    if (layer.protectionLines && layer.protectionLines.length > 0) {
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = layer.width;
        maskCanvas.height = layer.height;
        const maskCtx = maskCanvas.getContext('2d');
        if (maskCtx) {
            maskCtx.lineCap = 'round';
            maskCtx.lineJoin = 'round';
            maskCtx.strokeStyle = '#FFFFFF'; // White = protected
            
            layer.protectionLines.forEach(line => {
                maskCtx.lineWidth = line.size;
                maskCtx.beginPath();
                maskCtx.moveTo(line.points[0], line.points[1]);
                for(let i=2; i<line.points.length; i+=2) {
                    maskCtx.lineTo(line.points[i], line.points[i+1]);
                }
                maskCtx.stroke();
            });
            
            // Handle protection eraser
            if (layer.protectionEraserLines && layer.protectionEraserLines.length > 0) {
                maskCtx.globalCompositeOperation = 'destination-out';
                maskCtx.strokeStyle = '#000000';
                layer.protectionEraserLines.forEach(line => {
                    maskCtx.lineWidth = line.size;
                    maskCtx.beginPath();
                    maskCtx.moveTo(line.points[0], line.points[1]);
                    for(let i=2; i<line.points.length; i+=2) {
                        maskCtx.lineTo(line.points[i], line.points[i+1]);
                    }
                    maskCtx.stroke();
                });
            }
            
            protectionData = maskCtx.getImageData(0, 0, layer.width, layer.height).data;
        }
    }
    // ----------------------------------

    const startX = Math.floor(localPos.x);
    const startY = Math.floor(localPos.y);

    if (startX < 0 || startX >= layer.width || startY < 0 || startY >= layer.height) return;

    // Get target color
    const startIdx = (startY * layer.width + startX) * 4;
    const rTarget = data[startIdx];
    const gTarget = data[startIdx + 1];
    const bTarget = data[startIdx + 2];
    const aTarget = data[startIdx + 3];

    // If mode is fill and we click on the exact same color, do nothing to avoid infinite loops or useless work
    // Parse fill color
    let rFill = 0, gFill = 0, bFill = 0, aFill = 255;
    if (mode === 'fill') {
        const hex = fillColor;
        rFill = parseInt(hex.slice(1, 3), 16);
        gFill = parseInt(hex.slice(3, 5), 16);
        bFill = parseInt(hex.slice(5, 7), 16);
        
        if (rTarget === rFill && gTarget === gFill && bTarget === bFill && aTarget === 255) return;
    } else {
        if (aTarget === 0) return; // Already transparent
    }

    saveHistory();

    // Flood Fill
    const tolerance = magicWandTolerance;
    const queue = [[startX, startY]];
    const visited = new Uint8Array(layer.width * layer.height); // 0: unvisited, 1: visited
    
    // Helper to check color match
    const match = (idx: number) => {
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];
        
        // If erasing, we skip already transparent pixels
        if (mode === 'erase' && a === 0) return false;
        
        // If filling, we might want to fill transparent pixels too
        // If target was transparent, we match transparent pixels
        if (aTarget === 0) {
            return a === 0;
        }
        
        // If target was not transparent, we match color
        if (a === 0) return false; // Don't match transparent if target is opaque? 
        // Actually standard paint bucket fills transparent areas if clicked on transparent.
        
        const dr = r - rTarget;
        const dg = g - gTarget;
        const db = b - bTarget;
        const dist = Math.sqrt(dr*dr + dg*dg + db*db);
        return dist <= (tolerance * 2.55);
    };

    while (queue.length > 0) {
        const [cx, cy] = queue.pop()!;
        const idx = (cy * layer.width + cx) * 4;
        const visitedIdx = cy * layer.width + cx;

        if (visited[visitedIdx]) continue;
        visited[visitedIdx] = 1;

        // Check protection mask
        let isProtected = false;
        if (protectionData) {
            if (protectionData[idx + 3] > 0) {
                isProtected = true;
            }
        }

        if (!isProtected) {
            if (mode === 'erase') {
                data[idx + 3] = 0;
            } else {
                data[idx] = rFill;
                data[idx + 1] = gFill;
                data[idx + 2] = bFill;
                data[idx + 3] = aFill;
            }
        }

        // Check neighbors
        const neighbors = [
            [cx + 1, cy],
            [cx - 1, cy],
            [cx, cy + 1],
            [cx, cy - 1]
        ];

        for (const [nx, ny] of neighbors) {
            if (nx >= 0 && nx < layer.width && ny >= 0 && ny < layer.height) {
                const nIdx = (ny * layer.width + nx) * 4;
                const nVisitedIdx = ny * layer.width + nx;
                if (!visited[nVisitedIdx] && match(nIdx)) {
                    queue.push([nx, ny]);
                }
            }
        }
    }

    // Put data back
    ctx.putImageData(imageData, 0, 0);
    
    // Update layer src
    onChange(layer.id, { src: canvas.toDataURL() });
  };

  // Listen for download request
  useEffect(() => {
      const handleDownloadRequest = () => {
          const stage = stageRef.current;
          if (!stage) return;

          // Find all protection lines and hide them
          const protectionLines = stage.find('.protection-line');
          protectionLines.forEach(node => node.hide());
          
          // Also hide transformer if any
          const transformers = stage.find('Transformer');
          transformers.forEach(node => node.hide());

          // Draw to data URL
          const dataURL = stage.toDataURL({ pixelRatio: 2 });
          
          // Restore visibility
          protectionLines.forEach(node => node.show());
          transformers.forEach(node => node.show()); // Restore transformer if it was visible? 
          // Actually, if we selected something, transformer is visible. We should probably restore it if it was visible.
          // But simpler to just trigger a redraw or let React handle it?
          // React state didn't change, so we need to manually show them back.
          // Transformer visibility is managed by React rendering, so hiding it manually might be temporary until next render.
          // But for download it's fine.
          
          // Trigger download
          const link = document.createElement('a');
          link.download = 'edited-image.png';
          link.href = dataURL;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      };

      window.addEventListener('request-download', handleDownloadRequest);
      return () => window.removeEventListener('request-download', handleDownloadRequest);
  }, []);

  const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const clickedOnEmpty = e.target === e.target.getStage();
    if (clickedOnEmpty) {
      onSelect(null);
    }

    if (selectedId) {
      const selectedLayer = layers.find(l => l.id === selectedId);
      if (selectedLayer && selectedLayer.type === 'image') {
        const parent = e.target.getParent();
        if (parent && parent.getType() === 'Group') {
             if (tool === 'eraser' || tool === 'protection-brush' || tool === 'protection-eraser') {
                 saveHistory();
                 isDrawing.current = true;
                 const stage = e.target.getStage();
                 const pos = stage?.getPointerPosition();
                 if (pos) {
                     const transform = parent.getAbsoluteTransform().copy().invert();
                     const localPos = transform.point(pos);
                     
                     if (tool === 'eraser') {
                        const newLines = [...(selectedLayer as ImageLayer).eraserLines, {
                            points: [localPos.x, localPos.y],
                            size: eraserSize
                        }];
                        onChange(selectedId, { eraserLines: newLines });
                     } else if (tool === 'protection-eraser') {
                        const newLines = [...((selectedLayer as ImageLayer).protectionEraserLines || []), {
                            points: [localPos.x, localPos.y],
                            size: eraserSize // Use eraser size for protection eraser too
                        }];
                        onChange(selectedId, { protectionEraserLines: newLines });
                     } else {
                        // Protection Brush
                        const newLines = [...((selectedLayer as ImageLayer).protectionLines || []), {
                            points: [localPos.x, localPos.y],
                            size: brushSize
                        }];
                        onChange(selectedId, { protectionLines: newLines });
                     }
                 }
             } else if (tool === 'magic-wand') {
                 handleFloodFill(e, selectedLayer as ImageLayer, parent as Konva.Group, 'erase');
             } else if (tool === 'paint-bucket') {
                 handleFloodFill(e, selectedLayer as ImageLayer, parent as Konva.Group, 'fill');
             }
        }
      }
    }
  };

  const handleMouseMove = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (!isDrawing.current || !selectedId) return;
    if (tool !== 'eraser' && tool !== 'protection-brush' && tool !== 'protection-eraser') return;
    
    const stage = e.target.getStage();
    if (!stage) return;
    
    const pos = stage.getPointerPosition();
    if (!pos) return;
    
    // Find the selected layer
    const layerIndex = layers.findIndex(l => l.id === selectedId);
    if (layerIndex === -1) return;
    const layer = layers[layerIndex];
    if (layer.type !== 'image') return;

    // We need to find the group to get the transform. 
    // Since we are drawing on the selected layer, we can assume e.target is part of it 
    // OR we can just find the group by ID if we assigned one, but we didn't assign IDs to groups in URLImage explicitly.
    // However, since we are dragging, the target under cursor might change or be the stage if we move fast.
    // Better to find the group associated with the selected layer.
    // In URLImage, the group doesn't have an ID. Let's rely on the fact that we are in "drawing mode" on "selectedId".
    // We can't easily get the Konva Node for the group without a ref or ID.
    // But wait, `e.target` might be the stage if we drag outside the image? 
    // Actually, for the eraser/brush to work relative to the image, we need the image's transform.
    
    // Let's try to get the group from the stage using a query if possible, or just use the event target if it's reliable.
    // If the user drags fast, the pointer might leave the image shape.
    // But usually `e.target` in `mousemove` on Stage is the shape under the cursor.
    // If we are outside the image, we shouldn't draw? Or should we draw relative to the image space?
    // Usually we want to draw relative to the image space even if we go outside (it just won't be visible).
    
    // To get the transform of the selected image group reliably:
    // We can't easily without a ref map.
    // BUT, we can assume the user started drawing ON the image (mousedown check).
    // If we assume the structure is flat (Layer -> Group -> Image), we can try to find the group.
    
    // Let's use a workaround: The `URLImage` component renders a Group. 
    // We can give it a name or ID.
    // For now, let's assume the user is hovering over the group or its children.
    // If e.target is Stage, we might have an issue finding the transform.
    // However, the previous code used `e.target.getParent()` which implies we expect to be over the image.
    
    // Let's stick to the previous logic which worked for Eraser (mostly):
    // It used `e.target.getParent()`.
    
    let parent = e.target.getParent();
    
    // If we are over the stage (e.g. moved fast), we can't get the parent group directly.
    // But we really need that transform.
    // If we can't find it, we skip.
    if (!parent || parent.getType() !== 'Group') {
        // Try to find the group by searching the stage for the selected layer?
        // This is slow.
        return; 
    }

    const transform = parent.getAbsoluteTransform().copy().invert();
    const localPos = transform.point(pos);
    
    const imageLayer = layer as ImageLayer;
    
    if (tool === 'eraser') {
        const newLines = [...imageLayer.eraserLines];
        const lastLine = newLines[newLines.length - 1];
        if (lastLine) {
            const newPoints = lastLine.points.concat([localPos.x, localPos.y]);
            newLines[newLines.length - 1] = { ...lastLine, points: newPoints };
            onChange(selectedId, { eraserLines: newLines });
        }
    } else if (tool === 'protection-brush') {
        const newLines = [...(imageLayer.protectionLines || [])];
        const lastLine = newLines[newLines.length - 1];
        if (lastLine) {
            const newPoints = lastLine.points.concat([localPos.x, localPos.y]);
            newLines[newLines.length - 1] = { ...lastLine, points: newPoints };
            onChange(selectedId, { protectionLines: newLines });
        }
    } else if (tool === 'protection-eraser') {
        const newLines = [...(imageLayer.protectionEraserLines || [])];
        const lastLine = newLines[newLines.length - 1];
        if (lastLine) {
            const newPoints = lastLine.points.concat([localPos.x, localPos.y]);
            newLines[newLines.length - 1] = { ...lastLine, points: newPoints };
            onChange(selectedId, { protectionEraserLines: newLines });
        }
    }
  };

  return (
    <div className="w-full h-full bg-[#111] overflow-hidden relative">
      <Stage
        ref={stageRef}
        width={window.innerWidth - 320} // Subtract sidebar widths approx
        height={window.innerHeight}
        scaleX={zoom}
        scaleY={zoom}
        onMouseDown={handleMouseDown}
        onTouchStart={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={() => {
            isDrawing.current = false;
        }}
        onTouchEnd={() => {
            isDrawing.current = false;
        }}
      >
        <KonvaLayer>
          {layers.map((layer) => {
            if (!layer.visible) return null;
            if (layer.type === 'image') {
              return (
                <URLImage
                  key={layer.id}
                  layer={layer as ImageLayer}
                  isSelected={layer.id === selectedId}
                  onSelect={() => onSelect(layer.id)}
                  onChange={(attrs) => onChange(layer.id, attrs)}
                  tool={tool}
                  eraserSize={eraserSize}
                  brushSize={brushSize}
                />
              );
            } else {
              return (
                <EditableText
                  key={layer.id}
                  layer={layer as TextLayer}
                  isSelected={layer.id === selectedId}
                  onSelect={() => onSelect(layer.id)}
                  onChange={(attrs) => onChange(layer.id, attrs)}
                  tool={tool}
                />
              );
            }
          })}
          
          {/* Eraser Preview Cursor */}
          {/* We use CSS cursor now */}
        </KonvaLayer>
      </Stage>
    </div>
  );
};
