import { client, VISION_MODEL, garmentSchema } from '../config/gemini.js';
import { cleanAndParseJSON } from '../utils/jsonParser.js';

export const analyzeImage = async (base64Image) => {
    const prompt = `
        Analyze this garment image and return a JSON object following this schema:
        {
           "brand": "string",
           "category": "string",
           "era": "string",
           "condition": number (1-10),
           "estimatedValue": number,
           "isVintage": boolean,
           "tags": string[]
        }
        Provide accurate market valuation based on current resale trends.
    `;

    try {
        const interaction = await client.interactions.create({
            model: VISION_MODEL,
            input: [
                { type: "text", text: prompt },
                {
                    type: "image",
                    data: base64Image.split(",")[1] ?? base64Image, // strip data URI prefix if present
                    mime_type: "image/jpeg",
                },
            ],
            response_format: {
                type: "text",
                mime_type: "application/json",
                schema: garmentSchema,
            },
        });

        return cleanAndParseJSON(interaction.output_text);
    } catch (error) {
        console.error("[Vision Service Error]:", error);
        throw new Error("Failed to process image through Gemini Vision Pipeline.");
    }
};
