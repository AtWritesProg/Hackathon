# 🔐 Security Documentation - ISO Policy Gap Analysis Backend

## 🚨 CRITICAL: API Key Security

### ⚠️ EXPOSED API KEY DETECTED

If you're reading this because you exposed API credentials in your code, follow these steps **immediately**:

---

## 🔴 EMERGENCY RESPONSE CHECKLIST

### Step 1: Revoke Exposed Credentials (DO THIS NOW!)

1. **Stack AI API Key** (if exposed):
   - Go to https://stack-ai.com/dashboard
   - Navigate to **API Keys** section
   - **Revoke** the exposed key immediately
   - Generate a new API key
   - Update your `.env` file with the new key

2. **Blockchain Private Key** (if exposed):
   - Transfer all funds from the compromised wallet to a new wallet
   - Generate a new private key
   - Update contract ownership if necessary
   - Monitor the compromised wallet for unauthorized transactions

3. **JWT Secret** (if exposed):
   - Generate a new JWT secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - Update `.env` file
   - Force all users to re-login (invalidate all existing tokens)
   - Consider implementing token blacklist

4. **Encryption Key** (if exposed):
   - **CRITICAL**: All encrypted files are compromised
   - Notify affected users immediately
   - Generate new encryption key
   - Re-encrypt all files with new key
   - Implement key rotation mechanism

### Step 2: Remove from Git History

If credentials were committed to git:

```bash
# Check if credentials were committed
git log --all --full-history -- .env

# If found, remove from history
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch .env" \
  --prune-empty --tag-name-filter cat -- --all

# Force push (CAREFUL!)
git push origin --force --all
git push origin --force --tags

# Clean up local repo
rm -rf .git/refs/original/
git reflog expire --expire=now --all
git gc --prune=now --aggressive
```

### Step 3: Check for Compromise

```bash
# Check for unauthorized access
grep "401\|403" logs/combined.log | tail -50

# Check for unusual API usage
grep "Stack AI" logs/combined.log | grep "ERROR"

# Check blockchain transactions
# (Check your wallet on Etherscan for unauthorized txs)
```

### Step 4: Notify Stakeholders

- Alert your security team
- Notify affected users if data was compromised
- File incident report
- Consider notifying authorities if required by compliance

---

## ✅ PREVENTION: Secure API Key Management

### 1. Environment Variables

**ALWAYS use environment variables for secrets:**

```javascript
// ❌ WRONG - Hardcoded API key
const apiKey = '14c3e1b9-df1f-4a7f-b694-fb8c3091ae8e';

// ✅ CORRECT - Environment variable
const apiKey = process.env.STACK_AI_API_KEY;
```

### 2. .gitignore Configuration

Ensure `.env` is in `.gitignore`:

```bash
# Add to .gitignore
.env
.env.*
*.key
*.pem
secrets/
```

Verify it's working:

```bash
git status  # .env should NOT appear
```

### 3. Generate Strong Keys

```bash
# JWT Secret (32+ characters)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Encryption Key (64 hex characters = 32 bytes)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Blockchain Private Key
# Use MetaMask or other secure wallet generator
```

### 4. Use .env.example

Create `.env.example` with placeholder values:

```bash
# .env.example
STACK_AI_API_KEY=your-api-key-here
JWT_SECRET=your-jwt-secret-min-32-chars
ENCRYPTION_KEY=your-64-char-hex-encryption-key
```

**Never** include actual values in `.env.example`!

---

## 🏢 Production Security (AWS Secrets Manager)

For production, use a secrets management service:

### AWS Secrets Manager Integration

```javascript
// config/secrets.js
const AWS = require('aws-sdk');
const secretsManager = new AWS.SecretsManager({ region: 'us-east-1' });

async function getSecret(secretName) {
  try {
    const data = await secretsManager.getSecretValue({
      SecretId: secretName
    }).promise();

    if (data.SecretString) {
      return JSON.parse(data.SecretString);
    }
  } catch (error) {
    console.error('Error retrieving secret:', error);
    throw error;
  }
}

// Usage
const secrets = await getSecret('prod/iso-policy/api-keys');
const STACK_AI_API_KEY = secrets.STACK_AI_API_KEY;
```

### Environment-Specific Configuration

```javascript
// config/env.js
let secrets;

if (process.env.NODE_ENV === 'production') {
  // Load from AWS Secrets Manager
  secrets = await getSecret('prod/iso-policy/api-keys');
} else if (process.env.NODE_ENV === 'staging') {
  secrets = await getSecret('staging/iso-policy/api-keys');
} else {
  // Load from .env file in development
  secrets = process.env;
}

module.exports = secrets;
```

---

## 🔑 Key Rotation Schedule

Implement regular key rotation:

| Secret Type | Rotation Frequency | Method |
|-------------|-------------------|--------|
| Stack AI API Key | Every 90 days | Manual via Stack AI dashboard |
| JWT Secret | Every 90 days | Generate new, force re-login |
| Encryption Key | Every 180 days | Dual-key system (old + new) |
| Blockchain Private Key | Only if compromised | Transfer to new wallet |

### Key Rotation Script

