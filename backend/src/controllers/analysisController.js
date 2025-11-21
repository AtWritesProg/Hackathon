const analysisService = require('../services/analysisService');
const aiService = require('../services/aiService');
const logger = require('../utils/logger');

/**
 * @desc    Get analysis result by ID
 * @route   GET /api/analysis/:id
 * @access  Private
 */
exports.getAnalysis = async (req, res, next) => {
  try {
    const analysis = await analysisService.getAnalysisById(req.params.id);

    res.status(200).json({
      success: true,
      data: {
        id: analysis._id,
        policyId: analysis.policyId._id,
        policyName: analysis.policyId.policyName,
        isoMapping: analysis.isoMapping,
        overallCoverage: analysis.overallCoverage,
        gaps: analysis.gaps,
        overlaps: analysis.overlaps,
        actionPlan: analysis.actionPlan,
        aiModel: analysis.aiModel,
        aiConfidence: analysis.aiConfidence,
        analyzedAt: analysis.analyzedAt,
        processingTime: analysis.processingTime
      }
    });
  } catch (error) {
    logger.error('Get analysis error:', error);
    next(error);
  }
};

/**
 * @desc    Get company-wide analysis summary
 * @route   GET /api/analysis/company/summary
 * @access  Private
 */
exports.getCompanySummary = async (req, res, next) => {
  try {
    const summary = await analysisService.getCompanySummary(req.companyId);

    res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    logger.error('Get company summary error:', error);
    next(error);
  }
};

/**
 * @desc    Get gaps for a specific policy
 * @route   GET /api/analysis/:id/gaps
 * @access  Private
 */
exports.getGaps = async (req, res, next) => {
  try {
    const analysis = await analysisService.getAnalysisById(req.params.id);

    res.status(200).json({
      success: true,
      data: {
        policyName: analysis.policyId.policyName,
        totalGaps: analysis.gaps.length,
        gaps: analysis.gaps,
        criticalGaps: analysis.gaps.filter(g => g.severity === 'critical').length,
        highGaps: analysis.gaps.filter(g => g.severity === 'high').length
      }
    });
  } catch (error) {
    logger.error('Get gaps error:', error);
    next(error);
  }
};

/**
 * @desc    Get action plan for a policy
 * @route   GET /api/analysis/:id/action-plan
 * @access  Private
 */
exports.getActionPlan = async (req, res, next) => {
  try {
    const analysis = await analysisService.getAnalysisById(req.params.id);

    res.status(200).json({
      success: true,
      data: {
        policyName: analysis.policyId.policyName,
        totalActions: analysis.actionPlan.length,
        actionPlan: analysis.actionPlan
      }
    });
  } catch (error) {
    logger.error('Get action plan error:', error);
    next(error);
  }
};

/**
 * @desc    Get ISO coverage breakdown
 * @route   GET /api/analysis/:id/coverage
 * @access  Private
 */
exports.getCoverage = async (req, res, next) => {
  try {
    const analysis = await analysisService.getAnalysisById(req.params.id);

    const mapping = analysis.isoMapping;
    const breakdown = {
      full: [],
      partial: [],
      missing: []
    };

    for (const [category, status] of Object.entries(mapping)) {
      breakdown[status].push(category);
    }

    res.status(200).json({
      success: true,
      data: {
        overallCoverage: analysis.overallCoverage,
        breakdown,
        summary: {
          fullCoverage: breakdown.full.length,
          partialCoverage: breakdown.partial.length,
          missingCoverage: breakdown.missing.length,
          total: Object.keys(mapping).length
        }
      }
    });
  } catch (error) {
    logger.error('Get coverage error:', error);
    next(error);
  }
};

/**
 * @desc    Get AI service usage statistics
 * @route   GET /api/analysis/ai/stats
 * @access  Private (Admin only)
 */
exports.getAIStats = async (req, res, next) => {
  try {
    const stats = aiService.getUsageStats();

    res.status(200).json({
      success: true,
      data: {
        mode: process.env.AI_MODE || 'mock',
        ...stats,
        rateLimit: {
          current: stats.currentHourCalls,
          limit: stats.hourlyLimit,
          percentage: ((stats.currentHourCalls / stats.hourlyLimit) * 100).toFixed(1) + '%'
        }
      }
    });
  } catch (error) {
    logger.error('Get AI stats error:', error);
    next(error);
  }
};