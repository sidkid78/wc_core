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
export type ItemStatus = z.infer<typeof ItemStatusSchema>;

/**
 * Resale Platform Targets
 */
export const ResalePlatformSchema = z.enum(['Poshmark', 'Depop']);
export type ResalePlatform = z.infer<typeof ResalePlatformSchema>;

/**
 * Priority Levels for Procurement
 */
export const PrioritySchema = z.enum(['Low', 'Medium', 'High']);
export type Priority = z.infer<typeof PrioritySchema>;

/**
 * System Log Categorization
 */
export const LogTypeSchema = z.enum(['INFO', 'ACTION', 'WARNING', 'FINANCIAL']);
export type LogType = z.infer<typeof LogTypeSchema>;

/**
 * Schema for Gemini Vision Analysis (/api/analyze-image)
 */
export const AnalysisSchema = z.object({
  brand: z.string(),
  category: z.string(),
  era: z.string(),
  condition: z.number().int().min(1).max(10),
  estimatedValue: z.number().positive(),
  isVintage: z.boolean(),
  tags: z.array(z.string()).min(3)
});
export type AnalysisResult = z.infer<typeof AnalysisSchema>;

/**
 * Schema for Resale Strategy Generation
 */
export const LiquidationSchema = z.object({
  targetPlatform: ResalePlatformSchema,
  suggestedAction: z.enum(['individual_listing', 'bundle', 'donation']),
  listingTitle: z.string().max(80),
  listingDescription: z.string(),
  listingPrice: z.number().positive(),
  puppeteerScriptMock: z.string()
});
export type LiquidationDirective = z.infer<typeof LiquidationSchema>;

/**
 * Schema for Wardrobe Gap Identification and Procurement
 */
export const ProcurementSchema = z.object({
  gapIdentified: z.string(),
  reasoning: z.string(),
  priority: PrioritySchema,
  estimatedCost: z.number().positive(),
  potentialROI: z.number().optional()
});
export type ProcurementProposal = z.infer<typeof ProcurementSchema>;

/**
 * The Complete Inventory Item Record
 */
export interface InventoryItem extends AnalysisResult {
  id: string;
  status: ItemStatus;
  dateAdded: string; // ISO String
  liquidationStrategy?: LiquidationDirective;
  lastUpdated: string;
}

/**
 * System Audit Log
 */
export interface SystemLog {
  id: string;
  timestamp: string;
  type: LogType;
  message: string;
  metadata?: any; // For storing delta changes in Fund Balance
}

/**
 * Global System State (For Frontend Store)
 */
export interface GRIPSState {
  inventory: InventoryItem[];
  fundBalance: number;
  logs: SystemLog[];
  activeProposals: ProcurementProposal[];
}
