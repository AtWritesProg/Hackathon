const logger = require('../utils/logger');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const fs = require('fs').promises;

/**
 * AI Service - Supports both MOCK and LIVE (Stack AI) modes
 *
 * AI_MODE=mock  : Returns static sample responses (default)
 * AI_MODE=live  : Calls Stack AI API
 *
 * SECURITY: Never hardcode API keys - always use environment variables
 */
class AIService {
  constructor() {
    this.mode = process.env.AI_MODE || 'mock';

    // Stack AI Configuration
    this.stackAI = {
      apiKey: process.env.STACK_AI_API_KEY,
      flowId: process.env.STACK_AI_FLOW_ID || '4fb60869-f162-4ceb-808b-76469e878465',
      orgId: process.env.STACK_AI_ORG_ID || '69209ed66d0f277f211df21b',
      endpoint: null // Will be constructed
    };

    // Construct Stack AI endpoint
    if (this.stackAI.flowId && this.stackAI.orgId) {
      this.stackAI.endpoint = `https://api.stack-ai.com/inference/v0/run/${this.stackAI.flowId}/${this.stackAI.orgId}`;
    }

    // Rate limiting configuration
    this.apiCalls = 0;
    this.apiCallLimit = parseInt(process.env.STACK_AI_RATE_LIMIT) || 100; // per hour
    this.resetInterval = 60 * 60 * 1000; // 1 hour

    // Usage tracking
    this.usageStats = {
      totalCalls: 0,
      successfulCalls: 0,
      failedCalls: 0,
      totalTokens: 0,
      estimatedCost: 0
    };

    // Reset rate limit every hour
    setInterval(() => {
      logger.info(`Stack AI rate limit reset. Calls in last hour: ${this.apiCalls}`);
      this.apiCalls = 0;
    }, this.resetInterval);

    // Validate configuration
    if (this.mode === 'live') {
      if (!this.stackAI.apiKey) {
        logger.warn('⚠️  AI_MODE=live but no STACK_AI_API_KEY found. Falling back to mock mode.');
        this.mode = 'mock';
      } else if (!this.stackAI.endpoint) {
        logger.warn('⚠️  AI_MODE=live but Stack AI endpoint not configured. Falling back to mock mode.');
        this.mode = 'mock';
      } else {
        logger.info(`🚀 Stack AI configured: ${this.stackAI.endpoint}`);
        logger.info(`📊 Rate limit: ${this.apiCallLimit} calls/hour`);
      }
    }

    logger.info(`🤖 AI Service initialized in ${this.mode.toUpperCase()} mode`);
  }

