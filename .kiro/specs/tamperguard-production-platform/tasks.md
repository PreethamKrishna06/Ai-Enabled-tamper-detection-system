# Implementation Plan: TamperGuard Production Platform

## Overview

This implementation plan transforms the ESP32-based tamper detection prototype into a production-ready IoT monitoring system. The implementation consists of three main components:

1. **Backend Server** (Node.js/Express): Polls ESP32, processes sensor data, calculates anomaly scores, generates alerts, integrates with Gemini AI, and persists data to Firebase
2. **Frontend Dashboard** (React/Vite): Provides real-time monitoring, historical analysis, AI chat assistance, and system configuration
3. **Infrastructure**: Docker containerization, environment configuration, and deployment setup

The tasks are organized to build incrementally, with each step validating functionality through code. Testing tasks are marked as optional with `*` to allow for faster MVP delivery while maintaining the option for comprehensive test coverage.

## Tasks

- [x] 1. Initialize project structure and dependencies
  - Create backend directory with Node.js project (package.json with Express, ws, axios, firebase-admin, @google/generative-ai, dotenv, winston)
  - Create frontend directory with Vite React project (package.json with react-router-dom, axios, recharts, tailwindcss, lucide-react)
  - Set up .gitignore files for both projects
  - Create README.md with project overview and setup instructions
  - _Requirements: 18.1, 18.2, 18.3, 18.4_

- [x] 2. Implement backend core services
  - [x] 2.1 Create ESP32 polling service
    - Implement ESP32PollingService class with configurable URL and interval
    - Add start/stop methods and event emitters for data and errors
    - Implement polling loop with axios HTTP GET requests
    - Add error handling for unreachable ESP32 (log and continue)
    - Parse JSON response into SensorReading object with timestamp
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 17.1_
  
  - [ ]* 2.2 Write property test for ESP32 polling service
    - **Property 1: Polling Interval Consistency**
    - **Validates: Requirements 1.2**
  
  - [ ]* 2.3 Write property test for JSON parsing
    - **Property 3: JSON Parsing Round-Trip**
    - **Validates: Requirements 1.4**


  - [x] 2.4 Create anomaly detection service
    - Implement AnomalyDetectionService class with threshold configuration
    - Implement calculateScore method with scoring algorithm (weight +3, seal +4, tilt +2, tamper +1)
    - Add score breakdown tracking for each contribution
    - Clamp final score to 0-10 range
    - Implement updateThresholds method for dynamic configuration
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_
  
  - [ ]* 2.5 Write property test for anomaly score calculation
    - **Property 8: Anomaly Score Calculation**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**
  
  - [ ]* 2.6 Write property test for anomaly score range constraint
    - **Property 9: Anomaly Score Range Constraint**
    - **Validates: Requirements 4.6**
  
  - [x] 2.7 Create alert generation service
    - Implement AlertService class with generateAlert method
    - Implement severity mapping (8-10: critical, 5-7: warning, 1-4: info, 0: none)
    - Generate alert objects with id, severity, score, message, sensorDetails, timestamp
    - Return null for score 0 (no alert)
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  
  - [ ]* 2.8 Write property test for alert severity mapping
    - **Property 10: Alert Severity Mapping**
    - **Validates: Requirements 5.1, 5.2, 5.3**
  
  - [ ]* 2.9 Write unit tests for alert structure completeness
    - Test that all required fields are present in generated alerts
    - Test edge cases for each severity level
    - _Requirements: 5.4_

- [x] 3. Implement Firebase integration
  - [x] 3.1 Create Firebase service
    - Implement FirebaseService class with service account authentication
    - Implement storeSensorReading method to write readings with timestamp keys
    - Implement storeAlert method to write alerts to database
    - Implement getHistory method with time range filtering
    - Implement getSettings and updateSettings methods
    - Add retry logic with exponential backoff for transient errors
    - Add error logging for all Firebase operations
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 17.2_
  
  - [ ]* 3.2 Write property test for data persistence
    - **Property 4: Data Persistence**
    - **Validates: Requirements 1.5, 4.7, 5.5, 7.2, 7.3**
  
  - [ ]* 3.3 Write property test for time range filtering
    - **Property 17: Time Range Filtering**
    - **Validates: Requirements 7.5**
  
  - [ ]* 3.4 Write unit tests for Firebase error handling
    - Test retry logic with exponential backoff
    - Test memory cache fallback when Firebase unavailable
    - _Requirements: 17.2_

