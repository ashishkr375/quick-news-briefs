import { GoogleGenAI } from "@google/genai";
import { NewsArticle, Source } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// A system instruction to ensure the model adheres to JSON format
const systemInstruction = `You are a news summarization expert. Your task is to return data ONLY in the format requested by the user. Pay strict attention to JSON formatting rules. All string values in the JSON output must be properly escaped, for example, double quotes inside a string must be preceded by a backslash (\\").`;

// Helper to extract JSON from a string that might contain markdown backticks
const extractJson = (text: string): any => {
  const match = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (match && match[1]) {
    return JSON.parse(match[1]);
  }
  // Fallback for text that is just the JSON object
  try {
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to parse JSON from text:", text);
    throw new Error("Could not parse news data from the response.");
  }
};


export const fetchNews = async (prompt: string): Promise<NewsArticle[]> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction, // Enforce stricter JSON formatting
        tools: [{ googleSearch: {} }],
      },
    });

    const rawText = response.text;
    const parsedData = extractJson(rawText);

    const sources: Source[] = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map((chunk: any) => ({
        uri: chunk.web?.uri,
        title: chunk.web?.title,
      }))
      .filter((source: Source) => source.uri && source.title) || [];
    
    // Deduplicate sources
    const uniqueSources = Array.from(new Map(sources.map(s => [s.uri, s])).values());

    if (Array.isArray(parsedData)) {
      return parsedData.map(item => ({
        title: item.title,
        summary: item.summary,
        publishedDate: item.publishedDate || new Date().toISOString().split('T')[0],
        sources: uniqueSources,
      }));
    }

    return [];
  } catch (error) {
    console.error("Error fetching news from Gemini:", error);
    throw new Error("Failed to fetch news. Please check your API key and network connection.");
  }
};

export const getCountryFromCoords = async (lat: number, lon: number): Promise<string> => {
    try {
        const prompt = `Return only the full country name for latitude ${lat} and longitude ${lon}. Do not add any other text or formatting.`;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error fetching country from coordinates:", error);
        return "the world"; // Fallback
    }
};