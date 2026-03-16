# Bugfix Requirements Document

## Introduction

The TamperGuard PDS web dashboard integrates Google's Gemini AI for anomaly detection and chat assistance. When users interact with AI features multiple times in quick succession (e.g., clicking "Test AI" repeatedly or sending multiple chat messages), the application hits 429 "quota exceeded" errors because the free gemini-2.0-flash API tier allows only 15 requests per minute. This causes AI features to fail until the quota resets after 60 seconds, creating a poor user experience with cryptic error messages and no recovery mechanism.

The bug affects two AI features:
- Anomaly Detection: One-shot analysis triggered by "Test AI" button
- Chat Assistant: Multi-turn conversation with message-by-message API calls

Currently, the `callGemini()` function throws a generic error on 429 responses with no retry logic, request throttling, or user-friendly feedback about when the service will be available again.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a user makes more than 15 Gemini API requests within a 60-second window THEN the system receives a 429 HTTP status code from the Gemini API

1.2 WHEN the system receives a 429 error THEN the system throws an error "Gemini 429 — quota exceeded. Wait a moment, then retry." and displays it to the user without any automatic retry or recovery mechanism

1.3 WHEN a 429 error occurs THEN the system does not track or display when the rate limit will reset, leaving users uncertain about when they can retry

1.4 WHEN a user clicks "Test AI" or sends chat messages rapidly THEN the system makes immediate API calls without any client-side rate limiting or request throttling

1.5 WHEN multiple 429 errors occur in succession THEN the system does not queue pending requests for automatic retry after the rate limit window expires

1.6 WHEN a 429 error is displayed THEN the error message does not provide actionable guidance about the rate limit (15 req/min) or suggest switching to a higher-quota model

### Expected Behavior (Correct)

2.1 WHEN a user makes more than 15 Gemini API requests within a 60-second window THEN the system SHALL detect the rate limit condition and either queue subsequent requests or display a user-friendly message with a countdown timer

2.2 WHEN the system receives a 429 error THEN the system SHALL implement exponential backoff retry logic with at least 3 retry attempts before showing a final error to the user

2.3 WHEN a 429 error occurs THEN the system SHALL calculate and display the time remaining until the rate limit resets (based on 60-second rolling window) with a countdown timer in the UI

2.4 WHEN a user clicks "Test AI" or sends chat messages rapidly THEN the system SHALL implement client-side rate limiting to prevent exceeding 15 requests per minute, either by throttling requests or showing a warning before the limit is reached

2.5 WHEN the rate limit is reached THEN the system SHALL queue pending requests and automatically process them after the rate limit window expires, providing visual feedback about queued status

2.6 WHEN a rate limit error is displayed THEN the error message SHALL explain the quota limit (15 req/min for gemini-2.0-flash), suggest waiting or switching to gemini-2.0-flash-lite (30 req/min), and show a countdown timer

### Unchanged Behavior (Regression Prevention)

3.1 WHEN API requests succeed (status 200) THEN the system SHALL CONTINUE TO process and display AI responses exactly as before without any additional latency or UI changes

3.2 WHEN other API errors occur (400, 401, 403, network errors, safety blocks) THEN the system SHALL CONTINUE TO handle them with existing error messages and behavior

3.3 WHEN the user has not exceeded rate limits THEN the system SHALL CONTINUE TO make immediate API calls without artificial delays or queuing

3.4 WHEN the Anomaly Detection or Chat Assistant features are used normally (within rate limits) THEN the system SHALL CONTINUE TO provide the same user experience and response quality

3.5 WHEN users configure custom API keys or model names in Settings THEN the system SHALL CONTINUE TO read and apply those settings for all API calls

3.6 WHEN the system displays error messages for non-rate-limit errors THEN the system SHALL CONTINUE TO show the existing error format and styling
