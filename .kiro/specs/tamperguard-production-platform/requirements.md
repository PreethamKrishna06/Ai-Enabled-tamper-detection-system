# Requirements Document

## Introduction

The TamperGuard Production Platform transforms an existing ESP32-based tamper detection prototype into a production-ready IoT monitoring system. The system maintains the working ESP32 firmware while adding a Node.js backend for data processing and AI integration, plus a React frontend for comprehensive monitoring and visualization. The platform provides real-time sensor monitoring, AI-powered tamper analysis, anomaly detection, and historical tracking.

## Glossary

- **Backend_Server**: Node.js/Express server that polls ESP32, processes data, integrates AI, and serves API endpoints
- **Frontend_Dashboard**: React-based web application providing user interface for monitoring and interaction
- **ESP32_Device**: Existing microcontroller with sensors (HX711, Hall effect, MPU6050) serving data endpoint
- **Gemini_AI**: Google's AI service used for tamper analysis and chat assistance
- **Firebase_Database**: Google's Realtime Database for data persistence
- **WebSocket_Server**: Real-time bidirectional communication channel for live updates
- **Anomaly_Score**: Calculated metric (0-10 scale) indicating likelihood of tampering based on sensor readings
- **Alert**: Notification generated when sensor readings exceed thresholds (critical/warning/info severity)
- **Sensor_Reading**: Data point containing weight, seal status, tilt angles, and tamper flag
- **Polling_Cycle**: 3-second interval at which Backend_Server fetches data from ESP32_Device

## Requirements

### Requirement 1: Backend Data Polling

**User Story:** As a system operator, I want the backend to continuously fetch sensor data from the ESP32, so that the system has up-to-date information for monitoring and analysis.

#### Acceptance Criteria

1. WHEN the Backend_Server starts, THE Backend_Server SHALL initiate polling of the ESP32_Device data endpoint
2. THE Backend_Server SHALL fetch sensor data from the ESP32_Device every 3 seconds
3. WHEN the ESP32_Device is unreachable, THE Backend_Server SHALL log the error and continue polling without crashing
4. THE Backend_Server SHALL parse the JSON response from the ESP32_Device into a Sensor_Reading object
5. WHEN a Sensor_Reading is successfully retrieved, THE Backend_Server SHALL store it in Firebase_Database

### Requirement 2: REST API Endpoints

**User Story:** As a frontend developer, I want well-defined REST API endpoints, so that the dashboard can retrieve sensor data, history, and AI analysis.

#### Acceptance Criteria

1. THE Backend_Server SHALL provide a GET endpoint at /api/data that returns the latest Sensor_Reading
2. THE Backend_Server SHALL provide a GET endpoint at /api/history that returns historical Sensor_Reading records
3. THE Backend_Server SHALL provide a POST endpoint at /api/analyze that accepts a Sensor_Reading and returns AI analysis
4. THE Backend_Server SHALL provide a POST endpoint at /api/chat that accepts a message and returns AI response
5. THE Backend_Server SHALL provide a GET endpoint at /api/anomaly that returns the current Anomaly_Score
6. THE Backend_Server SHALL provide GET and PUT endpoints at /api/settings for configuration management
7. WHEN any API endpoint is called, THE Backend_Server SHALL include CORS headers allowing cross-origin requests

### Requirement 3: WebSocket Real-Time Updates

**User Story:** As a dashboard user, I want real-time sensor updates without refreshing the page, so that I can monitor the system continuously.

#### Acceptance Criteria

1. THE Backend_Server SHALL establish a WebSocket_Server on the same port as the REST API
2. WHEN a client connects to the WebSocket_Server, THE Backend_Server SHALL accept the connection
3. WHEN a new Sensor_Reading is retrieved during a Polling_Cycle, THE Backend_Server SHALL broadcast it to all connected WebSocket clients
4. WHEN an Anomaly_Score is calculated, THE Backend_Server SHALL broadcast it to all connected WebSocket clients
5. WHEN an Alert is generated, THE Backend_Server SHALL broadcast it to all connected WebSocket clients

### Requirement 4: Anomaly Score Calculation

