#include <WiFi.h>
#include <WebServer.h>
#include <HTTPClient.h>
#include <Wire.h>
#include "HX711.h"
#include <MPU6050.h>

// WiFi credentials - UPDATE THESE
const char* ssid     = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Firebase Realtime Database REST URL - UPDATE THESE
const char* FIREBASE_URL = "https://your-project-id.firebaseio.com";
const char* FIREBASE_KEY = "YOUR_FIREBASE_API_KEY";

WebServer server(80);

#define DT        19
#define SCK       18
#define HALL_PIN  27
#define RED_LED   33
#define GREEN_LED 32

HX711   scale;
MPU6050 mpu;

float   calibration_factor = 79430;
float   weight_g   = 0;
int     hallState  = 0;
int16_t ax = 0, ay = 0, az = 0;
bool    tamper     = false;

// Non-blocking timing
unsigned long lastSensorRead  = 0;
unsigned long lastFirebasePush = 0;
const unsigned long SENSOR_INTERVAL   = 2000;   // read sensors every 2s
const unsigned long FIREBASE_INTERVAL = 30000;  // push to Firebase every 30s

/* ===================================================
   CORS + HTTP handlers
   =================================================== */
void handleOptions() {
  server.sendHeader("Access-Control-Allow-Origin",  "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
  server.send(204);
}

void handleData() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Cache-Control", "no-cache");

  String json = "{";
  json += "\"weight\":"   + String(weight_g, 2)  + ",";
  json += "\"hall\":"     + String(hallState)     + ",";
  json += "\"ax\":"       + String(ax)            + ",";
  json += "\"ay\":"       + String(ay)            + ",";
  json += "\"az\":"       + String(az)            + ",";
  json += "\"tamper\":\"" + String(tamper ? "TAMPER" : "NORMAL") + "\"";
  json += "}";

  server.send(200, "application/json", json);
  Serial.println("[HTTP] /data served to dashboard");
}

void handleRoot() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "text/plain",
    "PDS TamperGuard Online\nIP: " + WiFi.localIP().toString() + "\nGET /data for JSON");
}

/* ===================================================
   FIREBASE REST PUSH
   PUT  → /sensor_readings/latest    (live node — dashboard reads this)
   POST → /sensor_readings           (push log — history / cloud log page)
   POST → /tamper_events             (only on tamper)
   =================================================== */
void pushToFirebase() {
  if (WiFi.status() != WL_CONNECTED) return;

  // Shared payload
  String ts = String(millis());
  String tamperStr = tamper ? "TAMPER" : "NORMAL";

  String payload = "{";
  payload += "\"weight\":"   + String(weight_g, 2) + ",";
  payload += "\"hall\":"     + String(hallState)    + ",";
  payload += "\"ax\":"       + String(ax)           + ",";
  payload += "\"ay\":"       + String(ay)           + ",";
  payload += "\"az\":"       + String(az)           + ",";
  payload += "\"tamper\":\"" + tamperStr            + "\",";
  payload += "\"timestamp\":" + ts                  + ",";
  payload += "\"anomaly_score\":0";
  payload += "}";

  // ── 1. PUT /sensor_readings/latest — overwrites every cycle ─────────────
  // Dashboard real-time listener on this node drives the live display
  {
    HTTPClient http;
    String url = String(FIREBASE_URL) + "/sensor_readings/latest.json?auth=" + FIREBASE_KEY;
    http.begin(url);
    http.addHeader("Content-Type", "application/json");
    int code = http.PUT(payload);
    Serial.println(code == 200 ? "[Firebase] /latest SET OK" : "[Firebase] /latest FAIL " + String(code));
    http.end();
  }

  // ── 2. POST /sensor_readings — push to history log ───────────────────────
  {
    HTTPClient http;
    String url = String(FIREBASE_URL) + "/sensor_readings.json?auth=" + FIREBASE_KEY;
    http.begin(url);
    http.addHeader("Content-Type", "application/json");
    int code = http.POST(payload);
    Serial.println((code==200||code==201) ? "[Firebase] Log PUSHED OK" : "[Firebase] Log FAIL " + String(code));
    http.end();
  }

  // ── 3. POST /tamper_events — only on tamper ──────────────────────────────
  if (tamper) {
    String evt = "{";
    evt += "\"timestamp\":"  + ts + ",";
    evt += "\"type\":\"critical\",";
    evt += "\"message\":\"ESP32 tamper: hall=" + String(hallState) + (hallState==HIGH?" (open!)":"") + "\",";
    evt += "\"weight\":"     + String(weight_g, 2) + ",";
    evt += "\"hall\":"       + String(hallState)   + ",";
    evt += "\"tamper\":\"TAMPER\",";
    evt += "\"anomaly_score\":0";
    evt += "}";

    HTTPClient http;
    String url = String(FIREBASE_URL) + "/tamper_events.json?auth=" + FIREBASE_KEY;
    http.begin(url);
    http.addHeader("Content-Type", "application/json");
    int code = http.POST(evt);
    Serial.println("[Firebase] Tamper event HTTP " + String(code));
    http.end();
  }
}

