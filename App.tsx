
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { generateQuizData, refineQuizWithChat } from './services/geminiService';
import { BlooketQuestion, GeneratorConfig, ChatMessage, AppTheme } from './types';
import Button from './components/Button';
import { 
  Download, 
  Sparkles, 
  RefreshCcw, 
  Plus, 
  Trash2, 
  FileSpreadsheet,
  AlertCircle,
  MessageSquare,
  Send,
  X,
  Target,
  Crown,
  Palette,
  CheckCircle2,
  Cloud,
  Upload,
  Image as ImageIcon,
  RotateCcw,
  Languages
} from 'lucide-react';

const App: React.FC = () => {
  const [config, setConfig] = useState<GeneratorConfig>({
    topic: '',
    count: 10,
    difficulty: 'medium',
    audience: 'Middle School Students',
    language: 'Vietnamese'
  });
  
  const [questions, setQuestions] = useState<BlooketQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  
  // Theme state with localStorage persistence
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem('blookmaster_theme');
      return (saved as AppTheme) || 'imperial';
    } catch {
      return 'imperial';
    }
  });
  
  const [customBg, setCustomBg] = useState<string | null>(() => {
    try {
      return localStorage.getItem('blookmaster_customBg');
    } catch {
      return null;
    }
  });

  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isBgProcessing, setIsBgProcessing] = useState(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory]);

  // Persist theme choice
  useEffect(() => {
    try {
      localStorage.setItem('blookmaster_theme', theme);
    } catch (e) {
      console.warn("Failed to save theme to localStorage", e);
    }
  }, [theme]);

  // Persist custom background
  useEffect(() => {
    try {
      if (customBg) {
        localStorage.setItem('blookmaster_customBg', customBg);
      } else {
        localStorage.removeItem('blookmaster_customBg');
      }
    } catch (e) {
      console.error("Storage limit exceeded. Background might not persist.", e);
      setError("Ảnh quá lớn để lưu trữ lâu dài. Hãy thử ảnh nhỏ hơn.");
    }
  }, [customBg]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = '44px';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = Math.min(scrollHeight, 150) + 'px';
    }
  }, [userInput]);

  const handleGenerate = async () => {
    if (!config.topic.trim()) {
      setError("Hãy nhập chủ đề trước!");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    try {
      const data = await generateQuizData(config);
      setQuestions(data);
      const welcomeMsg = config.language === 'Vietnamese' 
        ? `Chào mừng đến với Blookmaster. Tôi đã tạo xong ${data.length} câu hỏi về ${config.topic}. Bạn muốn tinh chỉnh gì không?`
        : `Welcome to Blookmaster. I've created ${data.length} questions about ${config.topic}. Would you like to refine anything?`;
      setChatHistory([{ role: 'model', text: welcomeMsg }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChatSubmit = async (e?: React.FormEvent | React.KeyboardEvent) => {
    if (e) e.preventDefault();
    if (!userInput.trim() || isChatLoading) return;

    const userMessage = userInput;
    setUserInput('');
    setChatHistory(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsChatLoading(true);

    try {
      const { updatedQuestions, aiResponse } = await refineQuizWithChat(questions, userMessage, chatHistory, config.language);
      
      const match = aiResponse.match(/question #?(\d+)/i);
      if (match) {
        const qNum = parseInt(match[1]) - 1;
        if (qNum >= 0 && qNum < updatedQuestions.length) {
          setHighlightedIndex(qNum);
          const el = document.getElementById(`question-${qNum}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => setHighlightedIndex(null), 3000);
        }
      }

      setQuestions(updatedQuestions);
      setChatHistory(prev => [...prev, { role: 'model', text: aiResponse }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { role: 'model', text: config.language === 'Vietnamese' ? "Xin lỗi, tôi gặp sự cố." : "Sorry, I encountered an issue." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleChatSubmit();
    }
  };

  // Image processing to ensure it works with browser memory/storage limits
  const handleCustomBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsBgProcessing(true);
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Resize if too large (max 1920px width/height)
          const MAX_SIZE = 1920;
          if (width > MAX_SIZE || height > MAX_SIZE) {
            if (width > height) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            } else {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          // Compress to JPEG for smaller storage footprint
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          setCustomBg(dataUrl);
          setTheme('custom');
          setIsBgProcessing(false);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const resetCustomBg = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomBg(null);
    if (theme === 'custom') setTheme('imperial');
  };

  const exportToCSV = useCallback(() => {
    if (questions.length === 0) return;

    // Dòng 1: Tiêu đề Template (Theo đúng mẫu ảnh)
    const row1 = ["Blooket Import Template", "", "", "", "", "", "", ""];

    // Dòng 2: Các cột tiêu đề chính xác (Theo đúng mẫu ảnh)
    const row2 = [
      "Question #",
      "Question Text",
      "Answer 1",
      "Answer 2",
      "Answer 3 (Optional)",
      "Answer 4 (Optional)",
      "Time Limit (sec) (Max: 300 seconds)",
      "Correct Answer(s) (Only include Answer #)"
    ];

    // Các dòng dữ liệu
    const dataRows = questions.map((q, idx) => [
      idx + 1, // Question #
      `"${q.question.replace(/"/g, '""')}"`, // Question Text
      `"${q.answer1.replace(/"/g, '""')}"`, // Answer 1
      `"${q.answer2.replace(/"/g, '""')}"`, // Answer 2
      `"${q.answer3.replace(/"/g, '""')}"`, // Answer 3
      `"${q.answer4.replace(/"/g, '""')}"`, // Answer 4
      q.timeLimit, // Time Limit
      q.correctAnswer // Correct Answer
    ]);
    
    // Thêm Byte Order Mark (BOM) và gộp nội dung
    const csvContent = "\ufeff" + [
      row1.join(','),
      row2.join(','),
      ...dataRows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `blooket_template_${config.topic.toLowerCase().replace(/\s+/g, '_') || 'quiz'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [questions, config.topic]);

  const updateQuestion = (index: number, field: keyof BlooketQuestion, value: string | number) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    setQuestions(updated);
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const addEmptyQuestion = () => {
    setQuestions([...questions, {
      question: '',
      answer1: '',
      answer2: '',
      answer3: '',
      answer4: '',
      timeLimit: 20,
      correctAnswer: 1
    }]);
  };

  const themeStyles = {
    imperial: {
      bgClass: "theme-imperial-bg",
      panel: "glass-panel",
      header: "bg-neutral-900/80 border-amber-900/30",
      accent: "text-amber-400",
      goldText: "bg-gradient-to-r from-amber-500 via-amber-200 to-amber-500 bg-clip-text text-transparent",
      text: "text-neutral-100"
    },
    neko: {
      bgClass: "theme-neko-bg",
      panel: "light-glass-panel shadow-2xl",
      header: "bg-white/30 backdrop-blur-xl border-white/40",
      accent: "text-sky-700",
      goldText: "text-sky-800",
      text: "text-sky-950"
    },
    material: {
      bgClass: "theme-material-bg",
      panel: "bg-white border-neutral-200 shadow-lg",
      header: "bg-white border-b border-neutral-200 shadow-sm",
      accent: "text-blue-600",
      goldText: "text-neutral-800",
      text: "text-neutral-900"
    },
    midnight: {
      bgClass: "theme-midnight-bg",
      panel: "glass-panel border-slate-800",
      header: "bg-slate-900 border-slate-800 shadow-lg",
      accent: "text-cyan-400",
      goldText: "text-cyan-100",
      text: "text-slate-100"
    },
    custom: {
      bgClass: "", 
      panel: "glass-panel",
      header: "bg-black/50 backdrop-blur-md border-white/10",
      accent: "text-amber-400",
      goldText: "text-white",
      text: "text-white"
    }
  };

  const s = themeStyles[theme];

  return (
    <div className={`min-h-screen relative flex flex-col transition-all duration-700 ${s.text}`}>
      
      {/* Background Layer */}
      <div 
        className={`app-bg ${s.bgClass}`} 
        style={theme === 'custom' && customBg ? { backgroundImage: `url(${customBg})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
      />

      {/* Header */}
      <header className={`${s.header} px-6 py-4 sticky top-0 z-40 transition-all`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 ${theme === 'imperial' ? 'bg-gradient-to-br from-amber-600 to-amber-400' : 'bg-amber-500'} rounded-xl flex items-center justify-center text-neutral-950 shadow-lg`}>
              {theme === 'neko' ? <Cloud size={24} /> : <Crown size={24} />}
            </div>
            <div>
              <h1 className={`text-2xl font-black leading-tight tracking-tight uppercase italic ${s.goldText}`}>
                Blookmaster
              </h1>
              <p className="text-[10px] opacity-70 font-bold tracking-[0.2em] uppercase">The Sovereign of Quiz Building</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => setIsThemeModalOpen(true)} variant="secondary" className="border-neutral-700/50">
              <Palette size={18} />
              Chỉnh giao diện
            </Button>
            <Button onClick={() => setIsChatOpen(!isChatOpen)} variant="secondary" className={isChatOpen ? 'border-amber-500/50 text-amber-400' : ''}>
              <MessageSquare size={18} />
              {isChatOpen ? 'Đóng AI' : 'Trợ lý AI'}
            </Button>
            {questions.length > 0 && (
              <Button onClick={exportToCSV} variant="gold">
                <Download size={18} /> Xuất file
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex max-w-[1600px] mx-auto w-full p-6 gap-8 relative">
        <div className={`flex-1 transition-all duration-500 ${isChatOpen ? 'pr-[400px]' : ''}`}>
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
            {/* Sidebar */}
            <aside className="xl:col-span-1 space-y-6">
              <div className={`${s.panel} p-6 rounded-3xl space-y-5 sticky top-24`}>
                <h2 className={`text-lg font-bold flex items-center gap-2 ${s.accent}`}>
                  <RefreshCcw size={18} />
                  Bảng điều khiển
                </h2>
                
                <div className="space-y-4">
                  {/* Language Selector */}
                  <div>
                    <label className="block text-xs font-bold opacity-60 uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Languages size={14} /> Ngôn ngữ Quiz
                    </label>
                    <div className={`flex p-1 rounded-xl border ${theme === 'material' ? 'bg-neutral-100 border-neutral-200' : 'bg-neutral-800/50 border-white/10'}`}>
                      <button 
                        onClick={() => setConfig({...config, language: 'Vietnamese'})}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${config.language === 'Vietnamese' ? 'bg-amber-500 text-neutral-900 shadow-md' : 'opacity-50 hover:opacity-100'}`}
                      >
                        Tiếng Việt
                      </button>
                      <button 
                        onClick={() => setConfig({...config, language: 'English'})}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${config.language === 'English' ? 'bg-amber-500 text-neutral-900 shadow-md' : 'opacity-50 hover:opacity-100'}`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold opacity-60 uppercase tracking-widest mb-1.5">Chủ đề</label>
                    <input 
                      type="text" 
                      className={`w-full px-4 py-2.5 rounded-xl border ${theme === 'material' ? 'bg-white border-neutral-300' : 'bg-neutral-800/50 border-white/10'} outline-none focus:ring-2 focus:ring-amber-500`}
                      placeholder={config.language === 'Vietnamese' ? "vd: Lịch sử Thế giới" : "e.g: World History"}
                      value={config.topic}
                      onChange={(e) => setConfig({...config, topic: e.target.value})}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold opacity-60 uppercase tracking-widest mb-1.5">Số câu</label>
                      <input 
                        type="number" min="1" max="50"
                        className={`w-full px-4 py-2.5 rounded-xl border ${theme === 'material' ? 'bg-white border-neutral-300' : 'bg-neutral-800/50 border-white/10'} outline-none focus:ring-1 focus:ring-amber-500`}
                        value={config.count}
                        onChange={(e) => setConfig({...config, count: parseInt(e.target.value)})}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold opacity-60 uppercase tracking-widest mb-1.5">Độ khó</label>
                      <select 
                        className={`w-full px-4 py-2.5 rounded-xl border ${theme === 'material' ? 'bg-white border-neutral-300' : 'bg-neutral-800/50 border-white/10'} outline-none appearance-none cursor-pointer`}
                        value={config.difficulty}
                        onChange={(e) => setConfig({...config, difficulty: e.target.value as any})}
                      >
                        <option value="easy">{config.language === 'Vietnamese' ? "Dễ" : "Easy"}</option>
                        <option value="medium">{config.language === 'Vietnamese' ? "Vừa" : "Medium"}</option>
                        <option value="hard">{config.language === 'Vietnamese' ? "Khó" : "Hard"}</option>
                      </select>
                    </div>
                  </div>

                  {error && <div className="p-3 bg-rose-950/20 text-rose-400 rounded-xl text-sm border border-rose-900 flex gap-2"><AlertCircle size={16} />{error}</div>}

                  <Button onClick={handleGenerate} className="w-full py-4 uppercase tracking-widest" variant="gold" isLoading={isLoading}>
                    <Sparkles size={18} /> {config.language === 'Vietnamese' ? "Khởi tạo" : "Generate"}
                  </Button>
                </div>
              </div>
            </aside>

            {/* Questions area */}
            <div className="xl:col-span-3 space-y-5">
              {questions.length === 0 && !isLoading ? (
                <div className={`${s.panel} flex flex-col items-center justify-center py-40 rounded-3xl border-2 border-dashed border-white/10 opacity-60`}>
                  <FileSpreadsheet size={64} className="mb-4" />
                  <p className="text-xl font-light italic">
                    {config.language === 'Vietnamese' ? "Chưa có kiệt tác nào được tạo ra..." : "No masterpieces created yet..."}
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-center justify-between px-2">
                     <h2 className="text-xl font-bold">{config.language === 'Vietnamese' ? "Danh sách câu hỏi" : "Question List"}</h2>
                     <Button variant="secondary" onClick={addEmptyQuestion} className="h-9 px-3 text-xs border-dashed">
                      <Plus size={14} /> {config.language === 'Vietnamese' ? "Thêm thủ công" : "Manual Add"}
                    </Button>
                  </div>
                  {questions.map((q, idx) => (
                    <div 
                      key={idx} 
                      id={`question-${idx}`}
                      className={`${s.panel} rounded-3xl transition-all duration-700 overflow-hidden ${highlightedIndex === idx ? 'ring-4 ring-amber-500/30 scale-[1.01]' : ''}`}
                    >
                      <div className="bg-black/10 px-5 py-2.5 flex items-center justify-between border-b border-white/10">
                        <span className="text-[10px] font-black opacity-40 tracking-[0.3em] uppercase">
                          {config.language === 'Vietnamese' ? `Câu {idx + 1}` : `Question {idx + 1}`}
                        </span>
                        <button onClick={() => removeQuestion(idx)} className="opacity-40 hover:opacity-100 hover:text-rose-500 transition-all"><Trash2 size={16}/></button>
                      </div>
                      <div className="p-6 space-y-6">
                        <textarea 
                          rows={1}
                          className="w-full text-xl font-bold bg-transparent border-none outline-none placeholder:opacity-30 resize-none overflow-hidden"
                          value={q.question}
                          placeholder={config.language === 'Vietnamese' ? "Nhập câu hỏi của bạn..." : "Enter your question..."}
                          onInput={(e) => {
                             const target = e.target as HTMLTextAreaElement;
                             target.style.height = 'auto';
                             target.style.height = target.scrollHeight + 'px';
                          }}
                          onChange={(e) => updateQuestion(idx, 'question', e.target.value)}
                        />
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {[1, 2, 3, 4].map(num => (
                            <div key={num} className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all ${q.correctAnswer === num ? 'border-amber-500 bg-amber-500/10' : 'border-white/5 hover:border-white/20'}`}>
                              <button 
                                onClick={() => updateQuestion(idx, 'correctAnswer', num)}
                                className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm transition-all ${q.correctAnswer === num ? 'bg-amber-500 text-neutral-900 scale-110 shadow-lg' : 'bg-white/5 opacity-50'}`}
                              >
                                {num}
                              </button>
                              <input 
                                className="flex-1 bg-transparent border-none outline-none text-sm placeholder:opacity-20"
                                value={(q as any)[`answer${num}`]}
                                placeholder={config.language === 'Vietnamese' ? `Đáp án ${num}` : `Answer ${num}`}
                                onChange={(e) => updateQuestion(idx, `answer${num}` as any, e.target.value)}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* AI Chat Sidebar */}
        <aside className={`fixed right-0 top-[73px] bottom-0 w-[400px] ${s.panel} border-l border-white/10 flex flex-col transition-transform duration-700 cubic-bezier(0.4, 0, 0.2, 1) transform z-30 ${isChatOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="p-5 border-b border-white/10 flex items-center justify-between bg-black/20">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-amber-500/20 rounded-lg flex items-center justify-center text-amber-500 border border-amber-500/30">
                <Target size={18} />
              </div>
              <h3 className="font-bold uppercase text-xs italic">Blook Master AI</h3>
            </div>
            <button onClick={() => setIsChatOpen(false)} className="opacity-50 hover:opacity-100 hover:text-amber-500 transition-all"><X size={22}/></button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {chatHistory.length === 0 && (
              <div className="text-center py-16 px-6 space-y-4 opacity-30">
                <MessageSquare size={32} className="mx-auto text-amber-500" />
                <p className="text-xs font-bold uppercase tracking-widest">{config.language === 'Vietnamese' ? "Trợ lý Master" : "Master Assistant"}</p>
                <p className="text-xs italic leading-relaxed">
                  {config.language === 'Vietnamese' 
                    ? "Hãy yêu cầu tôi chỉnh sửa câu hỏi hoặc kiểm tra kiến thức của bạn." 
                    : "Ask me to refine questions or test your knowledge."}
                </p>
              </div>
            )}
            {chatHistory.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-3 duration-500`}>
                <div className={`max-w-[90%] rounded-2xl px-5 py-3.5 text-sm shadow-xl whitespace-pre-wrap leading-relaxed ${
                  msg.role === 'user' 
                  ? 'bg-amber-500 text-neutral-900 font-bold rounded-br-none' 
                  : 'bg-white/10 backdrop-blur-md rounded-bl-none border border-white/10'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {isChatLoading && (
              <div className="flex justify-start">
                <div className="bg-white/5 border border-white/10 rounded-2xl px-5 py-3.5 shadow-xl rounded-bl-none">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 bg-amber-500/50 rounded-full animate-pulse"></div>
                    <div className="w-2 h-2 bg-amber-500/50 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                    <div className="w-2 h-2 bg-amber-500/50 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-5 border-t border-white/10 bg-black/10">
            <div className="relative flex items-end gap-3 bg-white/5 p-2 rounded-2xl border border-white/10 focus-within:border-amber-500/50 transition-colors">
              <textarea 
                ref={textareaRef}
                placeholder={config.language === 'Vietnamese' ? "Nhắn tin cho Master..." : "Message Master..."}
                className="flex-1 px-3 py-2 bg-transparent text-sm border-none outline-none transition-all resize-none min-h-[44px] placeholder:opacity-30"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button 
                type="button" 
                onClick={() => handleChatSubmit()}
                disabled={!userInput.trim() || isChatLoading}
                className="shrink-0 w-11 h-11 bg-amber-500 text-neutral-950 rounded-xl flex items-center justify-center hover:bg-amber-400 disabled:opacity-30 transition-all shadow-lg"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </aside>
      </main>

      {/* Theme Selection Modal */}
      {isThemeModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsThemeModalOpen(false)}></div>
          <div className="relative w-full max-w-lg glass-panel p-8 rounded-[2rem] shadow-2xl border border-white/10 animate-in zoom-in-95 duration-300 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-black italic flex items-center gap-3">
                <Palette className="text-amber-500" />
                Edit Theme
              </h2>
              <button onClick={() => setIsThemeModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-all">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-8">
              {/* Presets */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-widest opacity-40 mb-4">Preset Styles</h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { id: 'imperial', name: 'Imperial Dark', color: 'bg-neutral-900 border-amber-500/50' },
                    { id: 'neko', name: 'Neko Sky', color: 'bg-sky-400 border-white/50' },
                    { id: 'material', name: 'Material Soft', color: 'bg-white border-neutral-200' },
                    { id: 'midnight', name: 'Deep Midnight', color: 'bg-slate-900 border-slate-700' }
                  ].map(t => (
                    <button 
                      key={t.id}
                      onClick={() => setTheme(t.id as AppTheme)}
                      className={`relative group p-4 rounded-2xl border-2 flex items-center gap-3 transition-all ${theme === t.id ? 'border-amber-500 bg-amber-500/10' : 'border-white/5 hover:border-white/20 bg-white/5'}`}
                    >
                      <div className={`w-8 h-8 rounded-lg ${t.color} shrink-0`}></div>
                      <span className="font-bold text-sm">{t.name}</span>
                      {theme === t.id && <CheckCircle2 size={16} className="absolute right-4 text-amber-500" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Image Upload */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-widest opacity-40 mb-4 flex justify-between">
                  Custom Background
                  {customBg && (
                    <button onClick={resetCustomBg} className="text-rose-400 hover:text-rose-300 flex items-center gap-1 normal-case font-bold">
                      <RotateCcw size={12} /> {config.language === 'Vietnamese' ? "Xóa ảnh" : "Remove Image"}
                    </button>
                  )}
                </h3>
                <div 
                  onClick={() => !isBgProcessing && fileInputRef.current?.click()}
                  className={`relative group p-8 rounded-[2rem] border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-3 ${theme === 'custom' ? 'border-amber-500 bg-amber-500/10' : 'border-white/10 hover:border-white/30 bg-white/5'} ${isBgProcessing ? 'opacity-50 cursor-wait' : ''}`}
                >
                  {customBg ? (
                    <div className="absolute inset-0 rounded-[2rem] overflow-hidden">
                      <img src={customBg} className="w-full h-full object-cover opacity-20" alt="Preview" />
                    </div>
                  ) : null}
                  <div className="relative z-10 w-12 h-12 bg-amber-500/20 text-amber-500 rounded-2xl flex items-center justify-center shadow-lg">
                    {isBgProcessing ? <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div> : <Upload size={24} />}
                  </div>
                  <div className="relative z-10 text-center">
                    <p className="font-black text-sm uppercase tracking-widest">
                      {isBgProcessing 
                        ? (config.language === 'Vietnamese' ? "Đang xử lý..." : "Processing...") 
                        : (config.language === 'Vietnamese' ? "Tải ảnh lên" : "Upload Image")}
                    </p>
                    <p className="text-xs opacity-50 mt-1">{config.language === 'Vietnamese' ? "Hỗ trợ JPG, PNG (tự động nén)" : "Supports JPG, PNG (auto-compressed)"}</p>
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleCustomBgUpload} />
                </div>
              </div>

              <Button onClick={() => setIsThemeModalOpen(false)} variant="gold" className="w-full py-4 uppercase font-black tracking-[0.2em]">
                {config.language === 'Vietnamese' ? "Hoàn thành" : "Finish"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Intro splash */}
      {showIntro && (
        <div className={`fixed inset-0 bg-neutral-950 z-[200] flex items-center justify-center px-6 transition-all duration-700 ${!showIntro ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100'}`}>
          <div className="max-w-xl w-full text-center space-y-12 animate-in fade-in zoom-in duration-700">
             <div className="space-y-4">
                <div className="w-24 h-24 bg-amber-500 rounded-3xl flex items-center justify-center mx-auto mb-10 shadow-2xl shadow-amber-500/30 transition-transform active:scale-95 cursor-pointer">
                  <Crown size={54} className="text-neutral-950" />
                </div>
                <h2 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-amber-100 to-amber-600 tracking-tight leading-tight italic">
                  {config.language === 'Vietnamese' ? "\"Mệt mỏi với việc phải làm blooket?\"" : "\"Tired of making Blooket quizzes?\""}
                </h2>
                <p className="text-xl md:text-2xl font-medium text-neutral-400">
                  {config.language === 'Vietnamese' ? "Hãy để " : "Let "}
                  <span className="text-amber-400 font-bold italic tracking-tighter">Blookmaster</span>
                  {config.language === 'Vietnamese' ? " làm cho bạn!" : " do it for you!"}
                </p>
             </div>
             
             <div className="flex flex-col items-center gap-6">
                <button 
                  onClick={() => setShowIntro(false)}
                  className="px-12 py-5 bg-amber-500 text-neutral-950 font-black rounded-2xl text-lg uppercase tracking-widest shadow-[0_0_30px_rgba(245,158,11,0.3)] hover:scale-105 transition-all active:scale-95 border border-amber-200"
                >
                  {config.language === 'Vietnamese' ? "Bắt đầu ngay" : "Start Now"}
                </button>
                <p className="opacity-30 text-[10px] uppercase font-bold tracking-[0.5em]">The Sovereign Builder</p>
             </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;
