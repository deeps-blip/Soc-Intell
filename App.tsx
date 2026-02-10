import React, { useState, useEffect, useRef } from 'react';
import { IndicatorType, AnalysisRequest, ReportEntry } from './types';
import { generateThreatReport } from './services/geminiService';
import { Card, Button, Badge } from './components/ui/Layouts';
import { ReportView } from './components/ReportView';
import { LOADING_MESSAGES } from './constants';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'text' | 'file'>('text');
  
  // Form State
  const [indicatorType, setIndicatorType] = useState<IndicatorType>(IndicatorType.IP_ADDRESS);
  const [indicatorValue, setIndicatorValue] = useState('');
  const [context, setContext] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // App State
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ReportEntry | null>(null);
  const [history, setHistory] = useState<ReportEntry[]>([]);
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0]);
  
  const resultsRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem('soc-history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  // Cycle loading messages
  useEffect(() => {
    let interval: number;
    if (loading) {
      let i = 0;
      interval = window.setInterval(() => {
        i = (i + 1) % LOADING_MESSAGES.length;
        setLoadingMessage(LOADING_MESSAGES[i]);
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove the data URL prefix (e.g., "data:image/png;base64,")
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (activeTab === 'text' && !indicatorValue.trim()) return;
    if (activeTab === 'file' && !selectedFile) return;

    setLoading(true);
    setReport(null);

    try {
      let request: AnalysisRequest;

      if (activeTab === 'file' && selectedFile) {
        const base64Data = await fileToBase64(selectedFile);
        request = {
          indicatorType: IndicatorType.FILE,
          indicatorValue: `File Analysis: ${selectedFile.name}`,
          context,
          fileData: base64Data,
          mimeType: selectedFile.type || 'text/plain', // Default to text if mime is missing (common for code files)
          fileName: selectedFile.name
        };
      } else {
        request = {
          indicatorType,
          indicatorValue,
          context
        };
      }

      const responseText = await generateThreatReport(request);

      const newReport: ReportEntry = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        request,
        response: responseText
      };

      setReport(newReport);
      
      // Update history
      const updatedHistory = [newReport, ...history].slice(0, 50); // Keep last 50
      setHistory(updatedHistory);
      localStorage.setItem('soc-history', JSON.stringify(updatedHistory));
    } catch (error) {
      console.error("Analysis failed", error);
      alert("Analysis failed. Please check the console for details.");
    } finally {
      setLoading(false);
      // Scroll to results
      setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  const loadFromHistory = (entry: ReportEntry) => {
    // Determine mode based on type
    if (entry.request.indicatorType === IndicatorType.FILE) {
        setActiveTab('file');
        // We can't restore the File object itself due to browser security, 
        // but we can set the text to show what was analyzed.
        setIndicatorValue(entry.request.indicatorValue); 
    } else {
        setActiveTab('text');
        setIndicatorType(entry.request.indicatorType);
        setIndicatorValue(entry.request.indicatorValue);
    }
    setContext(entry.request.context || '');
    setReport(entry);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const copyToClipboard = () => {
    if (report) {
        navigator.clipboard.writeText(report.response);
        alert("Report copied to clipboard.");
    }
  };

  const clearHistory = () => {
      if(confirm("Clear all analysis history?")) {
          setHistory([]);
          localStorage.removeItem('soc-history');
      }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col md:flex-row">
      
      {/* Sidebar - History */}
      <aside className="w-full md:w-80 bg-slate-900 border-r border-slate-800 flex flex-col h-screen sticky top-0">
        <div className="p-4 border-b border-slate-800 bg-slate-900 z-10">
          <div className="flex items-center gap-2 mb-1">
             <div className="w-3 h-3 bg-cyan-500 rounded-full animate-pulse"></div>
             <h1 className="font-bold text-xl tracking-tight text-slate-100">SOC<span className="text-cyan-500">Intell</span></h1>
          </div>
          <p className="text-xs text-slate-500 font-mono">CTI ANALYST DASHBOARD</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
            <div className="flex justify-between items-center mb-2">
                <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recent Investigations</h2>
                {history.length > 0 && (
                    <button onClick={clearHistory} className="text-xs text-red-500 hover:text-red-400">Clear</button>
                )}
            </div>
            
            {history.length === 0 && (
                <p className="text-sm text-slate-600 text-center py-8 italic">No recent analysis.</p>
            )}

            {history.map((entry) => (
                <div 
                    key={entry.id}
                    onClick={() => loadFromHistory(entry)}
                    className={`p-3 rounded border cursor-pointer transition-all hover:bg-slate-800 ${report?.id === entry.id ? 'border-cyan-500 bg-slate-800' : 'border-slate-800 bg-slate-900/50'}`}
                >
                    <div className="flex justify-between items-start mb-1">
                        <Badge variant={entry.request.indicatorType === IndicatorType.FILE ? 'yellow' : 'cyan'}>
                            {entry.request.indicatorType === IndicatorType.FILE ? 'FILE' : entry.request.indicatorType.split(' ')[0]}
                        </Badge>
                        <span className="text-xs text-slate-500 font-mono">
                            {new Date(entry.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                    </div>
                    <p className="text-sm font-mono text-slate-300 truncate">{entry.request.indicatorValue}</p>
                </div>
            ))}
        </div>
        
        <div className="p-4 border-t border-slate-800 text-xs text-slate-600 text-center">
            v1.0.0 &bull; Gemini 3 Flash
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <div className="max-w-4xl mx-auto space-y-8">
            
            {/* Input Section */}
            <Card title="New Investigation" icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>}>
                
                {/* Tabs */}
                <div className="flex space-x-4 border-b border-slate-700 mb-6">
                    <button
                        type="button"
                        onClick={() => setActiveTab('text')}
                        className={`pb-2 px-1 text-sm font-medium transition-colors border-b-2 ${activeTab === 'text' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400 hover:text-slate-300'}`}
                    >
                        Text Indicator
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('file')}
                        className={`pb-2 px-1 text-sm font-medium transition-colors border-b-2 ${activeTab === 'file' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400 hover:text-slate-300'}`}
                    >
                        File Analysis
                    </button>
                </div>

                <form onSubmit={handleAnalyze} className="space-y-6">
                    
                    {activeTab === 'text' ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn">
                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">Indicator Type</label>
                                <select 
                                    value={indicatorType}
                                    onChange={(e) => setIndicatorType(e.target.value as IndicatorType)}
                                    className="w-full bg-slate-900 border border-slate-700 rounded p-2.5 text-slate-200 focus:border-cyan-500 focus:outline-none transition-colors"
                                >
                                    {Object.values(IndicatorType).filter(t => t !== IndicatorType.FILE).map(type => (
                                        <option key={type} value={type}>{type}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">Indicator Value</label>
                                <input 
                                    type="text"
                                    value={indicatorValue}
                                    onChange={(e) => setIndicatorValue(e.target.value)}
                                    placeholder="e.g., 192.168.1.50, malicious-domain.com, a1b2c3d4..."
                                    className="w-full bg-slate-900 border border-slate-700 rounded p-2.5 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none transition-colors"
                                    required={activeTab === 'text'}
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="animate-fadeIn">
                             <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">Upload Suspicious File</label>
                             <div 
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full border-2 border-dashed border-slate-700 hover:border-cyan-500 bg-slate-900/50 hover:bg-slate-900 rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer transition-all group"
                             >
                                <input 
                                    ref={fileInputRef}
                                    type="file" 
                                    onChange={handleFileChange} 
                                    className="hidden" 
                                    accept=".txt,.log,.csv,.json,.xml,.html,.js,.ts,.py,.sh,.ps1,.pdf,image/*"
                                />
                                {selectedFile ? (
                                    <div className="text-center">
                                        <div className="w-12 h-12 bg-cyan-900/50 rounded-full flex items-center justify-center mx-auto mb-3 text-cyan-400">
                                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                        </div>
                                        <p className="text-slate-200 font-medium">{selectedFile.name}</p>
                                        <p className="text-xs text-slate-500 mt-1">{(selectedFile.size / 1024).toFixed(2)} KB &bull; {selectedFile.type || 'Unknown Type'}</p>
                                        <p className="text-xs text-cyan-500 mt-2 group-hover:underline">Click to change</p>
                                    </div>
                                ) : (
                                    <div className="text-center">
                                        <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-400 group-hover:text-cyan-400 transition-colors">
                                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                                        </div>
                                        <p className="text-slate-300 font-medium">Click to upload analysis target</p>
                                        <p className="text-xs text-slate-500 mt-2">Supported: Logs, Scripts (py, js, ps1), PDF, Images</p>
                                    </div>
                                )}
                             </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">Additional Context (Optional)</label>
                        <textarea 
                            value={context}
                            onChange={(e) => setContext(e.target.value)}
                            placeholder={activeTab === 'file' ? "Describe where this file was found (e.g., email attachment, temp directory)..." : "Source of indicator, observed behavior, internal ticket ID..."}
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2.5 text-slate-200 focus:border-cyan-500 focus:outline-none transition-colors min-h-[80px]"
                        />
                    </div>

                    <div className="flex justify-end pt-2">
                        <Button type="submit" disabled={loading || (activeTab === 'file' && !selectedFile)} className="w-full md:w-auto">
                            {loading ? (
                                <>
                                   <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                   Analyzing Target...
                                </>
                            ) : (
                                activeTab === 'file' ? "Rate Malicious Level" : "Generate Intelligence Report"
                            )}
                        </Button>
                    </div>
                </form>
            </Card>

            {/* Loading Overlay */}
            {loading && (
                <div className="flex flex-col items-center justify-center py-12 space-y-4 animate-fadeIn">
                    <div className="relative w-16 h-16">
                        <div className="absolute top-0 left-0 w-full h-full border-4 border-slate-700 rounded-full"></div>
                        <div className="absolute top-0 left-0 w-full h-full border-4 border-cyan-500 rounded-full animate-spin border-t-transparent"></div>
                    </div>
                    <p className="text-cyan-400 font-mono text-sm animate-pulse">{loadingMessage}</p>
                </div>
            )}

            {/* Results Section */}
            {!loading && report && (
                <div ref={resultsRef} className="animate-fadeInUp">
                    <Card className="relative border-t-4 border-t-cyan-500">
                        <div className="absolute top-4 right-4 flex gap-2">
                            <button 
                                onClick={copyToClipboard}
                                className="p-2 text-slate-400 hover:text-cyan-400 transition-colors bg-slate-900 border border-slate-700 rounded"
                                title="Copy Report"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                            </button>
                        </div>
                        
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-3">
                                <span className="text-cyan-500">#</span> 
                                Analysis Result
                            </h2>
                            <div className="flex items-center gap-4 mt-2 text-sm text-slate-400 font-mono">
                                <span>{report.request.indicatorValue}</span>
                                <span className="text-slate-600">|</span>
                                <span>{new Date(report.timestamp).toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="bg-slate-950 p-6 rounded-lg border border-slate-800 shadow-inner">
                            <ReportView report={report.response} />
                        </div>
                    </Card>
                </div>
            )}
            
        </div>
      </main>
    </div>
  );
};

export default App;