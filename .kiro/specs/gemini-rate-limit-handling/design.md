# Gemini Rate Limit Handling Bugfix Design

## Overview

The TamperGuard dashboard currently fails when users exceed the Gemini API's rate limit (15 requests/minute for gemini-2.0-flash), showing cryptic error messages with no recovery mechanism. This bugfix implements a comprehensive rate limit handling system with four key components:

1. **Exponential Backoff Retry Logic**: Automatically retry 429 errors with increasing delays (1s, 2s, 4s)
2. **Client-Side Rate Limiting**: Track request timestamps to prevent exceeding quota before hitting the API
3. **Request Queuing**: Queue requests when rate limit is reached and auto-process after window expires
4. **User-Friendly Feedback**: Display countdown timers, quota information, and actionable guidance

The fix wraps the existing `callGemini()` function with a rate-aware layer that handles throttling, queuing, and retries transparently while preserving all existing behavior for successful requests and non-rate-limit errors.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when API requests exceed 15 per 60-second window, causing 429 errors
- **Property (P)**: The desired behavior when rate limits are hit - automatic retry with exponential backoff, request queuing, and user-friendly countdown feedback
- **Preservation**: Existing behavior for successful requests (200), other errors (400, 401, 403, safety blocks), and normal usage within rate limits must remain unchanged
- **callGemini()**: The function in `3.html` (lines 1047-1097) that makes Gemini API requests with prompt, system message, and conversation history
- **Rate Limit Window**: 60-second rolling window enforced by Gemini API (15 req/min for gemini-2.0-flash, 30 req/min for gemini-2.0-flash-lite)
- **Exponential Backoff**: Retry strategy with exponentially increasing delays (1s, 2s, 4s) to avoid overwhelming the API
- **Request Queue**: FIFO queue that holds pending requests when rate limit is reached, automatically processing them after the window expires

## Bug Details

### Bug Condition

The bug manifests when users make more than 15 Gemini API requests within a 60-second rolling window. The `callGemini()` function receives a 429 HTTP status code but has no retry logic, no client-side throttling to prevent hitting the limit, and no mechanism to inform users when the service will be available again.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type { requestTimestamp: number, recentRequests: number[], apiResponse: Response }
  OUTPUT: boolean
  
  RETURN (input.recentRequests.length >= 15 AND allWithinLast60Seconds(input.recentRequests))
         OR (input.apiResponse.status === 429)
         AND NOT (automaticRetryAttempted OR requestQueued OR countdownDisplayed)
