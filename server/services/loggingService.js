import { v4 as uuidv4 } from 'uuid';

/**
 * In-memory log store
 */
let systemLogs = [];

export const LoggingService = {
  addLog: async (type, message, metadata = null) => {
    const newLog = {
      id: uuidv4(),
      type,
      message,
      timestamp: new Date().toISOString(),
      metadata,
    };

    systemLogs = [newLog, ...systemLogs].slice(0, 100);
    console.log(`[${newLog.type}] ${newLog.message}`);
    return newLog;
  },

  getLogs: (type = null) => {
    if (type && type !== 'ALL') {
      return systemLogs.filter(log => log.type === type);
    }
    return systemLogs;
  },

  clearLogs: () => {
    systemLogs = [];
  },

  auditInventoryTransition: async (itemId, fromStatus, toStatus) => {
    return await LoggingService.addLog(
      'ACTION',
      `Status Transition: Item ${itemId.substring(0, 8)} moved from '${fromStatus}' to '${toStatus}'.`,
      { itemId, fromStatus, toStatus }
    );
  }
};
