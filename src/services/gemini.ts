import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ThesisStructure {
  title: string;
  author: string;
  abstract: string;
  keywords: string[];
  sections: {
    level: number;
    title: string;
    content: string;
  }[];
  references: string[];
  figures: { caption: string }[];
  tables: { caption: string }[];
}

export async function analyzeThesis(content: string, templateRules?: string): Promise<ThesisStructure> {
  const prompt = `
    You are an expert academic editor. Analyze the following thesis content and extract its structure.
    If template rules are provided, use them to identify formatting issues.
    
    Thesis Content:
    ${content.substring(0, 30000)} // Limit content for API
    
    ${templateRules ? `Template Rules:\n${templateRules}` : "No specific template provided, use general academic standards."}
    
    Extract the following:
    1. Title
    2. Author
    3. Abstract
    4. Keywords
    5. Sections (with hierarchy level 1-3)
    6. References (list them)
    7. Figure and Table captions
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          author: { type: Type.STRING },
          abstract: { type: Type.STRING },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                level: { type: Type.NUMBER },
                title: { type: Type.STRING },
                content: { type: Type.STRING }
              }
            }
          },
          references: { type: Type.ARRAY, items: { type: Type.STRING } },
          figures: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { caption: { type: Type.STRING } } } },
          tables: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { caption: { type: Type.STRING } } } }
        }
      }
    }
  });

  return JSON.parse(response.text || "{}") as ThesisStructure;
}

export async function checkFormatting(content: string, structure: ThesisStructure, templateRules?: string) {
  const prompt = `
    Check the formatting of this thesis against ${templateRules ? "the provided template" : "general academic standards"}.
    Identify issues in:
    - Heading hierarchy
    - Page numbering logic
    - Reference citation style (e.g., GB/T 7714)
    - Figure/Table caption placement
    
    Content Summary:
    Title: ${structure.title}
    Sections: ${structure.sections.length}
    References: ${structure.references.length}
    
    Return a list of formatting errors and suggestions.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          issues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                description: { type: Type.STRING },
                severity: { type: Type.STRING, enum: ["error", "warning", "info"] }
              }
            }
          }
        }
      }
    }
  });

  return JSON.parse(response.text || "{}");
}
