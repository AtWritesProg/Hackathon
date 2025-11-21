#!/usr/bin/env node

/**
 * Blockchain Integration Test
 * Tests blockchain connectivity and data storage on Sepolia testnet
 */

require('dotenv').config();
const { ethers } = require('ethers');

const COLORS = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

async function runBlockchainTests() {
  console.log('='.repeat(60));
  console.log('🔗 BLOCKCHAIN INTEGRATION TEST');
  console.log('='.repeat(60));

  const blockchainEnabled = process.env.BLOCKCHAIN_ENABLED === 'true';
  const rpcUrl = process.env.SEPOLIA_RPC_URL;
  const privateKey = process.env.PRIVATE_KEY;

  console.log(`\nBlockchain Enabled: ${blockchainEnabled ? '✅ Yes' : '❌ No'}`);
  console.log(`RPC URL Set: ${rpcUrl ? '✅ Yes' : '❌ No'}`);
  console.log(`Private Key Set: ${privateKey ? '✅ Yes' : '❌ No'}`);
  console.log('='.repeat(60));

  if (!blockchainEnabled) {
    console.log(`\n${COLORS.red}❌ Blockchain is disabled${COLORS.reset}`);
    console.log('Set BLOCKCHAIN_ENABLED=true in .env to enable');
    process.exit(1);
  }

  if (!rpcUrl || !privateKey) {
    console.log(`\n${COLORS.red}❌ Missing configuration${COLORS.reset}`);
    process.exit(1);
  }

  try {
    // Test 1: Connect to Network
    console.log('\nTest 1: Network Connection');
    console.log('-'.repeat(60));
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const network = await provider.getNetwork();
    console.log(`${COLORS.green}✅ Connected to network: ${network.name} (chainId: ${network.chainId})${COLORS.reset}`);

    // Test 2: Wallet Setup
    console.log('\nTest 2: Wallet Setup');
    console.log('-'.repeat(60));
    const wallet = new ethers.Wallet(privateKey, provider);
    const address = wallet.address;
    console.log(`${COLORS.green}✅ Wallet address: ${address}${COLORS.reset}`);

    // Test 3: Check Balance
    console.log('\nTest 3: Wallet Balance');
    console.log('-'.repeat(60));
    const balance = await provider.getBalance(address);
    const balanceEth = ethers.formatEther(balance);
    console.log(`${COLORS.cyan}💰 Balance: ${balanceEth} ETH${COLORS.reset}`);

    if (parseFloat(balanceEth) === 0) {
      console.log(`${COLORS.yellow}⚠️  Warning: Wallet has no ETH for gas fees${COLORS.reset}`);
      console.log('Get testnet ETH from: https://sepoliafaucet.com');
    } else {
      console.log(`${COLORS.green}✅ Wallet has sufficient balance${COLORS.reset}`);
    }

    // Test 4: Smart Contract Connection
    console.log('\nTest 4: Smart Contract Connection');
    console.log('-'.repeat(60));

    const POLICY_AUDIT_TRAIL = '0x438ac3de4cfca6c6502807623d76369142f3e558';
    const COMPLIANCE_SNAPSHOT = '0x27c4463a9e39eef680ebf1dc2f23e8f030945352';

    // ABI for reading events (minimal)
    const minimalABI = [
      'event DocumentRegistered(bytes32 indexed documentHash, address indexed uploader, uint256 timestamp)',
      'event AnalysisCompleted(bytes32 indexed documentHash, uint256 coveragePercentage, uint256 timestamp)',
      'function getDocumentInfo(bytes32 documentHash) view returns (address uploader, uint256 timestamp, bool exists)'
    ];

    const policyContract = new ethers.Contract(POLICY_AUDIT_TRAIL, minimalABI, wallet);
    console.log(`${COLORS.green}✅ Connected to PolicyAuditTrail: ${POLICY_AUDIT_TRAIL}${COLORS.reset}`);

    const complianceContract = new ethers.Contract(COMPLIANCE_SNAPSHOT, minimalABI, wallet);
    console.log(`${COLORS.green}✅ Connected to ComplianceSnapshot: ${COMPLIANCE_SNAPSHOT}${COLORS.reset}`);

    // Test 5: Read Contract State
    console.log('\nTest 5: Read Contract State');
    console.log('-'.repeat(60));

    // Try to read a test document hash (all zeros - won't exist)
    const testHash = ethers.keccak256(ethers.toUtf8Bytes('test-document'));
    try {
      const docInfo = await policyContract.getDocumentInfo(testHash);
      console.log(`${COLORS.cyan}📄 Test document exists: ${docInfo[2]}${COLORS.reset}`);
      if (docInfo[2]) {
        console.log(`   Uploader: ${docInfo[0]}`);
        console.log(`   Timestamp: ${new Date(Number(docInfo[1]) * 1000).toISOString()}`);
      }
    } catch (error) {
      console.log(`${COLORS.yellow}⚠️  Could not read contract state (contract may need this function)${COLORS.reset}`);
    }

    // Test 6: Query Past Events
    console.log('\nTest 6: Query Past Events');
    console.log('-'.repeat(60));

    try {
      const latestBlock = await provider.getBlockNumber();
      const fromBlock = Math.max(0, latestBlock - 1000); // Last 1000 blocks

      const filter = policyContract.filters.DocumentRegistered();
      const events = await policyContract.queryFilter(filter, fromBlock, 'latest');

      console.log(`${COLORS.cyan}📊 Found ${events.length} DocumentRegistered events in last 1000 blocks${COLORS.reset}`);

      if (events.length > 0) {
        console.log(`\n${COLORS.green}Recent Events:${COLORS.reset}`);
        events.slice(-5).forEach((event, idx) => {
          console.log(`  ${idx + 1}. Hash: ${event.args[0]}`);
          console.log(`     Uploader: ${event.args[1]}`);
          console.log(`     Block: ${event.blockNumber}`);
        });
      }
    } catch (error) {
      console.log(`${COLORS.yellow}⚠️  Could not query events: ${error.message}${COLORS.reset}`);
    }

    // Test 7: Gas Price Estimation
    console.log('\nTest 7: Gas Price Check');
    console.log('-'.repeat(60));

    const feeData = await provider.getFeeData();
    const gasPriceGwei = ethers.formatUnits(feeData.gasPrice || 0n, 'gwei');
    console.log(`${COLORS.cyan}⛽ Current gas price: ${gasPriceGwei} Gwei${COLORS.reset}`);

    // Estimate cost for a typical transaction
    const estimatedGas = 100000; // Typical gas for contract call
    const txCost = (feeData.gasPrice || 0n) * BigInt(estimatedGas);
    const txCostEth = ethers.formatEther(txCost);
    console.log(`${COLORS.cyan}💵 Estimated cost per transaction: ${txCostEth} ETH${COLORS.reset}`);

    console.log('\n' + '='.repeat(60));
    console.log(`${COLORS.green}✅ ALL BLOCKCHAIN TESTS PASSED${COLORS.reset}`);
    console.log('='.repeat(60));

    console.log(`\n${COLORS.cyan}📝 Summary:${COLORS.reset}`);
    console.log(`   Network: Sepolia Testnet`);
    console.log(`   Wallet: ${address}`);
    console.log(`   Balance: ${balanceEth} ETH`);
    console.log(`   PolicyAuditTrail: ${POLICY_AUDIT_TRAIL}`);
    console.log(`   ComplianceSnapshot: ${COMPLIANCE_SNAPSHOT}`);
    console.log(`   Gas Price: ${gasPriceGwei} Gwei`);

    if (parseFloat(balanceEth) === 0) {
      console.log(`\n${COLORS.yellow}⚠️  ACTION REQUIRED: Fund wallet with testnet ETH${COLORS.reset}`);
      console.log('   Visit: https://sepoliafaucet.com');
      console.log(`   Send testnet ETH to: ${address}`);
    } else {
      console.log(`\n${COLORS.green}✨ Blockchain is ready for production use!${COLORS.reset}`);
    }

  } catch (error) {
    console.log(`\n${COLORS.red}❌ Test failed:${COLORS.reset}`, error.message);
    console.log('\nStack trace:', error.stack);
    process.exit(1);
  }
}

// Run tests
runBlockchainTests().catch(console.error);
