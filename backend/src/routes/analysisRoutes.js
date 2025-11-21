const express = require('express');
const router = express.Router();
const {
  getAnalysis,
  getCompanySummary,
  getGaps,
  getActionPlan,
  getCoverage,
  getAIStats
} = require('../controllers/analysisController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Get AI usage statistics (admin only)
router.get('/ai/stats', authorize('admin'), getAIStats);

// Company-wide summary (must come before /:id routes)
router.get('/company/summary', getCompanySummary);

// Analysis by ID
router.get('/:id', getAnalysis);
router.get('/:id/gaps', getGaps);
router.get('/:id/action-plan', getActionPlan);
router.get('/:id/coverage', getCoverage);

module.exports = router;
