const express = require('express');
const router = express.Router();
const {
  uploadPolicy,
  getPolicies,
  getPolicyById,
  downloadPolicy,
  deletePolicy,
  triggerAnalysis
} = require('../controllers/policyController');
const { protect, authorize } = require('../middleware/auth');
const { upload, handleMulterError } = require('../middleware/upload');

// All routes require authentication
router.use(protect);

// Upload policy
router.post(
  '/upload',
  upload.single('policy'),
  handleMulterError,
  uploadPolicy
);

// Get all policies
router.get('/', getPolicies);

// Get single policy
router.get('/:id', getPolicyById);

// Download policy file
router.get('/:id/download', downloadPolicy);

// Trigger manual analysis
router.post('/:id/analyze', triggerAnalysis);

// Delete policy (admin only)
router.delete('/:id', authorize('admin'), deletePolicy);

module.exports = router;