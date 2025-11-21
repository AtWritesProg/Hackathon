#!/usr/bin/env node

/**
 * Stack AI Integration Test Script
 *
 * This script tests the Stack AI integration in both MOCK and LIVE modes.
 *
 * Usage:
 *   node test-stack-ai.js              # Test in current AI_MODE
 *   AI_MODE=mock node test-stack-ai.js # Test in MOCK mode
 *   AI_MODE=live node test-stack-ai.js # Test in LIVE mode (requires API key)
 */

require('dotenv').config();
const aiService = require('./src/services/aiService');
const logger = require('./src/utils/logger');

// Sample policy text for testing
const testPolicyText = `
ACCESS CONTROL POLICY

Version: 2.0
Effective Date: January 1, 2024
Owner: Information Security Team

1. PURPOSE
This policy defines the requirements for controlling access to company information systems and data.

2. SCOPE
This policy applies to all employees, contractors, and third parties who access company systems.

3. PASSWORD REQUIREMENTS
- Minimum length: 12 characters
- Must include: uppercase, lowercase, numbers, and special characters
- Password expiration: 90 days
- Multi-factor authentication (MFA) required for all users
- Previous 5 passwords cannot be reused

4. ACCESS PROVISIONING
- Access requests must be approved by manager and IT security
- Principle of least privilege applies to all access grants
- Quarterly review of user access rights
- Immediate revocation of access upon termination

5. AUTHENTICATION MECHANISMS
- Single Sign-On (SSO) enabled for all cloud applications
- Biometric authentication for physical access to data centers
- Certificate-based authentication for VPN access

6. ACCOUNT MANAGEMENT
- User accounts locked after 5 failed login attempts
- Automatic account disablement after 30 days of inactivity
- Privileged accounts require separate authentication

7. ENCRYPTION REQUIREMENTS
- All data at rest must be encrypted using AES-256
- All data in transit must use TLS 1.3 or higher
- Encryption keys stored in hardware security modules (HSM)

8. INCIDENT RESPONSE
- All security incidents must be reported within 1 hour
- Incident response team activated for critical breaches
- Post-incident review required within 48 hours

9. COMPLIANCE
- This policy aligns with ISO 27001, SOC 2, and GDPR requirements
- Annual policy review and updates mandatory
`;

