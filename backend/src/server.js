import express from 'express';
import cors from 'cors';
import http from 'http';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables
dotenv.config();

// Services
import createLogger from './config/logger.js';
import ESP32PollingService from './services/ESP32PollingService.js';
import AnomalyDetectionService from './services/AnomalyDetectionService.js';
import AlertService from './services/AlertService.js';
import FirebaseService from './services/FirebaseService.js';
import GeminiService from './services/GeminiService.js';
import WebSocketManager from './services/WebSocketManager.js';

// Initialize logger
const logger = createLogger();

// Validate required environment variables
function validateEnvironment() {
  const required = ['GEMINI_API_KEY', 'FIREBASE_DATABASE_URL'];
  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    logger.error('Missing required environment variables', { missing });
    console.error('\n❌ Missing required environment variables:');
    missing.forEach(key => {
      console.error(`   - ${key}`);
    });
    console.error('\nPlease create a .env file with all required variables.');
    console.error('See README.md for configuration instructions.\n');
    process.exit(1);
  }
}

// Validate environment
validateEnvironment();

// Configuration
const config = {
  port: process.env.PORT || 5000,
  esp32Url: process.env.ESP32_URL || 'http://192.168.1.100',
  pollingInterval: parseInt(process.env.POLLING_INTERVAL) || 3000,
  firebase: {
    databaseURL: process.env.FIREBASE_DATABASE_URL
  },
  geminiApiKey: process.env.GEMINI_API_KEY
};

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());

// Initialize services
logger.info('Initializing services...');

const anomalyService = new AnomalyDetectionService({
  weightDeviation: 100,
  tiltAngle: 15000,
  baselineWeight: 1500
}, logger);

const alertService = new AlertService(logger);
const firebaseService = new FirebaseService(config.firebase, logger);
const geminiService = new GeminiService(config.geminiApiKey, logger);
const wsManager = new WebSocketManager(server, logger);

// Initialize Firebase first
await firebaseService.initialize();

// Pass firebaseService to ESP32PollingService
const esp32Service = new ESP32PollingService(config.esp32Url, config.pollingInterval, logger, firebaseService);

// Initialize Firebase
await firebaseService.initialize();

// Store latest data
let latestReading = null;
let latestAnomalyScore = null;

// ESP32 polling event handlers
esp32Service.on('data', async (reading) => {
  latestReading = reading;

  // Calculate anomaly score
  const baseline = anomalyService.calculateBaseline();
  const anomalyScore = anomalyService.calculateScore(reading, baseline);
  latestAnomalyScore = anomalyScore;

  // Generate alert if needed
  const alert = alertService.generateAlert(anomalyScore);

  // Store in Firebase
  try {
    await firebaseService.storeSensorReading(reading, anomalyScore);
    if (alert) {
      await firebaseService.storeAlert(alert);
    }
  } catch (error) {
    logger.error('Failed to store data in Firebase', { error: error.message });
  }

  // Broadcast via WebSocket
  wsManager.broadcastSensorData(reading, anomalyScore);
  wsManager.broadcastAnomalyScore(anomalyScore);
  if (alert) {
    wsManager.broadcastAlert(alert);
  }
});

esp32Service.on('error', (error) => {
  wsManager.broadcastConnectionStatus({
    esp32Connected: false,
    lastError: error.message,
    consecutiveFailures: error.consecutiveFailures
  });
});

// REST API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    esp32Connected: esp32Service.getStatus().connected,
    firebaseConnected: firebaseService.isConnected(),
    geminiConfigured: geminiService.isConfigured(),
    websocketClients: wsManager.getConnectionCount(),
    uptime: process.uptime()
  });
});

// Get latest sensor data
app.get('/api/data', (req, res) => {
  if (!latestReading) {
    return res.status(404).json({ error: 'No sensor data available yet' });
  }

  res.json({
    reading: latestReading,
    anomalyScore: latestAnomalyScore,
    timestamp: Date.now()
  });
});

