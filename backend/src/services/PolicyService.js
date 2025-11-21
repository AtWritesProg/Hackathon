const PolicyDocument = require('../models/PolicyDocument');
const security = require('../config/security');
const logger = require('../utils/logger');
const fs = require('fs').promises;

class PolicyService {
  /**
   * Save uploaded policy with encryption
   */
  async savePolicy(fileData, userId, companyId) {
    try {
      logger.info(`💾 Saving policy: ${fileData.originalname}`);
      
      // Read file buffer
      const fileBuffer = await fs.readFile(fileData.path);
      
      // Generate file hash (before encryption)
      const fileHash = security.generateHash(fileBuffer);
      
      // Encrypt file
      const { encryptedData, iv } = security.encryptFile(fileBuffer);
      
      // Create policy document
      const policy = await PolicyDocument.create({
        userId,
        companyId,
        policyName: fileData.originalname.replace(/\.[^/.]+$/, ''), // Remove extension
        originalFileName: fileData.originalname,
        fileSize: fileData.size,
        mimeType: fileData.mimetype,
        encryptedData,
        encryptionIV: iv,
        fileHash,
        status: 'uploaded'
      });
      
      // Clean up temp file
      await fs.unlink(fileData.path);
      
      logger.info(`✅ Policy saved with ID: ${policy._id}`);
      
      return policy;
      
    } catch (error) {
      logger.error(`Failed to save policy: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get policy by ID
   */
  async getPolicyById(policyId, userId) {
    const policy = await PolicyDocument.findOne({
      _id: policyId,
      userId
    }).populate('analysisId');
    
    if (!policy) {
      throw new Error('Policy not found');
    }
    
    return policy;
  }

  /**
   * Get all policies for a company
   */
  async getPoliciesByCompany(companyId, filters = {}) {
    const query = { companyId };
    
    if (filters.status) {
      query.status = filters.status;
    }
    
    const policies = await PolicyDocument.find(query)
      .populate('analysisId')
      .sort({ uploadedAt: -1 });
    
    return policies;
  }

  /**
   * Decrypt and retrieve file
   */
  async decryptFile(policyId, userId) {
    const policy = await this.getPolicyById(policyId, userId);
    
    const decrypted = security.decryptFile(
      policy.encryptedData,
      policy.encryptionIV
    );
    
    return {
      buffer: decrypted,
      fileName: policy.originalFileName,
      mimeType: policy.mimeType
    };
  }

  /**
   * Update policy status
   */
  async updateStatus(policyId, status) {
    await PolicyDocument.findByIdAndUpdate(policyId, { status });
    logger.info(`Policy ${policyId} status updated to: ${status}`);
  }

  /**
   * Link analysis to policy
   */
  async linkAnalysis(policyId, analysisId) {
    await PolicyDocument.findByIdAndUpdate(policyId, {
      analysisId,
      status: 'analyzed'
    });
  }

  /**
   * Delete policy
   */
  async deletePolicy(policyId, userId) {
    const policy = await this.getPolicyById(policyId, userId);
    await policy.deleteOne();
    logger.info(`Policy deleted: ${policyId}`);
    return true;
  }
}

module.exports = new PolicyService();