async function runTests() {
  console.log('\n' + '='.repeat(60));
  console.log('🧪 STACK AI INTEGRATION TEST');
  console.log('='.repeat(60));
  console.log(`Mode: ${process.env.AI_MODE || 'mock'}`);
  console.log(`API Key Set: ${process.env.STACK_AI_API_KEY ? 'Yes' : 'No'}`);
  console.log('='.repeat(60) + '\n');

  try {
    // Test 1: Classification
    console.log('Test 1: Classification');
    console.log('-'.repeat(60));
    const startClassify = Date.now();

    const categories = await aiService.classifyContent(testPolicyText);

    const classifyTime = Date.now() - startClassify;
    console.log('✅ Classification completed in', classifyTime + 'ms');
    console.log('Categories found:', categories);
    console.log('');

    // Test 2: ISO 27001 Mapping
    console.log('Test 2: ISO 27001 Mapping');
    console.log('-'.repeat(60));
    const startMapping = Date.now();

    const isoMapping = await aiService.mapToISO(testPolicyText);

    const mappingTime = Date.now() - startMapping;
    console.log('✅ ISO mapping completed in', mappingTime + 'ms');
    console.log('\nCoverage Status:');
    for (const [category, status] of Object.entries(isoMapping)) {
      const emoji = status === 'full' ? '✅' : status === 'partial' ? '⚠️ ' : '❌';
      console.log(`  ${emoji} ${category.padEnd(30)} ${status.toUpperCase()}`);
    }
    console.log('');

    // Test 3: Gap Identification
    console.log('Test 3: Gap Identification');
    console.log('-'.repeat(60));

    const gaps = aiService.identifyGaps(isoMapping);

    console.log(`✅ Found ${gaps.length} gaps`);
    if (gaps.length > 0) {
      console.log('\nGaps by Severity:');
      const criticalGaps = gaps.filter(g => g.severity === 'critical');
      const highGaps = gaps.filter(g => g.severity === 'high');
      const mediumGaps = gaps.filter(g => g.severity === 'medium');

      if (criticalGaps.length > 0) {
        console.log(`  🔴 Critical: ${criticalGaps.length}`);
        criticalGaps.forEach(g => console.log(`     - ${g.category}: ${g.reason}`));
      }
      if (highGaps.length > 0) {
        console.log(`  🟡 High: ${highGaps.length}`);
        highGaps.forEach(g => console.log(`     - ${g.category}: ${g.reason}`));
      }
      if (mediumGaps.length > 0) {
        console.log(`  🟢 Medium: ${mediumGaps.length}`);
        mediumGaps.forEach(g => console.log(`     - ${g.category}: ${g.reason}`));
      }
    }
    console.log('');

    // Test 4: Action Plan Generation
    console.log('Test 4: Action Plan Generation');
    console.log('-'.repeat(60));

    const actionPlan = aiService.generateActionPlan(gaps);

    console.log(`✅ Generated action plan with ${actionPlan.length} items`);
    if (actionPlan.length > 0) {
      console.log('\nTop 5 Priorities:');
      actionPlan.slice(0, 5).forEach(action => {
        const riskEmoji = action.risk === 'critical' ? '🔴' :
                          action.risk === 'high' ? '🟡' : '🟢';
        console.log(`  ${riskEmoji} Priority ${action.priority}: ${action.task}`);
        console.log(`     Effort: ${action.estimatedEffort}`);
      });
    }
    console.log('');

    // Test 5: Coverage Calculation
    console.log('Test 5: Coverage Calculation');
    console.log('-'.repeat(60));

    const coverage = aiService.calculateCoverage(isoMapping);

    const coverageBar = '█'.repeat(Math.floor(coverage / 5)) + '░'.repeat(20 - Math.floor(coverage / 5));
    console.log(`✅ Overall ISO 27001 Coverage: ${coverage}%`);
    console.log(`   [${coverageBar}]`);
    console.log('');

    // Test 6: Usage Statistics
    console.log('Test 6: Usage Statistics');
    console.log('-'.repeat(60));

    const stats = aiService.getUsageStats();

    console.log('API Usage Stats:');
    console.log(`  Total Calls:      ${stats.totalCalls}`);
    console.log(`  Successful:       ${stats.successfulCalls}`);
    console.log(`  Failed:           ${stats.failedCalls}`);
    console.log(`  Success Rate:     ${stats.successRate}`);
    console.log(`  Total Tokens:     ${stats.totalTokens}`);
    console.log(`  Estimated Cost:   ${stats.estimatedCost}`);
    console.log(`  Current Hour:     ${stats.currentHourCalls}/${stats.hourlyLimit} calls`);
    console.log('');

    // Final Summary
    console.log('='.repeat(60));
    console.log('✅ ALL TESTS PASSED');
    console.log('='.repeat(60));
    console.log('\n✨ Stack AI integration is working correctly!');
    console.log('');

    // Recommendations
    if (process.env.AI_MODE === 'mock') {
      console.log('💡 NEXT STEPS:');
      console.log('   1. Get your Stack AI API key from: https://stack-ai.com/dashboard');
      console.log('   2. Add STACK_AI_API_KEY to your .env file');
      console.log('   3. Set AI_MODE=live in your .env file');
      console.log('   4. Run this test again: AI_MODE=live node test-stack-ai.js');
      console.log('');
    }

  } catch (error) {
    console.error('\n❌ TEST FAILED');
    console.error('='.repeat(60));
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
    console.error('');

    if (error.message.includes('rate limit')) {
      console.error('💡 TIP: You\'ve hit the rate limit. Wait an hour or increase STACK_AI_RATE_LIMIT');
    } else if (error.message.includes('API error')) {
      console.error('💡 TIP: Check your STACK_AI_API_KEY in .env file');
    } else if (error.message.includes('timeout')) {
      console.error('💡 TIP: Stack AI API is slow. Try increasing the timeout.');
    }

    process.exit(1);
  }
}

// Run tests
if (require.main === module) {
  runTests().catch(error => {
    console.error('Unexpected error:', error);
    process.exit(1);
  });
}

module.exports = { runTests };
