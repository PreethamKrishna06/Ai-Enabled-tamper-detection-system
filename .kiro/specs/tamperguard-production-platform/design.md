# Design Document: TamperGuard Production Platform

## Overview

The TamperGuard Production Platform is a full-stack IoT monitoring system that transforms an ESP32-based tamper detection prototype into a production-ready solution. The system consists of three main components:

1. **ESP32 Device** (existing): Microcontroller with sensors (HX711 weight sensor, Hall effect magnetic sensor, MPU6050 accelerometer) that exposes sensor data via HTTP endpoint
2. **Node.js Backend**: Express server that polls the ESP32, processes sensor data, calculates anomaly scores, generates alerts, integrates with Gemini AI, and persists data to Firebase
3. **React Frontend**: Web dashboard providing real-time monitoring, historical analysis, AI chat assistance, and system configuration

The platform provides real-time sensor monitoring with WebSocket updates, AI-powered tamper analysis, anomaly detection with configurable thresholds, and comprehensive historical tracking.

### Design Goals

- **Reliability**: Graceful error handling ensures the system continues operating despite temporary failures
- **Real-time Updates**: WebSocket communication provides instant sensor updates without polling
- **Scalability**: Firebase backend supports multiple concurrent users and historical data growth
- **Maintainability**: Clear separation between ESP32 firmware, backend logic, and frontend UI
- **Security**: API keys and credentials protected via environment variables, CORS configured properly
- **Flexibility**: Configurable thresholds and parameters via settings interface

## Architecture

### System Architecture Diagram

```mermaid
graph TB
    ESP32[ESP32 Device<br/>Sensors: HX711, Hall, MPU6050]
    Backend[Node.js Backend<br/>Express + WebSocket Server]
    Firebase[(Firebase<br/>Realtime Database)]
    Gemini[Gemini AI<br/>Analysis & Chat]
    Frontend[React Frontend<br/>Dashboard UI]
    
    Backend -->|HTTP GET every 3s| ESP32
    Backend -->|Store readings| Firebase
    Backend -->|Query history| Firebase
    Backend -->|AI requests| Gemini
    Frontend -->|REST API| Backend
    Frontend <-->|WebSocket| Backend
    
    style ESP32 fill:#e1f5ff
    style Backend fill:#fff4e1
    style Firebase fill:#e8f5e9
    style Gemini fill:#f3e5f5
    style Frontend fill:#fce4ec
```

### Component Interaction Flow

```mermaid
sequenceDiagram
    participant ESP32
    participant Backend
    participant Firebase
    participant Gemini
    participant Frontend
    
    loop Every 3 seconds
        Backend->>ESP32: GET /data
        ESP32-->>Backend: Sensor readings JSON
        Backend->>Backend: Calculate anomaly score
        Backend->>Backend: Generate alerts if needed
        Backend->>Firebase: Store reading + score + alerts
        Backend->>Frontend: WebSocket broadcast (reading, score, alerts)
    end
    
    Frontend->>Backend: GET /api/history
    Backend->>Firebase: Query historical data
    Firebase-->>Backend: Historical records
    Backend-->>Frontend: JSON response
    
    Frontend->>Backend: POST /api/analyze
    Backend->>Gemini: Analyze sensor data
    Gemini-->>Backend: AI analysis
    Backend-->>Frontend: Analysis results
    
    Frontend->>Backend: POST /api/chat
    Backend->>Gemini: Chat message + context
    Gemini-->>Backend: AI response
    Backend-->>Frontend: Chat response
```

### Technology Stack

**Backend:**
- **Runtime**: Node.js (v18+)
- **Framework**: Express.js for REST API
- **WebSocket**: ws library for real-time communication
- **HTTP Client**: axios for ESP32 polling
- **Database**: Firebase Realtime Database SDK
- **AI Integration**: @google/generative-ai (Gemini SDK)
- **Environment**: dotenv for configuration
- **Logging**: winston for structured logging

**Frontend:**
- **Framework**: React 18 with Vite
- **Routing**: React Router v6
- **Styling**: Tailwind CSS
- **Charts**: Recharts for data visualization
- **WebSocket**: native WebSocket API
- **HTTP Client**: axios for API calls
- **Icons**: Lucide React
- **State Management**: React hooks (useState, useEffect, useContext)

**DevOps:**
- **Containerization**: Docker + Docker Compose
- **Environment Management**: .env files
- **Process Management**: PM2 (optional for production)

## Components and Interfaces

### Backend Components

#### 1. ESP32 Polling Service

**Responsibility**: Continuously fetch sensor data from ESP32 device

**Interface**:
```javascript
class ESP32PollingService {
  constructor(esp32Url, pollingInterval)
  start(): void
  stop(): void
  onDataReceived(callback: (data: SensorReading) => void): void
  onError(callback: (error: Error) => void): void
}
```

**Behavior**:
- Polls ESP32 HTTP endpoint at configured interval (default 3 seconds)
- Parses JSON response into SensorReading object
- Emits events for successful reads and errors
- Continues polling even when ESP32 is unreachable
- Logs all polling attempts and errors

#### 2. Anomaly Detection Service

**Responsibility**: Calculate anomaly scores based on sensor readings and thresholds

**Interface**:
```javascript
class AnomalyDetectionService {
  constructor(thresholds: ThresholdConfig)
  calculateScore(reading: SensorReading, baseline: Baseline): AnomalyScore
  updateThresholds(thresholds: ThresholdConfig): void
}
```

**Scoring Algorithm**:
- Weight deviation > threshold: +3 points
- Magnetic seal open: +4 points
- Tilt angle > threshold: +2 points
- Tamper flag set: +1 point
- Total score clamped to 0-10 range

#### 3. Alert Generation Service

