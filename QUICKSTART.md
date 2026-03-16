# TamperGuard Quick Start Guide

Get your TamperGuard IoT monitoring platform running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- Your ESP32 device running and accessible on your network
- Firebase account (free tier works)
- Gemini API key (free from Google AI Studio)

## Step 1: Get Your API Keys

### Firebase Setup (2 minutes)
1. Go to https://console.firebase.google.com
2. Create a new project (or use existing)
3. Enable Realtime Database
4. Go to Project Settings → Service Accounts
5. Click "Generate New Private Key"
6. Save the JSON file as `backend/firebase-credentials.json`
7. Copy your database URL (looks like `https://your-project.firebaseio.com`)

### Gemini API Key (1 minute)
1. Go to https://makersuite.google.com/app/apikey
2. Click "Create API Key"
3. Copy the key (starts with `AIza...`)

## Step 2: Configure Backend

```bash
cd backend

# Create .env file
cp .env.example .env

# Edit .env with your values:
# - GEMINI_API_KEY=your_key_here
# - FIREBASE_DATABASE_URL=https://your-project.firebaseio.com
# - ESP32_URL=http://YOUR_ESP32_IP (find this in ESP32 Serial Monitor)
```

## Step 3: Install & Run

### Backend
```bash
cd backend
npm install
npm start
```

You should see:
```
✅ Server running at http://localhost:5000
📡 ESP32 target: http://192.168.1.100
🔄 Polling interval: 3000ms
```

### Frontend (in new terminal)
```bash
cd frontend
npm install
npm run dev
```

You should see:
```
  VITE ready in XXX ms
  ➜  Local:   http://localhost:5173/
```

## Step 4: Open Dashboard

Open http://localhost:5173 in your browser!

You should see:
- Real-time sensor data updating every 3 seconds
- Anomaly score calculation
- Live charts
- Alert notifications

## Troubleshooting

### Backend won't start
- **Missing environment variables**: Check your `.env` file has all required values
- **Firebase error**: Verify `firebase-credentials.json` exists and is valid JSON
- **Port 5000 in use**: Change `PORT=5001` in `.env`

### ESP32 not connecting
- **Check IP address**: Run `ping YOUR_ESP32_IP` to verify it's reachable
- **Wrong network**: Ensure your computer and ESP32 are on the same network
- **Test endpoint**: Open `http://YOUR_ESP32_IP/data` in browser - should show JSON

### Frontend shows "No data"
- **Backend not running**: Check backend terminal for errors
- **CORS error**: Backend should show "ESP32 poll successful" messages
- **WebSocket issue**: Check browser console (F12) for connection errors

### AI features not working
- **Invalid API key**: Verify your Gemini API key in `.env`
- **Rate limit**: Free tier has limits - wait a minute and try again
- **Fallback mode**: System will show basic analysis if AI unavailable

## What's Next?

### Customize Thresholds
Go to Settings page to adjust:
- Weight deviation threshold
- Tilt angle threshold
- Baseline weight

### View History
- History page shows all past sensor readings
- Anomaly Detection page shows score trends over time
- Alerts page shows all security events

### Chat with AI
- AI Assistant page lets you ask questions about the system
- Try: "What does the anomaly score mean?"
- Try: "How do I calibrate the weight sensor?"

## Docker Deployment (Optional)

For production deployment:

```bash
# Create .env file in project root
cp .env.example .env

# Edit with your credentials
nano .env

# Start with Docker
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

Access at http://localhost (port 80)

## Need Help?

- Check README.md for detailed documentation
- Review backend logs in `backend/logs/`
- Check browser console (F12) for frontend errors
- Verify ESP32 Serial Monitor for device status

## Success Checklist

- ✅ Backend running on port 5000
- ✅ Frontend running on port 5173
- ✅ ESP32 showing "ONLINE" in dashboard
- ✅ Real-time data updating
- ✅ Charts showing sensor history
- ✅ AI analysis working

Congratulations! Your TamperGuard platform is ready! 🎉
