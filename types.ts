
export enum DesignMode {
  ELEMENT = 'ELEMENT',
  PATTERN = 'PATTERN'
}

export enum MockupType {
  BEDDING = '床品四件套',
  CURTAINS = '落地窗帘',
  CUSHION = '沙发抱枕',
  TABLECLOTH = '餐桌桌布',
  CUSTOM = '上传自定义场景'
}

export type FileFormat = 'JPG' | 'PNG' | 'TIFF' | 'PSD' | 'AI';
export type Resolution = 'HIGH' | 'LOW';

export interface GeneratedImage {
  id: string;
  url: string; // Base64 or URL
  prompt: string;
  type: 'element' | 'pattern' | 'mockup';
  timestamp: number;
  referenceImage?: string; // Base64 of the uploaded style reference
}

export interface PatternState {
  currentPattern: GeneratedImage | null;
  history: GeneratedImage[];
  isGenerating: boolean;
  suggestions: string[];
  isAnalyzing: boolean;
  error: string | null;
}
