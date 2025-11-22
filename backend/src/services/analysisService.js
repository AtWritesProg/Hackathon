const AnalysisResult = require('../models/AnalysisResult');
const PolicyDocument = require('../models/PolicyDocument');
const aiService = require('./aiService');
const policyService = require('./PolicyService');
const blockchainService = require('./blockchainService');
const security = require('../config/security');
const logger = require('../utils/logger');

class AnalysisService {
  /**
   * Full analysis pipeline
   */
  async analyzePolicyDocument(policyId) {
    const startTime = Date.now();
    
    try {
      logger.info(`🔬 Starting analysis for policy: ${policyId}`);
      
      // Update status
      await policyService.updateStatus(policyId, 'processing');
      
      // Step 1: Get policy and decrypt
      const policy = await PolicyDocument.findById(policyId);
      if (!policy) {
        throw new Error('Policy not found');
      }
      
      const decrypted = security.decryptFile(policy.encryptedData, policy.encryptionIV);
      
      // Save temp file for text extraction
      const tempPath = `/tmp/${policy._id}.${policy.mimeType.split('/')[1]}`;
      const fs = require('fs').promises;
      await fs.writeFile(tempPath, decrypted);
      
      // Step 2: Extract text
      logger.info('   📄 Extracting text...');
      const extractedText = await aiService.extractText(tempPath, policy.mimeType);
      
      // Generate content hash
      const contentHash = security.generateHash(extractedText);
      
      // Update policy with extracted text
      policy.extractedText = extractedText;
      policy.contentHash = contentHash;
      await policy.save();
      
      // Clean up temp file
      await fs.unlink(tempPath);
      
      // Step 3: AI Analysis
      logger.info('   🤖 Classifying content...');
      const classification = await aiService.classifyContent(extractedText);
      
      logger.info('   🗺️  Mapping to ISO 27001...');
      const isoMapping = await aiService.mapToISO(extractedText);
      
      logger.info('   🔍 Identifying gaps...');
      const gaps = aiService.identifyGaps(isoMapping);
      
      logger.info('   📋 Generating action plan...');
      const actionPlan = aiService.generateActionPlan(gaps);
      
      logger.info('   📊 Calculating coverage...');
      const coverage = aiService.calculateCoverage(isoMapping);
      
      // Step 4: Check for overlaps (simplified - compare with other policies)
      const overlaps = await this.detectOverlaps(policy.companyId, policyId, extractedText);
      
      // Step 5: Create analysis result
      const analysis = await AnalysisResult.create({
        policyId: policy._id,
        companyId: policy.companyId,
        isoMapping: new Map(Object.entries(isoMapping)),
        overallCoverage: coverage,
        gaps,
        overlaps,
        actionPlan,
        aiModel: aiService.mode,
        aiConfidence: aiService.mode === 'mock' ? 0.85 : 0.95,
        processingTime: Date.now() - startTime
      });
      
      // Step 6: Link analysis to policy
      await policyService.linkAnalysis(policyId, analysis._id);
      
      // Step 7: Log to blockchain (optional)
      try {
        if (blockchainService.logAnalysisComplete) {
          await blockchainService.logAnalysisComplete({
            policyId: policy._id.toString(),
            companyId: policy.companyId.toString(),
            coverage,
            gapsCount: gaps.length
          });
        }

        if (blockchainService.logActionPlanGenerated) {
          await blockchainService.logActionPlanGenerated({
            policyId: policy._id.toString(),
            companyId: policy.companyId.toString(),
            actionCount: actionPlan.length
          });
        }
      } catch (blockchainError) {
        logger.warn('Blockchain logging failed (non-critical):', blockchainError.message);
      }
      
      const processingTime = Date.now() - startTime;
      logger.info(`✅ Analysis completed in ${processingTime}ms`);
      
      return analysis;
      
    } catch (error) {
      logger.error(`Analysis failed: ${error.message}`);
      await policyService.updateStatus(policyId, 'failed');
      throw error;
    }
  }

  /**
   * Detect overlaps with other policies (simplified)
   */
  async detectOverlaps(companyId, currentPolicyId, text) {
    try {
      // Get other analyzed policies
      const otherPolicies = await PolicyDocument.find({
        companyId,
        _id: { $ne: currentPolicyId },
        status: 'analyzed',
        extractedText: { $exists: true }
      }).limit(10);
      
      const overlaps = [];
      
      for (const otherPolicy of otherPolicies) {
        const similarity = this.calculateSimilarity(text, otherPolicy.extractedText);
        
        if (similarity > 0.3) { // 30% similarity threshold
          overlaps.push({
            policyId: otherPolicy._id,
            policyName: otherPolicy.policyName,
            similarity: Math.round(similarity * 100) / 100,
            sections: ['Content overlap detected']
          });
        }
      }
      
      return overlaps;
      
    } catch (error) {
      logger.warn('Overlap detection failed:', error.message);
      return [];
    }
  }

  /**
   * Simple similarity calculation (Jaccard similarity)
   */
  calculateSimilarity(text1, text2) {
    const words1 = new Set(text1.toLowerCase().split(/\s+/));
    const words2 = new Set(text2.toLowerCase().split(/\s+/));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    return intersection.size / union.size;
  }

  /**
   * Get analysis by ID
   */
  async getAnalysisById(analysisId) {
    const analysis = await AnalysisResult.findById(analysisId)
      .populate('policyId');
    
    if (!analysis) {
      throw new Error('Analysis not found');
    }
    
    // Convert Map to Object for JSON response
    analysis.isoMapping = Object.fromEntries(analysis.isoMapping);
    
    return analysis;
  }

  /**
   * Get company-wide analysis summary
   */
  async getCompanySummary(companyId) {
    const analyses = await AnalysisResult.find({ companyId })
      .populate('policyId');
    
    if (analyses.length === 0) {
      return {
        totalPolicies: 0,
        averageCoverage: 0,
        totalGaps: 0,
        criticalGaps: 0
      };
    }
    
    const totalCoverage = analyses.reduce((sum, a) => sum + a.overallCoverage, 0);
    const allGaps = analyses.flatMap(a => a.gaps);
    
    return {
      totalPolicies: analyses.length,
      averageCoverage: Math.round(totalCoverage / analyses.length),
      totalGaps: allGaps.length,
      criticalGaps: allGaps.filter(g => g.severity === 'critical').length,
      highGaps: allGaps.filter(g => g.severity === 'high').length
    };
  }
}

module.exports = new AnalysisService();