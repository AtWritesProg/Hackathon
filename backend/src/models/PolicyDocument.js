const mongoose = require('mongoose');

const policyDocumentSchema = new mongoose.Schema({
  // Basic Information
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  policyName: {
    type: String,
    required: true,
    trim: true
  },
  
  // File Information
  originalFileName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  
  // Encrypted File Storage
  encryptedData: {
    type: String,
    required: true
  },
  encryptionIV: {
    type: String,
    required: true
  },
  
  // Hashes for Integrity
  fileHash: {
    type: String,
    required: true,
    unique: true
  },
  contentHash: {
    type: String
  },
  
  // Extracted Content
  extractedText: {
    type: String
  },
  
  // Blockchain Reference
  blockchainPolicyId: {
    type: Number
  },
  blockchainTxHash: {
    type: String
  },
  blockchainTimestamp: {
    type: Number
  },
  
  // Processing Status
  status: {
    type: String,
    enum: ['uploaded', 'processing', 'analyzed', 'failed'],
    default: 'uploaded'
  },
  
  // Linked Analysis
  analysisId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AnalysisResult'
  },
  
  // Metadata
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  version: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true
});

// Indexes
policyDocumentSchema.index({ companyId: 1, status: 1 });
policyDocumentSchema.index({ fileHash: 1 });
policyDocumentSchema.index({ userId: 1 });

module.exports = mongoose.model('PolicyDocument', policyDocumentSchema);