- [x] 4. Implement Gemini AI integration
  - [x] 4.1 Create Gemini AI service
    - Implement GeminiService class with API key from environment variable
    - Implement analyzeSensorData method with prompt formatting
    - Implement chat method with system context
    - Add 30-second timeout for all AI requests
    - Add error handling with user-friendly messages
    - Ensure API key is never exposed in responses or logs
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 20.2_
  
  - [ ]* 4.2 Write property test for AI request forwarding
    - **Property 13: AI Request Forwarding**
    - **Validates: Requirements 6.2, 6.4**
  
  - [ ]* 4.3 Write unit tests for AI error handling
    - Test timeout handling
    - Test API key validation
    - Test graceful error messages
    - _Requirements: 6.5_

- [ ] 5. Checkpoint - Ensure core services are functional
  - Ensure all tests pass, ask the user if questions arise.


- [x] 6. Implement WebSocket server
  - [x] 6.1 Create WebSocket manager
    - Implement WebSocketManager class with ws library
    - Accept WebSocket connections on same port as REST API
    - Implement broadcast method to send messages to all connected clients
    - Track active connections and remove disconnected clients
    - Handle individual client send failures without affecting others
    - Implement getConnectionCount method
    - _Requirements: 3.1, 3.2_
  
  - [ ]* 6.2 Write property test for WebSocket connection acceptance
    - **Property 6: WebSocket Connection Acceptance**
    - **Validates: Requirements 3.2**
  
  - [ ]* 6.3 Write property test for WebSocket broadcasting
    - **Property 7: WebSocket Broadcasting**
    - **Validates: Requirements 3.3, 3.4, 3.5**
  
  - [x] 6.4 Integrate WebSocket with polling service
    - Broadcast new sensor readings to all connected clients
    - Broadcast calculated anomaly scores to all connected clients
    - Broadcast generated alerts to all connected clients
    - Broadcast ESP32 connection status updates
    - _Requirements: 3.3, 3.4, 3.5_
  
  - [ ]* 6.5 Write property test for alert broadcasting
    - **Property 12: Alert Broadcasting**
    - **Validates: Requirements 5.6**

- [x] 7. Implement REST API endpoints
  - [x] 7.1 Create Express server with CORS configuration
    - Set up Express app with JSON body parser
    - Configure CORS to allow frontend origin
    - Add request validation middleware
    - Add error handling middleware
    - _Requirements: 2.7, 20.1, 20.4_
  
  - [x] 7.2 Implement sensor data endpoints
    - GET /api/data - return latest sensor reading with score
    - GET /api/anomaly - return current anomaly score with details
    - GET /api/health - return system health status (ESP32 connected, Firebase connected)
    - _Requirements: 2.1, 2.5_
  
  - [x] 7.3 Implement history endpoint
    - GET /api/history - query Firebase for historical data
    - Support start and end query parameters for time range filtering
    - Return data array with count
    - _Requirements: 2.2, 7.4, 7.5_
  
  - [x] 7.4 Implement AI endpoints
    - POST /api/analyze - forward sensor data to Gemini AI for analysis
    - POST /api/chat - forward user message to Gemini AI with system context
    - Return AI responses with timestamps
    - Handle AI service errors gracefully
    - _Requirements: 2.3, 2.4, 6.2, 6.3, 6.4, 6.5_
  
  - [x] 7.5 Implement settings endpoints
    - GET /api/settings - retrieve current settings from Firebase
    - PUT /api/settings - update settings in Firebase and apply to services
    - Validate settings before applying
    - _Requirements: 2.6_
  
  - [ ]* 7.6 Write property test for CORS headers
    - **Property 5: CORS Headers Present**
    - **Validates: Requirements 2.7**
  
  - [ ]* 7.7 Write property test for credentials security
    - **Property 15: Credentials Security**
    - **Validates: Requirements 6.6, 20.2, 20.3**
  
  - [ ]* 7.8 Write unit tests for API endpoints
    - Test each endpoint with valid and invalid inputs
    - Test error responses and status codes
    - Test request validation
    - _Requirements: 20.4_

