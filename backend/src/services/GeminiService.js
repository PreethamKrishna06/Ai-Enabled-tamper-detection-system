import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Gemini AI Service
 * Integrates with Google Gemini AI for tamper analysis and chat assistance
 */
class GeminiService {
  constructor(apiKey, logger) {
    this.logger = logger;
    this.apiKey = apiKey;
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    this.timeout = 30000; // 30 seconds
  }

  /**
   * Analyze sensor data for tampering
   */
  async analyzeSensorData(reading, anomalyScore) {
    const prompt = this.buildAnalysisPrompt(reading, anomalyScore);

    try {
      const result = await this.generateWithTimeout(prompt);
      
      this.logger.debug('Gemini analysis completed', {
        score: anomalyScore.score,
        responseLength: result.length
      });

      return result;
    } catch (error) {
      this.logger.error('Gemini analysis failed', {
        error: error.message,
        score: anomalyScore.score
      });

      // Return fallback analysis
      return this.getFallbackAnalysis(reading, anomalyScore);
    }
  }

  /**
   * Chat with AI assistant
   */
  async chat(message, context) {
    const prompt = this.buildChatPrompt(message, context);

    try {
      const result = await this.generateWithTimeout(prompt);
      
      this.logger.debug('Gemini chat completed', {
        messageLength: message.length,
        responseLength: result.length
      });

      return result;
    } catch (error) {
      this.logger.error('Gemini chat failed', {
        error: error.message,
        stack: error.stack
      });

      // Return helpful fallback response
      return this.getFallbackChatResponse(message, context);
    }
  }

  /**
   * Build analysis prompt for Gemini
   */
  buildAnalysisPrompt(reading, anomalyScore) {
    const sealStatus = reading.hall === 0 ? 'SEALED (magnet present)' : 'OPEN (magnet missing)';
    const tiltX = (reading.ax / 16384).toFixed(3);
    const tiltY = (reading.ay / 16384).toFixed(3);
    const tiltZ = (reading.az / 16384).toFixed(3);

    return `You are an IoT security expert analyzing a PDS (Public Distribution System) package tamper monitoring system.

CURRENT SENSOR READINGS:
- Package Weight: ${reading.weight}g
- Magnetic Seal: ${sealStatus}
- Acceleration: X=${tiltX}g, Y=${tiltY}g, Z=${tiltZ}g
- ESP32 Tamper Flag: ${reading.tamper}

ANOMALY SCORE: ${anomalyScore.score}/10
- Weight contribution: ${anomalyScore.breakdown.weightContribution} points
- Seal contribution: ${anomalyScore.breakdown.sealContribution} points
- Tilt contribution: ${anomalyScore.breakdown.tiltContribution} points
- Tamper flag contribution: ${anomalyScore.breakdown.tamperContribution} points

Provide a structured tamper analysis with:

1. **Risk Level** (SAFE / CAUTION / CRITICAL)
2. **Key Observations** (bullet points)
3. **Potential Threats** (if any)
4. **Recommended Actions**
5. **Confidence Level** (HIGH / MEDIUM / LOW)

Be concise and technical. Use **bold** for key findings.`;
  }

  /**
   * Build chat prompt for Gemini
   */
  buildChatPrompt(message, context) {
    const esp32Status = context.esp32Online ? 'ONLINE' : 'OFFLINE';
    const sealStatus = context.sealOk ? 'SEALED' : 'OPEN';

    return `You are TamperGuard AI Assistant, an expert in IoT security for PDS (Public Distribution System) tamper monitoring systems.

Current System Context:
- ESP32 Status: ${esp32Status}
- Latest Weight: ${context.lastWeight || 'N/A'}g
- Seal Status: ${sealStatus}
- Anomaly Score: ${context.anomalyScore !== null ? context.anomalyScore.toFixed(1) : 'N/A'}/10

User Question: ${message}

Provide helpful, accurate answers about:
- Sensor readings and interpretation
- Tamper detection mechanisms
- Troubleshooting steps
- System configuration
- Alert thresholds
- Best practices for PDS monitoring

Keep responses clear, actionable, and focused on the user's question.`;
  }

