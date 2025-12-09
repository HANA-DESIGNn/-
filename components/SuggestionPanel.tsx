
import React from 'react';

interface SuggestionPanelProps {
  suggestions: string[];
  isLoading: boolean;
  onApplySuggestion: (suggestion: string) => void;
}

const SuggestionPanel: React.FC<SuggestionPanelProps> = ({ suggestions, isLoading, onApplySuggestion }) => {
  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-brand-200/50 border border-brand-200 p-6 h-full flex flex-col">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-100 to-indigo-100 flex items-center justify-center text-indigo-600">
           <i className="fa-solid fa-sparkles"></i>
        </div>
        <h3 className="font-serif font-bold text-brand-900 leading-none">
          AI 设计顾问 <br/>
          <span className="text-xs font-sans font-normal text-brand-500">灵感裂变</span>
        </h3>
      </div>

      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center text-brand-400 space-y-3">
          <i className="fa-solid fa-brain fa-bounce text-2xl"></i>
          <p className="text-sm">正在分析图案结构与趋势...</p>
        </div>
      ) : suggestions.length > 0 ? (
        <div className="space-y-4 overflow-y-auto flex-1 pr-2">
          <p className="text-sm text-brand-600 italic">
            "我分析了您的图案。以下是一些拓展该系列的设计思路："
          </p>
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => onApplySuggestion(suggestion)}
              className="w-full text-left p-4 rounded-xl bg-brand-50 hover:bg-white hover:shadow-md border border-brand-100 hover:border-brand-300 transition-all group"
            >
              <div className="flex gap-3">
                <span className="text-brand-300 font-serif text-lg font-bold group-hover:text-brand-500">0{index + 1}</span>
                <p className="text-sm text-brand-800 leading-relaxed">
                  {suggestion}
                </p>
              </div>
              <div className="mt-3 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-xs font-semibold text-brand-600 flex items-center gap-1">
                  一键生成 <i className="fa-solid fa-arrow-right"></i>
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-center p-4 bg-brand-50 rounded-xl border border-dashed border-brand-200">
           <p className="text-sm text-brand-400">请先生成一个图案，AI将为您提供多样化建议。</p>
        </div>
      )}
    </div>
  );
};

export default SuggestionPanel;
