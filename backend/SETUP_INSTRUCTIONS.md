# Backend Setup Instructions

## Step 1: Get Gemini API Key

1. Visit: https://makersuite.google.com/app/apikey
2. Sign in with Google
3. Click "Create API Key"
4. Copy the key (starts with AIza...)

## Step 2: Get Firebase Credentials

1. Visit: https://console.firebase.google.com
2. Select project: **pdssytm**
3. Click gear icon ⚙️ → Project settings
4. Go to "Service accounts" tab
5. Click "Generate new private key"
6. Save the downloaded JSON file as `firebase-credentials.json` in this directory

## Step 3: Update .env File

Open `.env` file and replace:
```
GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
```

With your actual API key:
```
GEMINI_API_KEY=AIza...your_actual_key
```

## Step 4: Install and Run

```bash
npm install
npm start
```

You should see:
```
✅ Server running at http://localhost:5000
📡 ESP32 target: http://10.52.142.251
```

## Troubleshooting

### "Missing required environment variables"
- Make sure you replaced `YOUR_GEMINI_API_KEY_HERE` with your actual key
- Check that `firebase-credentials.json` exists in the backend folder

### "Firebase initialization failed"
- Verify the JSON file is valid (open it in a text editor)
- Make sure the file is named exactly `firebase-credentials.json`

### "ESP32 polling failed"
- Your ESP32 IP is: 10.52.142.251
- Test it: Open http://10.52.142.251/data in your browser
- Should show JSON with sensor data

## Your Configuration

✅ ESP32 IP: 10.52.142.251
✅ Firebase URL: https://pdssytm-default-rtdb.firebaseio.com
⏳ Gemini API Key: Need to add
⏳ Firebase Credentials: Need to download
