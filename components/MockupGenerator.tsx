
import React, { useState, useRef } from 'react';
import { GeneratedImage, MockupType } from '../types';
import { generateMockup } from '../services/geminiService';

interface MockupGeneratorProps {
  pattern: GeneratedImage | null;
}

const MockupGenerator: React.FC<MockupGeneratorProps> = ({ pattern }) => {
  const [selectedType, setSelectedType] = useState<MockupType>(MockupType.BEDDING);
  const [generatedMockup, setGeneratedMockup] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Custom Scene State
  const [customScene, setCustomScene] = useState<string | null>(null);
  const [customTarget, setCustomTarget] = useState<string>('bedspread');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGenerate = async () => {
    if (!pattern) return;
    
    setIsProcessing(true);
    setGeneratedMockup(null);
    
    try {
      const result = await generateMockup(
        pattern.url, 
        selectedType, 
        selectedType === MockupType.CUSTOM ? customScene || undefined : undefined,
        selectedType === MockupType.CUSTOM ? customTarget : undefined
      );
      setGeneratedMockup(result);
    } catch (e) {
      alert("生成失败，请重试。");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCustomFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomScene(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  if (!pattern) return null;

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-brand-200/50 p-6 border border-white mt-8">
      <div className="flex items-center gap-2 mb-6">
        <span className="w-1.5 h-6 bg-brand-500 rounded-full"></span>
        <h2 className="text-xl font-serif font-bold text-brand-900">虚拟样板间 (贴样)</h2>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Controls */}
        <div className="lg:col-span-1 space-y-6">
            <p className="text-sm text-brand-600">
                将您的设计应用到真实产品场景中。您可以选择预设场景或上传自己的实拍图。
            </p>

            <div className="space-y-3">
                <label className="block text-sm font-medium text-brand-700">场景类型</label>
                <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pr-2">
                    {Object.values(MockupType).map((type) => (
                        <button
                            key={type}
                            onClick={() => setSelectedType(type)}
                            className={`px-4 py-3 rounded-xl text-left text-sm transition-all border ${
                                selectedType === type 
                                ? 'border-brand-500 bg-brand-50 text-brand-900 ring-1 ring-brand-500' 
                                : 'border-brand-200 hover:border-brand-400 text-brand-600'
                            }`}
                        >
                            <div className="flex justify-between items-center">
                                <span>{type}</span>
                                {selectedType === type && <i className="fa-solid fa-check text-brand-500"></i>}
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Custom Scene Inputs */}
            {selectedType === MockupType.CUSTOM && (
              <div className="space-y-4 p-4 bg-brand-50 rounded-xl border border-brand-200 animate-fadeIn">
                <div>
                   <label className="block text-xs font-semibold text-brand-600 mb-2 uppercase">1. 上传房间实拍图</label>
                   <input type="file" ref={fileInputRef} onChange={handleCustomFileChange} accept="image/*" className="hidden" />
                   <div 
                     onClick={() => fileInputRef.current?.click()}
                     className="border-2 border-dashed border-brand-300 rounded-lg p-3 text-center cursor-pointer hover:bg-white transition-colors"
                   >
                      {customScene ? (
                        <img src={customScene} alt="Room" className="h-20 w-full object-cover rounded" />
                      ) : (
                        <div className="text-xs text-brand-500"><i className="fa-solid fa-upload mr-1"></i> 点击上传照片</div>
                      )}
                   </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-600 mb-2 uppercase">2. 指定贴图位置</label>
                  <input 
                    type="text" 
                    value={customTarget}
                    onChange={(e) => setCustomTarget(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-brand-300 rounded-lg"
                    placeholder="例如：沙发, 窗帘, 地毯"
                  />
                  <p className="text-[10px] text-brand-400 mt-1">请描述照片中需要应用图案的物品名称。</p>
                </div>
              </div>
            )}

            <button 
                onClick={handleGenerate}
                disabled={isProcessing || (selectedType === MockupType.CUSTOM && !customScene)}
                className="w-full bg-brand-900 text-white py-3 rounded-xl font-medium hover:bg-black transition-colors disabled:opacity-50 shadow-md"
            >
                {isProcessing ? '正在渲染场景...' : '生成效果图'}
            </button>
        </div>

        {/* Result Area */}
        <div className="lg:col-span-2 bg-brand-50 rounded-xl overflow-hidden min-h-[400px] flex items-center justify-center border border-brand-200 relative">
            {isProcessing && (
                <div className="absolute inset-0 z-10 bg-white/50 backdrop-blur-sm flex items-center justify-center flex-col gap-4">
                    <div className="w-12 h-12 border-4 border-brand-200 border-t-brand-800 rounded-full animate-spin"></div>
                    <p className="text-brand-800 font-medium animate-pulse">AI 正在进行空间设计...</p>
                </div>
            )}
            
            {generatedMockup ? (
                <div className="relative w-full h-full group">
                    <img src={generatedMockup} alt="Mockup" className="w-full h-full object-cover" />
                    <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                         <a href={generatedMockup} download="textile-mockup.png" className="bg-white text-brand-900 px-4 py-2 rounded-lg shadow-lg text-sm font-medium hover:bg-brand-50">
                            <i className="fa-solid fa-download mr-2"></i> 下载效果图
                         </a>
                    </div>
                </div>
            ) : (
                <div className="text-center text-brand-400 p-8">
                    <i className="fa-solid fa-couch text-4xl mb-4 opacity-50"></i>
                    <p>请选择左侧场景并点击生成。</p>
                </div>
            )}
        </div>

      </div>
    </div>
  );
};

export default MockupGenerator;