// Get historical data
app.get('/api/history', async (req, res) => {
  try {
    const startTime = req.query.start ? parseInt(req.query.start) : null;
    const endTime = req.query.end ? parseInt(req.query.end) : null;
    const limit = req.query.limit ? parseInt(req.query.limit) : 100;

    const history = await firebaseService.getHistory(startTime, endTime, limit);

    res.json({
      data: history,
      count: history.length
    });
  } catch (error) {
    logger.error('Failed to retrieve history', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve history' });
  }
});

// AI analysis endpoint
app.post('/api/analyze', async (req, res) => {
  if (!latestReading || !latestAnomalyScore) {
    return res.status(404).json({ error: 'No sensor data available for analysis' });
  }

  try {
    const analysis = await geminiService.analyzeSensorData(latestReading, latestAnomalyScore);

    res.json({
      analysis,
      timestamp: Date.now(),
      sensorData: latestReading,
      anomalyScore: latestAnomalyScore
    });
  } catch (error) {
    logger.error('AI analysis failed', { error: error.message });
    res.status(500).json({ error: 'AI analysis failed' });
  }
});

// AI chat endpoint
app.post('/api/chat', async (req, res) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    const context = {
      esp32Online: esp32Service.getStatus().connected,
      lastWeight: latestReading?.weight,
      sealOk: latestReading?.hall === 0,
      anomalyScore: latestAnomalyScore?.score
    };

    const response = await geminiService.chat(message, context);

    res.json({
      response,
      timestamp: Date.now()
    });
  } catch (error) {
    logger.error('AI chat failed', { error: error.message });
    res.status(500).json({ error: 'AI chat failed' });
  }
});

// Get anomaly score
app.get('/api/anomaly', (req, res) => {
  if (!latestAnomalyScore) {
    return res.status(404).json({ error: 'No anomaly data available' });
  }

  res.json({
    score: latestAnomalyScore.score,
    breakdown: latestAnomalyScore.breakdown,
    timestamp: latestAnomalyScore.timestamp,
    statistics: anomalyService.getStatistics()
  });
});

// Get alerts
app.get('/api/alerts', async (req, res) => {
  try {
    const startTime = req.query.start ? parseInt(req.query.start) : null;
    const endTime = req.query.end ? parseInt(req.query.end) : null;
    const severity = req.query.severity || null;

    const alerts = await firebaseService.getAlerts(startTime, endTime, severity);

    res.json({
      alerts,
      count: alerts.length,
      statistics: alertService.getStatistics()
    });
  } catch (error) {
    logger.error('Failed to retrieve alerts', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve alerts' });
  }
});

// Get settings
app.get('/api/settings', async (req, res) => {
  try {
    const settings = await firebaseService.getSettings();
    res.json(settings);
  } catch (error) {
    logger.error('Failed to retrieve settings', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve settings' });
  }
});

// Update settings
app.put('/api/settings', async (req, res) => {
  try {
    const settings = req.body;

    // Update Firebase
    await firebaseService.updateSettings(settings);

    // Update anomaly detection thresholds
    if (settings.weightThreshold || settings.tiltThreshold || settings.baselineWeight) {
      anomalyService.updateThresholds({
        weightDeviation: settings.weightThreshold,
        tiltAngle: settings.tiltThreshold,
        baselineWeight: settings.baselineWeight
      });
    }

    // Update ESP32 URL and restart polling if changed
    if (settings.esp32Url && settings.esp32Url !== config.esp32Url) {
      config.esp32Url = settings.esp32Url;
      esp32Service.stop();
      const newEsp32Service = new ESP32PollingService(settings.esp32Url, config.pollingInterval, logger);
      newEsp32Service.start();
    }

    res.json({
      success: true,
      message: 'Settings updated successfully',
      settings
    });
  } catch (error) {
    logger.error('Failed to update settings', { error: error.message });
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path
  });

  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// Start ESP32 polling
esp32Service.start();

// Start server
server.listen(config.port, () => {
  logger.info('🚀 TamperGuard Backend Server Started', {
    port: config.port,
    esp32Url: config.esp32Url,
    pollingInterval: config.pollingInterval,
    environment: process.env.NODE_ENV || 'development'
  });
  console.log(`\n✅ Server running at http://localhost:${config.port}`);
  console.log(`📡 ESP32 target: ${config.esp32Url}`);
  console.log(`🔄 Polling interval: ${config.pollingInterval}ms`);
  console.log(`🌐 WebSocket server ready for connections\n`);
});

// Graceful shutdown
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

function shutdown() {
  logger.info('Shutting down gracefully...');
  
  esp32Service.stop();
  wsManager.shutdown();
  
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}
