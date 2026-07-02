import test from 'node:test';
import assert from 'node:assert';
import express from 'express';
import cors from 'cors';
import { client } from '../server/config/gemini.js';
import { LoggingService } from '../server/services/loggingService.js';
import { inventoryDB } from '../server/services/procurementService.js';
import apiRoutes from '../server/routes/api.js';

// Setup programmatic test server on port 3005 to avoid collision
const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ limit: '15mb', extended: true }));
app.use('/api', apiRoutes);

let server;
const PORT = 3005;
const BASE_URL = `http://localhost:${PORT}`;

// Start the server before running tests
test.before(() => {
  return new Promise((resolve) => {
    server = app.listen(PORT, () => {
      console.log(`[E2E Test Server] Started on ${BASE_URL}`);
      resolve();
    });
  });
});

// Close the server after running tests
test.after(() => {
  return new Promise((resolve) => {
    server.close(() => {
      console.log('[E2E Test Server] Stopped.');
      resolve();
    });
  });
});

// Mock the Gemini API client so the test doesn't depend on live API/Network keys
Object.defineProperty(client, 'interactions', {
  get: () => ({
    create: async () => {
      return {
        output_text: JSON.stringify({
          brand: "Carhartt",
          category: "Outerwear",
          era: "90s",
          condition: 8,
          estimatedValue: 75.0,
          isVintage: true,
          tags: ["vintage", "streetwear", "workwear", "distressed"]
        })
      };
    }
  }),
  configurable: true
});

