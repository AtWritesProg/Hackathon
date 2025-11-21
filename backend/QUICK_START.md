# ⚡ Quick Start Guide - Stack AI Integration

## 🚨 CRITICAL: REVOKE EXPOSED API KEY FIRST!

Your API key `14c3e1b9-df1f-4a7f-b694-fb8c3091ae8e` was exposed in your message.

**DO THIS NOW:**
1. Go to https://stack-ai.com/dashboard
2. Navigate to API Keys
3. **REVOKE** key: `14c3e1b9-df1f-4a7f-b694-fb8c3091ae8e`
4. Generate a new API key
5. Continue with setup below

---

## 🎯 3-Step Setup

### Step 1: Copy Environment File
```bash
cd /home/atherva/hackathon/backend
cp .env.example .env
```

### Step 2: Add Your API Key
```bash
nano .env  # or use any editor
```

Update these lines:
```bash
AI_MODE=live
STACK_AI_API_KEY=your-new-api-key-here  # ← Paste your NEW key
```

Save and exit.

### Step 3: Test & Start
```bash
# Test the integration
node test-stack-ai.js

# If tests pass, start the server
npm start
```

---

## ✅ Verify It's Working

You should see:
```
🤖 AI Service initialized in LIVE mode
🚀 Stack AI configured: https://api.stack-ai.com/...
📊 Rate limit: 100 calls/hour
🚀 Server running in development mode
```

---

## 🧪 Quick Test

Upload a policy document:
```bash
curl -X POST http://localhost:5000/api/policies/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "policy=@/path/to/policy.pdf"
```

Check AI stats:
```bash
curl -X GET http://localhost:5000/api/analysis/ai/stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 📚 Full Documentation

- **Setup Guide**: [STACK_AI_SETUP.md](./STACK_AI_SETUP.md)
- **Security**: [SECURITY.md](./SECURITY.md)
- **Summary**: [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md)

---

## 🆘 Troubleshooting

### "API Key not found"
```bash
# Check .env exists
ls -la .env

# Check key is set
cat .env | grep STACK_AI_API_KEY
```

### "Invalid token" error
```bash
# Check AI mode
cat .env | grep AI_MODE

# Should show: AI_MODE=live
```

### Tests fail
```bash
# Try mock mode first
AI_MODE=mock node test-stack-ai.js
```

---

## 🔐 Security Checklist

- [ ] Revoked old API key
- [ ] Generated new API key
- [ ] Added new key to `.env`
- [ ] Verified `.env` is in `.gitignore`
- [ ] Never commit `.env` to git
- [ ] Tests pass
- [ ] Server starts successfully

---

## 🎉 You're Done!

Your Stack AI integration is ready to use. The backend will now use AI for intelligent policy analysis!

**Next**: Read [STACK_AI_SETUP.md](./STACK_AI_SETUP.md) for advanced features.