**User Story:** As a security operator, I want an anomaly score that quantifies tampering likelihood, so that I can quickly assess system status.

#### Acceptance Criteria

1. WHEN a Sensor_Reading is processed, THE Backend_Server SHALL calculate an Anomaly_Score
2. THE Backend_Server SHALL increase the Anomaly_Score by 3 points when weight deviation exceeds the configured threshold
3. THE Backend_Server SHALL increase the Anomaly_Score by 4 points when the magnetic seal status indicates open
4. THE Backend_Server SHALL increase the Anomaly_Score by 2 points when tilt angle exceeds the configured threshold
5. THE Backend_Server SHALL increase the Anomaly_Score by 1 point when the tamper flag is set
6. THE Backend_Server SHALL constrain the Anomaly_Score to a range of 0 to 10
7. THE Backend_Server SHALL store the Anomaly_Score with its associated Sensor_Reading in Firebase_Database

### Requirement 5: Alert Generation

**User Story:** As a security operator, I want automatic alerts when anomalies are detected, so that I can respond to potential tampering events.

#### Acceptance Criteria

1. WHEN the Anomaly_Score is 8 or higher, THE Backend_Server SHALL generate an Alert with critical severity
2. WHEN the Anomaly_Score is between 5 and 7, THE Backend_Server SHALL generate an Alert with warning severity
3. WHEN the Anomaly_Score is between 1 and 4, THE Backend_Server SHALL generate an Alert with info severity
4. WHEN an Alert is generated, THE Backend_Server SHALL include timestamp, severity, Anomaly_Score, and affected sensor details
5. THE Backend_Server SHALL store generated Alerts in Firebase_Database
6. THE Backend_Server SHALL broadcast new Alerts via WebSocket_Server to connected clients

### Requirement 6: Gemini AI Integration

**User Story:** As a system operator, I want AI-powered analysis of sensor data, so that I can get intelligent insights about potential tampering.

#### Acceptance Criteria

1. THE Backend_Server SHALL store the Gemini_AI API key securely in environment variables
2. WHEN the /api/analyze endpoint is called, THE Backend_Server SHALL send the Sensor_Reading to Gemini_AI for analysis
3. WHEN Gemini_AI returns analysis results, THE Backend_Server SHALL return the results to the requesting client
4. WHEN the /api/chat endpoint is called, THE Backend_Server SHALL send the user message to Gemini_AI with system context
5. WHEN Gemini_AI is unavailable or returns an error, THE Backend_Server SHALL return a graceful error message without crashing
6. THE Backend_Server SHALL not expose the Gemini_AI API key to frontend clients

### Requirement 7: Firebase Data Persistence

**User Story:** As a system administrator, I want sensor data persisted to Firebase, so that historical data is preserved and accessible.

#### Acceptance Criteria

1. THE Backend_Server SHALL authenticate with Firebase_Database using service account credentials
2. WHEN a Sensor_Reading is retrieved, THE Backend_Server SHALL write it to Firebase_Database with a timestamp key
3. WHEN an Alert is generated, THE Backend_Server SHALL write it to Firebase_Database
4. WHEN the /api/history endpoint is called, THE Backend_Server SHALL query Firebase_Database for historical Sensor_Reading records
5. THE Backend_Server SHALL support filtering historical data by time range when query parameters are provided

### Requirement 8: Frontend Dashboard Page

**User Story:** As a system operator, I want a comprehensive dashboard view, so that I can see overall system status at a glance.

#### Acceptance Criteria

1. THE Frontend_Dashboard SHALL display the current Anomaly_Score with visual indicator
2. THE Frontend_Dashboard SHALL display the latest Sensor_Reading values for all sensors
3. THE Frontend_Dashboard SHALL display recent Alerts with severity-based color coding
4. THE Frontend_Dashboard SHALL update displayed values in real-time via WebSocket connection
5. THE Frontend_Dashboard SHALL display status indicators showing whether sensors are within normal ranges

### Requirement 9: Frontend Sensors Page

**User Story:** As a technician, I want detailed sensor information, so that I can monitor individual sensor performance and readings.

