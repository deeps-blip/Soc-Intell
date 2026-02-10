import { GoogleGenAI } from "@google/genai";
import { AnalysisRequest } from "../types";
import { SYSTEM_INSTRUCTION } from "../constants";

// Initialize the client with the environment variable
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateThreatReport = async (request: AnalysisRequest): Promise<string> => {
  try {
    let contents;

    if (request.fileData && request.mimeType) {
      // Multimodal request (File + Text)
      contents = {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: request.mimeType,
              data: request.fileData
            }
          },
          {
            text: `Analyze the attached file. Identify malicious code, suspicious patterns, or threat indicators.
Filename: ${request.fileName}
${request.context ? `Additional Context: ${request.context}` : ''}

Generate the Threat Intelligence Report now, specifically focusing on the malicious level of this file.`
          }
        ]
      };
    } else {
      // Text-only request
      const prompt = `
      Indicator Type: ${request.indicatorType}
      Indicator Value: ${request.indicatorValue}
      ${request.context ? `Additional Context: ${request.context}` : ''}
      
      Generate the Threat Intelligence Report now.
      `;
      
      contents = {
        role: 'user',
        parts: [{ text: prompt }]
      };
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.3, // Low temperature for factual, analytical output
      },
    });

    return response.text || "Error: No response text generated from the model.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    let errorMessage = "CRITICAL SYSTEM ERROR: An unknown error occurred.";
    
    if (error instanceof Error) {
        errorMessage = `CRITICAL SYSTEM ERROR: ${error.message}`;
        if (errorMessage.includes("400")) {
            errorMessage += " (Likely invalid file type or content)";
        }
    }
    
    return errorMessage;
  }
};