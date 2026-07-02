/**
 * Strategic Liquidation Logic: The Decision Engine
 * Evaluates item metadata to select target platforms and suggest actions.
 */

export const generateSEOTitle = (item) => {
  const prefix = item.isVintage ? "Vintage" : "";
  return `${prefix} ${item.brand} ${item.category} - ${item.era}`.replace(/\s+/g, ' ').trim();
};

export const generateAIOptimizedDescription = (item) => {
  return `Authentic ${item.brand} ${item.category}. 
Condition: ${item.condition}/10. 
Style: ${item.tags.join(', ')}. 
Era: ${item.era}. 
Fast shipping and open to offers! #resale #fashion`;
};

/**
 * Automation Script Generator
 * Translates a Liquidation Directive into machine-readable browser instructions.
 */
export const generatePuppeteerMock = (directive, platform) => {
  const steps = [];

  // Step 1: Navigation
  steps.push({ 
    step: 1, 
    command: 'navigate', 
    selector: '',
    value: platform === 'Poshmark' ? 'https://poshmark.com/sell' : 'https://depop.com/products/create' 
  });

  // Step 2: Image Upload
  steps.push({ 
    step: 2, 
    command: 'upload_media', 
    selector: 'input[type="file"]', 
    value: 'item_image_01.jpg' 
  });

  // Step 3: Text Entry for Title
  steps.push({ 
    step: 3, 
    command: 'type', 
    selector: platform === 'Poshmark' ? '#title-input' : 'input[name="title"]', 
    value: directive.listingTitle 
  });

  // Step 4: Text Entry for Description
  steps.push({
    step: 4,
    command: 'type',
    selector: platform === 'Poshmark' ? '#description-input' : 'textarea[name="description"]',
    value: directive.listingDescription
  });

  // Step 5: Pricing
  steps.push({ 
    step: 5, 
    command: 'type', 
    selector: platform === 'Poshmark' ? '#price-input' : 'input[name="price"]', 
    value: directive.listingPrice.toString() 
  });

  // Step 6: Finalize/Click Submit
  steps.push({ 
    step: 6, 
    command: 'click', 
    selector: platform === 'Poshmark' ? 'button.submit-listing' : 'button[data-testid="list-item-button"]',
    value: ''
  });

  // Return as a serialized JSON string for the Automation Layer to consume
  return JSON.stringify({
    platform,
    executionMode: 'headless',
    steps
  });
};

/**
 * Evaluates an item and generates the liquidation strategy.
 */
export const processLiquidation = (item) => {
  const { brand, condition, estimatedValue, isVintage, tags } = item;

  // 1. Determine Target Platform
  const trendyTags = ['streetwear', 'y2k', 'gorpcore', 'vintage', 'retro'];
  const hasTrendyTag = tags.some(tag => trendyTags.includes(tag.toLowerCase()));
  const targetPlatform = (isVintage || hasTrendyTag) ? 'Depop' : 'Poshmark';

  // 2. Determine Suggested Action
  let suggestedAction;
  if (condition >= 5 && estimatedValue >= 20) {
    suggestedAction = 'individual_listing';
  } else if (condition >= 3 && estimatedValue >= 10) {
    suggestedAction = 'bundle';
  } else {
    suggestedAction = 'donation';
  }

  // 3. Generate Listing Content
  const listingTitle = generateSEOTitle(item);
  const listingDescription = generateAIOptimizedDescription(item);
  const listingPrice = Math.ceil(estimatedValue * 1.2); // 20% buffer for negotiation

  const directive = {
    targetPlatform,
    suggestedAction,
    listingTitle,
    listingDescription,
    listingPrice,
    puppeteerScriptMock: ""
  };

  // 4. Generate Puppeteer mock if selling
  if (suggestedAction !== 'donation') {
    directive.puppeteerScriptMock = generatePuppeteerMock(directive, targetPlatform);
  } else {
    directive.puppeteerScriptMock = JSON.stringify({ 
      platform: 'None',
      executionMode: 'none',
      steps: [{ step: 1, command: 'log', selector: '', value: 'Item flagged for donation. No listing required.' }] 
    });
  }

  return directive;
};