#### Acceptance Criteria

1. THE Frontend_Dashboard SHALL provide a Sensors page displaying individual sensor cards
2. THE Frontend_Dashboard SHALL display weight sensor readings with unit (grams or kilograms)
3. THE Frontend_Dashboard SHALL display magnetic seal sensor status (open/closed)
4. THE Frontend_Dashboard SHALL display accelerometer tilt angles (X, Y, Z axes)
5. THE Frontend_Dashboard SHALL display tamper flag status
6. THE Frontend_Dashboard SHALL update sensor values in real-time via WebSocket connection

### Requirement 10: Frontend Alerts Page

**User Story:** As a security operator, I want to view all alerts in one place, so that I can review security events and their severity.

#### Acceptance Criteria

1. THE Frontend_Dashboard SHALL provide an Alerts page displaying all generated Alerts
2. THE Frontend_Dashboard SHALL display Alerts sorted by timestamp (newest first)
3. THE Frontend_Dashboard SHALL color-code Alerts based on severity (red for critical, yellow for warning, blue for info)
4. THE Frontend_Dashboard SHALL display Alert details including timestamp, severity, Anomaly_Score, and message
5. THE Frontend_Dashboard SHALL support filtering Alerts by severity level

### Requirement 11: Frontend Anomaly Detection Page

**User Story:** As a data analyst, I want to visualize anomaly trends over time, so that I can identify patterns in tampering attempts.

#### Acceptance Criteria

1. THE Frontend_Dashboard SHALL provide an Anomaly Detection page with time-series visualization
2. THE Frontend_Dashboard SHALL display a chart showing Anomaly_Score over time using Recharts library
3. THE Frontend_Dashboard SHALL display threshold lines on the chart indicating critical, warning, and info levels
4. THE Frontend_Dashboard SHALL support time range selection (last hour, last 24 hours, last week)
5. THE Frontend_Dashboard SHALL fetch historical anomaly data from the /api/history endpoint

### Requirement 12: Frontend AI Assistant Page

**User Story:** As a system operator, I want to chat with an AI assistant about the system, so that I can get help and insights through natural language.

#### Acceptance Criteria

1. THE Frontend_Dashboard SHALL provide an AI Assistant page with chat interface
2. THE Frontend_Dashboard SHALL display a message input field and send button
3. WHEN a user sends a message, THE Frontend_Dashboard SHALL call the /api/chat endpoint
4. THE Frontend_Dashboard SHALL display both user messages and AI responses in a conversation view
5. THE Frontend_Dashboard SHALL display a loading indicator while waiting for AI response
6. WHEN the AI service is unavailable, THE Frontend_Dashboard SHALL display an error message to the user

### Requirement 13: Frontend History Page

**User Story:** As a system administrator, I want to view historical sensor data, so that I can analyze past events and trends.

#### Acceptance Criteria

1. THE Frontend_Dashboard SHALL provide a History page displaying historical Sensor_Reading records
2. THE Frontend_Dashboard SHALL display sensor data in a table format with timestamp, weight, seal status, tilt, and Anomaly_Score
3. THE Frontend_Dashboard SHALL support date range filtering for historical queries
4. THE Frontend_Dashboard SHALL display charts visualizing sensor trends over the selected time period
5. THE Frontend_Dashboard SHALL fetch historical data from the /api/history endpoint

### Requirement 14: Frontend Settings Page

**User Story:** As a system administrator, I want to configure system thresholds and parameters, so that I can customize the system for different deployment scenarios.

#### Acceptance Criteria

1. THE Frontend_Dashboard SHALL provide a Settings page with configuration forms
2. THE Frontend_Dashboard SHALL display input fields for weight deviation threshold
3. THE Frontend_Dashboard SHALL display input fields for tilt angle threshold
4. THE Frontend_Dashboard SHALL display input fields for ESP32_Device IP address
5. WHEN settings are modified and saved, THE Frontend_Dashboard SHALL call the PUT /api/settings endpoint
6. THE Frontend_Dashboard SHALL display a success message when settings are saved successfully

