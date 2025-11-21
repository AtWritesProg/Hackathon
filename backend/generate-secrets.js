#!/usr/bin/env node

/**
 * Generate Secure Secrets for .env file
 *
 * This script generates all required secrets for your backend.
 * Copy the output and paste into your .env file.
 */

const crypto = require('crypto');

console.log('\n' + '='.repeat(70));
console.log('🔐 SECURE SECRETS GENERATOR');
console.log('='.repeat(70));
console.log('\n📋 Copy these values into your .env file:\n');
console.log('-'.repeat(70));

// Generate JWT Secret (32 bytes = 64 hex chars)
const jwtSecret = crypto.randomBytes(32).toString('hex');
console.log(`JWT_SECRET=${jwtSecret}`);

// Generate JWT Refresh Secret (32 bytes = 64 hex chars)
const jwtRefreshSecret = crypto.randomBytes(32).toString('hex');
console.log(`JWT_REFRESH_SECRET=${jwtRefreshSecret}`);

// Generate Encryption Key (32 bytes = 64 hex chars)
const encryptionKey = crypto.randomBytes(32).toString('hex');
console.log(`ENCRYPTION_KEY=${encryptionKey}`);

console.log('-'.repeat(70));
console.log('\n✅ Secrets generated successfully!');
console.log('\n📝 INSTRUCTIONS:');
console.log('   1. Open your .env file');
console.log('   2. Find the lines with placeholder values');
console.log('   3. Replace them with the values above');
console.log('   4. Save the file');
console.log('   5. Restart your server');
console.log('\n⚠️  SECURITY WARNING:');
console.log('   - Never commit these secrets to git');
console.log('   - Keep them secure');
console.log('   - Rotate them every 90 days');
console.log('   - Use different secrets for dev/staging/production');
console.log('\n' + '='.repeat(70) + '\n');
