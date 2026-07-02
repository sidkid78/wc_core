/**
 * Parses an AI response string into a JSON object.
 *
 * With the Interactions API `response_format: { mime_type: "application/json" }`,
 * `output_text` is already clean JSON. This strips an optional ```json fence as a
 * safety net for models/paths that still wrap output in markdown.
 */
export const cleanAndParseJSON = (rawString) => {
    try {
        const cleaned = rawString.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
        return JSON.parse(cleaned);
    } catch (e) {
        console.error("[JSON Parser] Error parsing AI response:", rawString);
        throw new Error("AI output did not conform to valid JSON format.");
    }
};
