import { GoogleGenAI, Type } from "@google/genai";
import { AgentPersona, TranscriptItem, SessionReport } from "../types";
import { AI_MODEL_FLASH } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateReport = async (
  persona: AgentPersona,
  transcripts: TranscriptItem[]
): Promise<Omit<SessionReport, 'id' | 'date'>> => {
  
  const conversationText = transcripts
    .map(t => `${t.sender.toUpperCase()}: ${t.text}`)
    .join('\n');

  const prompt = `
    Analyze the following conversation based on the persona and objective provided.
    
    Persona Role: ${persona.role}
    Objective: ${persona.objective}
    Context: ${persona.context}
    
    Conversation Log:
    ${conversationText}
    
    Please provide a structured summary including:
    1. A brief executive summary (max 2 sentences).
    2. A numerical score (0-10) representing the success/performance based on the objective (e.g., student knowledge, employee confidence).
    3. 3-5 key insights or bullet points derived from the answers.
    
    Return the response in JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: AI_MODEL_FLASH,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            score: { type: Type.NUMBER },
            keyInsights: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["summary", "score", "keyInsights"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    const data = JSON.parse(text);
    return {
      persona,
      transcripts,
      summary: data.summary,
      score: data.score,
      keyInsights: data.keyInsights,
      status: 'Complete'
    };
  } catch (error) {
    console.error("Error generating report:", error);
    return {
      persona,
      transcripts,
      summary: "Failed to generate report due to an error.",
      score: 0,
      keyInsights: ["Error during analysis"],
      status: 'Incomplete'
    };
  }
};