  /**
   * Generate content with timeout
   */
  async generateWithTimeout(prompt) {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('AI request timeout')), this.timeout);
    });

    const generatePromise = this.model.generateContent(prompt)
      .then(result => result.response.text());

    const result = await Promise.race([generatePromise, timeoutPromise]);
    return result;
  }

  /**
   * Get fallback analysis when AI is unavailable
   */
  getFallbackAnalysis(reading, anomalyScore) {
    const score = anomalyScore.score;
    const sealOk = reading.hall === 0;
    const tiltDetected = Math.abs(reading.ax) > 15000 || Math.abs(reading.ay) > 15000;

    let riskLevel = 'SAFE';
    if (score >= 8) {
      riskLevel = 'CRITICAL';
    } else if (score >= 5) {
      riskLevel = 'CAUTION';
    }

    const observations = [];
    if (!sealOk) {
      observations.push('⚠ Magnetic seal broken - package may have been opened');
    } else {
      observations.push('✓ Magnetic seal intact');
    }

    if (tiltDetected) {
      observations.push('⚠ Unusual tilt detected - possible movement or tampering');
    } else {
      observations.push('✓ Package stable, no excessive tilt');
    }

    observations.push(`Weight: ${reading.weight}g`);
    observations.push(`Tamper flag: ${reading.tamper}`);

    const actions = [];
    if (riskLevel === 'CRITICAL') {
      actions.push('• Inspect package immediately');
      actions.push('• Verify seal integrity');
      actions.push('• Check for signs of tampering');
      actions.push('• Review recent access logs');
    } else if (riskLevel === 'CAUTION') {
      actions.push('• Monitor closely for additional anomalies');
      actions.push('• Verify package location and handling');
      actions.push('• Check sensor calibration if readings seem unusual');
    } else {
      actions.push('• Continue normal monitoring');
      actions.push('• No immediate action required');
    }

    return `**Risk Level**: ${riskLevel}

**Key Observations**:
${observations.map(o => `• ${o}`).join('\n')}

**Anomaly Score**: ${score}/10

**Recommended Actions**:
${actions.join('\n')}

**Confidence Level**: MEDIUM

*Note: This is a fallback analysis. AI service is temporarily unavailable.*`;
  }

  /**
   * Validate API key (basic check)
   */
  isConfigured() {
    return this.apiKey && this.apiKey.length > 0;
  }

  /**
   * Get fallback chat response when AI is unavailable
   */
  getFallbackChatResponse(message, context) {
    const lowerMessage = message.toLowerCase();

    // Common questions and answers
    if (lowerMessage.includes('anomaly') || lowerMessage.includes('score')) {
      return `**Anomaly Score Explanation**

The anomaly score (0-10) indicates tampering risk:
- **0-3**: Normal operation, no concerns
- **4-6**: Minor anomalies detected, monitor closely
- **7-8**: Significant anomalies, investigate soon
- **9-10**: Critical tampering detected, immediate action required

Current score: ${context.anomalyScore !== null ? context.anomalyScore.toFixed(1) : 'N/A'}/10

The score is calculated from:
- Weight deviation from baseline
- Magnetic seal status
- Tilt/movement detection
- ESP32 tamper flag

*Note: AI service temporarily unavailable. This is a pre-programmed response.*`;
    }

    if (lowerMessage.includes('weight') || lowerMessage.includes('calibrat')) {
      return `**Weight Sensor Information**

Current weight: ${context.lastWeight || 'N/A'}g

The HX711 load cell measures package weight. To calibrate:
1. Remove all weight from sensor
2. Wait for "Tare done" message in Serial Monitor
3. Place known weight (e.g., 1000g)
4. Adjust calibration_factor in ESP32 code if needed

Baseline weight is set to 1500g. Deviations >100g trigger alerts.

*Note: AI service temporarily unavailable. This is a pre-programmed response.*`;
    }

    if (lowerMessage.includes('seal') || lowerMessage.includes('magnet') || lowerMessage.includes('hall')) {
      return `**Magnetic Seal Information**

Current seal status: ${context.sealOk ? 'SEALED ✓' : 'OPEN ⚠'}

The Hall effect sensor (GPIO 27) detects a magnet:
- **LOW (0)**: Magnet present = Sealed
- **HIGH (1)**: Magnet missing = Tampered

If seal shows OPEN when it shouldn't:
1. Check magnet placement near Hall sensor
2. Verify sensor wiring (GPIO 27)
3. Test with a strong neodymium magnet
4. Check for physical damage to sensor

*Note: AI service temporarily unavailable. This is a pre-programmed response.*`;
    }

    if (lowerMessage.includes('esp32') || lowerMessage.includes('offline') || lowerMessage.includes('connect')) {
      return `**ESP32 Connection Status**

ESP32 Status: ${context.esp32Online ? 'ONLINE ✓' : 'OFFLINE ⚠'}

If ESP32 is offline:
1. Check power supply (5V via USB or VIN)
2. Verify WiFi credentials in code
3. Ensure ESP32 and server are on same network
4. Check Serial Monitor for error messages
5. Try resetting ESP32

The system polls Firebase every 3 seconds for data from ESP32.

*Note: AI service temporarily unavailable. This is a pre-programmed response.*`;
    }

    if (lowerMessage.includes('alert') || lowerMessage.includes('threshold')) {
      return `**Alert System Information**

Alerts are generated based on:
- **Weight threshold**: ±100g from baseline (1500g)
- **Tilt threshold**: Acceleration >15000 on X/Y axis
- **Seal status**: Hall sensor = HIGH (open)
- **Tamper flag**: Set by ESP32 logic

Alert levels:
- **INFO**: Minor anomalies (score 4-6)
- **WARNING**: Moderate concerns (score 7-8)
- **CRITICAL**: Immediate action needed (score 9-10)

You can adjust thresholds in Settings page.

*Note: AI service temporarily unavailable. This is a pre-programmed response.*`;
    }

    // Default response
    return `**TamperGuard System Status**

Current Status:
- ESP32: ${context.esp32Online ? 'ONLINE ✓' : 'OFFLINE ⚠'}
- Weight: ${context.lastWeight || 'N/A'}g
- Seal: ${context.sealOk ? 'SEALED ✓' : 'OPEN ⚠'}
- Anomaly Score: ${context.anomalyScore !== null ? context.anomalyScore.toFixed(1) : 'N/A'}/10

**Common Topics:**
- Anomaly score explanation
- Weight sensor calibration
- Magnetic seal troubleshooting
- ESP32 connection issues
- Alert thresholds

Try asking about any of these topics!

*Note: AI service temporarily unavailable. Using fallback responses. To enable full AI features, verify your Gemini API key at https://makersuite.google.com/app/apikey*`;
  }
}

export default GeminiService;
