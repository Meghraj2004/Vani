import React, { useState } from 'react';
import { AgentPersona, IndianLanguage } from '../types';
import { DEFAULT_PERSONA } from '../constants';
import { Settings, Play, Plus, Trash2, Save } from 'lucide-react';

interface AdminPanelProps {
  onStartSession: (persona: AgentPersona) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ onStartSession }) => {
  const [persona, setPersona] = useState<AgentPersona>(DEFAULT_PERSONA);
  const [newQuestion, setNewQuestion] = useState('');

  const handleAddQuestion = () => {
    if (newQuestion.trim()) {
      setPersona(prev => ({ ...prev, script: [...prev.script, newQuestion] }));
      setNewQuestion('');
    }
  };

  const handleRemoveQuestion = (idx: number) => {
    setPersona(prev => ({ ...prev, script: prev.script.filter((_, i) => i !== idx) }));
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-indigo-500 mb-2">
          Vaani - Universal AI Agent
        </h1>
        <p className="text-slate-400">Configure your agent's persona and script below.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left Column: Persona Settings */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg">
          <div className="flex items-center gap-2 mb-6 text-cyan-400">
            <Settings size={20} />
            <h2 className="text-xl font-semibold">Agent Persona</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Role Name</label>
              <input 
                type="text" 
                value={persona.role}
                onChange={(e) => setPersona({...persona, role: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 focus:ring-2 focus:ring-cyan-500 outline-none transition"
                placeholder="e.g. HR Supervisor"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Language</label>
              <select 
                value={persona.language}
                onChange={(e) => setPersona({...persona, language: e.target.value as IndianLanguage})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 focus:ring-2 focus:ring-cyan-500 outline-none transition"
              >
                {Object.values(IndianLanguage).map(lang => (
                  <option key={lang} value={lang}>{lang}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Objective</label>
              <input 
                type="text" 
                value={persona.objective}
                onChange={(e) => setPersona({...persona, objective: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 focus:ring-2 focus:ring-cyan-500 outline-none transition"
                placeholder="e.g. Evaluate performance"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Context & Tone</label>
              <textarea 
                value={persona.context}
                onChange={(e) => setPersona({...persona, context: e.target.value})}
                rows={4}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 focus:ring-2 focus:ring-cyan-500 outline-none transition"
                placeholder="Describe how the AI should behave..."
              />
            </div>
          </div>
        </div>

        {/* Right Column: Script & Actions */}
        <div className="flex flex-col gap-6">
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg flex-1">
            <h2 className="text-xl font-semibold text-cyan-400 mb-4">Conversation Script</h2>
            <p className="text-sm text-slate-400 mb-4">
              Add key questions the AI should cover. The AI will handle the flow naturally.
            </p>

            <div className="space-y-3 mb-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {persona.script.map((q, idx) => (
                <div key={idx} className="flex items-start gap-3 bg-slate-700/50 p-3 rounded-lg group">
                  <div className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <p className="text-sm text-slate-200 flex-1 pt-0.5">{q}</p>
                  <button 
                    onClick={() => handleRemoveQuestion(idx)}
                    className="text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {persona.script.length === 0 && (
                <div className="text-center py-8 text-slate-500 border-2 border-dashed border-slate-700 rounded-lg">
                  No questions added yet.
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <input 
                type="text" 
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddQuestion()}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2.5 focus:ring-2 focus:ring-cyan-500 outline-none text-sm"
                placeholder="Type a question..."
              />
              <button 
                onClick={handleAddQuestion}
                className="bg-slate-700 hover:bg-slate-600 text-white p-2.5 rounded-lg transition-colors"
              >
                <Plus size={20} />
              </button>
            </div>
          </div>

          <button 
            onClick={() => onStartSession(persona)}
            className="w-full bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white p-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-cyan-500/25 transition-all flex items-center justify-center gap-3 transform hover:-translate-y-0.5"
          >
            <Play size={24} fill="currentColor" />
            Start Interview Session
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
