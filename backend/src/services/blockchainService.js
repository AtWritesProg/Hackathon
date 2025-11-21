/**
 * Blockchain Service - Connects to PolicyAuditTrail and ComplianceSnapshot contracts
 * Deployed on Sepolia Testnet
 *
 * Contract Addresses:
 * - PolicyAuditTrail: 0x438ac3de4cfca6c6502807623d76369142f3e558
 * - ComplianceSnapshot: 0x27c4463a9e39eef680ebf1dc2f23e8f030945352
 */

const { ethers } = require('ethers');
require('dotenv').config();

// Contract ABIs
const PolicyAuditTrailABI = require('../../../blockchain/out/PolicyAuditTrail.sol/PolicyAuditTrail.json').abi;
const ComplianceSnapshotABI = require('../../../blockchain/out/ComplianceSnapshot.sol/ComplianceSnapshot.json').abi;

// Contract addresses on Sepolia
const POLICY_AUDIT_TRAIL_ADDRESS = '0x438ac3de4cfca6c6502807623d76369142f3e558';
const COMPLIANCE_SNAPSHOT_ADDRESS = '0x27c4463a9e39eef680ebf1dc2f23e8f030945352';

class BlockchainService {
    constructor() {
        // Initialize provider
        this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);

        // Initialize wallet with private key
        this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);

        // Initialize contract instances
        this.policyAuditTrail = new ethers.Contract(
            POLICY_AUDIT_TRAIL_ADDRESS,
            PolicyAuditTrailABI,
            this.wallet
        );

        this.complianceSnapshot = new ethers.Contract(
            COMPLIANCE_SNAPSHOT_ADDRESS,
            ComplianceSnapshotABI,
            this.wallet
        );
    }

    // ==================== POLICY AUDIT TRAIL METHODS ====================

    /**
     * Register a new policy document on the blockchain
     * @param {string} documentHash - SHA-256 hash of the original file (with 0x prefix)
     * @param {string} contentHash - SHA-256 hash of extracted text (with 0x prefix)
     * @param {string} isoCategory - Primary ISO 27001 control (e.g., "A.5.1")
     * @param {string} companyId - MongoDB company ID
     * @param {string} uploadedBy - MongoDB user ID or email
     * @param {string} policyName - Human-readable policy name
     * @param {string} mongoId - MongoDB document ID
     * @param {number} fileSize - Size of file in bytes
     * @returns {Promise<{policyId: number, transactionHash: string}>}
     */
    async registerPolicy(documentHash, contentHash, isoCategory, companyId, uploadedBy, policyName, mongoId, fileSize) {
        try {
            console.log('Registering policy on blockchain...');
            const tx = await this.policyAuditTrail.registerPolicy(
                documentHash,
                contentHash,
                isoCategory,
                companyId,
                uploadedBy,
                policyName,
                mongoId,
                fileSize
            );

            console.log('Transaction sent:', tx.hash);
            const receipt = await tx.wait();
            console.log('Transaction confirmed in block:', receipt.blockNumber);

            // Extract policyId from event logs
            const event = receipt.logs.find(log => {
                try {
                    const parsed = this.policyAuditTrail.interface.parseLog(log);
                    return parsed.name === 'PolicyRegistered';
                } catch (e) {
                    return false;
                }
            });

            const parsedEvent = this.policyAuditTrail.interface.parseLog(event);
            const policyId = Number(parsedEvent.args.policyId);

            return {
                policyId,
                transactionHash: tx.hash,
                blockNumber: receipt.blockNumber
            };
        } catch (error) {
            console.error('Error registering policy:', error);
            throw error;
        }
    }

    /**
     * Update an existing policy
     * @param {number} policyId - Policy ID to update
     * @param {string} newDocHash - New document hash
     * @param {string} newContentHash - New content hash
     * @param {string} newIsoCategory - Updated ISO category
     * @param {string} updatedBy - MongoDB user ID
     * @returns {Promise<{transactionHash: string}>}
     */
    async updatePolicy(policyId, newDocHash, newContentHash, newIsoCategory, updatedBy) {
        try {
            console.log('Updating policy', policyId, 'on blockchain...');
            const tx = await this.policyAuditTrail.updatePolicy(
                policyId,
                newDocHash,
                newContentHash,
                newIsoCategory,
                updatedBy
            );

            const receipt = await tx.wait();
            console.log('Policy updated in block:', receipt.blockNumber);

            return {
                transactionHash: tx.hash,
                blockNumber: receipt.blockNumber
            };
        } catch (error) {
            console.error('Error updating policy:', error);
            throw error;
        }
    }

    /**
     * Deactivate a policy
     * @param {number} policyId - Policy ID to deactivate
     * @param {string} deactivatedBy - MongoDB user ID
     * @returns {Promise<{transactionHash: string}>}
     */
    async deactivatePolicy(policyId, deactivatedBy) {
        try {
            const tx = await this.policyAuditTrail.deactivatePolicy(policyId, deactivatedBy);
            const receipt = await tx.wait();

            return {
                transactionHash: tx.hash,
                blockNumber: receipt.blockNumber
            };
        } catch (error) {
            console.error('Error deactivating policy:', error);
            throw error;
        }
    }

    /**
     * Reactivate a policy
     * @param {number} policyId - Policy ID to reactivate
     * @param {string} reactivatedBy - MongoDB user ID
     * @returns {Promise<{transactionHash: string}>}
     */
    async reactivatePolicy(policyId, reactivatedBy) {
        try {
            const tx = await this.policyAuditTrail.reactivatePolicy(policyId, reactivatedBy);
            const receipt = await tx.wait();

            return {
                transactionHash: tx.hash,
                blockNumber: receipt.blockNumber
            };
        } catch (error) {
            console.error('Error reactivating policy:', error);
            throw error;
        }
    }

    /**
     * Verify policy integrity
     * @param {number} policyId - Policy ID to verify
     * @param {string} claimedHash - Hash to verify against
     * @returns {Promise<boolean>} - True if hashes match
     */
    async verifyPolicyIntegrity(policyId, claimedHash) {
        try {
            return await this.policyAuditTrail.verifyPolicyIntegrity(policyId, claimedHash);
        } catch (error) {
            console.error('Error verifying policy:', error);
            throw error;
        }
    }

    /**
     * Get policy by ID
     * @param {number} policyId - Policy ID
     * @returns {Promise<Object>} - Policy record
     */
    async getPolicy(policyId) {
        try {
            const policy = await this.policyAuditTrail.getPolicy(policyId);
            return {
                documentHash: policy.documentHash,
                contentHash: policy.contentHash,
                isoCategory: policy.isoCategory,
                timestamp: Number(policy.timestamp),
                companyId: policy.companyId,
                uploadedBy: policy.uploadedBy,
                version: Number(policy.version),
                isActive: policy.isActive
            };
        } catch (error) {
            console.error('Error getting policy:', error);
            throw error;
        }
    }

    /**
     * Get policy metadata
     * @param {number} policyId - Policy ID
     * @returns {Promise<Object>} - Policy metadata
     */
    async getPolicyMetadata(policyId) {
        try {
            const metadata = await this.policyAuditTrail.getPolicyMetadata(policyId);
            return {
                policyName: metadata.policyName,
                mongoId: metadata.mongoId,
                fileSize: Number(metadata.fileSize)
            };
        } catch (error) {
            console.error('Error getting policy metadata:', error);
            throw error;
        }
    }

    /**
     * Get all policy IDs for a company
     * @param {string} companyId - Company ID
     * @returns {Promise<number[]>} - Array of policy IDs
     */
    async getCompanyPolicyIds(companyId) {
        try {
            const ids = await this.policyAuditTrail.getCompanyPolicyIds(companyId);
            return ids.map(id => Number(id));
        } catch (error) {
            console.error('Error getting company policies:', error);
            throw error;
        }
    }

    /**
     * Get active policy IDs for a company
     * @param {string} companyId - Company ID
     * @returns {Promise<number[]>} - Array of active policy IDs
     */
    async getActivePolicyIds(companyId) {
        try {
            const ids = await this.policyAuditTrail.getActivePolicyIds(companyId);
            return ids.map(id => Number(id));
        } catch (error) {
            console.error('Error getting active policies:', error);
            throw error;
        }
    }

    /**
     * Get policy by document hash
     * @param {string} documentHash - Document hash to look up
     * @returns {Promise<{policyId: number, exists: boolean}>}
     */
    async getPolicyByHash(documentHash) {
        try {
            const [policyId, exists] = await this.policyAuditTrail.getPolicyByHash(documentHash);
            return {
                policyId: Number(policyId),
                exists
            };
        } catch (error) {
            console.error('Error getting policy by hash:', error);
            throw error;
        }
    }

    // ==================== COMPLIANCE SNAPSHOT METHODS ====================

    /**
     * Create a compliance snapshot
     * @param {string} companyId - MongoDB company ID
     * @param {number} coveragePercentage - Coverage 0-100
     * @param {number[]} policyIds - Active policy IDs
     * @param {string} auditNotes - Audit notes
     * @param {number} totalGaps - Gap count
     * @param {string} createdBy - MongoDB user ID
     * @returns {Promise<{snapshotId: number, transactionHash: string}>}
     */
    async createSnapshot(companyId, coveragePercentage, policyIds, auditNotes, totalGaps, createdBy) {
        try {
            console.log('Creating compliance snapshot on blockchain...');
            const tx = await this.complianceSnapshot.createSnapshot(
                companyId,
                coveragePercentage,
                policyIds,
                auditNotes,
                totalGaps,
                createdBy
            );

            console.log('Transaction sent:', tx.hash);
            const receipt = await tx.wait();
            console.log('Transaction confirmed in block:', receipt.blockNumber);

            // Extract snapshotId from event logs
            const event = receipt.logs.find(log => {
                try {
                    const parsed = this.complianceSnapshot.interface.parseLog(log);
                    return parsed.name === 'SnapshotCreated';
                } catch (e) {
                    return false;
                }
            });

            const parsedEvent = this.complianceSnapshot.interface.parseLog(event);
            const snapshotId = Number(parsedEvent.args.snapshotId);

            return {
                snapshotId,
                transactionHash: tx.hash,
                blockNumber: receipt.blockNumber
            };
        } catch (error) {
            console.error('Error creating snapshot:', error);
            throw error;
        }
    }

    /**
     * Get snapshot by ID
     * @param {number} snapshotId - Snapshot ID
     * @returns {Promise<Object>} - Snapshot data
     */
    async getSnapshot(snapshotId) {
        try {
            const snapshot = await this.complianceSnapshot.getSnapshot(snapshotId);
            return {
                companyId: snapshot.companyId,
                coveragePercentage: Number(snapshot.coveragePercentage),
                snapshotDate: Number(snapshot.snapshotDate),
                policyIds: snapshot.policyIds.map(id => Number(id)),
                auditNotes: snapshot.auditNotes,
                createdBy: snapshot.createdBy,
                totalPolicies: Number(snapshot.totalPolicies),
                totalGaps: Number(snapshot.totalGaps)
            };
        } catch (error) {
            console.error('Error getting snapshot:', error);
            throw error;
        }
    }

    /**
     * Get all snapshot IDs for a company
     * @param {string} companyId - Company ID
     * @returns {Promise<number[]>} - Array of snapshot IDs
     */
    async getCompanySnapshotIds(companyId) {
        try {
            const ids = await this.complianceSnapshot.getCompanySnapshotIds(companyId);
            return ids.map(id => Number(id));
        } catch (error) {
            console.error('Error getting company snapshots:', error);
            throw error;
        }
    }

    /**
     * Get latest snapshot for a company
     * @param {string} companyId - Company ID
     * @returns {Promise<Object>} - Latest snapshot data
     */
    async getLatestSnapshot(companyId) {
        try {
            const snapshot = await this.complianceSnapshot.getLatestSnapshot(companyId);
            return {
                companyId: snapshot.companyId,
                coveragePercentage: Number(snapshot.coveragePercentage),
                snapshotDate: Number(snapshot.snapshotDate),
                policyIds: snapshot.policyIds.map(id => Number(id)),
                auditNotes: snapshot.auditNotes,
                createdBy: snapshot.createdBy,
                totalPolicies: Number(snapshot.totalPolicies),
                totalGaps: Number(snapshot.totalGaps)
            };
        } catch (error) {
            console.error('Error getting latest snapshot:', error);
            throw error;
        }
    }

    /**
     * Get compliance trend (coverage percentage over time)
     * @param {string} companyId - Company ID
     * @param {number} count - Number of snapshots to retrieve
     * @returns {Promise<number[]>} - Array of coverage percentages
     */
    async getComplianceTrend(companyId, count) {
        try {
            const trend = await this.complianceSnapshot.getComplianceTrend(companyId, count);
            return trend.map(coverage => Number(coverage));
        } catch (error) {
            console.error('Error getting compliance trend:', error);
            throw error;
        }
    }

    // ==================== UTILITY METHODS ====================

    /**
     * Get account balance
     * @returns {Promise<string>} - Balance in ETH
     */
    async getBalance() {
        const balance = await this.provider.getBalance(this.wallet.address);
        return ethers.formatEther(balance);
    }

    /**
     * Get current block number
     * @returns {Promise<number>}
     */
    async getCurrentBlock() {
        return await this.provider.getBlockNumber();
    }

    /**
     * Get transaction receipt
     * @param {string} txHash - Transaction hash
     * @returns {Promise<Object>}
     */
    async getTransactionReceipt(txHash) {
        return await this.provider.getTransactionReceipt(txHash);
    }

    /**
     * Convert string to bytes32 hash (for testing)
     * @param {string} data - Data to hash
     * @returns {string} - Bytes32 hash with 0x prefix
     */
    static stringToHash(data) {
        return ethers.keccak256(ethers.toUtf8Bytes(data));
    }

    /**
     * Format timestamp to date
     * @param {number} timestamp - Unix timestamp
     * @returns {Date}
     */
    static timestampToDate(timestamp) {
        return new Date(timestamp * 1000);
    }
}

// Export singleton instance with blockchain check
const blockchainEnabled = process.env.BLOCKCHAIN_ENABLED === 'true';

if (blockchainEnabled) {
    try {
        module.exports = new BlockchainService();
    } catch (error) {
        console.error('Failed to initialize BlockchainService:', error.message);
        // Export a mock service that does nothing
        module.exports = {
            registerPolicy: async () => null,
            updatePolicy: async () => null,
            deactivatePolicy: async () => null,
            getPolicyByHash: async () => ({ policyId: 0, exists: false }),
            createSnapshot: async () => null,
            getBalance: async () => '0',
            getCurrentBlock: async () => 0
        };
    }
} else {
    // Export mock service when blockchain is disabled
    module.exports = {
        registerPolicy: async () => null,
        updatePolicy: async () => null,
        deactivatePolicy: async () => null,
        getPolicyByHash: async () => ({ policyId: 0, exists: false }),
        createSnapshot: async () => null,
        getBalance: async () => '0',
        getCurrentBlock: async () => 0
    };
}

module.exports.BlockchainService = BlockchainService;
