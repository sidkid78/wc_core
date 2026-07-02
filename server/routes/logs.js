import express from 'express';
import { LoggingService } from '../services/loggingService.js';

const router = express.Router();

/**
 * GET /api/logs
 * Fetches the system audit trail logs.
 * Supports optional query parameter: ?type=INFO|ACTION|WARNING|FINANCIAL
 */
router.get('/', (req, res) => {
  try {
    const { type } = req.query;
    const logs = LoggingService.getLogs(type);
    return res.status(200).json(logs);
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: "InternalServerError",
      message: error.message,
    });
  }
});

/**
 * POST /api/logs
 * Manually adds a new log event to the audit trail.
 */
router.post('/', async (req, res) => {
  try {
    const { type, message, metadata } = req.body;
    if (!type || !message) {
      return res.status(400).json({
        success: false,
        error: "BadRequest",
        message: "Missing 'type' or 'message' in request body.",
      });
    }

    const log = await LoggingService.addLog(type, message, metadata);
    return res.status(201).json(log);
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: "InternalServerError",
      message: error.message,
    });
  }
});

/**
 * DELETE /api/logs
 * Clears all system logs in the in-memory store.
 */
router.delete('/', (req, res) => {
  try {
    LoggingService.clearLogs();
    return res.status(200).json({
      success: true,
      message: "All system logs cleared successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: "InternalServerError",
      message: error.message,
    });
  }
});

export default router;
