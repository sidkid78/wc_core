import { z } from 'zod';

/**
 * Item Status Lifecycle
 */
export const ItemStatusSchema = z.enum([
  'active',
  'flagged_for_sale',
  'listed',
  'sold',
  'donated'
]);

/**
 * Resale Platform Targets
 */
export const ResalePlatformSchema = z.enum(['Poshmark', 'Depop']);

/**
 * Priority Levels for Procurement
 */
export const PrioritySchema = z.enum(['Low', 'Medium', 'High']);

/**
 * System Log Categorization
 */
export const LogTypeSchema = z.enum(['INFO', 'ACTION', 'WARNING', 'FINANCIAL']);

/**
 * Schema for Gemini Vision Analysis (/api/analyze-image)
 */
export const AnalysisSchema = z.object({
  brand: z.string().describe("The identified manufacturer or label"),
  category: z.string().describe("The type of garment, e.g., footwear, outerwear"),
  era: z.string().describe("The temporal origin, e.g., '90s', 'Y2K', 'Modern'"),
  condition: z.number().int().min(1).max(10).describe("Physical state assessment from 1-10"),
  estimatedValue: z.number().positive().describe("Projected market price in USD"),
  isVintage: z.boolean().describe("True if item meets vintage criteria based on era and brand"),
  tags: z.array(z.string()).min(3).describe("SEO keywords for marketplace optimization")
});

/**
 * Schema for Resale Strategy Generation
 */
export const LiquidationSchema = z.object({
  targetPlatform: ResalePlatformSchema,
  suggestedAction: z.enum(['individual_listing', 'bundle', 'donation']),
  listingTitle: z.string().max(80).describe("Platform-optimized title"),
  listingDescription: z.string().describe("AI-generated description incorporating tags and condition"),
  listingPrice: z.number().positive().describe("The final asking price for the platform"),
  puppeteerScriptMock: z.string().describe("Serialized JSON directives for headless browser execution")
});

/**
 * Schema for Wardrobe Gap Identification and Procurement
 */
export const ProcurementSchema = z.object({
  gapIdentified: z.string().describe("The specific deficiency, e.g., 'Missing formal footwear'"),
  reasoning: z.string().describe("Justification for acquisition based on current inventory"),
  priority: PrioritySchema,
  estimatedCost: z.number().positive().describe("Predicted cost for a quality replacement"),
  potentialROI: z.number().optional().describe("Expected resale value if bought for investment")
});
