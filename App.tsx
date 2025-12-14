import React, { useState } from 'react';
import { AppMode, AgentPersona, TranscriptItem, SessionReport } from './types';
import AdminPanel from './components/AdminPanel';
import LiveSession from './components/LiveSession';
import ReportView from './components/ReportView';
import { generateReport } from './services/geminiService';
import { Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.ADMIN);
  const [currentPersona, setCurrentPersona] = useState<AgentPersona | null>(null);
  const [report, setReport] = useState<SessionReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleStartSession = (persona: AgentPersona) => {
    setCurrentPersona(persona);
    setMode(AppMode.SESSION);
    setError(null);
  };

  const handleEndSession = async (transcripts: TranscriptItem[]) => {
    if (!currentPersona) return;
    
    setIsProcessing(true);
    try {
      const generatedData = await generateReport(currentPersona, transcripts);
      setReport({
        id: Date.now().toString(),
        date: new Date().toISOString(),
        ...generatedData
      });
      setMode(AppMode.REPORT);
    } catch (err) {
      setError("Failed to generate report.");
      setMode(AppMode.ADMIN);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setMode(AppMode.ADMIN);
    setReport(null);
    setError(null);
  };

  const renderContent = () => {
    if (isProcessing) {
      return (
        <div className="flex flex-col items-center justify-center h-screen gap-4">
          <Loader2 className="w-12 h-12 text-cyan-500 animate-spin" />
          <h2 className="text-xl font-semibold text-white">Analyzing Conversation...</h2>
          <p className="text-slate-400">Generating performance report</p>
        </div>
      );
    }

    switch (mode) {
      case AppMode.ADMIN:
        return <AdminPanel onStartSession={handleStartSession} />;
      case AppMode.SESSION:
        return currentPersona ? (
          <LiveSession 
            persona={currentPersona} 
            onEndSession={handleEndSession}
            onError={(msg) => setError(msg)}
          />
        ) : <div>Error: No Persona</div>;
      case AppMode.REPORT:
        return report ? <ReportView report={report} onReset={handleReset} /> : <div>Error: No Report</div>;
      default:
        return <AdminPanel onStartSession={handleStartSession} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      {error && (
        <div className="fixed top-4 right-4 bg-red-500/90 text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)} className="ml-2 font-bold opacity-70 hover:opacity-100">✕</button>
        </div>
      )}
      {renderContent()}
    </div>
  );
};

export default App;
