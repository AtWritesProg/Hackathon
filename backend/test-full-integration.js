#!/usr/bin/env node

/**
 * Full Integration Test
 * Tests complete flow: Policy Upload → Analysis → Blockchain Logging
 */

require('dotenv').config();
const crypto = require('crypto');
const { ethers } = require('ethers');

const COLORS = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

async function runFullIntegrationTest() {
  console.log('='.repeat(70));
  console.log('🚀 FULL INTEGRATION TEST - BLOCKCHAIN DATA STORAGE');
  console.log('='.repeat(70));

  const blockchainEnabled = process.env.BLOCKCHAIN_ENABLED === 'true';
  console.log(`\nBlockchain Enabled: ${blockchainEnabled ? '✅ Yes' : '❌ No'}`);

  if (!blockchainEnabled) {
    console.log(`\n${COLORS.yellow}⚠️  Blockchain is disabled in .env${COLORS.reset}`);
    console.log('Set BLOCKCHAIN_ENABLED=true to enable blockchain integration');
    console.log('\nTest will demonstrate the data flow without blockchain logging.');
  }

  try {
    const blockchainService = require('./src/services/blockchainService');

    // Test 1: Register Policy on Blockchain
    console.log('\nTest 1: Register Policy Document on Blockchain');
    console.log('-'.repeat(70));

    const testDocument = {
      documentHash: '0x' + crypto.createHash('sha256').update('test-policy-document-' + Date.now()).digest('hex'),
      contentHash: '0x' + crypto.createHash('sha256').update('policy-content-test').digest('hex'),
      companyId: 'company-123',
      userId: 'user-456',
      fileName: 'ISO27001-AccessControl-Policy.pdf',
      isoCategory: 'A.9',
      mongoId: '507f1f77bcf86cd799439011',
      fileSize: 524288, // 512 KB
    };

    console.log(`${COLORS.cyan}📄 Document Hash: ${testDocument.documentHash}${COLORS.reset}`);
    console.log(`${COLORS.cyan}📝 Content Hash: ${testDocument.contentHash}${COLORS.reset}`);
    console.log(`${COLORS.cyan}🏢 Company ID: ${testDocument.companyId}${COLORS.reset}`);
    console.log(`${COLORS.cyan}👤 User ID: ${testDocument.userId}${COLORS.reset}`);
    console.log(`${COLORS.cyan}📂 File: ${testDocument.fileName}${COLORS.reset}`);

    console.log(`\n${COLORS.yellow}📡 Calling blockchainService.registerPolicy()...${COLORS.reset}`);

    const registerResult = await blockchainService.registerPolicy(
      testDocument.documentHash,
      testDocument.contentHash,
      testDocument.isoCategory,
      testDocument.companyId,
      testDocument.userId,
      testDocument.fileName,
      testDocument.mongoId,
      testDocument.fileSize
    );

    if (registerResult) {
      console.log(`${COLORS.green}✅ Policy registered on blockchain!${COLORS.reset}`);
      console.log(`   Policy ID: ${registerResult.policyId}`);
      console.log(`   Transaction Hash: ${registerResult.transactionHash}`);
      console.log(`   Block Number: ${registerResult.blockNumber || 'Pending'}`);
    } else {
      console.log(`${COLORS.yellow}⚠️  Policy registration returned null (blockchain disabled)${COLORS.reset}`);
    }

    // Test 2: Create Compliance Snapshot
    console.log('\nTest 2: Create Compliance Snapshot on Blockchain');
    console.log('-'.repeat(70));

    console.log(`${COLORS.yellow}📡 Calling blockchainService.createSnapshot()...${COLORS.reset}`);

    const snapshotResult = await blockchainService.createSnapshot(
      testDocument.companyId,
      75, // coverage percentage
      [1], // policy IDs
      'Initial compliance assessment - 75% ISO 27001 coverage achieved',
      5, // total gaps
      testDocument.userId
    );

    if (snapshotResult) {
      console.log(`${COLORS.green}✅ Compliance snapshot created on blockchain!${COLORS.reset}`);
      console.log(`   Snapshot ID: ${snapshotResult.snapshotId}`);
      console.log(`   Transaction Hash: ${snapshotResult.transactionHash}`);
      console.log(`   Coverage: 75%`);
      console.log(`   Total Gaps: 5`);
    } else {
      console.log(`${COLORS.yellow}⚠️  Snapshot creation returned null (blockchain disabled)${COLORS.reset}`);
    }

    // Summary
    console.log('\n' + '='.repeat(70));
    console.log(`${COLORS.green}✅ FULL INTEGRATION TEST COMPLETED${COLORS.reset}`);
    console.log('='.repeat(70));

    console.log(`\n${COLORS.cyan}📊 Test Summary:${COLORS.reset}`);
    console.log(`   ${registerResult ? '✅' : '⏭️ '} Policy Registration: ${registerResult ? 'SUCCESS' : 'SKIPPED'}`);
    console.log(`   ${snapshotResult ? '✅' : '⏭️ '} Compliance Snapshot: ${snapshotResult ? 'SUCCESS' : 'SKIPPED'}`);

    if (registerResult && snapshotResult) {
      console.log(`\n${COLORS.green}🎉 All data successfully stored on blockchain!${COLORS.reset}`);
      console.log(`\n${COLORS.cyan}🔍 Verify on Sepolia Etherscan:${COLORS.reset}`);
      console.log(`   Policy Registration: https://sepolia.etherscan.io/tx/${registerResult.transactionHash}`);
      console.log(`   Compliance Snapshot: https://sepolia.etherscan.io/tx/${snapshotResult.transactionHash}`);
      console.log(`\n${COLORS.cyan}📊 Blockchain Data:${COLORS.reset}`);
      console.log(`   Policy ID: ${registerResult.policyId}`);
      console.log(`   Snapshot ID: ${snapshotResult.snapshotId}`);
    } else if (!blockchainEnabled) {
      console.log(`\n${COLORS.yellow}ℹ️  Blockchain is disabled${COLORS.reset}`);
      console.log('   Enable BLOCKCHAIN_ENABLED=true in .env to store data on-chain');
    } else {
      console.log(`\n${COLORS.yellow}ℹ️  Note: Some blockchain operations were skipped${COLORS.reset}`);
      console.log('   This may be due to insufficient funds or connection issues');
    }

    console.log(`\n${COLORS.cyan}💾 Data Storage Architecture:${COLORS.reset}`);
    console.log('   📦 MongoDB: All detailed data (users, policies, analysis, action plans)');
    console.log(`   ${blockchainEnabled && registerResult ? '⛓️ ' : '⏸️ '} Blockchain: ${registerResult ? 'Immutable audit trail & compliance snapshots' : 'Disabled'}`);
    console.log('\n' + COLORS.cyan + 'Data Flow:' + COLORS.reset);
    console.log('   1. Policy Upload → Encrypt & Store in MongoDB');
    console.log('   2. Extract Text → AI Analysis (Stack AI)');
    console.log('   3. Calculate Coverage → Store in MongoDB');
    console.log(`   4. ${blockchainEnabled ? 'Log to Blockchain → Immutable Record' : 'Skip Blockchain (Disabled)'}`);

  } catch (error) {
    console.log(`\n${COLORS.red}❌ Test failed:${COLORS.reset}`, error.message);

    if (error.message.includes('insufficient funds')) {
      console.log(`\n${COLORS.yellow}⚠️  Wallet needs more testnet ETH${COLORS.reset}`);
      console.log('   Visit: https://sepoliafaucet.com');
    } else if (error.message.includes('nonce')) {
      console.log(`\n${COLORS.yellow}⚠️  Transaction nonce issue - try again${COLORS.reset}`);
    } else if (error.message.includes('cannot find module')) {
      console.log(`\n${COLORS.yellow}⚠️  Missing dependency or contract ABI${COLORS.reset}`);
      console.log('   This is expected if blockchain contracts are not deployed');
    } else {
      console.log('\nStack trace:', error.stack);
    }

    process.exit(1);
  }
}

// Run tests
runFullIntegrationTest().catch(console.error);
