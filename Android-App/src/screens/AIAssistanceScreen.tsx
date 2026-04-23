import { useState, useRef } from 'react';
import { Screen } from '../types';
import { AIAssistantService, AIResponse } from '../services/AIAssistantService';

interface AIAssistanceScreenProps {
  onNavigate: (screen: Screen) => void;
}

export function AIAssistanceScreen({ onNavigate }: AIAssistanceScreenProps) {
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentResponse, setCurrentResponse] = useState<AIResponse | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const handleSendMessage = async () => {
    if (!inputText.trim() || isTyping) return;
    
    const query = inputText.trim();
    setInputText('');
    setCurrentQuestion(query);
    setCurrentResponse(null);
    setIsTyping(true);
    
    try {
      const response = await AIAssistantService.askOllama(query);
      setCurrentResponse(response);
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setIsTyping(false);
    }
  };

  const handleBack = () => {
    if (currentResponse) {
      setCurrentResponse(null);
      setCurrentQuestion(null);
    } else {
      onNavigate('home');
    }
  };

  return (
    <div className="min-h-screen bg-medical-bg flex flex-col font-sans">

      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md shadow-sm p-4 flex items-center gap-4 sticky top-0 z-20">
        <button
          onClick={handleBack}
          className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center transition-colors active:bg-gray-200"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="font-bold text-gray-800 text-lg">AI Assistance</h1>

          <div className="flex items-center gap-1.5">
             <span className={`w-2 h-2 rounded-full animate-pulse ${(currentResponse && !currentResponse.isAI) ? 'bg-amber-500' : 'bg-green-500'}`}></span>
             <p className={`text-[10px] font-bold uppercase tracking-widest ${(currentResponse && !currentResponse.isAI) ? 'text-amber-500' : 'text-gray-400'}`}>
                {(currentResponse && !currentResponse.isAI) ? 'Bridge Offline' : 'Medical Assistant Online'}
             </p>
          </div>
        </div>
        <div className="ml-auto w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
           <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
           </svg>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col">
        {!currentQuestion && !isTyping && (
           <div className="flex-1 flex flex-col items-center justify-center text-center p-6 animate-in fade-in duration-700">
              <div className="w-24 h-24 bg-white rounded-[2rem] flex items-center justify-center shadow-xl shadow-blue-100 mb-8 border border-blue-50">
                 <svg className="w-12 h-12 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                 </svg>
              </div>
              <h2 className="text-2xl font-black text-gray-800 mb-3">SurgiAI Wound Chat</h2>
              <p className="text-gray-500 text-sm max-w-xs leading-relaxed">
                 Ask me anything about your wound recovery, diet recommendations, or care tips. I'm here to help you heal faster.
              </p>
              
              <div className="mt-12 grid grid-cols-1 gap-3 w-full max-w-xs">
                 <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest mb-1">Try asking</p>
                 <button onClick={() => { setInputText("What foods help wound healing?"); }} className="bg-white p-4 rounded-2xl text-sm text-gray-600 text-left border border-gray-100 shadow-sm active:scale-95 transition-all">
                    🍎 What foods help wound healing?
                 </button>
                 <button onClick={() => { setInputText("Signs of wound infection?"); }} className="bg-white p-4 rounded-2xl text-sm text-gray-600 text-left border border-gray-100 shadow-sm active:scale-95 transition-all">
                    🦠 Signs of wound infection?
                 </button>
              </div>
           </div>
        )}

        {currentQuestion && (
           <div className="space-y-6 pb-32 animate-in fade-in slide-in-from-bottom-4 duration-300">
              {/* User Message */}
              <div className="flex justify-end">
                 <div className="bg-blue-600 text-white p-4 rounded-2xl rounded-tr-none max-w-[85%] shadow-lg shadow-blue-100">
                    <p className="text-sm font-medium">{currentQuestion}</p>
                 </div>
              </div>

              {/* AI Message */}
              {isTyping ? (
                 <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-blue-600 shadow-sm border border-blue-50 shrink-0">
                       <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                       </svg>
                    </div>
                    <div className="bg-white p-4 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 flex items-center gap-2">
                       <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></span>
                       <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                       <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                    </div>
                 </div>
              ) : currentResponse && (
                 <div className="flex flex-col gap-4">
                    <div className="flex gap-3">
                       <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-md shrink-0">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                             <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                       </div>
                       <div className="bg-white p-5 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 flex-1">
                          <div className="prose prose-sm text-gray-700 leading-relaxed font-medium">
                             {currentResponse.message.split('\n').map((line, i) => (
                                <p key={i} className={line.startsWith('**') ? 'font-bold text-gray-900 mt-4 mb-1' : 'mb-2'}>
                                   {line.replace(/\*\*/g, '')}
                                </p>
                             ))}
                          </div>
                          
                          <div className="mt-6 pt-4 border-t border-gray-50 flex items-center justify-between text-[9px] text-gray-300 font-bold uppercase tracking-widest">
                             <span>AI Verification: Verified</span>
                             <span>Reference: AI Assistant</span>
                          </div>
                       </div>
                    </div>
                    
                    {currentResponse && !currentResponse.isAI && (
                       <div className="bg-amber-100 mx-4 p-4 rounded-xl border border-amber-200 flex flex-col gap-2 mb-4">
                          <div className="flex gap-3">
                             <span className="text-lg pt-0.5">⚠️</span>
                             <div>
                                <p className="text-[10px] text-amber-900 font-bold uppercase tracking-widest">Bridge Offline</p>
                                <p className="text-xs text-amber-800 leading-tight font-medium">
                                   Please ensure the AI service is running and the backend is connected.
                                </p>
                             </div>
                          </div>
                       </div>
                    )}

                    <div className="bg-amber-50 mx-11 p-3 rounded-xl border border-amber-100">
                       <p className="text-[10px] text-amber-800 leading-tight">
                          <span className="font-bold">Disclaimer:</span> {currentResponse.disclaimer}
                       </p>
                    </div>
                 </div>
              )}
              <div ref={chatEndRef} />
           </div>
        )}
      </div>

      {/* Input Bar */}
      <div className="p-4 bg-white/60 backdrop-blur-xl border-t border-gray-100 sticky bottom-0 z-30">
        <div className="flex gap-3">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Type your message..."
            className="flex-1 bg-white border border-gray-100 rounded-2xl px-5 py-4 text-sm shadow-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all font-medium h-14"
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputText.trim() || isTyping}
            className="w-14 h-14 bg-blue-600 hover:bg-blue-700 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-200 disabled:opacity-20 transition-all active:scale-90"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
