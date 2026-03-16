import { randomUUID } from 'crypto';

/**
 * Alert Generation Service
 * Generates alerts based on anomaly scores with severity levels
 */
class AlertService {
  constructor(logger) {
    this.logger = logger;
    this.alertHistory = [];
    this.maxHistorySize = 500;
  }

  /**
   * Generate alert from anomaly score
   * Returns null if score is 0 (no alert needed)
   * 
   * Severity mapping:
   * - Score 8-10: critical
   * - Score 5-7: warning
   * - Score 1-4: info
   * - Score 0: no alert
   */
  generateAlert(anomalyScore) {
    const score = anomalyScore.score;

    // No alert for score 0
    if (score === 0) {
      return null;
    }

    const severity = this.getAlertSeverity(score);
    const message = this.buildAlertMessage(anomalyScore, severity);

    const alert = {
      id: randomUUID(),
      severity,
      score,
      message,
      sensorDetails: {
        weight: anomalyScore.reading.weight,
        sealStatus: anomalyScore.reading.hall === 0,
        tiltAngles: {
          x: anomalyScore.reading.tilt.x,
          y: anomalyScore.reading.tilt.y,
          z: anomalyScore.reading.tilt.z
        },
        tamperFlag: anomalyScore.reading.tamper === 'TAMPER'
      },
      breakdown: anomalyScore.breakdown,
      timestamp: anomalyScore.timestamp || Date.now()
    };

    // Add to history
    this.addToHistory(alert);

    this.logger.info('Alert generated', {
      id: alert.id,
      severity: alert.severity,
      score: alert.score,
      message: alert.message
    });

    return alert;
  }

  /**
   * Determine alert severity based on score
   */
  getAlertSeverity(score) {
    if (score >= 8) {
      return 'critical';
    } else if (score >= 5) {
      return 'warning';
    } else if (score >= 1) {
      return 'info';
    }
    return null;
  }

  /**
   * Build human-readable alert message
   */
  buildAlertMessage(anomalyScore, severity) {
    const { breakdown, reading } = anomalyScore;
    const issues = [];

    if (breakdown.sealContribution > 0) {
      issues.push('magnetic seal broken');
    }
    if (breakdown.weightContribution > 0) {
      issues.push(`weight deviation detected (${reading.weight}g)`);
    }
    if (breakdown.tiltContribution > 0) {
      issues.push('unusual tilt detected');
    }
    if (breakdown.tamperContribution > 0) {
      issues.push('tamper flag set');
    }

    const issueText = issues.join(', ');

    switch (severity) {
      case 'critical':
        return `CRITICAL: Tampering detected - ${issueText}. Immediate inspection required.`;
      case 'warning':
        return `WARNING: Potential tampering - ${issueText}. Monitor closely.`;
      case 'info':
        return `INFO: Minor anomaly detected - ${issueText}.`;
      default:
        return `Anomaly detected - ${issueText}.`;
    }
  }

  /**
   * Add alert to history
   */
  addToHistory(alert) {
    this.alertHistory.push(alert);
    
    // Keep history size limited
    if (this.alertHistory.length > this.maxHistorySize) {
      this.alertHistory.shift();
    }
  }

  /**
   * Get recent alerts
   */
  getRecentAlerts(limit = 50) {
    return this.alertHistory.slice(-limit).reverse(); // Newest first
  }

  /**
   * Get alerts filtered by severity
   */
  getAlertsBySeverity(severity, limit = 50) {
    return this.alertHistory
      .filter(alert => alert.severity === severity)
      .slice(-limit)
      .reverse();
  }

  /**
   * Get alerts within time range
   */
  getAlertsByTimeRange(startTime, endTime) {
    return this.alertHistory
      .filter(alert => alert.timestamp >= startTime && alert.timestamp <= endTime)
      .reverse();
  }

  /**
   * Get alert statistics
   */
  getStatistics() {
    if (this.alertHistory.length === 0) {
      return {
        total: 0,
        critical: 0,
        warning: 0,
        info: 0
      };
    }

    const stats = {
      total: this.alertHistory.length,
      critical: 0,
      warning: 0,
      info: 0
    };

    this.alertHistory.forEach(alert => {
      stats[alert.severity]++;
    });

    return stats;
  }

  /**
   * Clear alert history
   */
  clearHistory() {
    this.alertHistory = [];
    this.logger.info('Alert history cleared');
  }
}

export default AlertService;
