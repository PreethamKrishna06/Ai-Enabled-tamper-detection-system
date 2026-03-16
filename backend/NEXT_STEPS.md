# ✅ Configuration Complete - Next Steps

## Your API Keys Are Ready!

✅ **Gemini API Key**: Configured in `.env`
✅ **Firebase URL**: https://pdssytm-default-rtdb.firebaseio.com
✅ **ESP32 IP**: 10.52.142.251

## 📁 Final Step: Move Firebase Credentials

You downloaded a file named something like:
`pdssystem-b4e54-firebase-adminsdk-*.json`

**Move this file to the backend folder and rename it:**

### On Windows:
```bash
# Find the file in your Downloads folder
# Copy it to the backend folder
# Rename it to: firebase-credentials.json
```

### Quick way:
1. Open your **Downloads** folder
2. Find the file: `pdssystem-b4e54-firebase-adminsdk-*.json`
3. **Copy** the file
4. **Paste** it into the `backend` folder (where this file is)
5. **Rename** it to exactly: `firebase-credentials.json`

## 🚀 Run the System

Once you've moved the Firebase credentials file:

### Terminal 1 - Start Backend
```bash
cd backend
npm install
npm start
```

You should see:
```
✅ Server running at http://localhost:5000
📡 ESP32 target: http://10.52.142.251
🔄 Polling interval: 3000ms
🌐 WebSocket server ready for connections
```

### Terminal 2 - Start Frontend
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

### Open Dashboard
Open **http://localhost:5173** in your browser!

## 🎯 What You'll See

- **Real-time sensor data** from your ESP32 updating every 3 seconds
- **Anomaly score** calculated automatically
- **Live charts** showing weight and anomaly trends
- **Alerts** when tampering is detected
- **AI Assistant** ready to answer questions

## 🔧 Troubleshooting

### "Missing required environment variables"
- Make sure the Firebase credentials file is named exactly `firebase-credentials.json`
- Check it's in the `backend` folder (same folder as `.env`)

### "Firebase initialization failed"
- Open the JSON file in a text editor to verify it's valid JSON
- Make sure you downloaded the correct file from Firebase

### "ESP32 polling failed"
- Test your ESP32: Open http://10.52.142.251/data in browser
- Should show JSON with sensor data
- Make sure ESP32 is still connected to WiFi

## ✨ You're Almost There!

Just move that Firebase credentials file and you're ready to go! 🚀