test('GRIPS End-to-End System Validation Suite', async (t) => {

  // Pre-test cleanup
  LoggingService.clearLogs();
  inventoryDB.length = 0; // Clear inventory in memory

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. TEST VISION PIPELINE & SCHEMA VALIDATION
  // ─────────────────────────────────────────────────────────────────────────────
  await t.test('1. Vision Pipeline - Image Analysis and Schema Validation', async () => {
    const response = await fetch(`${BASE_URL}/api/analyze-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: "mock_base64_garment_image_data" })
    });

    assert.strictEqual(response.status, 200);
    const result = await response.json();
    assert.strictEqual(result.success, true);
    assert.ok(result.data);
    assert.strictEqual(result.data.brand, "Carhartt");
    assert.strictEqual(result.data.category, "Outerwear");
    assert.strictEqual(result.data.isVintage, true);
    assert.strictEqual(result.data.condition, 8);

    // Verify INFO log was written
    const logs = LoggingService.getLogs();
    const infoLog = logs.find(log => log.type === 'INFO');
    assert.ok(infoLog);
    assert.match(infoLog.message, /Successfully cataloged item/);
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. TEST LIQUIDATION STRATEGY ROUTING & MARKUP
  // ─────────────────────────────────────────────────────────────────────────────
  await t.test('2. Liquidation Strategy - Platform Routing, Suggestions, and Pricing Markup', async () => {
    const garment = {
      brand: "Carhartt",
      category: "Outerwear",
      era: "90s",
      condition: 8,
      estimatedValue: 75.0,
      isVintage: true,
      tags: ["vintage", "streetwear", "workwear", "distressed"]
    };

    const response = await fetch(`${BASE_URL}/api/generate-strategy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item: garment })
    });

    assert.strictEqual(response.status, 200);
    const result = await response.json();
    assert.strictEqual(result.success, true);
    
    const strategy = result.data;
    assert.strictEqual(strategy.targetPlatform, "Depop"); // Vintage & Streetwear tags route to Depop
    assert.strictEqual(strategy.suggestedAction, "individual_listing"); // High condition & value
    assert.strictEqual(strategy.listingPrice, 90); // 75 * 1.2 = 90
    assert.match(strategy.listingTitle, /Vintage Carhartt Outerwear/);
    assert.ok(strategy.puppeteerScriptMock);
    
    // Verify Puppeteer command sequences
    const puppeteerObj = JSON.parse(strategy.puppeteerScriptMock);
    assert.strictEqual(puppeteerObj.platform, "Depop");
    assert.ok(Array.isArray(puppeteerObj.steps));
    assert.ok(puppeteerObj.steps.length > 0);
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. TEST INVENTORY OPERATIONS
  // ─────────────────────────────────────────────────────────────────────────────
  let savedItemId;
  await t.test('3. Inventory - Add Item to Circular Wardrobe', async () => {
    const itemPayload = {
      brand: "Carhartt",
      category: "Outerwear",
      era: "90s",
      condition: 8,
      estimatedValue: 75.0,
      isVintage: true,
      tags: ["vintage", "streetwear", "workwear", "distressed"],
      status: "active",
      liquidationStrategy: {
        targetPlatform: "Depop",
        suggestedAction: "individual_listing",
        listingTitle: "Vintage Carhartt Outerwear - 90s",
        listingDescription: "Vibe check",
        listingPrice: 90,
        puppeteerScriptMock: "{}"
      }
    };

    const response = await fetch(`${BASE_URL}/api/inventory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item: itemPayload })
    });

    assert.strictEqual(response.status, 201);
    const result = await response.json();
    assert.ok(result.id);
    savedItemId = result.id;
    assert.strictEqual(result.status, "active");

    // Check inventory list endpoint
    const listRes = await fetch(`${BASE_URL}/api/inventory`);
    const list = await listRes.json();
    assert.strictEqual(list.length, 1);
    assert.strictEqual(list[0].id, savedItemId);
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. TEST PROCUREMENT proposals & REVOLVING FUND BOUNDARIES
  // ─────────────────────────────────────────────────────────────────────────────
  await t.test('4. Procurement - Gap Analysis and Financial Authorization Boundaries', async () => {
    // Check initial fund balance
    const balanceRes = await fetch(`${BASE_URL}/api/procurement/balance`);
    const balanceData = await balanceRes.json();
    assert.strictEqual(balanceData.balance, 124.50);

    // Retrieve procurement proposals (Outerwear has 1 item, target is 3, so outerwear gap should be medium priority)
    const proposalsRes = await fetch(`${BASE_URL}/api/procurement/proposals`);
    const proposals = await proposalsRes.json();
    assert.ok(proposals.length > 0);
    
    // Find Footwear proposal (cost $85.00)
    const footwearProposal = proposals.find(p => p.gapIdentified.includes("Footwear"));
    assert.ok(footwearProposal);
    assert.strictEqual(footwearProposal.estimatedCost, 85.00);

    // Authorize within balance budget ($85.00 < $124.50)
    const authRes = await fetch(`${BASE_URL}/api/procurement/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proposal: footwearProposal })
    });
    assert.strictEqual(authRes.status, 200);
    const authResult = await authRes.json();
    assert.strictEqual(authResult.success, true);
    assert.strictEqual(authResult.balance, 39.50); // 124.50 - 85.00 = 39.50

    // Try to authorize when exceeding balance budget ($120.00 > $39.50)
    const outerwearProposal = proposals.find(p => p.gapIdentified.includes("Outerwear"));
    assert.ok(outerwearProposal);
    
    const rejectRes = await fetch(`${BASE_URL}/api/procurement/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proposal: outerwearProposal })
    });
    
    // Server should reject and return status 400 with a descriptive error
    assert.strictEqual(rejectRes.status, 400);
    const rejectResult = await rejectRes.json();
    assert.match(rejectResult.error, /Insufficient fund balance/);
    
    // Verify Warning was added to logs
    const logs = LoggingService.getLogs();
    const warningLog = logs.find(log => log.type === 'WARNING');
    assert.ok(warningLog);
    assert.match(warningLog.message, /Insufficient funds for/);
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. TEST STATUS TRANSITIONS & CLOSED-LOOP SALES RECONCILIATION
  // ─────────────────────────────────────────────────────────────────────────────
  await t.test('5. Wardrobe Lifecycle - Transition Status and Sales Capital Inflow', async () => {
    // Transition item status to "sold" with a realized price of $90.00
    const transitionRes = await fetch(`${BASE_URL}/api/inventory/${savedItemId}/status?status=sold&realizedPrice=90`, {
      method: 'PUT'
    });

    assert.strictEqual(transitionRes.status, 200);
    const updatedItem = await transitionRes.json();
    assert.strictEqual(updatedItem.status, "sold");

    // Check that fund balance got credited ($39.50 + $90.00 = $129.50)
    const balanceRes = await fetch(`${BASE_URL}/api/procurement/balance`);
    const balanceData = await balanceRes.json();
    assert.strictEqual(balanceData.balance, 129.50);

    // Verify FINANCIAL log for the sale inflow
    const logs = LoggingService.getLogs();
    const financialLog = logs.find(log => log.type === 'FINANCIAL' && log.message.includes("CREDIT"));
    assert.ok(financialLog);
    assert.match(financialLog.message, /\+\$90\.00/);
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. TEST LOGS SYSTEM & FILTERABILITY
  // ─────────────────────────────────────────────────────────────────────────────
  await t.test('6. Logs System - Retrieval, Filterability, and Cleanup', async () => {
    // Get all logs
    const logsRes = await fetch(`${BASE_URL}/api/logs`);
    const allLogs = await logsRes.json();
    assert.ok(allLogs.length > 0);

    // Filter by FINANCIAL
    const finRes = await fetch(`${BASE_URL}/api/logs?type=FINANCIAL`);
    const finLogs = await finRes.json();
    assert.ok(finLogs.length > 0);
    assert.ok(finLogs.every(log => log.type === 'FINANCIAL'));

    // Clear logs
    const clearRes = await fetch(`${BASE_URL}/api/logs`, {
      method: 'DELETE'
    });
    assert.strictEqual(clearRes.status, 200);

    // Verify they are empty
    const checkRes = await fetch(`${BASE_URL}/api/logs`);
    const checkLogs = await checkRes.json();
    assert.strictEqual(checkLogs.length, 0);
  });

});
