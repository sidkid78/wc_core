import { useState, useCallback, useEffect } from 'react';
import { 
  InventoryItem, 
  SystemLog, 
  ProcurementProposal, 
  LogType, 
  ItemStatus 
} from '../types/schema';
import { v4 as uuidv4 } from 'uuid';

export const useGripsStore = () => {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [fundBalance, setFundBalance] = useState<number>(124.50);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [proposals, setProposals] = useState<ProcurementProposal[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  // Internal Helper: Add to System Log
  const addLog = useCallback((type: LogType, message: string, metadata?: any) => {
    const newLog: SystemLog = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      type,
      message,
      metadata
    };
    setLogs(prev => [newLog, ...prev].slice(0, 100)); // Keep last 100 logs
  }, []);

  // Fetch initial logs from backend to sync
  const fetchBackendLogs = useCallback(async () => {
    try {
      const response = await fetch('/api/logs');
      if (response.ok) {
        const backendLogs = await response.json();
        if (Array.isArray(backendLogs)) {
          setLogs(backendLogs);
        }
      }
    } catch (e) {
      // Local fallback
    }
  }, []);

  useEffect(() => {
    fetchBackendLogs();
    const interval = setInterval(fetchBackendLogs, 5000);
    return () => clearInterval(interval);
  }, [fetchBackendLogs]);

  // Sync fund balance with backend
  const fetchFundBalance = useCallback(async () => {
    try {
      const response = await fetch('/api/procurement/balance');
      if (response.ok) {
        const data = await response.json();
        if (typeof data.balance === 'number') {
          setFundBalance(data.balance);
        }
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    fetchFundBalance();
    const interval = setInterval(fetchFundBalance, 5000);
    return () => clearInterval(interval);
  }, [fetchFundBalance]);

  // Sync active proposals with backend
  const fetchProposals = useCallback(async () => {
    try {
      const response = await fetch('/api/procurement/proposals');
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          setProposals(data);
        }
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    fetchProposals();
    const interval = setInterval(fetchProposals, 5000);
    return () => clearInterval(interval);
  }, [fetchProposals]);

  // Sync inventory with backend
  const fetchInventory = useCallback(async () => {
    try {
      const response = await fetch('/api/inventory');
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          setInventory(data);
        }
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    fetchInventory();
    const interval = setInterval(fetchInventory, 5000);
    return () => clearInterval(interval);
  }, [fetchInventory]);

  // Action: Analyze Image & Generate Strategy
  const uploadAndAnalyzeImage = useCallback(async (base64Image: string) => {
    setIsAnalyzing(true);
    addLog('INFO', 'Initiating image intake via Vision Pipeline...');
    try {
      // 1. Analyze image
      const analysisRes = await fetch('/api/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Image })
      });
      if (!analysisRes.ok) throw new Error('Vision analysis failed');
      const analysisData = await analysisRes.json();
      const metadata = analysisData.data;

      addLog('INFO', `Vision extraction successful: identified brand '${metadata.brand}'`, metadata);

      // 2. Generate liquidation strategy
      addLog('INFO', 'Generating strategic liquidation directives...');
      const strategyRes = await fetch('/api/generate-strategy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item: metadata })
      });
      if (!strategyRes.ok) throw new Error('Strategy generation failed');
      const strategyData = await strategyRes.json();
      const strategy = strategyData.data;

      addLog('ACTION', `Platform routed to ${strategy.targetPlatform} as a ${strategy.suggestedAction}`, strategy);

      // 3. Add to inventory on backend
      const itemPayload = {
        ...metadata,
        status: 'active',
        liquidationStrategy: strategy
      };

      const invRes = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item: itemPayload })
      });
      if (!invRes.ok) throw new Error('Saving inventory item failed');
      
      await fetchInventory();
      await fetchProposals();
      await fetchBackendLogs();
    } catch (error: any) {
      addLog('WARNING', `Intake Pipeline failed: ${error.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  }, [addLog, fetchInventory, fetchProposals, fetchBackendLogs]);

  // Action: Transition Status (e.g. active -> flagged_for_sale -> listed -> sold)
  const transitionStatus = useCallback(async (id: string, newStatus: ItemStatus, realizedPrice?: number) => {
    try {
      const url = realizedPrice !== undefined
        ? `/api/inventory/${id}/status?status=${newStatus}&realizedPrice=${realizedPrice}`
        : `/api/inventory/${id}/status?status=${newStatus}`;
        
      const res = await fetch(url, {
        method: 'PUT'
      });
      if (res.ok) {
        addLog('ACTION', `Transitioned item ${id.slice(0, 8)} to ${newStatus}`);
        await fetchInventory();
        await fetchFundBalance();
        await fetchProposals();
        await fetchBackendLogs();
      } else {
        throw new Error('Failed to update status on server');
      }
    } catch (error: any) {
      addLog('WARNING', `Status transition failed: ${error.message}`);
    }
  }, [addLog, fetchInventory, fetchFundBalance, fetchProposals, fetchBackendLogs]);

  // Action: Authorize Purchase Proposal
  const authorizePurchase = useCallback(async (proposal: ProcurementProposal) => {
    if (fundBalance >= proposal.estimatedCost) {
      try {
        const res = await fetch('/api/procurement/authorize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ proposal })
        });
        if (res.ok) {
          addLog('FINANCIAL', `Authorized purchase of '${proposal.gapIdentified}' for $${proposal.estimatedCost.toFixed(2)}`);
          await fetchInventory();
          await fetchFundBalance();
          await fetchProposals();
          await fetchBackendLogs();
          return true;
        } else {
          throw new Error('Authorization rejected by server');
        }
      } catch (error: any) {
        addLog('WARNING', `Purchase authorization failed: ${error.message}`);
        return false;
      }
    } else {
      addLog('WARNING', `Insufficient funds for '${proposal.gapIdentified}'. Required: $${proposal.estimatedCost.toFixed(2)}, Available: $${fundBalance.toFixed(2)}`);
      return false;
    }
  }, [fundBalance, addLog, fetchInventory, fetchFundBalance, fetchProposals, fetchBackendLogs]);

  return {
    inventory,
    fundBalance,
    logs,
    proposals,
    isAnalyzing,
    uploadAndAnalyzeImage,
    transitionStatus,
    authorizePurchase,
    fetchBackendLogs
  };
};
