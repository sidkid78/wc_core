import { GoogleGenAI } from "@google/genai";

// Reads GEMINI_API_KEY / GOOGLE_API_KEY from the environment automatically.
export const client = new GoogleGenAI({});

export const VISION_MODEL = "gemini-3.5-flash";

// JSON Schema passed via response_format on each interaction (new Interactions API).
export const garmentSchema = {
    type: "object",
    properties: {
        brand: { type: "string" },
        category: { type: "string" },
        era: { type: "string" },
        condition: { type: "integer" },
        estimatedValue: { type: "number" },
        isVintage: { type: "boolean" },
        tags: { type: "array", items: { type: "string" } },
    },
    required: [
        "brand",
        "category",
        "era",
        "condition",
        "estimatedValue",
        "isVintage",
        "tags",
    ],
};
