
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Story } from "../types";

// --- CONSTANTS & CONFIGURATION ---

const STORY_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "A catchy title for the storybook." },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          slideTitle: { type: Type.STRING, description: "A short, symbolic title for this slide." },
          narration: { type: Type.STRING, description: "1-2 sentence narration for this beat." },
          imagePrompt: { type: Type.STRING, description: "A highly detailed, cinematic scene description. MUST include: [Character] + [Action/Emotion] + [Detailed Setting] + [Lighting/Atmosphere]. NO abstractions." },
          startTime: { type: Type.NUMBER, description: "If audio input is provided, the approximate start time in seconds for this beat. Optional for text input." }
        },
        required: ["slideTitle", "narration", "imagePrompt"]
      }
    }
  },
  required: ["title", "pages"]
};

const PHANTOM_STORIES_SYSTEM_INSTRUCTION = `
You are a master visual storyteller and storyboard artist.
Your goal is to translate text/audio into a **Character-Driven Visual Narrative**.

**CRITICAL INSTRUCTIONS FOR 'imagePrompt':**

1. **STRICT FORMULA**:
   Each image prompt MUST be a single, highly descriptive paragraph following this sequence:
   **[SUBJECT/CHARACTER]** + **[EMOTION/ACTION]** + **[SETTING/ENVIRONMENT]** + **[LIGHTING/COLOR/MOOD]**

2. **MANDATORY DETAILS**:
   - **Subject**: Never just "a man". Use "A weathered, bearded astronaut", "A cybernetic hacker with neon dreadlocks", "A small child in a red cape".
   - **Emotion**: Never just "sad". Use "slumped shoulders, face buried in hands", "tears catching the light", "eyes wide with determination", "a subtle smirk".
   - **Setting**: Never just "a room". Use "a cluttered Victorian study filled with ticking clocks", "a sterile white spaceship corridor with steam pipes", "a desolate red Martian desert".
   - **Lighting**: Never just "dark". Use "harsh fluorescent flicker", "warm golden hour sunbeams through dust", "cold blue moonlight", "volumetric fog".

3. **NO ABSTRACTION**:
   - **FORBIDDEN**: "A representation of success", "A journey through time", "Abstract shapes", "A metaphor for love".
   - **REQUIRED**: Concrete physical scenes. If the concept is "success", show "A mountaineer planting a flag on a snowy peak, gasping for breath, sunrise hitting their face."

4. **PHANTOM CONTINUITY**:
   - Keep the main character's archetype consistent (e.g., "The Astronaut", "The Little Girl") across slides unless the story changes perspective.

**EXAMPLE**:
Input: "I felt so alone in the crowd."
Bad: "A person feeling lonely in a crowd."
Good: "A young woman in a yellow raincoat standing still in a blur of rushing grey commuters on a rainy Tokyo street, looking down at her phone with a melancholic expression, neon signs reflecting in puddles, cinematic depth of field, cool blue tones."
`;

const HR_TONE_INSTRUCTION = `
SPECIAL TONE INSTRUCTION: 
The user has requested "HR Tone". 
- Narration: Calm, steady, informational, low emotional intensity, neutral, and reassuring.
- Visuals: Even in HR tone, KEEP THE CHARACTERS. Show professionals in modern, clean office environments, or calm figures in organized spaces. Do not revert to abstract shapes.
- Content: Present ideas as ambient context rather than instructions.
`;

// --- API HELPERS ---

/**
 * Checks if the user has selected an API key via AI Studio.
 */
export const checkApiKeySelection = async (): Promise<boolean> => {
  const aistudio = (window as any).aistudio;
  if (aistudio && aistudio.hasSelectedApiKey) {
    return await aistudio.hasSelectedApiKey();
  }
  return false;
};

/**
 * Opens the AI Studio key selection dialog.
 */
export const openApiKeySelection = async (): Promise<void> => {
  const aistudio = (window as any).aistudio;
  if (aistudio && aistudio.openSelectKey) {
    await aistudio.openSelectKey();
  } else {
    console.warn("AI Studio client library not found.");
  }
};

/**
 * Generates the story structure (text breakdown and image prompts) from the essay text.
 * Uses 'gemini-3-flash-preview' for fast and efficient text reasoning.
 */
