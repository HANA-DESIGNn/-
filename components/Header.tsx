
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-brand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-white">
              <i className="fa-solid fa-layer-group"></i>
            </div>
            <h1 className="text-xl font-serif font-bold text-brand-900 tracking-tight">
              智绘家纺 <span className="text-brand-500 text-lg font-sans font-normal ml-1">TextileGenie</span>
            </h1>
          </div>
          <div className="flex items-center gap-4">
             <a href="#" className="text-sm font-medium text-brand-600 hover:text-brand-800 transition-colors">
               使用指南
             </a>
             <div className="h-4 w-px bg-brand-300"></div>
             <div className="text-xs text-brand-400 font-mono">
               Gemini 2.5 驱动
             </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