- [x] 8. Implement backend orchestration and startup
  - [x] 8.1 Create main server file
    - Initialize all services (ESP32 polling, anomaly detection, alert, Firebase, Gemini, WebSocket)
    - Wire services together (polling → anomaly → alert → Firebase → WebSocket)
    - Start Express server and WebSocket server
    - Implement graceful shutdown handling
    - _Requirements: 1.1, 1.5, 4.7, 5.5, 5.6_
  
  - [x] 8.2 Implement environment configuration
    - Load environment variables with dotenv
    - Validate required variables on startup (GEMINI_API_KEY, FIREBASE_CREDENTIALS, ESP32_URL)
    - Provide default values for optional variables (PORT, POLLING_INTERVAL)
    - Exit with clear error messages if required variables missing
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 18.6_
  
  - [ ]* 8.3 Write property test for environment variable validation
    - **Property 34: Environment Variable Validation**
    - **Validates: Requirements 18.6**
  
  - [x] 8.4 Implement logging configuration
    - Set up Winston logger with file and console transports
    - Configure log levels (error, warn, info, debug)
    - Add structured logging with timestamps and context
    - _Requirements: 17.6_
  
  - [ ]* 8.5 Write integration test for polling to storage flow
    - Test complete flow: ESP32 poll → anomaly calculation → alert generation → Firebase storage → WebSocket broadcast
    - _Requirements: 1.1, 1.2, 1.4, 1.5, 3.3, 3.4, 3.5, 4.1, 4.7, 5.5, 5.6_

- [ ] 9. Checkpoint - Ensure backend is fully functional
  - Ensure all tests pass, ask the user if questions arise.


- [x] 10. Initialize frontend project structure
  - [x] 10.1 Set up React project with Vite
    - Initialize Vite project with React template
    - Install dependencies (react-router-dom, axios, recharts, lucide-react)
    - Configure Tailwind CSS with dark theme
    - Set up project directory structure (pages, components, hooks, utils)
    - _Requirements: 16.1_
  
  - [x] 10.2 Create shared UI components
    - Create Card component with dark theme styling
    - Create Button component with variants (primary, secondary, danger)
    - Create Badge component with severity color coding (red, yellow, blue)
    - Create LoadingSpinner component
    - Create ErrorMessage component
    - Create Modal component for confirmations
    - _Requirements: 16.1, 16.2, 16.5_
  
  - [x] 10.3 Create layout components
    - Create Sidebar component with navigation links and icons
    - Create Header component with page title
    - Create MobileNav component with hamburger menu
    - Implement responsive behavior (sidebar on desktop, hamburger on mobile)
    - _Requirements: 15.2, 15.3_

- [x] 11. Implement frontend hooks and utilities
  - [x] 11.1 Create useWebSocket hook
    - Implement WebSocket connection management
    - Handle connection, disconnection, and message events
    - Implement automatic reconnection with exponential backoff (max 5 attempts)
    - Emit events for sensor data, anomaly scores, and alerts
    - Display connection status indicator
    - _Requirements: 3.2, 17.4_
  
  - [ ]* 11.2 Write property test for WebSocket reconnection
    - **Property 33: WebSocket Reconnection**
    - **Validates: Requirements 17.4**
  
  - [x] 11.3 Create useApi hook
    - Implement API call wrapper with axios
    - Add error handling with toast notifications
    - Add loading state management
    - Add timeout configuration (10 seconds)
    - _Requirements: 17.5_
  
  - [x] 11.4 Create useSensorData hook
    - Manage real-time sensor data state
    - Subscribe to WebSocket sensor data events
    - Provide latest reading and score
    - _Requirements: 8.4, 9.6_
  
  - [x] 11.5 Create useAlerts hook
    - Manage alerts state
    - Subscribe to WebSocket alert events
    - Provide alerts list with sorting and filtering
    - _Requirements: 10.2, 10.5_

