
import React, { useState, useRef, useEffect } from 'react';
import { DesignMode } from '../types';

interface DesignInputProps {
  onGenerate: (prompt: string, mode: DesignMode, referenceImage?: string) => void;
  isGenerating: boolean;
  initialPrompt?: string; 
}

const DesignInput: React.FC<DesignInputProps> = ({ onGenerate, isGenerating, initialPrompt }) => {
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<DesignMode>(DesignMode.PATTERN);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialPrompt) setPrompt(initialPrompt);
  }, [initialPrompt]);

  // Handle Paste Event
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            const reader = new FileReader();
            reader.onload = (event) => {
              setReferenceImage(event.target?.result as string);
            };
            reader.readAsDataURL(blob);
            e.preventDefault(); // Prevent pasting the image binary text into textarea
          }
        }
      }
    };

    // Attach paste listener to the container
    const container = containerRef.current;
    if (container) {
      container.addEventListener('paste', handlePaste);
    }

    return () => {
      if (container) {
        container.removeEventListener('paste', handlePaste);
      }
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim() && !isGenerating) {
      onGenerate(prompt, mode, referenceImage || undefined);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setReferenceImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleReadClipboard = async () => {
      try {
          const items = await navigator.clipboard.read();
          for (const item of items) {
              if (item.types && item.types.length > 0) {
                   for (const type of item.types) {
                       if (type.startsWith('image/')) {
                           const blob = await item.getType(type);
                           const reader = new FileReader();
                            reader.onload = (event) => {
                            setReferenceImage(event.target?.result as string);
                            };
                            reader.readAsDataURL(blob);
                            return;
                       }
                   }
              }
          }
          alert("剪贴板中没有发现图片");
      } catch (err) {
          console.error('Failed to read clipboard', err);
          alert("无法访问剪贴板，请尝试直接使用 Ctrl+V 粘贴");
      }
  };

  return (
    <div ref={containerRef} className="bg-white rounded-2xl shadow-xl shadow-brand-200/50 p-6 border border-white h-full flex flex-col transition-colors outline-none" tabIndex={0}>
      <div className="flex items-center gap-2 mb-6">
        <span className="w-1.5 h-6 bg-brand-500 rounded-full"></span>
        <h2 className="text-xl font-serif font-bold text-brand-900">设计工坊</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 flex-1 flex flex-col">
        {/* Mode Selection */}
        <div className="grid grid-cols-2 gap-4 p-1 bg-brand-50 rounded-xl">
          <button
            type="button"
            onClick={() => setMode(DesignMode.PATTERN)}
            className={`py-3 px-4 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
              mode === DesignMode.PATTERN
                ? 'bg-white text-brand-900 shadow-sm ring-1 ring-brand-200'
                : 'text-brand-500 hover:text-brand-700'
            }`}
          >
            <i className="fa-solid fa-box-open"></i>
            无缝图案
          </button>
          <button
            type="button"
            onClick={() => setMode(DesignMode.ELEMENT)}
            className={`py-3 px-4 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
              mode === DesignMode.ELEMENT
                ? 'bg-white text-brand-900 shadow-sm ring-1 ring-brand-200'
                : 'text-brand-500 hover:text-brand-700'
            }`}
          >
            <i className="fa-solid fa-shapes"></i>
            独立元素
          </button>
        </div>

        {/* Reference Image Upload */}
        <div className="space-y-2">
           <label className="flex justify-between items-center text-sm font-medium text-brand-700">
             <span>风格参考图 (可选)</span>
             <button type="button" onClick={handleReadClipboard} className="text-xs text-brand-500 hover:text-brand-700 flex items-center gap-1">
                 <i className="fa-regular fa-clipboard"></i> 粘贴图片
             </button>
           </label>
           <div 
             onClick={() => fileInputRef.current?.click()}
             className={`relative border-2 border-dashed rounded-xl p-2 text-center transition-colors cursor-pointer group ${referenceImage ? 'border-brand-500 bg-brand-50' : 'border-brand-200 hover:bg-brand-50'}`}
           >
             <input 
               type="file" 
               ref={fileInputRef} 
               onChange={handleFileChange} 
               accept="image/*" 
               className="hidden" 
             />
             
             {referenceImage ? (
               <div className="relative h-40 w-full group-hover:opacity-90 transition-opacity">
                 <img src={referenceImage} alt="Reference" className="h-full w-full object-contain rounded-md" />
                 <button 
                   type="button"
                   onClick={(e) => {
                     e.stopPropagation();
                     setReferenceImage(null);
                     if (fileInputRef.current) fileInputRef.current.value = '';
                   }}
                   className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs shadow-md z-10 hover:bg-red-600"
                 >
                   <i className="fa-solid fa-times"></i>
                 </button>
               </div>
             ) : (
               <div className="py-8 text-brand-400">
                 <i className="fa-solid fa-cloud-arrow-up text-3xl mb-2 group-hover:text-brand-500 transition-colors"></i>
                 <p className="text-xs">点击上传 或 Ctrl+V 粘贴图片</p>
                 <p className="text-[10px] opacity-70 mt-1">AI将模仿该图风格与配色</p>
               </div>
             )}
           </div>
        </div>

        {/* Prompt Input */}
        <div className="space-y-2 flex-1">
          <label htmlFor="prompt" className="block text-sm font-medium text-brand-700">
            创意描述
          </label>
          <div className="relative h-full min-h-[120px]">
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={mode === DesignMode.PATTERN 
                ? "例如：复古法式碎花图案，粉彩色调，细腻笔触..." 
                : "例如：一朵水彩风格的红罂粟花，边缘清晰..."}
              className="w-full h-full px-4 py-3 bg-white border border-brand-200 rounded-xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none resize-none transition-shadow text-brand-900 placeholder-brand-300 text-base"
              disabled={isGenerating}
            />
            <div className="absolute bottom-3 right-3 text-xs text-brand-300 bg-white/80 px-2 rounded">
                {prompt.length} 字
            </div>
          </div>
          <p className="text-xs text-brand-400 mt-1 flex items-center gap-1">
             <i className="fa-regular fa-lightbulb"></i>
             如果不满意，请补充描述并再次生成。
          </p>
        </div>

        {/* Action Button */}
        <button
          type="submit"
          disabled={isGenerating || !prompt.trim()}
          className="w-full bg-brand-800 hover:bg-brand-900 text-white py-4 rounded-xl font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-auto active:scale-95"
        >
          {isGenerating ? (
            <>
              <i className="fa-solid fa-circle-notch fa-spin"></i>
              正在设计中...
            </>
          ) : (
            <>
              <i className="fa-solid fa-wand-magic-sparkles"></i>
              立即生成
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default DesignInput;
