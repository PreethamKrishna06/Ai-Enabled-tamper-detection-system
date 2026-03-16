import axios from 'axios';

/**
 * Firebase Service (REST API Mode)
 * Handles data persistence to Firebase Realtime Database using REST API
 * Compatible with ESP32's Firebase access method
 */
class FirebaseService {
  constructor(config, logger) {
    this.logger = logger;
    this.config = config;
    this.baseUrl = config.databaseURL;
    this.initialized = false;
    this.memoryCache = new Map();
  }

  /**
   * Initialize Firebase REST API
   */
  async initialize() {
    try {
      // Test connection
      const testUrl = `${this.baseUrl}/sensor_readings/latest.json`;
      await axios.get(testUrl, { timeout: 5000 });
      
      this.initialized = true;
      this.logger.info('Firebase service initialized (REST mode)', {
        databaseURL: this.baseUrl
      });
      return true;
    } catch (error) {
      this.logger.warn('Firebase test failed, will retry on first request');
      this.initialized = true; // Set true anyway
      return true;
    }
  }

  /**
   * Get latest sensor reading from Firebase
   */
  async getLatestReading() {
    if (!this.initialized) {
      return null;
    }

    try {
      const url = `${this.baseUrl}/sensor_readings/latest.json`;
      const response = await axios.get(url, { timeout: 5000 });
      
      if (!response.data) {
        return null;
      }

      return response.data;
    } catch (error) {
      this.logger.error('Failed to retrieve latest reading', {
        error: error.message
      });
      return null;
    }
  }

  /**
   * Store sensor reading with anomaly score
   */
  async storeSensorReading(reading, anomalyScore) {
    if (!this.initialized) {
      this.memoryCache.set(`reading_${reading.timestamp}`, { reading, anomalyScore });
      return;
    }

    const data = {
      weight: reading.weight,
      hall: reading.hall,
      ax: reading.ax,
      ay: reading.ay,
      az: reading.az,
      tamper: reading.tamper,
      anomalyScore: anomalyScore.score,
      breakdown: anomalyScore.breakdown,
      timestamp: reading.timestamp
    };

    await this.writeData(`/readings/${reading.timestamp}`, data);
  }

  /**
   * Store alert
   */
  async storeAlert(alert) {
    if (!this.initialized) {
      this.memoryCache.set(`alert_${alert.id}`, alert);
      return;
    }

    await this.writeData(`/alerts/${alert.id}`, alert);
  }

  /**
   * Get historical sensor readings
   */
  async getHistory(startTime, endTime, limit = 100) {
    if (!this.initialized) {
      return [];
    }

    try {
      const url = `${this.baseUrl}/readings.json`;
      const response = await axios.get(url, { timeout: 10000 });
      const data = response.data;

      if (!data) {
        return [];
      }

      let history = Object.values(data);

      // Filter by time range
      if (startTime || endTime) {
        history = history.filter(item => {
          if (startTime && item.timestamp < startTime) return false;
          if (endTime && item.timestamp > endTime) return false;
          return true;
        });
      }

      // Sort and limit
      history.sort((a, b) => b.timestamp - a.timestamp);
      return history.slice(0, limit);
    } catch (error) {
      this.logger.error('Failed to retrieve history', {
        error: error.message
      });
      return [];
    }
  }

  /**
   * Get alerts within time range
   */
  async getAlerts(startTime, endTime, severity = null) {
    if (!this.initialized) {
      return [];
    }

    try {
      const url = `${this.baseUrl}/alerts.json`;
      const response = await axios.get(url, { timeout: 10000 });
      const data = response.data;

      if (!data) {
        return [];
      }

      let alerts = Object.values(data);

      // Filter by time range
      if (startTime || endTime) {
        alerts = alerts.filter(alert => {
          if (startTime && alert.timestamp < startTime) return false;
          if (endTime && alert.timestamp > endTime) return false;
          return true;
        });
      }

      // Filter by severity
      if (severity) {
        alerts = alerts.filter(alert => alert.severity === severity);
      }

      // Sort by timestamp
      alerts.sort((a, b) => b.timestamp - a.timestamp);
      return alerts;
    } catch (error) {
      this.logger.error('Failed to retrieve alerts', {
        error: error.message
      });
      return [];
    }
  }

  /**
   * Get system settings
   */
  async getSettings() {
    if (!this.initialized) {
      return this.getDefaultSettings();
    }

    try {
      const url = `${this.baseUrl}/settings.json`;
      const response = await axios.get(url, { timeout: 5000 });
      return response.data || this.getDefaultSettings();
    } catch (error) {
      return this.getDefaultSettings();
    }
  }

  /**
   * Update system settings
   */
  async updateSettings(settings) {
    if (!this.initialized) {
      return false;
    }

    try {
      const url = `${this.baseUrl}/settings.json`;
      await axios.put(url, settings);
      this.logger.info('Settings updated', settings);
      return true;
    } catch (error) {
      this.logger.error('Failed to update settings', {
        error: error.message
      });
      return false;
    }
  }

  /**
   * Write data to Firebase
   */
  async writeData(path, data) {
    try {
      const url = `${this.baseUrl}${path}.json`;
      await axios.put(url, data);
      return true;
    } catch (error) {
      this.logger.error('Firebase write failed', {
        path,
        error: error.message
      });
      this.memoryCache.set(path, data);
      return false;
    }
  }

  /**
   * Get default settings
   */
  getDefaultSettings() {
    return {
      weightThreshold: 100,
      tiltThreshold: 15000,
      esp32Url: 'http://192.168.1.100',
      pollingInterval: 3000,
      baselineWeight: 1500
    };
  }

  /**
   * Get connection status
   */
  isConnected() {
    return this.initialized;
  }

  /**
   * Get memory cache size
   */
  getCacheSize() {
    return this.memoryCache.size;
  }
}

export default FirebaseService;