END FUNCTION
```

### Examples

- **Example 1**: User clicks "Test AI" button 16 times rapidly within 30 seconds
  - **Current**: 16th request fails with "Gemini 429 — quota exceeded. Wait a moment, then retry." No indication of when to retry or how long to wait
  - **Expected**: 16th request is queued, UI shows "Rate limit reached (15/min). Request queued. Processing in 30s..." with countdown timer

- **Example 2**: User sends 10 chat messages, then clicks "Test AI" 6 times within 45 seconds (total 16 requests)
  - **Current**: 16th request fails immediately with generic 429 error
  - **Expected**: System detects 15 requests in window, queues 16th request, shows countdown, auto-processes after window expires

- **Example 3**: API returns 429 error due to server-side rate limiting
  - **Current**: Error thrown immediately, user must manually retry
  - **Expected**: System automatically retries with exponential backoff (wait 1s, then 2s, then 4s), only showing error if all retries fail

- **Edge Case**: User makes 14 requests, waits 61 seconds, then makes 15 more requests rapidly
  - **Expected**: All 15 new requests succeed because the 60-second window has expired and old requests are no longer counted

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Successful API requests (status 200) must continue to process and display responses with no additional latency
- Other API errors (400, 401, 403, network errors, safety blocks) must continue to show existing error messages
- Normal usage within rate limits must make immediate API calls without artificial delays
- Custom API keys and model names from Settings must continue to be read and applied
- Anomaly Detection and Chat Assistant features must provide the same UX and response quality when within limits
- Error message format and styling for non-rate-limit errors must remain unchanged

**Scope:**
All inputs that do NOT involve rate limit conditions (fewer than 15 requests in 60 seconds, no 429 errors) should be completely unaffected by this fix. This includes:
- Single or infrequent API requests (normal usage pattern)
- Requests that succeed on first attempt
- Errors unrelated to rate limiting (auth errors, bad requests, safety blocks)
- Configuration changes in Settings panel

## Hypothesized Root Cause

Based on the bug description and code analysis, the root causes are:

1. **No Retry Logic**: The `callGemini()` function (line 1089) immediately throws an error on 429 status without any retry attempts
   - Code: `if (code === 429) throw new Error('Gemini 429 — quota exceeded. Wait a moment, then retry.');`
   - No exponential backoff or automatic retry mechanism exists

2. **No Client-Side Rate Tracking**: The application does not track request timestamps or count requests within the 60-second window
   - No data structure to store recent request times
   - No logic to check if adding a new request would exceed the 15 req/min limit

3. **No Request Queuing**: When rate limit is hit, requests fail immediately rather than being queued for later processing
   - No queue data structure to hold pending requests
   - No mechanism to automatically retry queued requests after the window expires

4. **Poor User Feedback**: The error message "Wait a moment, then retry" provides no actionable information
   - No countdown timer showing when the rate limit will reset
   - No explanation of the quota limit (15 req/min)
   - No suggestion to switch to higher-quota model (gemini-2.0-flash-lite at 30 req/min)

## Correctness Properties

Property 1: Bug Condition - Rate Limit Handling with Retry and Queue

_For any_ API request where the rate limit is exceeded (15+ requests in 60 seconds OR 429 response received), the fixed system SHALL implement exponential backoff retry logic (3 attempts with 1s, 2s, 4s delays), queue the request if retries fail, display a countdown timer showing time until rate limit resets, and automatically process queued requests after the window expires.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6**

Property 2: Preservation - Non-Rate-Limit Behavior

_For any_ API request where the rate limit is NOT exceeded (fewer than 15 requests in 60 seconds AND no 429 error), the fixed system SHALL produce exactly the same behavior as the original code, making immediate API calls without delays, queuing, or modified error handling for non-429 errors.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct:

**File**: `3.html` (and similarly for `1.html`, `2.html` if they share the same structure)

**Function**: `callGemini()` and new supporting functions

**Specific Changes**:

1. **Add Rate Limit Tracking State**: Create global variables to track request history
   - `const rateLimitState = { requests: [], queue: [], isProcessing: false }`
   - `requests`: Array of timestamps (milliseconds) for recent API calls
   - `queue`: Array of pending request objects `{ prompt, sys, history, resolve, reject, timestamp }`
   - `isProcessing`: Boolean flag to prevent concurrent queue processing

2. **Create Rate Limit Checker**: New function to determine if request would exceed quota
   ```javascript
   function canMakeRequest() {
     const now = Date.now();
     const windowStart = now - 60000; // 60 seconds ago
     // Remove requests older than 60 seconds
     rateLimitState.requests = rateLimitState.requests.filter(t => t > windowStart);
     return rateLimitState.requests.length < 15;
   }
   ```

3. **Create Exponential Backoff Retry Logic**: New function to retry 429 errors
   ```javascript
   async function callGeminiWithRetry(prompt, sys, history, attempt = 0) {
     try {
       const result = await callGemini_original(prompt, sys, history);
       return result;
     } catch (err) {
       if (err.message.includes('429') && attempt < 3) {
         const delay = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
         await sleep(delay);
         return callGeminiWithRetry(prompt, sys, history, attempt + 1);
       }
       throw err; // Re-throw if not 429 or max retries exceeded
     }
   }
   ```

4. **Create Request Queue Manager**: New function to queue and process requests
   ```javascript
   async function processQueue() {
     if (rateLimitState.isProcessing || rateLimitState.queue.length === 0) return;
     rateLimitState.isProcessing = true;
     
     while (rateLimitState.queue.length > 0 && canMakeRequest()) {
       const req = rateLimitState.queue.shift();
       try {
         const result = await callGeminiWithRetry(req.prompt, req.sys, req.history);
         req.resolve(result);
       } catch (err) {
         req.reject(err);
       }
     }
     
     rateLimitState.isProcessing = false;
     if (rateLimitState.queue.length > 0) {
       // Schedule next processing attempt
       setTimeout(processQueue, 5000); // Check every 5 seconds
     }
   }
   ```

5. **Wrap callGemini with Rate-Aware Layer**: Rename original and create new wrapper
   - Rename `callGemini` to `callGemini_original`
   - Create new `callGemini` that checks rate limit before calling original
   - If rate limit exceeded, queue request and return Promise that resolves when processed
   - Track successful request timestamps in `rateLimitState.requests`

6. **Add UI Feedback for Rate Limiting**: Update error display to show countdown
   - When queuing request, display message: "Rate limit reached (15 req/min). Request queued. Processing in Xs..."
   - Use `setInterval` to update countdown every second
   - Show suggestion: "Tip: Switch to gemini-2.0-flash-lite (30 req/min) in Settings for higher quota"
   - Clear countdown when request is processed

7. **Update Error Message for 429**: Enhance the 429 error message with actionable info
   - Change from: `'Gemini 429 — quota exceeded. Wait a moment, then retry.'`
   - Change to: `'Gemini 429 — Rate limit exceeded (15 req/min). Retrying automatically...'`
   - Include countdown timer in UI showing seconds until retry

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code (429 errors with no retry, no queue, no countdown), then verify the fix implements retry logic, queuing, and user-friendly feedback while preserving all existing behavior for non-rate-limit scenarios.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm that rapid requests cause 429 errors with no recovery mechanism.

**Test Plan**: Write tests that simulate rapid API requests (16+ within 60 seconds) and mock 429 responses. Run these tests on the UNFIXED code to observe failures and confirm the root cause analysis.

**Test Cases**:
1. **Rapid Click Test**: Simulate clicking "Test AI" 16 times within 10 seconds (will fail on unfixed code with 429 error on 16th request)
2. **Chat Burst Test**: Simulate sending 16 chat messages rapidly (will fail on unfixed code with 429 error, no queue)
3. **Mixed Usage Test**: Simulate 10 anomaly detections + 6 chat messages within 45 seconds (will fail on unfixed code at 16th request)
4. **Mock 429 Response Test**: Mock fetch to return 429 status (will fail on unfixed code with immediate error, no retry)

**Expected Counterexamples**:
- 429 errors thrown immediately with generic message "quota exceeded. Wait a moment, then retry."
- No automatic retry attempts observed
- No request queuing - subsequent requests after 429 fail immediately
- No countdown timer or user feedback about when to retry
- Possible causes: no retry logic in callGemini (line 1089), no rate tracking state, no queue mechanism

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds (rate limit exceeded), the fixed function implements retry logic, queuing, and countdown feedback.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := callGemini_fixed(input.prompt, input.sys, input.history)
  ASSERT retryAttempted(result) OR requestQueued(result)
  ASSERT countdownDisplayed(result)
  ASSERT eventuallySucceeds(result) OR showsInformativeError(result)
END FOR
```