- [x] 12. Implement Dashboard page
  - [x] 12.1 Create Dashboard page component
    - Display current anomaly score with gauge visualization
    - Display latest sensor readings in cards (weight, seal, tilt, tamper)
    - Display recent alerts list (last 5) with severity badges
    - Display system status indicators (ESP32 connected, sensors normal)
    - Connect to WebSocket for real-time updates
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_
  
  - [ ]* 12.2 Write property test for WebSocket UI updates
    - **Property 18: WebSocket UI Updates**
    - **Validates: Requirements 8.4, 9.6**
  
  - [ ]* 12.3 Write unit tests for Dashboard component
    - Test initial render with mock data
    - Test real-time updates via WebSocket
    - Test status indicators
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 13. Implement Sensors page
  - [x] 13.1 Create Sensors page component
    - Display individual sensor cards for each sensor type
    - Display weight sensor with value and unit (grams/kilograms)
    - Display magnetic seal sensor with status indicator (open/closed)
    - Display accelerometer with X/Y/Z tilt angles and visual indicators
    - Display tamper flag with status indicator
    - Connect to WebSocket for real-time updates
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_
  
  - [ ]* 13.2 Write unit tests for Sensors page
    - Test sensor card rendering
    - Test real-time value updates
    - Test status indicators
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [x] 14. Implement Alerts page
  - [x] 14.1 Create Alerts page component
    - Display alerts table with all generated alerts
    - Sort alerts by timestamp (newest first)
    - Color-code alerts by severity (red: critical, yellow: warning, blue: info)
    - Display alert details (timestamp, severity, score, message)
    - Implement severity filter dropdown (all, critical, warning, info)
    - Implement pagination for large alert lists
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_
  
  - [ ]* 14.2 Write property test for alert sorting
    - **Property 19: Alert Sorting**
    - **Validates: Requirements 10.2**
  
  - [ ]* 14.3 Write property test for alert color coding
    - **Property 20: Alert Color Coding**
    - **Validates: Requirements 10.3**
  
  - [ ]* 14.4 Write property test for severity filtering
    - **Property 22: Severity Filtering**
    - **Validates: Requirements 10.5**
  
  - [ ]* 14.5 Write unit tests for Alerts page
    - Test alert display completeness
    - Test filtering functionality
    - Test pagination
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_


- [x] 15. Implement Anomaly Detection page
  - [x] 15.1 Create Anomaly Detection page component
    - Display time-series chart of anomaly scores using Recharts
    - Add threshold lines on chart (critical: 8, warning: 5, info: 1)
    - Implement time range selector (1h, 24h, 7d, 30d, custom)
    - Display statistics (average score, peak score, alert count)
    - Fetch historical anomaly data from /api/history endpoint
    - Apply dark theme styling to charts
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_
  
  - [ ]* 15.2 Write property test for time range chart filtering
    - **Property 23: Time Range Chart Filtering**
    - **Validates: Requirements 11.4**
  
  - [ ]* 15.3 Write unit tests for Anomaly Detection page
    - Test chart rendering with mock data
    - Test time range selection
    - Test statistics calculation
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [x] 16. Implement AI Assistant page
  - [x] 16.1 Create AI Assistant page component
    - Display chat interface with message history
    - Create message input field with send button
    - Display loading indicator while waiting for AI response
    - Display both user messages and AI responses in conversation view
    - Call /api/chat endpoint when user sends message
    - Display error message when AI service unavailable
    - Display system context summary (current status)
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_
  
  - [ ]* 16.2 Write property test for chat API integration
    - **Property 24: Chat API Integration**
    - **Validates: Requirements 12.3**
  
  - [ ]* 16.3 Write property test for chat message display
    - **Property 25: Chat Message Display**
    - **Validates: Requirements 12.4**
  
  - [ ]* 16.4 Write unit tests for AI Assistant page
    - Test message sending
    - Test conversation display
    - Test loading states
    - Test error handling
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

