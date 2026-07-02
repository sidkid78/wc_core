import { analyzeImage } from '../services/visionService.js';
import { AnalysisSchema } from '../utils/schema.js';
import { LoggingService } from '../services/loggingService.js';

export const handleImageAnalysis = async (req, res, next) => {
    try {
        const { image } = req.body;
        if (!image) {
            return res.status(400).json({
                success: false,
                error: "BadRequest",
                message: "No image data provided. Please provide a base64 encoded image."
            });
        }

        // Run the Vision Pipeline
        const analysis = await analyzeImage(image);

        // Validate the AI output using our Zod schema
        const validation = AnalysisSchema.safeParse(analysis);
        if (!validation.success) {
            console.error("[Analysis Validation Error]:", validation.error.format());
            
            await LoggingService.addLog(
                'WARNING', 
                "AI output schema validation failed. Return unprocessable.", 
                { errors: validation.error.format(), rawOutput: analysis }
            );

            return res.status(422).json({
                success: false,
                error: "UnprocessableEntity",
                message: "AI analysis output did not conform to the required schema.",
                details: validation.error.format()
            });
        }

        // Log a successful info log
        await LoggingService.addLog(
            'INFO',
            `Successfully cataloged item from Vision: ${validation.data.brand} ${validation.data.category}`,
            validation.data
        );

        return res.status(200).json({
            success: true,
            timestamp: new Date().toISOString(),
            data: validation.data
        });
    } catch (error) {
        await LoggingService.addLog(
            'WARNING',
            `Vision pipeline error: ${error.message}`
        );
        next(error);
    }
};
