const policyService = require('../services/PolicyService');
const analysisService = require('../services/analysisService');
const blockchainService = require('../services/blockchainService');
const logger = require('../utils/logger');

/**
 * @desc    Upload policy document
 * @route   POST /api/policies/upload
 * @access  Private
 */
exports.uploadPolicy = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    logger.info(`📤 Policy upload by user: ${req.user.email}`);

    // Save policy with encryption
    const policy = await policyService.savePolicy(
      req.file,
      req.userId,
      req.companyId
    );

    // Log to blockchain (skip if blockchain is disabled)
    try {
      if (blockchainService.registerPolicy) {
        const blockchainResult = await blockchainService.registerPolicy(
          `0x${policy.fileHash}`, // documentHash with 0x prefix
          `0x${policy.fileHash}`, // contentHash (using same for now) with 0x prefix
          'A.5.1', // isoCategory (default)
          policy.companyId.toString(), // companyId
          req.user.email, // uploadedBy
          policy.originalFileName, // policyName
          policy._id.toString(), // mongoId
          policy.fileSize // fileSize
        );

        if (blockchainResult) {
          logger.info(`✅ Blockchain registration successful: ${blockchainResult.transactionHash}`);
          // Update policy with blockchain tx hash
          policy.blockchainTxHash = blockchainResult.transactionHash;
          await policy.save();
        }
      }
    } catch (blockchainError) {
      logger.warn('Blockchain registration failed (non-critical):', blockchainError.shortMessage || blockchainError.message);
      // Continue without blockchain - it's optional
    }

    // Trigger analysis asynchronously (don't wait for completion)
    analysisService.analyzePolicyDocument(policy._id)
      .then(() => {
        logger.info(`Analysis completed for policy: ${policy._id}`);
      })
      .catch(err => {
        logger.error(`Analysis failed for policy ${policy._id}:`, err);
      });

    // Create analysis stub (actual analysis runs asynchronously)
    const analysisStub = {
      _id: policy._id, // Use policy ID as placeholder until real analysis is created
      status: 'processing'
    };

    res.status(201).json({
      success: true,
      message: 'Policy uploaded successfully. Analysis in progress.',
      data: {
        policy: {
          _id: policy._id,
          originalFileName: policy.originalFileName,
          fileSize: policy.fileSize,
          status: policy.status,
          blockchainTxHash: policy.blockchainTxHash
        },
        analysis: analysisStub
      }
    });
  } catch (error) {
    logger.error('Upload error:', error);
    next(error);
  }
};

/**
 * @desc    Get all policies for current user's company
 * @route   GET /api/policies
 * @access  Private
 */
exports.getPolicies = async (req, res, next) => {
  try {
    const { status } = req.query;
    
    const policies = await policyService.getPoliciesByCompany(
      req.companyId,
      { status }
    );

    res.status(200).json({
      success: true,
      count: policies.length,
      data: policies.map(p => ({
        id: p._id,
        policyName: p.policyName,
        fileName: p.originalFileName,
        fileSize: p.fileSize,
        status: p.status,
        uploadedAt: p.uploadedAt,
        hasAnalysis: !!p.analysisId,
        analysisId: p.analysisId?._id
      }))
    });
  } catch (error) {
    logger.error('Get policies error:', error);
    next(error);
  }
};

/**
 * @desc    Get single policy by ID
 * @route   GET /api/policies/:id
 * @access  Private
 */
exports.getPolicyById = async (req, res, next) => {
  try {
    const policy = await policyService.getPolicyById(
      req.params.id,
      req.userId
    );

    res.status(200).json({
      success: true,
      data: {
        id: policy._id,
        policyName: policy.policyName,
        fileName: policy.originalFileName,
        fileSize: policy.fileSize,
        mimeType: policy.mimeType,
        fileHash: policy.fileHash,
        status: policy.status,
        uploadedAt: policy.uploadedAt,
        blockchainTxHash: policy.blockchainTxHash,
        hasAnalysis: !!policy.analysisId,
        analysisId: policy.analysisId?._id
      }
    });
  } catch (error) {
    logger.error('Get policy error:', error);
    next(error);
  }
};

/**
 * @desc    Download policy file
 * @route   GET /api/policies/:id/download
 * @access  Private
 */
exports.downloadPolicy = async (req, res, next) => {
  try {
    const { buffer, fileName, mimeType } = await policyService.decryptFile(
      req.params.id,
      req.userId
    );

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(buffer);
  } catch (error) {
    logger.error('Download error:', error);
    next(error);
  }
};

/**
 * @desc    Delete policy
 * @route   DELETE /api/policies/:id
 * @access  Private (Admin only)
 */
exports.deletePolicy = async (req, res, next) => {
  try {
    await policyService.deletePolicy(req.params.id, req.userId);

    res.status(200).json({
      success: true,
      message: 'Policy deleted successfully'
    });
  } catch (error) {
    logger.error('Delete policy error:', error);
    next(error);
  }
};

/**
 * @desc    Trigger manual analysis
 * @route   POST /api/policies/:id/analyze
 * @access  Private
 */
exports.triggerAnalysis = async (req, res, next) => {
  try {
    logger.info(`🔄 Manual analysis triggered for policy: ${req.params.id}`);

    // Trigger analysis (returns immediately)
    analysisService.analyzePolicyDocument(req.params.id)
      .then(() => {
        logger.info(`Analysis completed for policy: ${req.params.id}`);
      })
      .catch(err => {
        logger.error(`Analysis failed:`, err);
      });

    res.status(202).json({
      success: true,
      message: 'Analysis started. Check back shortly for results.'
    });
  } catch (error) {
    logger.error('Trigger analysis error:', error);
    next(error);
  }
};