- [x] 17. Implement History page
  - [x] 17.1 Create History page component
    - Display historical sensor readings in table format
    - Include columns: timestamp, weight, seal status, tilt angles, anomaly score
    - Implement date range picker for filtering
    - Display sensor trend charts (weight, tilt, score over time)
    - Fetch data from /api/history endpoint with time range parameters
    - Implement CSV export functionality
    - Add data aggregation options (hourly, daily averages)
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_
  
  - [ ]* 17.2 Write property test for historical data completeness
    - **Property 27: Historical Data Completeness**
    - **Validates: Requirements 13.2**
  
  - [ ]* 17.3 Write property test for date range filtering
    - **Property 28: Date Range Filtering**
    - **Validates: Requirements 13.3**
  
  - [ ]* 17.4 Write unit tests for History page
    - Test table rendering
    - Test date range filtering
    - Test chart visualization
    - Test CSV export
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

- [x] 18. Implement Settings page
  - [x] 18.1 Create Settings page component
    - Display configuration form with input fields
    - Add input for weight deviation threshold (with validation)
    - Add input for tilt angle threshold (with validation)
    - Add input for ESP32 IP address (with validation)
    - Add input for polling interval (with validation)
    - Fetch current settings from GET /api/settings on load
    - Call PUT /api/settings when save button clicked
    - Display success message on successful save
    - Add reset to defaults button
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_
  
  - [ ]* 18.2 Write property test for settings API integration
    - **Property 29: Settings API Integration**
    - **Validates: Requirements 14.5**
  
  - [ ]* 18.3 Write property test for settings save feedback
    - **Property 30: Settings Save Feedback**
    - **Validates: Requirements 14.6**
  
  - [ ]* 18.4 Write unit tests for Settings page
    - Test form validation
    - Test save functionality
    - Test reset functionality
    - Test error handling
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_

- [x] 19. Implement routing and navigation
  - [x] 19.1 Set up React Router
    - Configure routes for all pages (/, /sensors, /alerts, /anomaly, /ai-assistant, /history, /settings)
    - Implement navigation in Sidebar and MobileNav components
    - Add active route highlighting
    - Handle 404 not found route
    - _Requirements: 8.1, 9.1, 10.1, 11.1, 12.1, 13.1, 14.1_
  
  - [x] 19.2 Implement responsive layout
    - Test layout on different screen sizes (desktop, tablet, mobile)
    - Ensure navigation works on mobile (hamburger menu)
    - Adjust chart sizes for mobile viewports
    - Ensure readability on screens as small as 320px
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5_

- [ ] 20. Checkpoint - Ensure frontend is fully functional
  - Ensure all tests pass, ask the user if questions arise.


- [ ] 21. Implement accessibility and theme compliance
  - [ ] 21.1 Apply dark theme consistently
    - Ensure all pages use dark color scheme
    - Use light text on dark backgrounds throughout
    - Apply consistent color palette across all components
    - Ensure color-coded indicators work well on dark backgrounds
    - _Requirements: 16.1, 16.2, 16.4, 16.5_
  
  - [ ] 21.2 Ensure accessibility compliance
    - Verify contrast ratios meet WCAG AA standards (4.5:1 for normal text, 3:1 for large text)
    - Add ARIA labels to interactive elements
    - Ensure keyboard navigation works for all interactive elements
    - Test with screen reader for basic functionality
    - _Requirements: 16.3_
  
  - [ ]* 21.3 Write property test for contrast ratio compliance
    - **Property 31: Contrast Ratio Compliance**
    - **Validates: Requirements 16.3**
  
  - [ ]* 21.4 Write property test for theme consistency
    - **Property 32: Theme Consistency**
    - **Validates: Requirements 16.5**

- [ ] 22. Implement error handling and resilience
  - [ ] 22.1 Add frontend error boundaries
    - Wrap main app in ErrorBoundary component
    - Display fallback UI for component errors
    - Add reload button in error state
    - Log errors to console
    - _Requirements: 17.5_
  
  - [ ] 22.2 Implement API error handling
    - Add toast notification system for errors
    - Display user-friendly error messages
    - Add retry buttons for failed requests
    - Handle network timeouts gracefully
    - _Requirements: 17.5_
  
  - [ ]* 22.3 Write property test for error message display
    - **Property 26: Error Message Display**
    - **Validates: Requirements 12.6, 17.5**
  
  - [ ]* 22.4 Write unit tests for error handling
    - Test ErrorBoundary component
    - Test API error scenarios
    - Test WebSocket disconnection handling
    - _Requirements: 17.4, 17.5_

