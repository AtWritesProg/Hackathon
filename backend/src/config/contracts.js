/**
 * Smart Contract Configuration
 * Contains addresses and ABIs for deployed contracts
 */

const PolicyAuditTrailABI = require('../../../blockchain/out/PolicyAuditTrail.sol/PolicyAuditTrail.json').abi;
const ComplianceSnapshotABI = require('../../../blockchain/out/ComplianceSnapshot.sol/ComplianceSnapshot.json').abi;

module.exports = {
    // Network configuration
    networks: {
        sepolia: {
            chainId: 11155111,
            name: 'Sepolia Testnet',
            rpcUrl: process.env.SEPOLIA_RPC_URL,
            blockExplorer: 'https://sepolia.etherscan.io',
            contracts: {
                policyAuditTrail: {
                    address: '0x438ac3de4cfca6c6502807623d76369142f3e558',
                    abi: PolicyAuditTrailABI,
                    deploymentTx: '0xc1ff52e934d8b3f2880332f70aeaa2cdbd71148de96f0e283309d1510a158fce'
                },
                complianceSnapshot: {
                    address: '0x27c4463a9e39eef680ebf1dc2f23e8f030945352',
                    abi: ComplianceSnapshotABI,
                    deploymentTx: '0x028500b266e8ac7d794acb42eb94b7eecb7a4224cb9d75ad0e41365c16956390'
                }
            }
        },
        // Add mainnet configuration when ready for production
        mainnet: {
            chainId: 1,
            name: 'Ethereum Mainnet',
            rpcUrl: process.env.MAINNET_RPC_URL,
            blockExplorer: 'https://etherscan.io',
            contracts: {
                policyAuditTrail: {
                    address: null, // Deploy to mainnet when ready
                    abi: PolicyAuditTrailABI
                },
                complianceSnapshot: {
                    address: null, // Deploy to mainnet when ready
                    abi: ComplianceSnapshotABI
                }
            }
        }
    },

    // Default network
    defaultNetwork: 'sepolia',

    // Get contract config for a specific network
    getContract: function(network, contractName) {
        const net = this.networks[network] || this.networks[this.defaultNetwork];
        return net.contracts[contractName];
    },

    // Get network config
    getNetwork: function(network) {
        return this.networks[network] || this.networks[this.defaultNetwork];
    },

    // Get all contract addresses for a network
    getAddresses: function(network) {
        const net = this.networks[network] || this.networks[this.defaultNetwork];
        return {
            policyAuditTrail: net.contracts.policyAuditTrail.address,
            complianceSnapshot: net.contracts.complianceSnapshot.address
        };
    }
};