**Responsibility**: Generate alerts based on anomaly scores

**Interface**:
```javascript
class AlertService {
  generateAlert(score: AnomalyScore, reading: SensorReading): Alert | null
  getAlertSeverity(score: number): 'critical' | 'warning' | 'info' | null
}
```

**Alert Thresholds**:
- Score 8-10: Critical severity
- Score 5-7: Warning severity
- Score 1-4: Info severity
- Score 0: No alert

#### 4. Firebase Service

**Responsibility**: Persist and retrieve data from Firebase Realtime Database

**Interface**:
```javascript
class FirebaseService {
  constructor(serviceAccountPath: string)
  storeSensorReading(reading: SensorReading, score: AnomalyScore): Promise<void>
  storeAlert(alert: Alert): Promise<void>
  getHistory(startTime: number, endTime: number): Promise<HistoricalData[]>
  getSettings(): Promise<Settings>
  updateSettings(settings: Settings): Promise<void>
}
```

**Database Structure**:
```
/tamperguard
  /readings
    /{timestamp}
      weight: number
      sealStatus: boolean
      tiltX: number
      tiltY: number
      tiltZ: number
      tamperFlag: boolean
      anomalyScore: number
      timestamp: number
  /alerts
    /{alertId}
      severity: string
      score: number
      message: string
      timestamp: number
      sensorDetails: object
  /settings
    weightThreshold: number
    tiltThreshold: number
    esp32Url: string
    pollingInterval: number
```

#### 5. Gemini AI Service

**Responsibility**: Integrate with Google Gemini AI for analysis and chat

**Interface**:
```javascript
class GeminiService {
  constructor(apiKey: string)
  analyzeSensorData(reading: SensorReading, score: AnomalyScore): Promise<string>
  chat(message: string, context: SystemContext): Promise<string>
}
```

**Prompts**:
- **Analysis**: "Analyze this tamper detection sensor reading: [data]. Anomaly score: [score]. Provide insights on potential tampering."
- **Chat**: System context includes current sensor status, recent alerts, and system configuration

#### 6. WebSocket Manager

**Responsibility**: Manage WebSocket connections and broadcast updates

**Interface**:
```javascript
class WebSocketManager {
  constructor(server: http.Server)
  broadcast(event: string, data: any): void
  getConnectionCount(): number
}
```

**Events**:
- `sensorData`: New sensor reading
- `anomalyScore`: Updated anomaly score
- `alert`: New alert generated
- `connectionStatus`: ESP32 connection status

#### 7. REST API Routes

**Endpoints**:

```javascript
// Sensor data
GET /api/data
Response: { reading: SensorReading, score: AnomalyScore, timestamp: number }

// Historical data
GET /api/history?start={timestamp}&end={timestamp}
Response: { data: HistoricalData[], count: number }

// AI analysis
POST /api/analyze
Body: { reading: SensorReading, score: AnomalyScore }
Response: { analysis: string, timestamp: number }

// AI chat
POST /api/chat
Body: { message: string }
Response: { response: string, timestamp: number }

// Anomaly score
GET /api/anomaly
Response: { score: number, timestamp: number, details: object }

// Settings
GET /api/settings
Response: Settings

PUT /api/settings
Body: Settings
Response: { success: boolean, message: string }

// Health check
GET /api/health
Response: { status: 'ok', esp32Connected: boolean, firebaseConnected: boolean }
```

### Frontend Components

#### Page Components

**1. Dashboard Page** (`/`)
- Current anomaly score gauge
- Latest sensor readings cards
- Recent alerts list (last 5)
- System status indicators
- Real-time updates via WebSocket

**2. Sensors Page** (`/sensors`)
- Individual sensor cards with detailed readings
- Weight sensor: current value, unit, deviation from baseline
- Magnetic seal: status indicator (open/closed)
- Accelerometer: X/Y/Z tilt angles with visual indicators
- Tamper flag: status indicator
- Real-time updates via WebSocket

**3. Alerts Page** (`/alerts`)
- Filterable alerts table
- Severity filter (all, critical, warning, info)
- Color-coded severity badges
- Alert details: timestamp, score, message, affected sensors
- Pagination for large alert lists

**4. Anomaly Detection Page** (`/anomaly`)
- Time-series chart of anomaly scores
- Threshold lines (critical: 8, warning: 5, info: 1)
- Time range selector (1h, 24h, 7d, 30d, custom)
- Statistics: average score, peak score, alert count
- Trend analysis

**5. AI Assistant Page** (`/ai-assistant`)
- Chat interface with message history
- Message input with send button
- Loading indicator during AI processing
- Error handling for AI service unavailability
- System context display (current status summary)

**6. History Page** (`/history`)
- Date range picker
- Historical data table with sorting
- Sensor trend charts (weight, tilt, anomaly score over time)
- Export functionality (CSV download)
- Data aggregation options (hourly, daily averages)

**7. Settings Page** (`/settings`)
- Configuration form with validation
- Weight deviation threshold input
- Tilt angle threshold input
- ESP32 IP address input
- Polling interval input
- Save button with confirmation
- Reset to defaults button

#### Shared Components

**Layout Components**:
- `Sidebar`: Navigation menu with icons
- `Header`: Page title and breadcrumbs
- `MobileNav`: Hamburger menu for mobile

**UI Components**:
- `Card`: Container with dark theme styling
- `Button`: Styled button with variants (primary, secondary, danger)
- `Badge`: Severity indicators with color coding
- `Chart`: Recharts wrapper with dark theme
- `LoadingSpinner`: Loading indicator
- `ErrorMessage`: Error display component
- `Modal`: Dialog for confirmations

**Hooks**:
- `useWebSocket`: WebSocket connection management
- `useApi`: API call wrapper with error handling
- `useSensorData`: Real-time sensor data state
- `useAlerts`: Alerts state management

