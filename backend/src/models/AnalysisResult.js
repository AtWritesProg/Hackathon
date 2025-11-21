const mongoose = require('mongoose');

const analysisResultSchema = new mongoose.Schema({
  // Reference to Policy
  policyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PolicyDocument',
    required: true
  },
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  
  // ISO 27001 Mapping
  isoMapping: {
    type: Map,
    of: String, // "full", "partial", "missing"
    required: true
  },
  
  // Overall Coverage
  overallCoverage: {
    type: Number, // 0-100
    required: true
  },
  
  // Gaps Identified
  gaps: [{
    category: {
      type: String,
      required: true
    },
    reason: {
      type: String,
      required: true
    },
    severity: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium'
    }
  }],
  
  // Overlaps with Other Policies
  overlaps: [{
    policyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PolicyDocument'
    },
    policyName: String,
    similarity: Number,
    sections: [String]
  }],
  
  // Action Plan
  actionPlan: [{
    priority: {
      type: Number,
      required: true
    },
    task: {
      type: String,
      required: true
    },
    risk: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      required: true
    },
    estimatedEffort: String,
    category: String
  }],
  
  // AI Metadata
  aiModel: {
    type: String,
    default: 'mock'
  },
  aiConfidence: {
    type: Number,
    min: 0,
    max: 1
  },
  
  // Analysis Metadata
  analyzedAt: {
    type: Date,
    default: Date.now
  },
  processingTime: {
    type: Number // milliseconds
  }
}, {
  timestamps: true
});

// Indexes
analysisResultSchema.index({ policyId: 1 });
analysisResultSchema.index({ companyId: 1 });

module.exports = mongoose.model('AnalysisResult', analysisResultSchema);