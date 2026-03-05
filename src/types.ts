import { v4 as uuidv4 } from 'uuid';

export type BlendMode = 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten' | 'color-dodge' | 'color-burn' | 'hard-light' | 'soft-light' | 'difference' | 'exclusion' | 'hue' | 'saturation' | 'color' | 'luminosity';

export interface FilterConfig {
  brightness: number; // -1 to 1
  contrast: number; // -100 to 100
  saturation: number; // -10 to 10
  blur: number; // 0 to 100
  pixelate: number; // 1 to 20
  noise: number; // 0 to 1
  sepia: boolean;
  invert: boolean;
  grayscale: boolean;
}

export interface ShadowConfig {
  enabled: boolean;
  color: string;
  blur: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
}

export interface BorderConfig {
  enabled: boolean;
  color: string;
  width: number;
}

export interface EraserPoint {
  x: number;
  y: number;
}

export interface EraserLine {
  points: number[];
  size: number;
}

export interface LayerBase {
  id: string;
  type: 'image' | 'text' | 'shape';
  name: string;
  visible: boolean;
  locked: boolean;
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  shadow: ShadowConfig;
  border: BorderConfig;
  blendMode: BlendMode;
}

export interface ImageLayer extends LayerBase {
  type: 'image';
  src: string;
  width: number;
  height: number;
  filters: FilterConfig;
  eraserLines: EraserLine[]; // For manual background removal
  protectionLines: EraserLine[]; // For protection brush
  protectionEraserLines: EraserLine[]; // For removing protection
}

export interface TextLayer extends LayerBase {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: string;
  fill: string;
  align: 'left' | 'center' | 'right';
  fontStyle: string; // 'normal', 'bold', 'italic'
}

export type Layer = ImageLayer | TextLayer;

export const DEFAULT_FILTERS: FilterConfig = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  blur: 0,
  pixelate: 1,
  noise: 0,
  sepia: false,
  invert: false,
  grayscale: false,
};

export const DEFAULT_SHADOW: ShadowConfig = {
  enabled: false,
  color: '#000000',
  blur: 10,
  offsetX: 5,
  offsetY: 5,
  opacity: 0.5,
};

export const DEFAULT_BORDER: BorderConfig = {
  enabled: false,
  color: '#ffffff',
  width: 0,
};

export const createTextLayer = (text: string = 'New Text'): TextLayer => ({
  id: uuidv4(),
  type: 'text',
  name: 'Text Layer',
  visible: true,
  locked: false,
  x: 100,
  y: 100,
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
  opacity: 1,
  text,
  fontSize: 40,
  fontFamily: 'Inter',
  fill: '#ffffff',
  align: 'left',
  fontStyle: 'normal',
  shadow: { ...DEFAULT_SHADOW },
  border: { ...DEFAULT_BORDER },
  blendMode: 'normal',
});

export const createImageLayer = (src: string, width: number, height: number): ImageLayer => ({
  id: uuidv4(),
  type: 'image',
  name: 'Image Layer',
  visible: true,
  locked: false,
  x: 50,
  y: 50,
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
  opacity: 1,
  src,
  width,
  height,
  filters: { ...DEFAULT_FILTERS },
  shadow: { ...DEFAULT_SHADOW },
  border: { ...DEFAULT_BORDER },
  blendMode: 'normal',
  eraserLines: [],
  protectionLines: [],
  protectionEraserLines: [],
});
