import express from 'express';
import { handleImageAnalysis } from '../controllers/analysisController.js';
import { processLiquidation } from '../services/liquidationService.js';
import { 
  getInventoryList, 
  addInventoryItem, 
  updateInventoryStatus, 
  fetchFundBalance, 
  fetchProposalsList, 
  authorizePurchaseProposal 
} from '../controllers/procurementController.js';
import logsRouter from './logs.js';

const router = express.Router();

// System Logs endpoints
router.use('/logs', logsRouter);

// Vision Pipeline: Image Intake
router.post('/analyze-image', handleImageAnalysis);

// Liquidation Route: Strategy Generation
router.post('/generate-strategy', (req, res) => {
    try {
        const { item } = req.body;
        if (!item) {
            return res.status(400).json({
                success: false,
                error: "BadRequest",
                message: "No inventory item metadata provided."
            });
        }

        const strategy = processLiquidation(item);

        return res.status(200).json({
            success: true,
            timestamp: new Date().toISOString(),
            data: strategy
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            error: "InternalServerError",
            message: error.message
        });
    }
});

// Inventory routes
router.get('/inventory', getInventoryList);
router.post('/inventory', addInventoryItem);
router.put('/inventory/:id/status', updateInventoryStatus);

// Procurement and Balance routes
router.get('/procurement/balance', fetchFundBalance);
router.get('/procurement/proposals', fetchProposalsList);
router.post('/procurement/authorize', authorizePurchaseProposal);

export default router;