/* ===================================================
   SETUP
   =================================================== */
void setup() {
  Serial.begin(115200);
  delay(500);

  pinMode(HALL_PIN,  INPUT);
  pinMode(RED_LED,   OUTPUT);
  pinMode(GREEN_LED, OUTPUT);

  // Boot LED flash
  digitalWrite(RED_LED, HIGH); digitalWrite(GREEN_LED, HIGH);
  delay(300);
  digitalWrite(RED_LED, LOW);  digitalWrite(GREEN_LED, LOW);

  /* LOAD CELL */
  scale.begin(DT, SCK);
  scale.set_scale(calibration_factor);
  Serial.println("Load cell: stabilizing (3s)...");
  delay(3000);
  scale.tare();
  Serial.println("Tare done.");

  /* MPU6050 */
  Wire.begin(21, 22);
  mpu.initialize();
  Serial.println(mpu.testConnection() ? "MPU6050 OK" : "MPU6050 FAIL");

  /* WIFI */
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  unsigned long wStart = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - wStart < 15000) {
    delay(500); Serial.print(".");
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nConnected!");
    Serial.println("Local IP:  " + WiFi.localIP().toString());
    Serial.println("Dashboard: http://127.0.0.1:5501/tamperguard.html");
    Serial.println("Firebase:  " + String(FIREBASE_URL));
    digitalWrite(GREEN_LED, HIGH);
  } else {
    Serial.println("\nWiFi FAILED — restarting");
    delay(2000); ESP.restart();
  }

  /* SERVER */
  server.on("/",        HTTP_GET,     handleRoot);
  server.on("/data",    HTTP_GET,     handleData);
  server.on("/data",    HTTP_OPTIONS, handleOptions);
  server.onNotFound([]() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.send(404, "text/plain", "Not found");
  });
  server.begin();
  Serial.println("HTTP server started on port 80.");
}

/* ===================================================
   LOOP — non-blocking, handleClient runs every cycle
   =================================================== */
void loop() {
  // Always handle HTTP clients — never block this
  server.handleClient();

  // WiFi watchdog
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi lost — reconnecting...");
    digitalWrite(GREEN_LED, LOW); digitalWrite(RED_LED, HIGH);
    WiFi.reconnect();
    unsigned long t = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - t < 8000) {
      server.handleClient();
      delay(100);
    }
    if (WiFi.status() == WL_CONNECTED) {
      Serial.println("Reconnected: " + WiFi.localIP().toString());
      digitalWrite(RED_LED, LOW);
    }
  }

  unsigned long now = millis();

  // Read sensors every 2s
  if (now - lastSensorRead >= SENSOR_INTERVAL) {
    lastSensorRead = now;

    /* LOAD CELL */
    weight_g = abs(scale.get_units(5)) * 1000.0f;

    /* HALL */
    hallState = digitalRead(HALL_PIN);

    /* MPU6050 */
    mpu.getAcceleration(&ax, &ay, &az);

    /* TAMPER */
    bool tilt = (abs(ax) > 15000 || abs(ay) > 15000);
    tamper    = (hallState == HIGH) || tilt;

    /* LED */
    digitalWrite(RED_LED,   tamper ? HIGH : LOW);
    digitalWrite(GREEN_LED, tamper ? LOW  : HIGH);

    /* SERIAL */
    Serial.println("---");
    Serial.printf("Weight: %.2f g\n",    weight_g);
    Serial.printf("Hall:   %d (%s)\n",   hallState, hallState == LOW ? "SEALED" : "TAMPER");
    Serial.printf("Accel:  ax=%d ay=%d az=%d\n", ax, ay, az);
    Serial.printf("Status: %s\n",        tamper ? "*** TAMPER ***" : "NORMAL");
  }

  // Push to Firebase every 5s (separate from sensor read rate)
  if (now - lastFirebasePush >= FIREBASE_INTERVAL) {
    lastFirebasePush = now;
    pushToFirebase();
  }
}