### Requirement 15: Frontend Responsive Design

**User Story:** As a mobile user, I want the dashboard to work on different screen sizes, so that I can monitor the system from any device.

#### Acceptance Criteria

1. THE Frontend_Dashboard SHALL use Tailwind CSS responsive utilities for layout
2. THE Frontend_Dashboard SHALL display navigation menu as a sidebar on desktop screens
3. THE Frontend_Dashboard SHALL display navigation menu as a collapsible hamburger menu on mobile screens
4. THE Frontend_Dashboard SHALL adjust chart sizes and card layouts for mobile viewports
5. THE Frontend_Dashboard SHALL remain functional and readable on screens as small as 320px wide

### Requirement 16: Frontend Dark Theme

**User Story:** As a dashboard user, I want a dark-themed interface, so that I can monitor the system comfortably in low-light environments.

#### Acceptance Criteria

1. THE Frontend_Dashboard SHALL use a dark color scheme as the default theme
2. THE Frontend_Dashboard SHALL use light text on dark backgrounds for readability
3. THE Frontend_Dashboard SHALL use appropriate contrast ratios for accessibility
4. THE Frontend_Dashboard SHALL use color-coded indicators that work well on dark backgrounds
5. THE Frontend_Dashboard SHALL apply consistent dark theme styling across all pages

### Requirement 17: Error Handling and Resilience

**User Story:** As a system operator, I want the system to handle errors gracefully, so that temporary issues don't cause system crashes or data loss.

#### Acceptance Criteria

1. WHEN the ESP32_Device is unreachable, THE Backend_Server SHALL continue operating and retry on the next Polling_Cycle
2. WHEN Firebase_Database is unavailable, THE Backend_Server SHALL log the error and continue processing new data
3. WHEN Gemini_AI returns an error, THE Backend_Server SHALL return a user-friendly error message
4. WHEN the WebSocket connection is lost, THE Frontend_Dashboard SHALL attempt to reconnect automatically
5. WHEN an API request fails, THE Frontend_Dashboard SHALL display an error message to the user
6. THE Backend_Server SHALL log all errors with timestamps and context for debugging

### Requirement 18: Environment Configuration

**User Story:** As a deployment engineer, I want configuration through environment variables, so that I can deploy the system in different environments without code changes.

#### Acceptance Criteria

1. THE Backend_Server SHALL read the Gemini_AI API key from an environment variable
2. THE Backend_Server SHALL read Firebase_Database credentials from environment variables or a service account file
3. THE Backend_Server SHALL read the ESP32_Device IP address from an environment variable
4. THE Backend_Server SHALL read the server port from an environment variable with a default value
5. THE Backend_Server SHALL read polling interval from an environment variable with a default of 3 seconds
6. THE Backend_Server SHALL validate required environment variables on startup and exit with clear error messages if missing

### Requirement 19: Docker Deployment Support

**User Story:** As a deployment engineer, I want Docker containerization, so that I can deploy the system consistently across different environments.

#### Acceptance Criteria

1. THE project SHALL include a Dockerfile for the Backend_Server
2. THE project SHALL include a Dockerfile for the Frontend_Dashboard
3. THE project SHALL include a docker-compose.yml file that orchestrates both containers
4. THE docker-compose.yml SHALL configure environment variables for both services
5. THE docker-compose.yml SHALL configure network connectivity between Frontend_Dashboard and Backend_Server
6. WHEN docker-compose is executed, THE system SHALL start both services and establish connectivity

### Requirement 20: API Security and CORS

**User Story:** As a security engineer, I want proper CORS configuration and API key protection, so that the system is secure in production environments.

#### Acceptance Criteria

1. THE Backend_Server SHALL configure CORS to allow requests from the Frontend_Dashboard origin
2. THE Backend_Server SHALL never expose the Gemini_AI API key in API responses
3. THE Backend_Server SHALL never expose Firebase_Database credentials in API responses
4. THE Backend_Server SHALL validate request content types and reject malformed requests
5. WHERE authentication is implemented, THE Backend_Server SHALL validate authentication tokens on protected endpoints