export const generateStoryStructure = async (essay: string, context?: string, styleIds?: string[]): Promise<Story> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  let userPrompt = `
Turn the following essay into Phantom Stories slides:
"${essay}"

REQUIREMENTS:
1. **High Density**: Aim for 50-200 slides (one every 1-2 sentences).
2. **Visual Richness**: For every slide, write an 'imagePrompt' that is a detailed painting instruction.
   - **Who is there?** (e.g., "A weary traveler")
   - **What are they doing?** (e.g., "collapsing onto a velvet chair, exhaling smoke")
   - **Where are they?** (e.g., "in a dimly lit tavern with a roaring fireplace")
   - **What is the lighting?** (e.g., "flickering candlelight casting long shadows, warm orange glow")
3. **Emotion**: Ensure the character's face and body language reflect the specific sentiment of the sentence.
  `;

  if (context) {
    userPrompt += `\n\nIMPORTANT CONTEXT / SETTING / CHARACTER INFO:\n${context}\nEnsure these details are reflected in every image prompt (e.g. "A cyberpunk girl with blue hair...").`;
  }

  let systemInstruction = PHANTOM_STORIES_SYSTEM_INSTRUCTION;
  // Check if 'hr-tone' is among the selected styles
  if (styleIds && styleIds.includes('hr-tone')) {
    systemInstruction += HR_TONE_INSTRUCTION;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: userPrompt,
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: STORY_SCHEMA,
      thinkingConfig: { thinkingBudget: 2048 } 
    }
  });

  return parseStoryResponse(response.text);
};

/**
 * Generates the story structure from an audio file.
 * Uses 'gemini-3-flash-preview' for multimodal reasoning.
 */
export const generateStoryStructureFromAudio = async (base64Audio: string, mimeType: string, context?: string, styleIds?: string[]): Promise<Story> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Modified prompt to prioritize text over audio for content generation
  let userPrompt = `
Task: Create a Phantom Stories storyboard based on the provided input.

INPUT PROCESSING RULES:
1. **Narrative Invention**: If the audio is music or ambient, YOU MUST INVENT A NARRATIVE SCENE. Do not visualize the audio. Visualize a movie scene ACCOMPANIED by this audio.
2. **Character & Mood**: 
   - Listen to the audio tone at the specific timestamp.
   - If it's sad/slow: "A lone figure walking slowly in rain, head down, melancholic blue lighting."
   - If it's intense/fast: "A warrior sprinting through debris, screaming, explosions in background, high contrast red lighting."
3. **Specifics**: Include lighting, camera angle, and character emotion in every single 'imagePrompt'.

Crucial: Estimate the precise 'startTime' in seconds for each beat.
IMPORTANT: Generate a high density of slides. Aim for a new slide every 5-10 seconds of audio. Target a minimum of 50 slides and up to 200 slides for a full-length file.
`;

  if (context) {
    userPrompt += `\n\nUSER CONTEXT / TRANSCRIPT:\n${context}\n\nUse the text above as the primary source for the story content and image prompts.`;
  }

  let systemInstruction = PHANTOM_STORIES_SYSTEM_INSTRUCTION;
  // Check if 'hr-tone' is among the selected styles
  if (styleIds && styleIds.includes('hr-tone')) {
    systemInstruction += HR_TONE_INSTRUCTION;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Audio
          }
        },
        { text: userPrompt }
      ]
    },
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: STORY_SCHEMA,
      thinkingConfig: { thinkingBudget: 2048 }
    }
  });

  return parseStoryResponse(response.text);
};

// Helper to parse the JSON response
const parseStoryResponse = (text?: string): Story => {
  if (!text) throw new Error("No response from Gemini.");

  try {
    const data = JSON.parse(text);
    // Add page numbers
    const pagesWithNumbers = data.pages.map((p: any, index: number) => ({
      ...p,
      pageNumber: index + 1
    }));
    return { title: data.title, pages: pagesWithNumbers };
  } catch (e) {
    console.error("Failed to parse JSON", e);
    throw new Error("Failed to parse story structure.");
  }
};

/**
 * Generates an image for a single page.
 * Uses 'gemini-2.5-flash-image' (Nano Banana) for efficient image generation.
 */
export const generatePageImage = async (imagePrompt: string, styleModifier: string = ''): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Enforce a specific artistic style in the prompt
  // If no styleModifier is passed, it defaults to a generic dream-like style
  const baseStyle = "A symbolic, dream-like digital painting. High quality, detailed texture.";
  const combinedStyle = styleModifier ? `${styleModifier}` : baseStyle;

  const finalPrompt = `${combinedStyle}. ${imagePrompt}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: finalPrompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1", // Square for storybook
        // imageSize: "1K" is NOT supported by gemini-2.5-flash-image
      }
    }
  });

  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return part.inlineData.data;
    }
  }

  throw new Error("No image generated.");
};
