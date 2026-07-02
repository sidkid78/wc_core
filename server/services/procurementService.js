import { LoggingService } from './loggingService.js';

// Global mock database in-memory
export let inventoryDB = [];
export let fundBalance = 124.50;

// Target baseline counts
export const TARGET_WARDROBE_MODEL = {
  'Footwear': 4,
  'Outerwear': 3,
  'Bottoms': 6,
  'Tops': 10,
  'Formalwear': 2
};

export const getFundBalance = () => fundBalance;
export const setFundBalance = (newVal) => { fundBalance = newVal; };

/**
 * Gap Analysis Engine
 * Evaluates active inventory and identifies missing asset categories.
 */
export const identifyGaps = () => {
  const currentCounts = {};
  
  // Count active/listed/flagged_for_sale items as owned assets
  inventoryDB.forEach(item => {
    if (['active', 'flagged_for_sale', 'listed'].includes(item.status)) {
      const category = item.category;
      currentCounts[category] = (currentCounts[category] || 0) + 1;
    }
  });

  const proposals = [];

  // Compare against TARGET_WARDROBE_MODEL
  for (const [category, targetCount] of Object.entries(TARGET_WARDROBE_MODEL)) {
    const currentCount = currentCounts[category] || 0;
    if (currentCount < targetCount) {
      const deficiency = targetCount - currentCount;
      const priority = deficiency > 1 ? 'High' : 'Medium';
      
      const marketRates = {
        'Footwear': 85.00,
        'Outerwear': 120.00,
        'Bottoms': 55.00,
        'Tops': 35.00,
        'Formalwear': 150.00
      };

      const estimatedCost = marketRates[category] || 50.00;

      proposals.push({
        gapIdentified: `Missing ${category} Asset`,
        reasoning: `Current inventory contains ${currentCount} items in ${category}. Target is ${targetCount}. Strategic acquisition required to maintain wardrobe utility.`,
        priority,
        estimatedCost,
        potentialROI: Math.ceil(estimatedCost * 1.3)
      });
    }
  }

  return proposals;
};

/**
 * Authorize Purchase of a proposal
 */
export const authorizePurchase = async (proposal) => {
  const cost = proposal.estimatedCost;
  if (fundBalance < cost) {
    await LoggingService.addLog(
      'WARNING',
      `Authorization DENIED: Insufficient funds for ${proposal.gapIdentified}. Required: $${cost}, Available: $${fundBalance}`,
      { required: cost, available: fundBalance }
    );
    throw new Error("Insufficient fund balance");
  }

  const previousBalance = fundBalance;
  fundBalance -= cost;

  await LoggingService.addLog(
    'FINANCIAL',
    `DEBIT: -$${cost.toFixed(2)} | Auth: ${proposal.gapIdentified}`,
    { previousBalance, newBalance: fundBalance, timestamp: new Date().toISOString() }
  );

  await LoggingService.addLog(
    'ACTION',
    `Order Dispatched: Procurement agent initiated for ${proposal.gapIdentified}.`
  );

  return fundBalance;
};

/**
 * Sold Item Revenue Reconciliation
 */
export const reconcileSaleRevenue = async (itemId, realizedPrice) => {
  const item = inventoryDB.find(i => i.id === itemId);
  if (!item) throw new Error("Item not found");

  const oldStatus = item.status;
  item.status = 'sold';
  item.lastUpdated = new Date().toISOString();

  const previousBalance = fundBalance;
  fundBalance += realizedPrice;

  await LoggingService.auditInventoryTransition(itemId, oldStatus, 'sold');

  await LoggingService.addLog(
    'FINANCIAL',
    `CREDIT: +$${realizedPrice.toFixed(2)} | Asset Liquidation: ${item.brand} ${item.category}`,
    { previousBalance, newBalance: fundBalance, timestamp: new Date().toISOString() }
  );

  return identifyGaps();
};
