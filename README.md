# AI-Enabled Tamper Detection Platform

An AI-powered IoT monitoring system for PDS (Public Distribution System) tamper detection using ESP32 sensors, Node.js backend, React frontend, and Gemini AI.

## Overview

The AI-Enabled Tamper Detection Platform transforms ESP32-based sensor monitoring into an intelligent security solution with:

- **Real-time Monitoring**: WebSocket-based live sensor updates
- **AI-Powered Analysis**: Gemini AI integration for tamper detection insights
- **Anomaly Detection**: Intelligent scoring system (0-10 scale) based on multiple sensor inputs
- **Historical Tracking**: Firebase-backed data persistence and trend analysis
- **Modern Dashboard**: React-based UI with dark theme and responsive design

## System Architecture

```
ESP32 Device (Sensors) → Node.js Backend → Firebase Database
                              ↓
                         Gemini AI
                              ↓
                    React Frontend Dashboard
```

## Features

### Backend
- ESP32 polling service (configurable interval)
- Anomaly score calculation (weight, seal, tilt, tamper detection)
- Alert generation (critical/warning/info severity levels)
- Gemini AI integration for analysis and chat
- Firebase Realtime Database for persistence
- WebSocket server for real-time updates
- REST API with CORS support

### Frontend
- **Dashboard**: Real-time overview with anomaly score, sensor status, recent alerts
- **Sensors**: Detailed individual sensor monitoring
- **Alerts**: Filterable alert history with severity color coding
- **Anomaly Detection**: Time-series charts with trend analysis
- **AI Assistant**: Chat interface for system queries
- **History**: Historical data viewer with date range filtering
- **Settings**: Configurable thresholds and parameters

## Prerequisites

- Node.js 18+ and npm
- Firebase account with Realtime Database
- Google Gemini API key
- ESP32 device with sensors (HX711, Hall effect, MPU6050)

## Quick Start

### 1. Clone and Install

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

**Backend** (create `backend/.env`):
```env
PORT=5000
NODE_ENV=development
GEMINI_API_KEY=your_gemini_api_key_here
FIREBASE_DATABASE_URL=https://your-project.firebaseio.com
FIREBASE_CREDENTIALS=./firebase-credentials.json
ESP32_URL=http://192.168.1.100
POLLING_INTERVAL=3000
```

**Frontend** (create `frontend/.env`):
```env
VITE_API_URL=http://localhost:5000
VITE_WS_URL=ws://localhost:5000
```

### 3. Firebase Setup

1. Create a Firebase project at https://console.firebase.google.com
2. Enable Realtime Database
3. Download service account credentials JSON
4. Save as `backend/firebase-credentials.json`

### 4. Run Development Servers

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

Access the dashboard at http://localhost:5173

## Docker Deployment

```bash
# Build and run with docker-compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## ESP32 Configuration

Your ESP32 code is located in the `esp32/` folder. The backend polls the ESP32's `/data` endpoint for sensor readings.

**Expected ESP32 Response Format**:
```json
{
  "weight": 1500,
  "hall": 0,
  "ax": 100,
  "ay": -50,
  "az": 16384,
  "tamper": "NORMAL"
}
```

**ESP32 Setup:**
1. Open `esp32/sketch_mar9a.ino` in Arduino IDE
2. Update WiFi credentials (ssid and password)
3. Upload to your ESP32 device
4. Note the IP address from Serial Monitor
5. Update `ESP32_URL` in backend `.env` with the IP address

## API Documentation

### REST Endpoints

- `GET /api/data` - Latest sensor reading and anomaly score
- `GET /api/history?start={timestamp}&end={timestamp}` - Historical data
- `POST /api/analyze` - AI analysis of sensor data
- `POST /api/chat` - AI chat assistant
- `GET /api/anomaly` - Current anomaly score details
- `GET /api/settings` - System configuration
- `PUT /api/settings` - Update configuration
- `GET /api/health` - System health status

### WebSocket Events

- `sensorData` - New sensor reading
- `anomalyScore` - Updated anomaly score
- `alert` - New alert generated
- `connectionStatus` - ESP32 connection status

## Project Structure

```
ai-enabled-tamper-detection/
├── backend/                    # Node.js backend server
│   ├── src/
│   │   ├── server.js          # Main server entry point
│   │   ├── services/          # Core business logic
│   │   │   ├── ESP32PollingService.js
│   │   │   ├── AnomalyDetectionService.js
│   │   │   ├── AlertService.js
│   │   │   ├── FirebaseService.js
│   │   │   ├── GeminiService.js
│   │   │   └── WebSocketManager.js
│   │   └── config/
│   │       └── logger.js      # Winston logger configuration
│   ├── package.json
│   ├── .env                   # Environment variables (create from .env.example)
│   └── firebase-credentials.json
├── frontend/                   # React frontend dashboard
│   ├── src/
│   │   ├── App.jsx            # Main React component
│   │   ├── pages/             # Page components
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Sensors.jsx
│   │   │   ├── Alerts.jsx
│   │   │   ├── Anomaly.jsx
│   │   │   ├── Assistant.jsx
│   │   │   ├── History.jsx
│   │   │   └── Settings.jsx
│   │   ├── components/        # Reusable UI components
│   │   │   ├── Layout.jsx
│   │   │   ├── Card.jsx
│   │   │   ├── Badge.jsx
│   │   │   └── LoadingSpinner.jsx
│   │   ├── hooks/             # Custom React hooks
│   │   │   ├── useWebSocket.js
│   │   │   ├── useApi.js
│   │   │   ├── useSensorData.js
│   │   │   └── useAlerts.js
│   │   └── styles/
│   │       └── globals.css
│   ├── package.json
│   └── .env                   # Environment variables (create from .env.example)
├── esp32/                      # ESP32 Arduino code
│   └── sketch_mar9a.ino       # Main ESP32 firmware
├── .kiro/                      # Spec-driven development files
│   └── specs/
│       └── tamperguard-production-platform/
│           ├── requirements.md
│           ├── design.md
│           └── tasks.md
├── docker-compose.yml          # Docker deployment configuration
├── .env.example               # Environment variables template
├── QUICKSTART.md              # 5-minute setup guide
└── README.md                  # This file
```

## Testing

```bash
# Backend tests
cd backend
npm test
npm run test:coverage

# Frontend tests
cd frontend
npm test
npm run test:coverage
```

## Troubleshooting

### Backend won't start
- Check all environment variables are set in `.env`
- Verify Firebase credentials file exists
- Ensure Gemini API key is valid

### ESP32 not connecting
- Verify ESP32 IP address in `ESP32_URL`
- Check ESP32 is on same network
- Test ESP32 endpoint: `curl http://{ESP32_IP}/data`

### Frontend can't connect to backend
- Verify backend is running on port 5000
- Check `VITE_API_URL` in frontend `.env`
- Check CORS configuration in backend

### AI features not working
- Verify `GEMINI_API_KEY` is set correctly
- Check API key has proper permissions
- Review backend logs for Gemini API errors

## Contributing

This project follows spec-driven development. See `.kiro/specs/tamperguard-production-platform/` for:
- `requirements.md` - Feature requirements
- `design.md` - Technical design
- `tasks.md` - Implementation tasks

## License

MIT

## Support

For issues and questions, please check the troubleshooting section or review the spec documents in `.kiro/specs/`.
