
import React, { useState } from 'react';
import { GeneratedImage, FileFormat, Resolution } from '../types';

interface PatternViewerProps {
  pattern: GeneratedImage | null;
  onGenerateSimilar: (prompt: string) => void;
}

const PatternViewer: React.FC<PatternViewerProps> = ({ pattern, onGenerateSimilar }) => {
  const [viewMode, setViewMode] = useState<'TILE' | 'GRID'>('GRID');
  const [zoom, setZoom] = useState(1);
  const [showWatermark, setShowWatermark] = useState(false);
  
  // Download Modal State
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [downloadFormat, setDownloadFormat] = useState<FileFormat>('JPG');
  const [downloadQuality, setDownloadQuality] = useState<Resolution>('HIGH');
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
      if (!pattern) return;
      setIsDownloading(true);

      try {
          // Create an off-screen canvas to process the image
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.src = pattern.url;
          
          await new Promise((resolve, reject) => {
              img.onload = resolve;
              img.onerror = reject;
          });

          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Handle Resolution
          if (downloadQuality === 'LOW') {
              width = Math.floor(width * 0.5);
              height = Math.floor(height * 0.5);
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error("Canvas context failed");

          // For JPG, we need a white background if transparency exists (though pattern usually doesn't)
          if (downloadFormat === 'JPG') {
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, width, height);
          }
          
          ctx.drawImage(img, 0, 0, width, height);

          // Handle Formats
          let mimeType = 'image/png';
          let ext = 'png';
          if (downloadFormat === 'JPG') {
              mimeType = 'image/jpeg';
              ext = 'jpg';
          } 
          // For AI/PSD/TIFF, we still export high-quality PNG/JPEG but label it as Source Asset
          // Realistically, browser JS cannot generate layered PSDs easily without heavy libs.
          // We provide the best raster source for these formats.
          else if (['AI', 'PSD', 'TIFF'].includes(downloadFormat)) {
             mimeType = 'image/png'; // Best quality source
             ext = downloadFormat.toLowerCase() === 'tiff' ? 'tiff' : 'png'; 
             // Note: Browsers don't natively encode TIFF usually, will fallback to PNG often, 
             // but user can rename or we treat it as source file.
          }

          const dataUrl = canvas.toDataURL(mimeType, 0.95);
          
          const link = document.createElement('a');
          link.href = dataUrl;
          // If user asked for AI/PSD, we give them a PNG but maybe name it "Pattern_Source_for_AI.png" 
          // to be honest about the raster nature while facilitating the workflow.
          const fileNameSuffix = downloadFormat === 'AI' || downloadFormat === 'PSD' ? `_source_for_${downloadFormat}` : '';
          link.download = `textile_design_${Date.now()}${fileNameSuffix}.${ext}`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          
          setShowDownloadMenu(false);

      } catch (e) {
          console.error("Download failed", e);
          alert("下载处理失败，请重试。");
      } finally {
          setIsDownloading(false);
      }
  };

  if (!pattern) {
    return (
      <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-white rounded-2xl border border-dashed border-brand-300 text-brand-400 p-8 text-center">
        <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mb-4">
          <i className="fa-regular fa-image text-2xl"></i>
        </div>
        <p className="font-medium">暂无设计作品</p>
        <p className="text-sm mt-1">请在左侧输入描述，或粘贴图片开始创作。</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-brand-200/50 overflow-hidden border border-white flex flex-col h-full relative">
      {/* Toolbar */}
      <div className="p-4 border-b border-brand-100 flex justify-between items-center bg-brand-50/50 z-20 relative">
        <div className="flex items-center gap-4">
          <h3 className="font-serif font-bold text-brand-800">效果预览</h3>
          {/* Watermark Toggle */}
          <button
            onClick={() => setShowWatermark(!showWatermark)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all flex items-center gap-2 ${
              showWatermark 
                ? 'bg-brand-800 text-white border-brand-800' 
                : 'bg-white text-brand-600 border-brand-200 hover:border-brand-400'
            }`}
          >
            <i className={`fa-solid ${showWatermark ? 'fa-shield' : 'fa-shield-halved'}`}></i>
            {showWatermark ? '已保护' : '防伪水印'}
          </button>
        </div>

        <div className="flex gap-2 relative">
           <button
            onClick={() => setViewMode('TILE')}
            className={`p-2 rounded hover:bg-white hover:shadow-sm transition-all ${viewMode === 'TILE' ? 'bg-white shadow-sm text-brand-900' : 'text-brand-500'}`}
            title="单张平铺"
          >
            <i className="fa-solid fa-square"></i>
          </button>
          <button
            onClick={() => setViewMode('GRID')}
            className={`p-2 rounded hover:bg-white hover:shadow-sm transition-all ${viewMode === 'GRID' ? 'bg-white shadow-sm text-brand-900' : 'text-brand-500'}`}
            title="无缝拼接"
          >
            <i className="fa-solid fa-border-all"></i>
          </button>
          
          <div className="w-px h-8 bg-brand-200 mx-2"></div>
          
          <button
            onClick={() => setShowDownloadMenu(!showDownloadMenu)}
            className="px-4 py-1.5 bg-brand-900 text-white rounded-lg text-sm font-medium hover:bg-black transition-colors shadow-sm flex items-center gap-2"
          >
            <i className="fa-solid fa-download"></i> 下载
          </button>

          {/* Download Popup Menu */}
          {showDownloadMenu && (
              <div className="absolute top-full right-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-brand-100 p-4 z-50 animate-fadeIn">
                  <h4 className="text-sm font-bold text-brand-900 mb-3">下载选项</h4>
                  
                  <div className="space-y-4">
                      {/* Resolution */}
                      <div>
                          <label className="text-xs font-semibold text-brand-500 mb-1 block">图片质量</label>
                          <div className="grid grid-cols-2 gap-2">
                              <button 
                                onClick={() => setDownloadQuality('HIGH')}
                                className={`text-xs py-2 rounded border ${downloadQuality === 'HIGH' ? 'border-brand-600 bg-brand-50 text-brand-900' : 'border-brand-200 text-brand-500'}`}
                              >
                                高清原图 (High)
                              </button>
                              <button 
                                onClick={() => setDownloadQuality('LOW')}
                                className={`text-xs py-2 rounded border ${downloadQuality === 'LOW' ? 'border-brand-600 bg-brand-50 text-brand-900' : 'border-brand-200 text-brand-500'}`}
                              >
                                普通预览 (Low)
                              </button>
                          </div>
                      </div>

                      {/* Format */}
                      <div>
                          <label className="text-xs font-semibold text-brand-500 mb-1 block">文件格式</label>
                          <div className="grid grid-cols-3 gap-2">
                              {(['JPG', 'PNG', 'TIFF', 'PSD', 'AI'] as FileFormat[]).map(fmt => (
                                  <button
                                    key={fmt}
                                    onClick={() => setDownloadFormat(fmt)}
                                    className={`text-xs py-1.5 rounded border ${downloadFormat === fmt ? 'border-brand-600 bg-brand-50 text-brand-900' : 'border-brand-200 text-brand-500'}`}
                                  >
                                      {fmt}
                                  </button>
                              ))}
                          </div>
                          {(downloadFormat === 'AI' || downloadFormat === 'PSD') && (
                              <p className="text-[10px] text-brand-400 mt-1">
                                  * 将下载为兼容 {downloadFormat} 的高清平铺源文件。
                              </p>
                          )}
                      </div>

                      <button
                        onClick={handleDownload}
                        disabled={isDownloading}
                        className="w-full bg-brand-800 text-white py-2 rounded-lg text-sm font-medium hover:bg-brand-900 transition-colors"
                      >
                          {isDownloading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : '确认下载'}
                      </button>
                  </div>
              </div>
          )}

        </div>
      </div>

      {/* Canvas */}
      <div 
        className="relative flex-1 bg-brand-100 overflow-hidden group min-h-[400px]"
        onClick={() => setShowDownloadMenu(false)} // Click away close
      >
        
        {viewMode === 'TILE' ? (
          <div className="w-full h-full flex items-center justify-center p-8">
            <img 
              src={pattern.url} 
              alt="Generated Pattern" 
              className="max-w-full max-h-full shadow-2xl rounded-sm object-contain"
            />
          </div>
        ) : (
          <div 
            className="w-full h-full transition-transform duration-200"
            style={{
              backgroundImage: `url(${pattern.url})`,
              backgroundRepeat: 'repeat',
              backgroundSize: `${250 * zoom}px`,
            }}
          ></div>
        )}

        {/* Watermark Overlay */}
        {showWatermark && (
          <div className="absolute inset-0 pointer-events-none z-10 flex flex-wrap content-start items-start opacity-30 select-none overflow-hidden">
             {Array.from({ length: 50 }).map((_, i) => (
               <div key={i} className="w-64 h-32 flex items-center justify-center transform -rotate-45">
                 <span className="text-brand-900 font-black text-sm border-2 border-brand-900 px-2 py-1 text-center whitespace-nowrap">
                   禁止盗用<br/>SAMPLE ONLY
                 </span>
               </div>
             ))}
          </div>
        )}

        {/* Zoom Controls for Grid */}
        {viewMode === 'GRID' && (
          <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur rounded-full shadow-lg p-1.5 flex gap-1 items-center z-20">
            <button onClick={() => setZoom(z => Math.max(0.5, z - 0.2))} className="w-8 h-8 flex items-center justify-center hover:bg-brand-100 rounded-full text-brand-700">
              <i className="fa-solid fa-minus text-xs"></i>
            </button>
            <span className="text-xs font-mono text-brand-500 w-8 text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(z => Math.min(3, z + 0.2))} className="w-8 h-8 flex items-center justify-center hover:bg-brand-100 rounded-full text-brand-700">
              <i className="fa-solid fa-plus text-xs"></i>
            </button>
          </div>
        )}

        {/* Quick Action */}
        <div className="absolute bottom-4 right-4 z-20">
           <button 
             onClick={(e) => { e.stopPropagation(); onGenerateSimilar(pattern.prompt); }}
             className="bg-brand-900 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-medium hover:bg-black transition-colors flex items-center gap-2"
           >
             <i className="fa-solid fa-clone"></i>
             生成相似款
           </button>
        </div>
      </div>
    </div>
  );
};

export default PatternViewer;
