const crypto = require('crypto');

class SecurityConfig {
  constructor() {
    this.algorithm = process.env.ENCRYPTION_ALGORITHM || 'aes-256-cbc';
    // Convert hex string (64 chars) to 32-byte Buffer
    const keyHex = process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
    this.encryptionKey = Buffer.from(keyHex, 'hex');

    if (this.encryptionKey.length !== 32) {
      throw new Error('Encryption key must be exactly 64 hex characters (32 bytes)');
    }
  }

  /**
   * Encrypt file buffer using AES-256-CBC
   */
  encryptFile(buffer) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, this.encryptionKey, iv);
    
    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    
    return {
      iv: iv.toString('hex'),
      encryptedData: encrypted.toString('hex')
    };
  }

  /**
   * Decrypt file data
   */
  decryptFile(encryptedData, iv) {
    const decipher = crypto.createDecipheriv(
      this.algorithm,
      this.encryptionKey,
      Buffer.from(iv, 'hex')
    );
    
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedData, 'hex')),
      decipher.final()
    ]);
    
    return decrypted;
  }

  /**
   * Generate SHA-256 hash
   */
  generateHash(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
  }
}

module.exports = new SecurityConfig();