  /**
   * Call Stack AI API with rate limiting and error handling
   */
  async callStackAI(prompt, documents = []) {
    const startTime = Date.now();

    // Check rate limit
    if (this.apiCalls >= this.apiCallLimit) {
      logger.error(`Stack AI rate limit exceeded: ${this.apiCalls}/${this.apiCallLimit}`);
      throw new Error('AI API rate limit exceeded. Please try again later.');
    }

    this.apiCalls++;
    this.usageStats.totalCalls++;

    try {
      logger.info(`📡 Calling Stack AI API (call ${this.apiCalls}/${this.apiCallLimit})...`);

      // Dynamically import node-fetch (ESM module)
      const fetch = (await import('node-fetch')).default;

      const response = await fetch(this.stackAI.endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.stackAI.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          'user_id': '', // Optional: add user tracking
          'in-0': prompt,
          'doc-0': documents
        }),
        timeout: 60000 // 60 second timeout
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Stack AI API error (${response.status}): ${errorText}`);
      }

      const result = await response.json();

      // Track successful call
      this.usageStats.successfulCalls++;

      // Calculate tokens (rough estimate: 1 token ≈ 4 characters)
      const tokens = Math.ceil(prompt.length / 4);
      this.usageStats.totalTokens += tokens;

      // Estimate cost (adjust based on Stack AI pricing)
      const costPerToken = 0.00001; // $0.01 per 1000 tokens
      this.usageStats.estimatedCost += tokens * costPerToken;

      const duration = Date.now() - startTime;
      logger.info(`✅ Stack AI response received in ${duration}ms (~${tokens} tokens)`);

      return result;

    } catch (error) {
      this.usageStats.failedCalls++;
      logger.error('Stack AI API call failed:', error);
      throw error;
    }
  }

  /**
   * Get usage statistics
   */
  getUsageStats() {
    return {
      ...this.usageStats,
      successRate: this.usageStats.totalCalls > 0
        ? (this.usageStats.successfulCalls / this.usageStats.totalCalls * 100).toFixed(2) + '%'
        : '0%',
      estimatedCost: '$' + this.usageStats.estimatedCost.toFixed(4),
      currentHourCalls: this.apiCalls,
      hourlyLimit: this.apiCallLimit
    };
  }

  /**
   * Extract text from uploaded file
   */
  async extractText(filePath, mimeType) {
    try {
      logger.info(`📄 Extracting text from: ${filePath}`);

      if (mimeType === 'application/pdf') {
        return await this.extractFromPDF(filePath);
      } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        return await this.extractFromDOCX(filePath);
      } else if (mimeType === 'text/plain') {
        return await this.extractFromTXT(filePath);
      } else {
        throw new Error('Unsupported file type');
      }
    } catch (error) {
      logger.error(`Text extraction failed: ${error.message}`);
      throw error;
    }
  }

  async extractFromPDF(filePath) {
    const dataBuffer = await fs.readFile(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  }

  async extractFromDOCX(filePath) {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  async extractFromTXT(filePath) {
    return await fs.readFile(filePath, 'utf-8');
  }

  /**
   * Classify content (mock or live)
   */
  async classifyContent(text) {
    if (this.mode === 'mock') {
      return this.mockClassifyContent(text);
    } else {
      return await this.liveClassifyContent(text);
    }
  }

  mockClassifyContent(text) {
    logger.info('🎭 Using MOCK classification');

    // Simple keyword-based mock classification
    const textLower = text.toLowerCase();
    const categories = [];

    if (textLower.includes('access') || textLower.includes('password')) {
      categories.push('Access Control');
    }
    if (textLower.includes('asset') || textLower.includes('equipment')) {
      categories.push('Asset Management');
    }
    if (textLower.includes('encrypt') || textLower.includes('crypto')) {
      categories.push('Cryptography');
    }
    if (textLower.includes('security') || textLower.includes('information')) {
      categories.push('Information Security');
    }

    return categories.length > 0 ? categories : ['General Policy'];
  }

  async liveClassifyContent(text) {
    logger.info('🚀 Using LIVE Stack AI classification');

    try {
      const prompt = `Classify this policy document into ISO 27001 categories.

Policy text:
${text.substring(0, 3000)}

Return a JSON array of category names that apply to this policy. Choose from:
- Access Control
- Asset Management
- Cryptography
- Physical Security
- Operations Security
- Communications Security
- System Acquisition
- Supplier Relationships
- Incident Management
- Business Continuity
- Compliance

Format: ["Category 1", "Category 2"]`;

      const response = await this.callStackAI(prompt);

      // Parse Stack AI response
      // Adjust based on actual Stack AI response format
      if (response.outputs && response.outputs['out-0']) {
        try {
          const categories = JSON.parse(response.outputs['out-0']);
          return Array.isArray(categories) ? categories : this.mockClassifyContent(text);
        } catch (parseError) {
          logger.warn('Failed to parse Stack AI response as JSON:', parseError);
          return this.mockClassifyContent(text);
        }
      }

      // Fallback if unexpected format
      logger.warn('Unexpected Stack AI response format, using mock classification');
      return this.mockClassifyContent(text);

    } catch (error) {
      logger.error('Stack AI classification failed:', error);
      // Fallback to mock on error
      logger.warn('⚠️  Falling back to mock classification');
      return this.mockClassifyContent(text);
    }
  }

  /**
   * Map text to ISO 27001 categories
   */
  async mapToISO(text) {
    if (this.mode === 'mock') {
      return this.mockMapToISO(text);
    } else {
      return await this.liveMapToISO(text);
    }
  }

  mockMapToISO(text) {
    logger.info('🎭 Using MOCK ISO mapping');

    const textLower = text.toLowerCase();
    const mapping = {
      'Access Control': 'missing',
      'Asset Management': 'missing',
      'Cryptography': 'missing',
      'Physical Security': 'missing',
      'Operations Security': 'missing',
      'Communications Security': 'missing',
      'System Acquisition': 'missing',
      'Supplier Relationships': 'missing',
      'Incident Management': 'missing',
      'Business Continuity': 'missing',
      'Compliance': 'missing'
    };

    // Simple keyword detection
    if (textLower.includes('access') || textLower.includes('password') || textLower.includes('authentication')) {
      mapping['Access Control'] = textLower.includes('multi-factor') ? 'full' : 'partial';
    }

    if (textLower.includes('asset') || textLower.includes('equipment') || textLower.includes('inventory')) {
      mapping['Asset Management'] = 'full';
    }

    if (textLower.includes('encrypt') || textLower.includes('crypto')) {
      mapping['Cryptography'] = 'partial';
    }

    if (textLower.includes('physical') || textLower.includes('premises')) {
      mapping['Physical Security'] = 'partial';
    }

    if (textLower.includes('incident') || textLower.includes('breach')) {
      mapping['Incident Management'] = 'full';
    }

    if (textLower.includes('backup') || textLower.includes('continuity')) {
      mapping['Business Continuity'] = 'partial';
    }

    return mapping;
  }

  async liveMapToISO(text) {
    logger.info('🚀 Using LIVE Stack AI ISO mapping');

    try {
      const prompt = `Analyze this policy document and map it to ISO 27001:2022 control categories.

Policy text:
${text.substring(0, 5000)}

For each of these ISO 27001 categories, determine if the policy provides:
- "full" coverage (comprehensive, up-to-date policies)
- "partial" coverage (mentioned but incomplete)
- "missing" (not addressed)

Categories:
1. Access Control (A.9)
2. Asset Management (A.8)
3. Cryptography (A.10)
4. Physical Security (A.11)
5. Operations Security (A.12)
6. Communications Security (A.13)
7. System Acquisition (A.14)
8. Supplier Relationships (A.15)
9. Incident Management (A.16)
10. Business Continuity (A.17)
11. Compliance (A.18)

Return JSON format:
{
  "Access Control": "full|partial|missing",
  "Asset Management": "full|partial|missing",
  "Cryptography": "full|partial|missing",
  "Physical Security": "full|partial|missing",
  "Operations Security": "full|partial|missing",
  "Communications Security": "full|partial|missing",
  "System Acquisition": "full|partial|missing",
  "Supplier Relationships": "full|partial|missing",
  "Incident Management": "full|partial|missing",
  "Business Continuity": "full|partial|missing",
  "Compliance": "full|partial|missing"
}`;

      const response = await this.callStackAI(prompt);

      // Parse Stack AI response
      if (response.outputs && response.outputs['out-0']) {
        try {
          const mapping = JSON.parse(response.outputs['out-0']);

          // Validate mapping has expected keys
          const expectedKeys = ['Access Control', 'Asset Management', 'Cryptography',
                                'Physical Security', 'Operations Security', 'Communications Security',
                                'System Acquisition', 'Supplier Relationships', 'Incident Management',
                                'Business Continuity', 'Compliance'];

          const isValid = expectedKeys.every(key => key in mapping);

          if (isValid) {
            return mapping;
          } else {
            logger.warn('Stack AI response missing expected keys');
            return this.mockMapToISO(text);
          }
        } catch (parseError) {
          logger.warn('Failed to parse Stack AI ISO mapping:', parseError);
          return this.mockMapToISO(text);
        }
      }

      // Fallback
      logger.warn('Unexpected Stack AI response format, using mock mapping');
      return this.mockMapToISO(text);

    } catch (error) {
      logger.error('Stack AI ISO mapping failed:', error);
      logger.warn('⚠️  Falling back to mock ISO mapping');
      return this.mockMapToISO(text);
    }
  }

  /**
   * Identify gaps based on ISO mapping
   */
  identifyGaps(isoMapping) {
    logger.info('🔍 Identifying gaps');

    const gaps = [];

    for (const [category, status] of Object.entries(isoMapping)) {
      if (status === 'missing') {
        gaps.push({
          category,
          reason: 'Policy not found',
          severity: this.categorySeverity(category)
        });
      } else if (status === 'partial') {
        gaps.push({
          category,
          reason: 'Policy incomplete or outdated',
          severity: 'medium'
        });
      }
    }

    return gaps;
  }

  categorySeverity(category) {
    const criticalCategories = ['Access Control', 'Cryptography', 'Incident Management'];
    const highCategories = ['Asset Management', 'Operations Security', 'Compliance'];

    if (criticalCategories.includes(category)) return 'critical';
    if (highCategories.includes(category)) return 'high';
    return 'medium';
  }

  /**
   * Generate action plan based on gaps
   */
  generateActionPlan(gaps) {
    logger.info('📋 Generating action plan');

    // Sort gaps by severity
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    const sortedGaps = [...gaps].sort((a, b) =>
      severityOrder[a.severity] - severityOrder[b.severity]
    );

    const actionPlan = sortedGaps.map((gap, index) => ({
      priority: index + 1,
      task: gap.reason === 'Policy not found'
        ? `Create ${gap.category} Policy`
        : `Update ${gap.category} Policy`,
      risk: gap.severity,
      estimatedEffort: this.estimateEffort(gap.severity),
      category: gap.category
    }));

    return actionPlan;
  }

  estimateEffort(severity) {
    switch(severity) {
      case 'critical': return '2-3 days';
      case 'high': return '1-2 days';
      case 'medium': return '4-8 hours';
      case 'low': return '2-4 hours';
      default: return '1 day';
    }
  }

  /**
   * Calculate overall coverage percentage
   */
  calculateCoverage(isoMapping) {
    const total = Object.keys(isoMapping).length;
    const full = Object.values(isoMapping).filter(v => v === 'full').length;
    const partial = Object.values(isoMapping).filter(v => v === 'partial').length;

    // Full coverage = 100%, Partial = 50%
    const coverage = ((full * 100) + (partial * 50)) / total;

    return Math.round(coverage);
  }
}

module.exports = new AIService();
