import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { AgentPersona, TranscriptItem } from '../types';
import { createPcmBlob, decodeAudioData } from '../utils/audioUtils';
import Waveform from './Waveform';
import { AI_MODEL_LIVE } from '../constants';
import { Mic, MicOff, PhoneOff, AlertCircle } from 'lucide-react';

interface LiveSessionProps {
  persona: AgentPersona;
  onEndSession: (transcripts: TranscriptItem[]) => void;
  onError: (msg: string) => void;
}

const LiveSession: React.FC<LiveSessionProps> = ({ persona, onEndSession, onError }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isMicOn, setIsMicOn] = useState(true);
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([]);
  const [status, setStatus] = useState<string>('Initializing...');
  const [aiSpeaking, setAiSpeaking] = useState(false);

  // Audio Context Refs
  const inputContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  // Connection Refs
  const sessionRef = useRef<any>(null); // To hold the live session object
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // To avoid closures capturing old state
  const transcriptsRef = useRef<TranscriptItem[]>([]);

  useEffect(() => {
    transcriptsRef.current = transcripts;
  }, [transcripts]);

  const connectToGemini = useCallback(async () => {
    try {
      setStatus('Requesting microphone access...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: {
        sampleRate: 16000,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true
      }});
      streamRef.current = stream;

      setStatus('Connecting to AI Agent...');
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Initialize Audio Contexts
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      inputContextRef.current = inputCtx;
      outputContextRef.current = outputCtx;

      // Construct System Instruction
      const scriptText = persona.script.length > 0 ? `Proposed Question Flow (guide only): ${persona.script.join('; ')}` : '';
      const instruction = `
        Role: ${persona.role}
        Objective: ${persona.objective}
        Context: ${persona.context}
        Language: ${persona.language}
        ${scriptText}
        
        Instructions:
        1. You are leading this voice conversation. 
        2. START IMMEDIATELY by greeting the user and asking the first question.
        3. Listen to the user's answer. If it's short, ask for details.
        4. Ask questions one by one. Do not overwhelm the user.
        5. If the user's role/intent doesn't match the script, adapt dynamically.
        6. When you have enough information or the user wants to stop, say "Thank you" and wrap up.
      `;

      const sessionPromise = ai.live.connect({
        model: AI_MODEL_LIVE,
        callbacks: {
          onopen: async () => {
            console.log('Session Opened');
            setIsConnected(true);
            setStatus('Agent Active');
            
            // Setup Input Stream Processing
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = processor;

            processor.onaudioprocess = (e) => {
              if (!isMicOn) return;
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Transcription
            if (message.serverContent?.modelTurn?.parts?.[0]?.text) {
                 // Sometimes text comes in separate chunks
            }

            // Handle Audio Output
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              setAiSpeaking(true);
              const ctx = outputContextRef.current;
              if (ctx) {
                // Sync start time
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                
                try {
                  const audioBuffer = await decodeAudioData(base64ToUint8Array(base64Audio), ctx);
                  const source = ctx.createBufferSource();
                  source.buffer = audioBuffer;
                  source.connect(ctx.destination);
                  
                  source.addEventListener('ended', () => {
                    sourcesRef.current.delete(source);
                    if (sourcesRef.current.size === 0) setAiSpeaking(false);
                  });

                  source.start(nextStartTimeRef.current);
                  nextStartTimeRef.current += audioBuffer.duration;
                  sourcesRef.current.add(source);
                } catch (err) {
                  console.error("Audio decode error", err);
                }
              }
            }

            // Handle Turn Completion & Transcription Text
            // Note: The Live API transcription handling is a bit specific. 
            // We use inputAudioTranscription and outputAudioTranscription configs.
            
            if (message.serverContent?.outputTranscription) {
               const text = message.serverContent.outputTranscription.text;
               if (text) {
                 setTranscripts(prev => {
                   const last = prev[prev.length - 1];
                   if (last && last.sender === 'ai' && Date.now() - last.timestamp < 2000) {
                     // Append to last if recent (streaming text effect)
                     return [...prev.slice(0, -1), { ...last, text: last.text + text }];
                   }
                   return [...prev, { sender: 'ai', text, timestamp: Date.now() }];
                 });
               }
            }
            
            if (message.serverContent?.inputTranscription) {
               const text = message.serverContent.inputTranscription.text;
               if (text) {
                 setTranscripts(prev => {
                   // User transcripts usually come as final blocks or stream
                   // Simple logic: append
                   const last = prev[prev.length - 1];
                   if (last && last.sender === 'user' && Date.now() - last.timestamp < 2000) {
                     return [...prev.slice(0, -1), { ...last, text: last.text + text }];
                   }
                   return [...prev, { sender: 'user', text, timestamp: Date.now() }];
                 });
               }
            }

            const interrupted = message.serverContent?.interrupted;
            if (interrupted) {
              // Stop playback
              sourcesRef.current.forEach(source => source.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setAiSpeaking(false);
            }
          },
          onclose: () => {
            console.log('Session Closed');
            setIsConnected(false);
            setStatus('Session Ended');
          },
          onerror: (err) => {
            console.error(err);
            onError("Connection error occurred.");
          }
        },
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
            },
            inputAudioTranscription: {}, // Empty object as per documentation defaults
            outputAudioTranscription: {},
            systemInstruction: instruction // Pass string directly
        }
      });
      
      sessionRef.current = sessionPromise;

    } catch (e: any) {
      console.error(e);
      onError(e.message || "Failed to start session");
    }
  }, [persona, onError, isMicOn]);

  const base64ToUint8Array = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  };

  const cleanup = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (inputContextRef.current && inputContextRef.current.state !== 'closed') {
      inputContextRef.current.close();
    }
    if (outputContextRef.current && outputContextRef.current.state !== 'closed') {
      outputContextRef.current.close();
    }
    // No explicit close method on session promise wrapper effectively, relying on stream stop and variable nulling
    // But we should try to close if the API exposes it on the resolved session
    if (sessionRef.current) {
        sessionRef.current.then((s: any) => {
             // s.close() might exist depending on exact SDK version, assuming it handles disconnect on destruct
             try { s.close(); } catch(e){}
        });
    }
  }, []);

  const handleEndSession = () => {
    cleanup();
    onEndSession(transcriptsRef.current);
  };

  const toggleMic = () => {
    setIsMicOn(!isMicOn);
  };

  useEffect(() => {
    connectToGemini();
    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Connect once on mount

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white relative overflow-hidden">
      {/* Header / Status */}
      <div className="p-4 bg-slate-800 border-b border-slate-700 flex justify-between items-center z-10">
        <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-yellow-500'}`}></div>
            <div>
                <h2 className="font-semibold text-lg">{persona.role}</h2>
                <p className="text-xs text-slate-400">{status}</p>
            </div>
        </div>
        <button 
            onClick={handleEndSession}
            className="flex items-center gap-2 bg-red-500/10 text-red-400 px-4 py-2 rounded-full hover:bg-red-500/20 transition-colors border border-red-500/20"
        >
            <PhoneOff size={18} />
            <span className="font-medium">End Call</span>
        </button>
      </div>

      {/* Main Visualizer Area */}
      <div className="flex-1 flex flex-col items-center justify-center relative p-6">
        {/* AI Avatar / Visualization */}
        <div className="mb-12 relative">
            <div className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${aiSpeaking ? 'bg-cyan-500/20 scale-110 shadow-[0_0_50px_rgba(6,182,212,0.3)]' : 'bg-slate-800'}`}>
                <div className={`w-24 h-24 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg transition-transform ${aiSpeaking ? 'scale-105' : 'scale-100'}`}>
                    <span className="text-4xl">🤖</span>
                </div>
            </div>
            {/* AI speaking ripples */}
            {aiSpeaking && (
                <>
                    <div className="absolute top-0 left-0 w-full h-full rounded-full border border-cyan-500/30 animate-[ping_2s_infinite]"></div>
                    <div className="absolute top-0 left-0 w-full h-full rounded-full border border-cyan-500/20 animate-[ping_2s_infinite_0.5s]"></div>
                </>
            )}
        </div>

        {/* Dynamic Transcript Display (Last few lines) */}
        <div className="w-full max-w-2xl min-h-[120px] max-h-[200px] overflow-y-auto mb-8 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 backdrop-blur-sm scrollbar-hide flex flex-col gap-3">
             {transcripts.length === 0 && <p className="text-slate-500 text-center italic">Listening...</p>}
             {transcripts.slice(-4).map((t, idx) => (
                 <div key={idx} className={`flex ${t.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                     <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${t.sender === 'user' ? 'bg-indigo-600 rounded-tr-sm' : 'bg-slate-700 rounded-tl-sm'}`}>
                         <p>{t.text}</p>
                     </div>
                 </div>
             ))}
        </div>

        {/* User Controls */}
        <div className="w-full max-w-md bg-slate-800/80 backdrop-blur rounded-full p-2 flex items-center justify-between border border-slate-700 shadow-2xl">
           <div className="w-12 h-12 flex items-center justify-center">
             {/* Spacer */}
           </div>
           
           <div className="flex-1 px-4 flex justify-center">
               {/* User Audio Visualization */}
               <Waveform isActive={isConnected && !aiSpeaking} color="bg-indigo-400" />
           </div>

           <button 
             onClick={toggleMic}
             className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isMicOn ? 'bg-indigo-500 text-white hover:bg-indigo-600' : 'bg-red-500 text-white hover:bg-red-600'}`}
           >
             {isMicOn ? <Mic size={20} /> : <MicOff size={20} />}
           </button>
        </div>
      </div>
      
      {/* Language Indicator */}
      <div className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-slate-800/50 border border-slate-700 text-xs text-slate-400">
        Speaking: {persona.language}
      </div>
    </div>
  );
};

export default LiveSession;