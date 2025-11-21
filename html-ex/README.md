# ISO 27001 Policy Gap Analysis - Demo Interface

A simple, beautiful HTML interface to test the ISO Policy Gap Analysis backend.

## 🚀 Quick Start

### Option 1: Open Directly in Browser
```bash
# Just open the file in your browser
open index.html  # macOS
xdg-open index.html  # Linux
start index.html  # Windows
```

### Option 2: Serve with Python
```bash
cd /home/atherva/hackathon/html-ex

# Python 3
python3 -m http.server 8000

# Then visit: http://localhost:8000
```

### Option 3: Serve with Node.js
```bash
npx http-server -p 8000

# Then visit: http://localhost:8000
```

## 📋 Features

### Current Features (Demo Mode)
- ✅ Beautiful, responsive UI
- ✅ Drag & drop file upload
- ✅ File type validation (PDF, DOCX, XLSX)
- ✅ Mock AI analysis results
- ✅ Coverage percentage visualization
- ✅ Gap identification display
- ✅ Action plan roadmap
- ✅ Blockchain transaction links

### Integration with Backend
To connect to the real backend API, you need to:

1. **Start the backend server** (if not running):
   ```bash
   cd /home/atherva/hackathon/backend
   npm start
   ```

2. **Create a test user** and get a JWT token

3. **Uncomment the API call** in `index.html` (lines 300-315)

4. **Replace the mock data** with real API response

## 🎨 Demo Mode

The current version works in **demo mode** without authentication:
- Mock data is displayed after 2 seconds
- Shows realistic analysis results
- Demonstrates all features
- Perfect for testing UI/UX

## 🔗 Connecting to Real API

To use the real backend API, modify the `uploadFile()` function in `index.html`:

```javascript
async function uploadFile() {
    const formData = new FormData();
    formData.append('policy', selectedFile);

    const response = await fetch('http://localhost:5000/api/policies/upload', {
        method: 'POST',
        headers: {
            'Authorization': 'Bearer YOUR_JWT_TOKEN_HERE'
        },
        body: formData
    });

    const data = await response.json();
    displayResults(data);
}
```

## 📊 What You'll See

### 1. Upload Interface
- Drag & drop zone
- File size display
- Supported formats: PDF, DOCX, XLSX

### 2. Analysis Results
- **Coverage Bar**: Visual ISO 27001 coverage percentage
- **Categories**: Identified policy categories
- **Gaps**: Missing or incomplete controls with severity
- **Action Plan**: Prioritized roadmap to close gaps

### 3. Blockchain Proof
- Transaction hash on Sepolia testnet
- Direct link to Etherscan

## 🛠️ Customization

### Change Colors
Edit the CSS gradients in the `<style>` section:
```css
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
```

### Modify Mock Data
Edit the `data` object in the `uploadFile()` function (line 325)

### Add More File Types
Update the `accept` attribute in the file input:
```html
<input type="file" accept=".pdf,.docx,.xlsx,.txt" />
```

## 📸 Screenshots

### Upload Interface
Clean, modern interface with drag & drop support

### Results Display
- Coverage visualization with animated progress bar
- Color-coded gap severity (High: Red, Medium: Orange, Low: Green)
- Prioritized action items with effort estimates

## 🔒 Security Notes

### For Production:
1. **Always use HTTPS** (not HTTP)
2. **Implement proper authentication** (OAuth 2.0 or JWT)
3. **Validate file types** on server-side
4. **Limit file sizes** (currently 50MB in backend)
5. **Sanitize all inputs** before processing
6. **Use CSP headers** to prevent XSS

### Backend Configuration Required:
Make sure backend has CORS enabled for your domain:
```javascript
// In backend/src/app.js
app.use(cors({
    origin: 'http://localhost:8000',  // Your frontend URL
    credentials: true
}));
```

## 🎯 Sample Test Files

Create some test files to try:

### Sample Policy Document (sample-policy.txt)
```
Access Control Policy

1. Purpose
This policy establishes guidelines for managing access to information systems.

2. Scope
All employees, contractors, and third parties.

3. Controls
- User authentication required
- Password complexity: minimum 12 characters
- Multi-factor authentication for privileged access
- Access review every 90 days

4. Incident Response
All security incidents must be reported within 24 hours.
```

## 📝 Response Format

Expected backend response format:
```json
{
    "success": true,
    "policy": {
        "_id": "507f1f77bcf86cd799439011",
        "originalFileName": "policy.pdf",
        "fileSize": 524288
    },
    "analysis": {
        "coverage": 75,
        "categories": ["Access Control", "Cryptography"],
        "gaps": [
            {
                "control": "Asset Management",
                "severity": "High",
                "status": "MISSING"
            }
        ],
        "actionPlan": [
            {
                "priority": 1,
                "title": "Create Asset Management Policy",
                "description": "Develop comprehensive asset inventory",
                "effort": "1-2 days"
            }
        ]
    },
    "blockchain": {
        "transactionHash": "0x...",
        "blockNumber": 9677807
    }
}
```

## 🐛 Troubleshooting

### CORS Error
If you see CORS errors in the console:
1. Make sure backend is running
2. Check CORS_ORIGINS in backend/.env
3. Add your frontend URL to allowed origins

### File Upload Fails
1. Check file size (max 50MB by default)
2. Verify file type is supported
3. Check backend logs for errors

### No Blockchain Link
- Blockchain might be disabled
- Check BLOCKCHAIN_ENABLED=true in backend/.env

## 🎉 Try It Out!

1. Open `index.html` in your browser
2. Drag and drop any document (or click to browse)
3. Click "Analyze Document"
4. View the detailed compliance analysis!

---

**Created**: November 21, 2025
**Backend API**: http://localhost:5000
**Demo Mode**: ✅ Ready to use (no auth required)