```javascript
// scripts/rotate-keys.js
const crypto = require('crypto');

function generateKeys() {
  return {
    JWT_SECRET: crypto.randomBytes(32).toString('hex'),
    JWT_REFRESH_SECRET: crypto.randomBytes(32).toString('hex'),
    ENCRYPTION_KEY: crypto.randomBytes(32).toString('hex'),
    timestamp: new Date().toISOString()
  };
}

const newKeys = generateKeys();
console.log('New keys generated. Update these in AWS Secrets Manager:');
console.log(JSON.stringify(newKeys, null, 2));
```

---

## 📊 Monitoring & Alerting

### Set Up Alerts

```javascript
// middleware/securityMonitor.js
const logger = require('../utils/logger');

// Alert on multiple failed auth attempts
let failedAttempts = {};

exports.monitorAuth = (req, res, next) => {
  const originalSend = res.json;

  res.json = function(data) {
    if (data.success === false && req.path.includes('/auth/')) {
      const ip = req.ip;
      failedAttempts[ip] = (failedAttempts[ip] || 0) + 1;

      if (failedAttempts[ip] > 5) {
        logger.error(`⚠️  SECURITY ALERT: ${failedAttempts[ip]} failed login attempts from ${ip}`);
        // Send alert to PagerDuty, Slack, etc.
      }
    }

    return originalSend.call(this, data);
  };

  next();
};

// Alert on unusual API usage
exports.monitorAPIUsage = () => {
  const aiService = require('../services/aiService');

  setInterval(() => {
    const stats = aiService.getUsageStats();

    // Alert if usage spikes
    if (stats.currentHourCalls > stats.hourlyLimit * 0.8) {
      logger.warn(`⚠️  API usage at ${(stats.currentHourCalls / stats.hourlyLimit * 100).toFixed(1)}%`);
    }

    // Alert on high failure rate
    if (stats.failedCalls > stats.successfulCalls) {
      logger.error(`⚠️  ALERT: More failed API calls than successful (${stats.failedCalls} failures)`);
    }
  }, 60000); // Check every minute
};
```

---

## 🛡️ Security Best Practices

### 1. Principle of Least Privilege

```javascript
// Only expose stats endpoint to admins
router.get('/ai/stats', protect, authorize('admin'), getAIStats);
```

### 2. Rate Limiting

```javascript
// Different limits for different endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5  // Only 5 login attempts per 15 min
});

const apiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100  // 100 API calls per hour
});

app.use('/api/auth/', authLimiter);
app.use('/api/', apiLimiter);
```

### 3. Input Validation

```javascript
// Validate all inputs with Zod
const { z } = require('zod');

const apiKeySchema = z.string()
  .min(20, 'API key too short')
  .regex(/^[a-zA-Z0-9-]+$/, 'Invalid API key format');

// Validate before using
const validatedKey = apiKeySchema.parse(process.env.STACK_AI_API_KEY);
```

### 4. Secure Headers

```javascript
const helmet = require('helmet');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));
```

---

## 📝 Incident Response Plan

### When a Security Incident Occurs:

1. **Detect** (automated alerts)
2. **Contain** (revoke compromised credentials)
3. **Investigate** (check logs for unauthorized access)
4. **Remediate** (fix vulnerability, rotate keys)
5. **Document** (incident report)
6. **Learn** (post-mortem, update procedures)

### Incident Log Template

```markdown
# Security Incident Report

**Date**: YYYY-MM-DD
**Severity**: Critical/High/Medium/Low
**Incident Type**: Credential Exposure / Unauthorized Access / Data Breach

## Summary
Brief description of what happened

## Timeline
- 10:00 - Credential exposed in git commit
- 10:15 - Detected by automated scan
- 10:20 - Credentials revoked
- 10:30 - Incident contained

## Impact
- X users affected
- Y API calls made with compromised key
- Z cost incurred

## Root Cause
What went wrong and why

## Remediation
- [x] Revoked compromised credentials
- [x] Generated new credentials
- [x] Updated documentation
- [x] Implemented additional monitoring

## Lessons Learned
What we'll do differently next time
```

---

## 🎯 Security Checklist

Before deploying to production:

- [ ] All secrets stored in environment variables
- [ ] `.env` file in `.gitignore`
- [ ] No hardcoded API keys in code
- [ ] Git history clean (no exposed secrets)
- [ ] AWS Secrets Manager configured
- [ ] Key rotation schedule defined
- [ ] Monitoring and alerting set up
- [ ] Rate limiting configured
- [ ] Security headers enabled
- [ ] Input validation implemented
- [ ] Audit logging enabled
- [ ] Incident response plan documented
- [ ] Security training completed
- [ ] Penetration testing done
- [ ] Compliance requirements met (ISO 27001, SOC 2, GDPR)

---

## 📞 Contact

**Security Team**: security@yourcompany.com
**Emergency Hotline**: +1-XXX-XXX-XXXX
**PagerDuty**: [link]

---

## 📚 Additional Resources

- [OWASP API Security Top 10](https://owasp.org/www-project-api-security/)
- [AWS Secrets Manager Documentation](https://docs.aws.amazon.com/secretsmanager/)
- [Stack AI Security Best Practices](https://stack-ai.com/docs/security)
- [Ethereum Security Best Practices](https://consensys.github.io/smart-contract-best-practices/)

---

**Remember**: Security is everyone's responsibility. When in doubt, ask the security team!

🔐 Stay secure! 🔐