## Data Models

### Core Data Types

```typescript
// Sensor reading from ESP32
interface SensorReading {
  weight: number;              // grams
  sealStatus: boolean;         // true = closed, false = open
  tiltX: number;              // degrees
  tiltY: number;              // degrees
  tiltZ: number;              // degrees
  tamperFlag: boolean;        // true = tamper detected
  timestamp: number;          // Unix timestamp (ms)
}

// Anomaly score calculation result
interface AnomalyScore {
  score: number;              // 0-10 scale
  breakdown: {
    weightContribution: number;
    sealContribution: number;
    tiltContribution: number;
    tamperContribution: number;
  };
  timestamp: number;
}

// Alert generated from anomaly detection
interface Alert {
  id: string;                 // UUID
  severity: 'critical' | 'warning' | 'info';
  score: number;
  message: string;
  sensorDetails: {
    weight?: number;
    sealStatus?: boolean;
    tiltAngles?: { x: number; y: number; z: number };
    tamperFlag?: boolean;
  };
  timestamp: number;
}

// System configuration
interface Settings {
  weightThreshold: number;     // grams deviation
  tiltThreshold: number;       // degrees
  esp32Url: string;           // HTTP endpoint
  pollingInterval: number;    // milliseconds
  baselineWeight: number;     // grams
}

// Historical data point
interface HistoricalData {
  reading: SensorReading;
  score: AnomalyScore;
  alerts: Alert[];
}

// System context for AI
interface SystemContext {
  currentReading: SensorReading;
  currentScore: AnomalyScore;
  recentAlerts: Alert[];
  settings: Settings;
}

// Threshold configuration
interface ThresholdConfig {
  weightDeviation: number;
  tiltAngle: number;
  baselineWeight: number;
}

// Baseline for comparison
interface Baseline {
  weight: number;
  tiltX: number;
  tiltY: number;
  tiltZ: number;
}
```

### API Request/Response Types

```typescript
// POST /api/analyze
interface AnalyzeRequest {
  reading: SensorReading;
  score: AnomalyScore;
}

interface AnalyzeResponse {
  analysis: string;
  timestamp: number;
}

// POST /api/chat
interface ChatRequest {
  message: string;
}

interface ChatResponse {
  response: string;
  timestamp: number;
}

// GET /api/history
interface HistoryQuery {
  start?: number;  // Unix timestamp
  end?: number;    // Unix timestamp
}

interface HistoryResponse {
  data: HistoricalData[];
  count: number;
}

// PUT /api/settings
interface UpdateSettingsRequest {
  settings: Partial<Settings>;
}

interface UpdateSettingsResponse {
  success: boolean;
  message: string;
  settings: Settings;
}
```

### WebSocket Message Types

