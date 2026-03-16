/**
 * Anomaly Detection Service
 * Calculates anomaly scores based on sensor readings and configured thresholds
 */
class AnomalyDetectionService {
  constructor(thresholds, logger) {
    this.thresholds = thresholds || {
      weightDeviation: 100,  // grams
      tiltAngle: 15000,      // raw accelerometer units (approx 45 degrees)
      baselineWeight: 1500   // grams
    };
    this.logger = logger;
    this.history = [];
    this.maxHistorySize = 100;
  }

  /**
   * Calculate anomaly score for a sensor reading
   * Score range: 0-10
   * - Weight deviation > threshold: +3 points
   * - Magnetic seal open: +4 points
   * - Tilt angle > threshold: +2 points
   * - Tamper flag set: +1 point
   */
  calculateScore(reading, baseline = null) {
    let score = 0;
    const breakdown = {
      weightContribution: 0,
      sealContribution: 0,
      tiltContribution: 0,
      tamperContribution: 0
    };

    // Use provided baseline or default
    const baseWeight = baseline?.weight || this.thresholds.baselineWeight;

    // 1. Weight deviation check (+3 points)
    const weightDeviation = Math.abs(reading.weight - baseWeight);
    if (weightDeviation > this.thresholds.weightDeviation) {
      breakdown.weightContribution = 3;
      score += 3;
    }

    // 2. Magnetic seal check (+4 points)
    // hall === 0 means magnet present (sealed), hall !== 0 means open
    if (reading.hall !== 0) {
      breakdown.sealContribution = 4;
      score += 4;
    }

    // 3. Tilt detection check (+2 points)
    const tiltDetected = Math.abs(reading.ax) > this.thresholds.tiltAngle ||
                         Math.abs(reading.ay) > this.thresholds.tiltAngle;
    if (tiltDetected) {
      breakdown.tiltContribution = 2;
      score += 2;
    }

    // 4. Tamper flag check (+1 point)
    if (reading.tamper === 'TAMPER') {
      breakdown.tamperContribution = 1;
      score += 1;
    }

    // Clamp score to 0-10 range
    score = Math.min(10, Math.max(0, score));

    const anomalyScore = {
      score,
      breakdown,
      timestamp: reading.timestamp || Date.now(),
      reading: {
        weight: reading.weight,
        hall: reading.hall,
        tilt: {
          x: reading.ax,
          y: reading.ay,
          z: reading.az
        },
        tamper: reading.tamper
      }
    };

    // Add to history
    this.addToHistory(anomalyScore);

    this.logger.debug('Anomaly score calculated', {
      score,
      breakdown,
      weightDeviation: weightDeviation.toFixed(1)
    });

    return anomalyScore;
  }

  /**
   * Update threshold configuration
   */
  updateThresholds(newThresholds) {
    this.thresholds = {
      ...this.thresholds,
      ...newThresholds
    };
    this.logger.info('Anomaly detection thresholds updated', this.thresholds);
  }

  /**
   * Get current thresholds
   */
  getThresholds() {
    return { ...this.thresholds };
  }

  /**
   * Add score to history
   */
  addToHistory(anomalyScore) {
    this.history.push(anomalyScore);
    
    // Keep history size limited
    if (this.history.length > this.maxHistorySize) {
      this.history.shift();
    }
  }

  /**
   * Get recent anomaly scores
   */
  getHistory(limit = 20) {
    return this.history.slice(-limit);
  }

  /**
   * Calculate baseline from recent history
   */
  calculateBaseline() {
    if (this.history.length < 5) {
      return {
        weight: this.thresholds.baselineWeight,
        tiltX: 0,
        tiltY: 0,
        tiltZ: 0
      };
    }

    const recentReadings = this.history.slice(-20);
    const weights = recentReadings.map(h => h.reading.weight);
    const avgWeight = weights.reduce((a, b) => a + b, 0) / weights.length;

    return {
      weight: avgWeight,
      tiltX: 0,
      tiltY: 0,
      tiltZ: 0
    };
  }

  /**
   * Get statistics about recent anomalies
   */
  getStatistics() {
    if (this.history.length === 0) {
      return {
        count: 0,
        averageScore: 0,
        maxScore: 0,
        minScore: 0
      };
    }

    const scores = this.history.map(h => h.score);
    const sum = scores.reduce((a, b) => a + b, 0);

    return {
      count: this.history.length,
      averageScore: (sum / scores.length).toFixed(2),
      maxScore: Math.max(...scores),
      minScore: Math.min(...scores)
    };
  }
}

export default AnomalyDetectionService;
