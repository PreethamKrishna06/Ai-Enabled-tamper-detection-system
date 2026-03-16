import { EventEmitter } from 'events';

/**
 * ESP32 Polling Service (Firebase Mode)
 * Reads sensor data from Firebase instead of directly polling ESP32
 * ESP32 pushes data to Firebase, we read from there
 */
class ESP32PollingService extends EventEmitter {
  constructor(esp32Url, pollingInterval, logger, firebaseService) {
    super();
    this.esp32Url = esp32Url;
    this.pollingInterval = pollingInterval;
    this.logger = logger;
    this.firebaseService = firebaseService;
    this.pollTimer = null;
    this.running = false;
    this.consecutiveFailures = 0;
    this.lastSuccessfulPoll = null;
  }

  /**
   * Start polling Firebase for ESP32 data
   */
  start() {
    if (this.running) {
      this.logger.warn('ESP32 polling service already running');
      return;
    }

    this.running = true;
    this.logger.info(`Starting ESP32 polling service (Firebase mode) every ${this.pollingInterval}ms`);
    
    // Start immediate first poll
    this.poll();
    
    // Set up recurring polling
    this.pollTimer = setInterval(() => {
      this.poll();
    }, this.pollingInterval);
  }

  /**
   * Stop polling
   */
  stop() {
    if (!this.running) {
      return;
    }

    this.running = false;
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.logger.info('ESP32 polling service stopped');
  }

  /**
   * Check if service is running
   */
  isRunning() {
    return this.running;
  }

  /**
   * Perform single poll - read from Firebase
   */
  async poll() {
    try {
      // Read latest sensor data from Firebase
      const rawData = await this.firebaseService.getLatestReading();

      if (!rawData) {
        throw new Error('No data available in Firebase');
      }

      // Parse and validate response
      const sensorReading = this.parseSensorData(rawData);

      // Reset failure counter on success
      this.consecutiveFailures = 0;
      this.lastSuccessfulPoll = Date.now();

      // Emit data event
      this.emit('data', sensorReading);
      
      this.logger.debug('Firebase poll successful', {
        weight: sensorReading.weight,
        hall: sensorReading.hall,
        tamper: sensorReading.tamper
      });

    } catch (error) {
      this.consecutiveFailures++;
      
      this.logger.error('Firebase polling failed', {
        error: error.message,
        consecutiveFailures: this.consecutiveFailures
      });

      // Emit error event
      this.emit('error', {
        message: error.message,
        consecutiveFailures: this.consecutiveFailures,
        lastSuccessfulPoll: this.lastSuccessfulPoll
      });

      // Log warning if failures exceed threshold
      if (this.consecutiveFailures >= 5) {
        this.logger.warn(`Firebase unreachable for ${this.consecutiveFailures} consecutive attempts`);
      }
    }
  }

  /**
   * Parse raw ESP32 data into SensorReading object
   */
  parseSensorData(rawData) {
    return {
      weight: parseFloat(rawData.weight) || 0,
      hall: parseInt(rawData.hall) || 0,
      ax: parseInt(rawData.ax) || 0,
      ay: parseInt(rawData.ay) || 0,
      az: parseInt(rawData.az) || 0,
      tamper: rawData.tamper || 'UNKNOWN',
      timestamp: rawData.timestamp || Date.now()
    };
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      running: this.running,
      mode: 'Firebase',
      pollingInterval: this.pollingInterval,
      consecutiveFailures: this.consecutiveFailures,
      lastSuccessfulPoll: this.lastSuccessfulPoll,
      connected: this.consecutiveFailures === 0
    };
  }
}

export default ESP32PollingService;