- [x] 23. Create Docker deployment configuration
  - [x] 23.1 Create backend Dockerfile
    - Use Node.js 18 base image
    - Copy package files and install dependencies
    - Copy source code
    - Expose port for API and WebSocket
    - Set CMD to start server
    - _Requirements: 19.1_
  
  - [x] 23.2 Create frontend Dockerfile
    - Use Node.js 18 for build stage
    - Build production bundle with Vite
    - Use nginx for serving static files
    - Copy build output to nginx html directory
    - Configure nginx for SPA routing
    - _Requirements: 19.2_
  
  - [x] 23.3 Create docker-compose.yml
    - Define backend service with environment variables
    - Define frontend service with backend URL
    - Configure network connectivity between services
    - Add volume mounts for Firebase credentials
    - Set up port mappings
    - _Requirements: 19.3, 19.4, 19.5, 19.6_
  
  - [ ]* 23.4 Test Docker deployment
    - Build Docker images
    - Run docker-compose up
    - Verify both services start successfully
    - Test connectivity between frontend and backend
    - _Requirements: 19.6_

- [x] 24. Create environment configuration files
  - [x] 24.1 Create backend .env.example
    - Document all required environment variables (GEMINI_API_KEY, FIREBASE_CREDENTIALS, ESP32_URL)
    - Document optional variables with defaults (PORT, POLLING_INTERVAL)
    - Add comments explaining each variable
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5_
  
  - [x] 24.2 Create frontend .env.example
    - Document VITE_API_URL variable
    - Document VITE_WS_URL variable
    - Add comments explaining each variable
    - _Requirements: 18.4_
  
  - [x] 24.3 Update README with configuration instructions
    - Add setup instructions for environment variables
    - Add Firebase setup instructions
    - Add Gemini API key setup instructions
    - Add ESP32 configuration instructions
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 18.6_

- [ ] 25. Create comprehensive documentation
  - [ ] 25.1 Create API documentation
    - Document all REST API endpoints with request/response examples
    - Document WebSocket events and message formats
    - Document error codes and messages
    - Add authentication documentation (if implemented)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.3, 3.4, 3.5_
  
  - [ ] 25.2 Create deployment guide
    - Document Docker deployment steps
    - Document environment configuration
    - Document Firebase setup process
    - Document Gemini API setup process
    - Add troubleshooting section
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5, 19.6_
  
  - [ ] 25.3 Create user guide
    - Document dashboard features and usage
    - Document each page with screenshots
    - Document settings configuration
    - Document AI assistant usage
    - Add FAQ section
    - _Requirements: 8.1, 9.1, 10.1, 11.1, 12.1, 13.1, 14.1_

- [ ] 26. Final integration and testing
  - [ ] 26.1 End-to-end integration test
    - Start backend server with mock ESP32
    - Start frontend development server
    - Test complete user flow: view dashboard → check sensors → view alerts → analyze anomalies → chat with AI → view history → update settings
    - Verify real-time updates via WebSocket
    - Verify data persistence in Firebase
    - _Requirements: All requirements_
  
  - [ ]* 26.2 Run full test suite
    - Run backend unit tests and property tests
    - Run frontend unit tests and property tests
    - Run integration tests
    - Generate coverage reports
    - Ensure coverage targets met (backend 80%, frontend 70%)
  
  - [ ] 26.3 Performance testing
    - Test with multiple concurrent WebSocket connections
    - Test with large historical data sets
    - Test polling service stability over extended period
    - Monitor memory usage and identify leaks
    - _Requirements: 3.2, 7.4_
  
  - [ ]* 26.4 Security audit
    - Verify API keys not exposed in responses
    - Verify CORS configuration
    - Verify request validation
    - Test authentication (if implemented)
    - _Requirements: 6.6, 20.1, 20.2, 20.3, 20.4, 20.5_

- [ ] 27. Final checkpoint - System ready for deployment
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP delivery
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests validate universal correctness properties across randomized inputs
- Unit tests validate specific examples, edge cases, and error conditions
- The implementation builds incrementally: backend services → API → frontend pages → integration
- All code should be production-ready with proper error handling and logging
- Docker deployment enables consistent deployment across environments
