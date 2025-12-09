
import React, { useState, Component, ErrorInfo } from 'react';
import Header from './components/Header';
import DesignInput from './components/DesignInput';
import PatternViewer from './components/PatternViewer';
import MockupGenerator from './components/MockupGenerator';
import SuggestionPanel from './components/SuggestionPanel';
import { generateDesign, analyzePatternAndSuggest } from './services/geminiService';
import { GeneratedImage, DesignMode, PatternState } from './types';
import { v4 as uuidv4 } from 'uuid';

// Error Boundary Component
class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-brand-50 flex-col gap-4 text-center p-4">
           <i className="fa-solid fa-bug text-4xl text-brand-400"></i>
           <h2 className="text-xl font-bold text-brand-900">页面遇到了一点小问题</h2>
           <button 
             onClick={() => window.location.reload()} 
             className="px-4 py-2 bg-brand-800 text-white rounded-lg hover:bg-brand-900"
           >
             刷新重试
           </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const [state, setState] = useState<PatternState>({
    currentPattern: null,
    history: [],
    isGenerating: false,
    suggestions: [],
    isAnalyzing: false,
    error: null,
  });

  const [activePrompt, setActivePrompt] = useState<string>('');

  const performGeneration = async (prompt: string, mode: DesignMode, referenceImage?: string) => {
    // Prevent double submission
    if (state.isGenerating) return;

    setState(prev => ({ ...prev, isGenerating: true, error: null, suggestions: [] }));
    setActivePrompt(prompt); 
    
    try {
      // 1. Generate the Image
      const imageUrl = await generateDesign(prompt, mode, referenceImage);
      
      const newDesign: GeneratedImage = {
        id: uuidv4(),
        url: imageUrl,
        prompt: prompt,
        type: mode === DesignMode.PATTERN ? 'pattern' : 'element',
        timestamp: Date.now(),
        referenceImage
      };

      // 2. Update State with Image
      setState(prev => ({
        ...prev,
        currentPattern: newDesign,
        history: [newDesign, ...prev.history],
        isAnalyzing: true // Start analysis
      }));

      // 3. Trigger suggestion analysis (Fail-safe)
      analyzePatternAndSuggest(imageUrl)
        .then(suggestions => {
          setState(prev => ({ ...prev, suggestions, isAnalyzing: false }));
        })
        .catch(err => {
          console.warn("Suggestion analysis failed silent", err);
          setState(prev => ({ ...prev, isAnalyzing: false }));
        });

    } catch (error: any) {
      console.error("Generation failed:", error);
      setState(prev => ({
        ...prev,
        error: error.message || "抱歉，生成失败，请稍后重试。",
      }));
    } finally {
      // Ensure loading state is turned off
      setState(prev => ({ ...prev, isGenerating: false }));
    }
  };

  const handleGenerate = (prompt: string, mode: DesignMode, referenceImage?: string) => {
    performGeneration(prompt, mode, referenceImage);
  };

  const handleSelectHistory = (item: GeneratedImage) => {
    setState(prev => ({ ...prev, currentPattern: item, suggestions: [], error: null }));
    setActivePrompt(item.prompt);
    
    setState(prev => ({ ...prev, isAnalyzing: true }));
    analyzePatternAndSuggest(item.url)
      .then(suggestions => {
        setState(prev => ({ ...prev, suggestions, isAnalyzing: false }));
      })
      .catch(() => {
        setState(prev => ({ ...prev, isAnalyzing: false }));
      });
  };

  const handleGenerateSimilar = (prompt: string) => {
    const refImage = state.currentPattern?.referenceImage || state.currentPattern?.url;
    performGeneration(prompt, state.currentPattern?.type === 'element' ? DesignMode.ELEMENT : DesignMode.PATTERN, refImage);
  };

  const handleApplySuggestion = (suggestion: string) => {
    const basePrompt = state.currentPattern?.prompt || "";
    const newPrompt = `${basePrompt}。设计变体：${suggestion}`;
    performGeneration(newPrompt, DesignMode.PATTERN, state.currentPattern?.url); 
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen pb-20 bg-brand-50">
        <Header />
        
        <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          
          {state.error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center justify-between animate-fadeIn">
              <div className="flex items-center gap-3">
                <i className="fa-solid fa-circle-exclamation"></i>
                {state.error}
              </div>
              <button onClick={() => setState(prev => ({...prev, error: null}))} className="text-red-400 hover:text-red-700">
                <i className="fa-solid fa-times"></i>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-8rem)]">
            
            {/* Left Column: Input (3 cols) */}
            <div className="lg:col-span-3 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
              <DesignInput 
                onGenerate={handleGenerate} 
                isGenerating={state.isGenerating} 
                initialPrompt={activePrompt}
              />

              {/* History */}
              {state.history.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm p-6 border border-brand-200">
                  <h3 className="font-serif font-bold text-brand-900 mb-4">历史记录</h3>
                  <div className="grid grid-cols-3 gap-2">
                      {state.history.map(item => (
                        <button 
                          key={item.id}
                          onClick={() => handleSelectHistory(item)}
                          className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${state.currentPattern?.id === item.id ? 'border-brand-600 ring-2 ring-brand-200' : 'border-transparent hover:border-brand-300'}`}
                        >
                          <img src={item.url} alt="Thumbnail" className="w-full h-full object-cover" />
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* Center Column: Visualization (6 cols) */}
            <div className="lg:col-span-6 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
              {/* Pattern View */}
              <div className="min-h-[500px] flex-1">
                <PatternViewer 
                  pattern={state.currentPattern} 
                  onGenerateSimilar={handleGenerateSimilar}
                />
              </div>

              {/* Mockup View */}
              {state.currentPattern && (
                <MockupGenerator pattern={state.currentPattern} />
              )}
            </div>

            {/* Right Column: AI Advisor (3 cols) */}
            <div className="lg:col-span-3 h-full overflow-y-auto">
              <SuggestionPanel 
                suggestions={state.suggestions} 
                isLoading={state.isAnalyzing}
                onApplySuggestion={handleApplySuggestion}
              />
            </div>

          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
}

export default App;