**Test Cases**:
1. **Retry Logic Test**: Mock 429 response, verify 3 retry attempts with 1s, 2s, 4s delays
2. **Queue Test**: Make 16 requests rapidly, verify 16th is queued and processed after window expires
3. **Countdown Test**: Trigger rate limit, verify UI shows countdown timer with seconds remaining
4. **Auto-Process Test**: Queue requests, verify they auto-process after 60-second window
5. **Informative Error Test**: Verify error message includes quota info and model switch suggestion

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold (within rate limits, non-429 errors), the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT callGemini_original(input) = callGemini_fixed(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain (various prompts, system messages, history lengths)
- It catches edge cases that manual unit tests might miss (empty prompts, long history, special characters)
- It provides strong guarantees that behavior is unchanged for all non-rate-limit scenarios

**Test Plan**: Observe behavior on UNFIXED code first for successful requests and other errors, then write property-based tests capturing that behavior.

**Test Cases**:
1. **Success Preservation**: Observe that successful API calls (status 200) work correctly on unfixed code, then verify same behavior after fix with no added latency
2. **Auth Error Preservation**: Observe that 401/403 errors show existing messages on unfixed code, then verify same error handling after fix
3. **Bad Request Preservation**: Observe that 400 errors show model name warning on unfixed code, then verify same behavior after fix
4. **Safety Block Preservation**: Observe that safety filter blocks show existing message on unfixed code, then verify same handling after fix
5. **Network Error Preservation**: Observe that network errors show "cannot reach Gemini API" on unfixed code, then verify same message after fix
6. **Normal Usage Preservation**: Make 5-10 requests within 60 seconds, verify no queuing or delays introduced

### Unit Tests

- Test `canMakeRequest()` returns true when fewer than 15 requests in window
- Test `canMakeRequest()` returns false when 15+ requests in window
- Test `canMakeRequest()` correctly filters out requests older than 60 seconds
- Test exponential backoff delays are correct (1s, 2s, 4s)
- Test queue FIFO ordering (first queued is first processed)
- Test queue processing stops when rate limit is still exceeded
- Test countdown timer updates every second and shows correct remaining time

### Property-Based Tests

- Generate random sequences of API calls with varying timestamps, verify rate limit tracking is accurate across all scenarios
- Generate random prompt/sys/history combinations, verify successful requests (within rate limits) produce same results as original function
- Generate random error responses (400, 401, 403, safety blocks), verify error handling is preserved for non-429 errors
- Test that queue processing eventually succeeds for all queued requests given enough time

### Integration Tests

- Test full anomaly detection flow with rapid "Test AI" clicks (16+ times)
- Test full chat assistant flow with rapid message sending (16+ messages)
- Test mixed usage: alternate between anomaly detection and chat, verify rate limit applies globally
- Test countdown timer display in both anomaly detection and chat UI contexts
- Test that switching model in Settings (gemini-2.0-flash to gemini-2.0-flash-lite) is reflected in rate limit behavior
- Test visual feedback: verify "Request queued" message appears, countdown updates, and success message shows when processed