```typescript
// WebSocket event messages
interface WSMessage {
  event: 'sensorData' | 'anomalyScore' | 'alert' | 'connectionStatus';
  data: any;
  timestamp: number;
}

interface SensorDataMessage extends WSMessage {
  event: 'sensorData';
  data: SensorReading;
}

interface AnomalyScoreMessage extends WSMessage {
  event: 'anomalyScore';
  data: AnomalyScore;
}

interface AlertMessage extends WSMessage {
  event: 'alert';
  data: Alert;
}

interface ConnectionStatusMessage extends WSMessage {
  event: 'connectionStatus';
  data: {
    esp32Connected: boolean;
    lastSuccessfulPoll: number;
  };
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Polling Interval Consistency

*For any* polling service running with a configured interval, the time between consecutive ESP32 data requests should match the configured polling interval (within acceptable timing variance).

**Validates: Requirements 1.2**

### Property 2: Error Resilience

*For any* error condition (ESP32 unreachable, Firebase unavailable, Gemini AI failure), the backend server should continue operating, log the error with timestamp and context, and retry or skip the failed operation without crashing.

**Validates: Requirements 1.3, 6.5, 17.1, 17.2, 17.3, 17.6**

### Property 3: JSON Parsing Round-Trip

*For any* valid SensorReading object, serializing to JSON and then parsing back should produce an equivalent SensorReading object with all fields preserved.

**Validates: Requirements 1.4**

### Property 4: Data Persistence

*For any* successfully retrieved sensor reading, calculated anomaly score, or generated alert, the data should be stored in Firebase and subsequently retrievable through the appropriate query.

**Validates: Requirements 1.5, 4.7, 5.5, 7.2, 7.3**

### Property 5: CORS Headers Present

*For any* API endpoint response, the response headers should include appropriate CORS headers allowing cross-origin requests from the configured frontend origin.

**Validates: Requirements 2.7**

### Property 6: WebSocket Connection Acceptance

*For any* client attempting to connect to the WebSocket server, the connection should be accepted and the client should be able to send and receive messages.

**Validates: Requirements 3.2**

### Property 7: WebSocket Broadcasting

*For any* new sensor reading, anomaly score, or alert generated, the data should be broadcast to all connected WebSocket clients within a reasonable time window.

**Validates: Requirements 3.3, 3.4, 3.5**

### Property 8: Anomaly Score Calculation

*For any* sensor reading and threshold configuration, the calculated anomaly score should equal the sum of: weight deviation contribution (3 if exceeded), seal contribution (4 if open), tilt contribution (2 if exceeded), and tamper contribution (1 if set).

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**

### Property 9: Anomaly Score Range Constraint

*For any* calculated anomaly score, the value should be constrained to the range [0, 10] inclusive, regardless of the sum of individual contributions.

**Validates: Requirements 4.6**

### Property 10: Alert Severity Mapping

*For any* anomaly score, if an alert is generated, the severity should be: 'critical' for scores 8-10, 'warning' for scores 5-7, 'info' for scores 1-4, and no alert for score 0.

**Validates: Requirements 5.1, 5.2, 5.3**

### Property 11: Alert Structure Completeness

*For any* generated alert, the alert object should contain all required fields: id, severity, score, message, sensorDetails, and timestamp, with no fields being null or undefined.

**Validates: Requirements 5.4**

### Property 12: Alert Broadcasting

*For any* newly generated alert, the alert should be broadcast via WebSocket to all connected clients.

**Validates: Requirements 5.6**

### Property 13: AI Request Forwarding

*For any* request to /api/analyze or /api/chat endpoints, the request data should be forwarded to Gemini AI with appropriate formatting and context.

**Validates: Requirements 6.2, 6.4**

### Property 14: AI Response Relay

*For any* successful response from Gemini AI, the response should be returned to the requesting client with appropriate formatting and timestamp.

**Validates: Requirements 6.3**

### Property 15: Credentials Security

*For any* API response, the response body should not contain sensitive credentials including Gemini AI API key, Firebase service account credentials, or any other authentication secrets.

**Validates: Requirements 6.6, 20.2, 20.3**

### Property 16: Historical Data Retrieval

*For any* request to /api/history endpoint, the backend should query Firebase and return historical sensor readings from the database.

**Validates: Requirements 7.4**

### Property 17: Time Range Filtering

*For any* historical data query with start and end time parameters, all returned records should have timestamps within the specified range (inclusive), and no records outside the range should be included.

**Validates: Requirements 7.5**

### Property 18: WebSocket UI Updates

*For any* WebSocket message received by the frontend containing sensor data, anomaly scores, or alerts, the displayed UI values should update to reflect the new data.

**Validates: Requirements 8.4, 9.6**

### Property 19: Alert Sorting

*For any* list of alerts displayed on the Alerts page, the alerts should be sorted by timestamp in descending order (newest first).

**Validates: Requirements 10.2**

### Property 20: Alert Color Coding

*For any* alert displayed in the UI, the color should match the severity: red for critical, yellow for warning, blue for info.

**Validates: Requirements 10.3**

### Property 21: Alert Display Completeness

*For any* alert displayed in the UI, all required fields should be visible: timestamp, severity, anomaly score, and message.

**Validates: Requirements 10.4**

### Property 22: Severity Filtering

*For any* severity filter applied to the alerts list, only alerts matching the selected severity level should be displayed, and all matching alerts should be included.

**Validates: Requirements 10.5**

### Property 23: Time Range Chart Filtering

*For any* time range selection on the Anomaly Detection page, the chart should display only data points with timestamps within the selected range.

**Validates: Requirements 11.4**

### Property 24: Chat API Integration

*For any* message sent through the AI Assistant interface, the frontend should call the /api/chat endpoint with the message content.

**Validates: Requirements 12.3**

### Property 25: Chat Message Display

*For any* message exchange in the AI Assistant, both the user message and the AI response should be displayed in the conversation view in chronological order.

**Validates: Requirements 12.4**

### Property 26: Error Message Display

*For any* API error or AI service unavailability, the frontend should display a user-friendly error message to the user.

**Validates: Requirements 12.6, 17.5**

### Property 27: Historical Data Completeness

*For any* historical sensor reading displayed in the History page table, all required fields should be present: timestamp, weight, seal status, tilt angles, and anomaly score.

**Validates: Requirements 13.2**

### Property 28: Date Range Filtering

*For any* date range filter applied on the History page, only records with timestamps within the selected range should be displayed.

**Validates: Requirements 13.3**

### Property 29: Settings API Integration

*For any* settings save action on the Settings page, the frontend should call the PUT /api/settings endpoint with the modified settings.

**Validates: Requirements 14.5**

### Property 30: Settings Save Feedback

*For any* successful settings save operation, the frontend should display a success message to the user.

**Validates: Requirements 14.6**

### Property 31: Contrast Ratio Compliance

*For any* text element in the UI, the contrast ratio between text and background should meet WCAG AA standards (minimum 4.5:1 for normal text, 3:1 for large text).

**Validates: Requirements 16.3**

### Property 32: Theme Consistency

*For any* page in the frontend dashboard, the dark theme styling should be applied consistently with the same color palette and design patterns.

**Validates: Requirements 16.5**

### Property 33: WebSocket Reconnection

*For any* WebSocket disconnection event, the frontend should attempt to reconnect automatically with exponential backoff.

**Validates: Requirements 17.4**

### Property 34: Environment Variable Validation

*For any* required environment variable that is missing on backend startup, the server should exit with a clear error message indicating which variable is missing and how to configure it.

**Validates: Requirements 18.6**

### Property 35: Request Validation

*For any* malformed API request (invalid content type, malformed JSON, missing required fields), the backend should reject the request with an appropriate HTTP error status and error message.

**Validates: Requirements 20.4**

### Property 36: Authentication Validation

*For any* request to a protected endpoint (when authentication is implemented), the backend should validate the authentication token and reject requests with invalid or missing tokens.

**Validates: Requirements 20.5**


## Error Handling

### Backend Error Handling Strategy

#### ESP32 Communication Errors

**Scenario**: ESP32 device is unreachable, network timeout, or invalid response

**Handling**:
- Log error with timestamp, ESP32 URL, and error details
- Continue polling loop without crashing
- Broadcast connection status update via WebSocket
- Retry on next polling cycle
- Track consecutive failures and escalate logging if threshold exceeded

**Implementation**:
```javascript
try {
  const response = await axios.get(esp32Url, { timeout: 5000 });
  consecutiveFailures = 0;
  // Process response
} catch (error) {
  consecutiveFailures++;
  logger.error('ESP32 polling failed', {
    url: esp32Url,
    error: error.message,
    consecutiveFailures
  });
  wsManager.broadcast('connectionStatus', {
    esp32Connected: false,
    lastError: error.message
  });
  // Continue to next cycle
}
```

#### Firebase Database Errors

**Scenario**: Firebase authentication failure, network issues, quota exceeded

**Handling**:
- Log error with operation details and error message
- Return error response to API caller if applicable
- Continue processing new data (don't block polling)
- Implement retry logic with exponential backoff for transient errors
- Cache recent data in memory as fallback

**Implementation**:
```javascript
async function storeWithRetry(path, data, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await firebaseRef.child(path).set(data);
      return;
    } catch (error) {
      logger.error('Firebase write failed', {
        path,
        attempt,
        error: error.message
      });
      if (attempt === maxRetries) {
        // Store in memory cache as fallback
        memoryCache.set(path, data);
      } else {
        await sleep(Math.pow(2, attempt) * 1000);
      }
    }
  }
}
```

#### Gemini AI Errors

**Scenario**: API key invalid, rate limit exceeded, service unavailable, timeout

**Handling**:
- Catch all AI service errors
- Return user-friendly error message to client
- Log error details for debugging
- Never expose API key in error messages
- Implement timeout for AI requests (30 seconds)

**Implementation**:
```javascript
async function analyzeWithAI(reading, score) {
  try {
    const result = await Promise.race([
      geminiService.analyze(reading, score),
      timeout(30000)
    ]);
    return { success: true, analysis: result };
  } catch (error) {
    logger.error('Gemini AI analysis failed', {
      error: error.message,
      reading: reading.timestamp
    });
    return {
      success: false,
      error: 'AI analysis is temporarily unavailable. Please try again later.'
    };
  }
}
```

#### WebSocket Errors

**Scenario**: Client disconnection, message send failure, invalid message format

**Handling**:
- Remove disconnected clients from active connections list
- Log connection/disconnection events
- Validate message format before broadcasting
- Handle individual client send failures without affecting others

**Implementation**:
```javascript
broadcast(event, data) {
  const message = JSON.stringify({ event, data, timestamp: Date.now() });
  
  this.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      try {
        client.send(message);
      } catch (error) {
        logger.error('WebSocket send failed', {
          clientId: client.id,
          error: error.message
        });
      }
    } else {
      this.clients.delete(client);
    }
  });
}
```

#### API Request Errors

**Scenario**: Malformed JSON, missing required fields, invalid content type

**Handling**:
- Validate request body and content type
- Return appropriate HTTP status codes (400 for bad request, 500 for server error)
- Include descriptive error messages in response
- Log validation errors for monitoring

**HTTP Status Codes**:
- 200: Success
- 400: Bad request (validation error)
- 401: Unauthorized (if authentication implemented)
- 404: Not found
- 500: Internal server error
- 503: Service unavailable (external service down)

### Frontend Error Handling Strategy

#### API Request Errors

**Scenario**: Network failure, server error, timeout

**Handling**:
- Display toast notification with error message
- Show error state in relevant component
- Provide retry button for failed requests
- Log errors to console for debugging

**Implementation**:
```javascript
async function fetchData(url) {
  try {
    const response = await axios.get(url, { timeout: 10000 });
    return { success: true, data: response.data };
  } catch (error) {
    console.error('API request failed', { url, error });
    showToast('error', 'Failed to load data. Please try again.');
    return { success: false, error: error.message };
  }
}
```

#### WebSocket Connection Errors

**Scenario**: Connection lost, server unavailable, network issues

**Handling**:
- Detect disconnection events
- Attempt automatic reconnection with exponential backoff
- Display connection status indicator in UI
- Fall back to polling API if WebSocket unavailable
- Maximum 5 reconnection attempts before requiring manual refresh

**Implementation**:
```javascript
class WebSocketClient {
  connect() {
    this.ws = new WebSocket(wsUrl);
    
    this.ws.onclose = () => {
      this.reconnectAttempts++;
      if (this.reconnectAttempts <= 5) {
        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
        setTimeout(() => this.connect(), delay);
      } else {
        showToast('error', 'Connection lost. Please refresh the page.');
      }
    };
    
    this.ws.onerror = (error) => {
      console.error('WebSocket error', error);
    };
  }
}
```

#### Component Rendering Errors

**Scenario**: Invalid data format, missing required props, chart rendering failure

**Handling**:
- Use React Error Boundaries to catch rendering errors
- Display fallback UI with error message
- Log error details to console
- Provide "Report Issue" button

**Implementation**:
```javascript
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };
  
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error, errorInfo) {
    console.error('Component error', { error, errorInfo });
  }
  
  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <h2>Something went wrong</h2>
          <p>{this.state.error?.message}</p>
          <button onClick={() => window.location.reload()}>
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
```

#### Data Validation Errors

**Scenario**: Invalid user input, out-of-range values, malformed data

**Handling**:
- Validate input on change and on submit
- Display inline validation errors
- Prevent form submission with invalid data
- Provide clear guidance on valid input format

### Error Logging

**Backend Logging** (using Winston):
- Error level: Critical failures requiring immediate attention
- Warn level: Recoverable errors, degraded functionality
- Info level: Normal operations, state changes
- Debug level: Detailed diagnostic information

**Log Format**:
```json
{
  "timestamp": "2024-01-15T10:30:45.123Z",
  "level": "error",
  "message": "ESP32 polling failed",
  "context": {
    "url": "http://192.168.1.100/data",
    "error": "ECONNREFUSED",
    "consecutiveFailures": 3
  }
}
```

**Frontend Logging**:
- Console logging for development
- Error tracking service integration (e.g., Sentry) for production
- User-facing error messages separate from technical logs

## Testing Strategy

### Overview

The TamperGuard Production Platform employs a dual testing approach combining unit tests for specific examples and edge cases with property-based tests for universal correctness guarantees. This comprehensive strategy ensures both concrete functionality and general system behavior are validated.

### Testing Approach

**Unit Tests**: Verify specific examples, edge cases, error conditions, and integration points
**Property-Based Tests**: Verify universal properties across randomized inputs (minimum 100 iterations per test)

Both testing approaches are complementary and necessary for comprehensive coverage. Unit tests catch concrete bugs and validate specific scenarios, while property-based tests verify general correctness across a wide input space.

### Backend Testing

#### Technology Stack

- **Test Framework**: Jest
- **Property-Based Testing**: fast-check library
- **Mocking**: jest.mock for external dependencies
- **HTTP Testing**: supertest for API endpoint testing
- **Coverage Target**: 80% code coverage minimum

#### Test Organization

```
backend/
  src/
    services/
      __tests__/
        esp32-polling.test.js
        anomaly-detection.test.js
        alert-service.test.js
        firebase-service.test.js
        gemini-service.test.js
    routes/
      __tests__/
        api.test.js
    __tests__/
      integration/
        polling-to-storage.test.js
        websocket-broadcast.test.js
