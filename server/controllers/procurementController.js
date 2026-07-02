import { 
  inventoryDB, 
  getFundBalance, 
  identifyGaps, 
  authorizePurchase, 
  reconcileSaleRevenue  
} from '../services/procurementService.js';
import { LoggingService } from '../services/loggingService.js';
import { v4 as uuidv4 } from 'uuid';

export const getInventoryList = (req, res) => {
  res.status(200).json(inventoryDB);
};

export const addInventoryItem = async (req, res) => {
  try {
    const { item } = req.body;
    if (!item) {
      return res.status(400).json({ error: "No item data provided" });
    }

    const newItem = {
      ...item,
      id: item.id || uuidv4(),
      status: item.status || 'active',
      dateAdded: item.dateAdded || new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    };

    inventoryDB.push(newItem);

    await LoggingService.addLog(
      'INFO',
      `Inventory added: ${newItem.brand} ${newItem.category} (${newItem.era})`,
      newItem
    );

    res.status(201).json(newItem);    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateInventoryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, realizedPrice } = req.query;

    if (!status) {
      return res.status(400).json({ error: "No status parameter provided" });
    }

    const item = inventoryDB.find(i => i.id === id);
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    if (status === 'sold') {
      const price = Number(realizedPrice) || item.liquidationStrategy?.listingPrice || item.estimatedValue;
      await reconcileSaleRevenue(id, price);
    } else {
      const oldStatus = item.status;
      item.status = status;
      item.lastUpdated = new Date().toISOString();
      await LoggingService.auditInventoryTransition(id, oldStatus, status);
    }

    res.status(200).json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const fetchFundBalance = (req, res) => {
  res.status(200).json({ balance: getFundBalance() });
};

export const fetchProposalsList = (req, res) => {
  res.status(200).json(identifyGaps());
};

export const authorizePurchaseProposal = async (req, res) => {
  try {
    const { proposal } = req.body;
    if (!proposal) {
      return res.status(400).json({ error: "No proposal provided" });
    }

    const newBalance = await authorizePurchase(proposal);
    res.status(200).json({ success: true, balance: newBalance });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
