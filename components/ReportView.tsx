import React from 'react';
import { SessionReport } from '../types';
import { FileText, Star, CheckCircle, ArrowLeft } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface ReportViewProps {
  report: SessionReport;
  onReset: () => void;
}

const ReportView: React.FC<ReportViewProps> = ({ report, onReset }) => {
  const chartData = [
    { name: 'Score', value: report.score || 0 },
    { name: 'Gap', value: 10 - (report.score || 0) },
  ];
  const COLORS = ['#06b6d4', '#1e293b'];

  return (
    <div className="max-w-4xl mx-auto p-6">
      <button 
        onClick={onReset}
        className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition-colors"
      >
        <ArrowLeft size={20} />
        Back to Dashboard
      </button>

      <div className="bg-slate-800 rounded-2xl p-8 border border-slate-700 shadow-2xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 pb-8 border-b border-slate-700">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="bg-cyan-500/20 text-cyan-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
                Session Complete
              </span>
              <span className="text-slate-400 text-sm">{new Date().toLocaleDateString()}</span>
            </div>
            <h1 className="text-3xl font-bold text-white mb-1">Performance Summary</h1>
            <p className="text-slate-400">Role: {report.persona.role}</p>
          </div>
          <div className="mt-4 md:mt-0 flex flex-col items-center">
             <div className="text-4xl font-bold text-white">{report.score}<span className="text-lg text-slate-500">/10</span></div>
             <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Overall Score</div>
          </div>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Main Summary */}
          <div className="md:col-span-2 space-y-8">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-3">
                <FileText className="text-cyan-400" size={20} />
                Executive Summary
              </h3>
              <p className="text-slate-300 leading-relaxed bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
                {report.summary}
              </p>
            </div>

            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-3">
                <Star className="text-yellow-400" size={20} />
                Key Insights
              </h3>
              <ul className="space-y-3">
                {report.keyInsights.map((insight, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <CheckCircle className="text-green-500 shrink-0 mt-0.5" size={18} />
                    <span className="text-slate-300 text-sm">{insight}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Visualization */}
          <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50 flex flex-col items-center justify-center">
            <h3 className="text-sm font-semibold text-slate-400 mb-4">Performance Metric</h3>
            <div className="w-full h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-center text-slate-500 mt-2">
              Based on response confidence and clarity
            </p>
          </div>
        </div>

        {/* Transcript Log (Collapsed/Simple View) */}
        <div className="mt-8 pt-8 border-t border-slate-700">
           <h3 className="text-sm font-semibold text-slate-400 mb-4 uppercase tracking-wider">Conversation Log</h3>
           <div className="space-y-4 max-h-[300px] overflow-y-auto custom-scrollbar">
             {report.transcripts.map((t, i) => (
               <div key={i} className={`flex ${t.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                 <div className={`max-w-[80%] text-sm p-3 rounded-lg ${t.sender === 'user' ? 'bg-indigo-900/30 text-indigo-100 border border-indigo-500/30' : 'bg-slate-700/30 text-slate-300 border border-slate-600/30'}`}>
                   <span className="block text-xs opacity-50 mb-1 font-bold">{t.sender === 'user' ? 'User' : 'Agent'}</span>
                   {t.text}
                 </div>
               </div>
             ))}
           </div>
        </div>
      </div>
    </div>
  );
};

export default ReportView;