```

#### Unit Test Examples

**ESP32 Polling Service**:
```javascript
describe('ESP32PollingService', () => {
  test('should start polling on initialization', () => {
    const service = new ESP32PollingService(mockUrl, 3000);
    service.start();
    expect(service.isRunning()).toBe(true);
  });
  
  test('should handle ESP32 unreachable error gracefully', async () => {
    mockAxios.get.mockRejectedValue(new Error('ECONNREFUSED'));
    const service = new ESP32PollingService(mockUrl, 3000);
    await service.poll();
    expect(service.isRunning()).toBe(true); // Still running
    expect(mockLogger.error).toHaveBeenCalled();
  });
  
  test('should parse valid JSON response into SensorReading', async () => {
    const mockData = {
      weight: 1500,
      sealStatus: true,
      tiltX: 2.5,
      tiltY: 1.2,
      tiltZ: 0.8,
      tamperFlag: false
    };
    mockAxios.get.mockResolvedValue({ data: mockData });
    const service = new ESP32PollingService(mockUrl, 3000);
    const reading = await service.poll();
    expect(reading).toMatchObject(mockData);
    expect(reading.timestamp).toBeDefined();
  });
});
```

**Anomaly Detection Service**:
```javascript
describe('AnomalyDetectionService', () => {
  test('should return score 0 for normal readings', () => {
    const service = new AnomalyDetectionService(thresholds);
    const reading = createNormalReading();
    const score = service.calculateScore(reading, baseline);
    expect(score.score).toBe(0);
  });
  
  test('should add 3 points for weight deviation', () => {
    const service = new AnomalyDetectionService({ weightThreshold: 50 });
    const reading = { ...normalReading, weight: baseline.weight + 100 };
    const score = service.calculateScore(reading, baseline);
    expect(score.breakdown.weightContribution).toBe(3);
  });
  
  test('should clamp score to maximum 10', () => {
    const service = new AnomalyDetectionService(thresholds);
    const reading = createMaxAnomalyReading(); // All conditions triggered
    const score = service.calculateScore(reading, baseline);
    expect(score.score).toBeLessThanOrEqual(10);
  });
});
```

#### Property-Based Test Examples

**Property 1: Polling Interval Consistency**:
```javascript
describe('Property: Polling Interval Consistency', () => {
  test('polling requests should occur at configured interval', async () => {
    // Feature: tamperguard-production-platform, Property 1: Polling Interval Consistency
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1000, max: 10000 }), // Random interval
        async (interval) => {
          const timestamps = [];
          const service = new ESP32PollingService(mockUrl, interval);
          
          service.onDataReceived(() => {
            timestamps.push(Date.now());
          });
          
          service.start();
          await sleep(interval * 3.5); // Wait for 3 polls
          service.stop();
          
          // Check intervals between polls
          for (let i = 1; i < timestamps.length; i++) {
            const actualInterval = timestamps[i] - timestamps[i - 1];
            const variance = Math.abs(actualInterval - interval);
            expect(variance).toBeLessThan(interval * 0.1); // 10% tolerance
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

**Property 3: JSON Parsing Round-Trip**:
```javascript
describe('Property: JSON Parsing Round-Trip', () => {
  test('serializing and parsing should preserve SensorReading', () => {
    // Feature: tamperguard-production-platform, Property 3: JSON Parsing Round-Trip
    fc.assert(
      fc.property(
        fc.record({
          weight: fc.float({ min: 0, max: 10000 }),
          sealStatus: fc.boolean(),
          tiltX: fc.float({ min: -180, max: 180 }),
          tiltY: fc.float({ min: -180, max: 180 }),
          tiltZ: fc.float({ min: -180, max: 180 }),
          tamperFlag: fc.boolean(),
          timestamp: fc.integer({ min: 0 })
        }),
        (reading) => {
          const json = JSON.stringify(reading);
          const parsed = JSON.parse(json);
          expect(parsed).toEqual(reading);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

**Property 8: Anomaly Score Calculation**:
```javascript
describe('Property: Anomaly Score Calculation', () => {
  test('score should equal sum of contributions', () => {
    // Feature: tamperguard-production-platform, Property 8: Anomaly Score Calculation
    fc.assert(
      fc.property(
        fc.record({
          weight: fc.float({ min: 0, max: 10000 }),
          sealStatus: fc.boolean(),
          tiltX: fc.float({ min: -180, max: 180 }),
          tiltY: fc.float({ min: -180, max: 180 }),
          tiltZ: fc.float({ min: -180, max: 180 }),
          tamperFlag: fc.boolean()
        }),
        fc.record({
          weightThreshold: fc.float({ min: 10, max: 500 }),
          tiltThreshold: fc.float({ min: 1, max: 45 }),
          baselineWeight: fc.float({ min: 0, max: 10000 })
        }),
        (reading, config) => {
          const service = new AnomalyDetectionService(config);
          const baseline = { weight: config.baselineWeight, tiltX: 0, tiltY: 0, tiltZ: 0 };
          const result = service.calculateScore(reading, baseline);
          
          let expectedScore = 0;
          if (Math.abs(reading.weight - baseline.weight) > config.weightThreshold) {
            expectedScore += 3;
          }
          if (!reading.sealStatus) {
            expectedScore += 4;
          }
          if (Math.abs(reading.tiltX) > config.tiltThreshold ||
              Math.abs(reading.tiltY) > config.tiltThreshold ||
              Math.abs(reading.tiltZ) > config.tiltThreshold) {
            expectedScore += 2;
          }
          if (reading.tamperFlag) {
            expectedScore += 1;
          }
          
          expectedScore = Math.min(expectedScore, 10);
          expect(result.score).toBe(expectedScore);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

**Property 10: Alert Severity Mapping**:
```javascript
describe('Property: Alert Severity Mapping', () => {
  test('alert severity should match score range', () => {
    // Feature: tamperguard-production-platform, Property 10: Alert Severity Mapping
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10 }),
        (score) => {
          const service = new AlertService();
          const mockReading = createMockReading();
          const alert = service.generateAlert(score, mockReading);
          
          if (score === 0) {
            expect(alert).toBeNull();
          } else if (score >= 8) {
            expect(alert.severity).toBe('critical');
          } else if (score >= 5) {
            expect(alert.severity).toBe('warning');
          } else {
            expect(alert.severity).toBe('info');
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

**Property 17: Time Range Filtering**:
```javascript
describe('Property: Time Range Filtering', () => {
  test('filtered results should only include records within time range', async () => {
    // Feature: tamperguard-production-platform, Property 17: Time Range Filtering
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.record({
          timestamp: fc.integer({ min: 1000000000000, max: 2000000000000 }),
          data: fc.anything()
        }), { minLength: 10, maxLength: 100 }),
        fc.integer({ min: 1000000000000, max: 2000000000000 }),
        fc.integer({ min: 1000000000000, max: 2000000000000 }),
        async (records, start, end) => {
          // Ensure start <= end
          if (start > end) [start, end] = [end, start];
          
          // Store records in Firebase
          await Promise.all(records.map(r => 
            firebaseService.storeReading(r.timestamp, r.data)
          ));
          
          // Query with time range
          const results = await firebaseService.getHistory(start, end);
          
          // All results should be within range
          results.forEach(result => {
            expect(result.timestamp).toBeGreaterThanOrEqual(start);
            expect(result.timestamp).toBeLessThanOrEqual(end);
          });
          
          // All records within range should be included
          const expectedCount = records.filter(r => 
            r.timestamp >= start && r.timestamp <= end
          ).length;
          expect(results.length).toBe(expectedCount);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

#### Integration Tests

**Polling to Storage Flow**:
```javascript
describe('Integration: Polling to Storage', () => {
  test('should poll ESP32, calculate score, and store in Firebase', async () => {
    const mockReading = createMockReading();
    mockAxios.get.mockResolvedValue({ data: mockReading });
    
    const pollingService = new ESP32PollingService(mockUrl, 3000);
    const anomalyService = new AnomalyDetectionService(thresholds);
    const firebaseService = new FirebaseService(mockCredentials);
    
    pollingService.onDataReceived(async (reading) => {
      const score = anomalyService.calculateScore(reading, baseline);
      await firebaseService.storeSensorReading(reading, score);
    });
    
    pollingService.start();
    await sleep(3500);
    pollingService.stop();
    
    expect(mockFirebase.set).toHaveBeenCalledWith(
      expect.objectContaining({
        weight: mockReading.weight,
        anomalyScore: expect.any(Number)
      })
    );
  });
});
```

### Frontend Testing

#### Technology Stack

- **Test Framework**: Vitest
- **Component Testing**: React Testing Library
- **Property-Based Testing**: fast-check
- **E2E Testing**: Playwright (optional)
- **Coverage Target**: 70% code coverage minimum

#### Test Organization

```
frontend/
  src/
    pages/
      __tests__/
        Dashboard.test.jsx
        Sensors.test.jsx
        Alerts.test.jsx
    components/
      __tests__/
        Card.test.jsx
        Chart.test.jsx
    hooks/
      __tests__/
        useWebSocket.test.js
        useApi.test.js
```

#### Unit Test Examples

**Dashboard Component**:
```javascript
describe('Dashboard', () => {
  test('should display current anomaly score', () => {
    const mockData = { score: 7, timestamp: Date.now() };
    render(<Dashboard initialData={mockData} />);
    expect(screen.getByText(/7/)).toBeInTheDocument();
  });
  
  test('should display recent alerts', () => {
    const mockAlerts = [
      { id: '1', severity: 'warning', message: 'Test alert', timestamp: Date.now() }
    ];
    render(<Dashboard alerts={mockAlerts} />);
    expect(screen.getByText('Test alert')).toBeInTheDocument();
  });
  
  test('should update when WebSocket message received', async () => {
    const { rerender } = render(<Dashboard />);
    const newData = { score: 9, timestamp: Date.now() };
    
    act(() => {
      mockWebSocket.emit('anomalyScore', newData);
    });
    
    await waitFor(() => {
      expect(screen.getByText(/9/)).toBeInTheDocument();
    });
  });
});
```

**Alert Color Coding**:
```javascript
describe('Alert Component', () => {
  test('should display critical alerts in red', () => {
    const alert = { severity: 'critical', message: 'Critical alert' };
    render(<Alert alert={alert} />);
    const element = screen.getByText('Critical alert');
    expect(element).toHaveClass('text-red-500');
  });
  
  test('should display warning alerts in yellow', () => {
    const alert = { severity: 'warning', message: 'Warning alert' };
    render(<Alert alert={alert} />);
    const element = screen.getByText('Warning alert');
    expect(element).toHaveClass('text-yellow-500');
  });
  
  test('should display info alerts in blue', () => {
    const alert = { severity: 'info', message: 'Info alert' };
    render(<Alert alert={alert} />);
    const element = screen.getByText('Info alert');
    expect(element).toHaveClass('text-blue-500');
  });
});
```

#### Property-Based Test Examples

**Property 20: Alert Color Coding**:
```javascript
describe('Property: Alert Color Coding', () => {
  test('alert color should match severity', () => {
    // Feature: tamperguard-production-platform, Property 20: Alert Color Coding
    fc.assert(
      fc.property(
        fc.constantFrom('critical', 'warning', 'info'),
        fc.string(),
        (severity, message) => {
          const alert = { severity, message, timestamp: Date.now() };
          const { container } = render(<Alert alert={alert} />);
          
          const colorMap = {
            critical: 'text-red-500',
            warning: 'text-yellow-500',
            info: 'text-blue-500'
          };
          
          const element = container.querySelector(`.${colorMap[severity]}`);
          expect(element).toBeInTheDocument();
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

**Property 22: Severity Filtering**:
```javascript
describe('Property: Severity Filtering', () => {
  test('filtered alerts should only include selected severity', () => {
    // Feature: tamperguard-production-platform, Property 22: Severity Filtering
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.uuid(),
            severity: fc.constantFrom('critical', 'warning', 'info'),
            message: fc.string(),
            timestamp: fc.integer()
          }),
          { minLength: 5, maxLength: 50 }
        ),
        fc.constantFrom('critical', 'warning', 'info'),
        (alerts, filterSeverity) => {
          const { container } = render(
            <AlertsList alerts={alerts} filter={filterSeverity} />
          );
          
          const displayedAlerts = container.querySelectorAll('.alert-item');
          const expectedCount = alerts.filter(a => a.severity === filterSeverity).length;
          
          expect(displayedAlerts.length).toBe(expectedCount);
          
          // Verify all displayed alerts match filter
          displayedAlerts.forEach(element => {
            const severity = element.getAttribute('data-severity');
            expect(severity).toBe(filterSeverity);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### API Testing

**Endpoint Tests** (using supertest):
```javascript
describe('API Endpoints', () => {
  test('GET /api/data should return latest sensor reading', async () => {
    const response = await request(app)
      .get('/api/data')
      .expect(200)
      .expect('Content-Type', /json/);
    
    expect(response.body).toHaveProperty('reading');
    expect(response.body).toHaveProperty('score');
    expect(response.body).toHaveProperty('timestamp');
  });
  
  test('GET /api/history should support time range filtering', async () => {
    const start = Date.now() - 86400000; // 24 hours ago
    const end = Date.now();
    
    const response = await request(app)
      .get(`/api/history?start=${start}&end=${end}`)
      .expect(200);
    
    expect(Array.isArray(response.body.data)).toBe(true);
    response.body.data.forEach(record => {
      expect(record.timestamp).toBeGreaterThanOrEqual(start);
      expect(record.timestamp).toBeLessThanOrEqual(end);
    });
  });
  
  test('POST /api/analyze should return AI analysis', async () => {
    const mockReading = createMockReading();
    const mockScore = { score: 5, breakdown: {} };
    
    const response = await request(app)
      .post('/api/analyze')
      .send({ reading: mockReading, score: mockScore })
      .expect(200);
    
    expect(response.body).toHaveProperty('analysis');
    expect(typeof response.body.analysis).toBe('string');
  });
  
  test('API responses should include CORS headers', async () => {
    const response = await request(app)
      .get('/api/data')
      .expect(200);
    
    expect(response.headers['access-control-allow-origin']).toBeDefined();
  });
});
```

### Test Execution

**Backend**:
```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run property-based tests only
npm test -- --testPathPattern=property

# Run integration tests
npm test -- --testPathPattern=integration
```

**Frontend**:
```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run in watch mode
npm test -- --watch

# Run E2E tests
npm run test:e2e
```

### Continuous Integration

**CI Pipeline** (GitHub Actions example):
```yaml
name: Test Suite
on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd backend && npm ci
      - run: cd backend && npm test -- --coverage
      - run: cd backend && npm run test:integration
  
  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd frontend && npm ci
      - run: cd frontend && npm test -- --coverage
```

### Test Data Management

**Mock Data Generators**:
```javascript
// Generate realistic sensor readings
function createMockReading(overrides = {}) {
  return {
    weight: 1500,
    sealStatus: true,
    tiltX: 0,
    tiltY: 0,
    tiltZ: 0,
    tamperFlag: false,
    timestamp: Date.now(),
    ...overrides
  };
}

// Generate anomaly readings
function createAnomalyReading() {
  return createMockReading({
    weight: 2000,
    sealStatus: false,
    tiltX: 45,
    tamperFlag: true
  });
}
```

**Test Database**:
- Use Firebase Emulator for local testing
- Seed test data before test runs
- Clean up after each test suite

### Coverage Goals

- **Backend**: 80% code coverage minimum
- **Frontend**: 70% code coverage minimum
- **Critical paths**: 100% coverage (anomaly calculation, alert generation, data persistence)
- **Property-based tests**: Minimum 100 iterations per property

