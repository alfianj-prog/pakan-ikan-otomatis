#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include <Preferences.h>
#include <Wire.h>
#include <time.h>
#include <sys/time.h>
#include <stdarg.h>
#include <math.h>
#include <LiquidCrystal_I2C.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ESP32Servo.h>
#include <Firebase_ESP_Client.h>
#include <addons/TokenHelper.h>
#include <addons/RTDBHelper.h>

#if __has_include("dashboard.h")
  #include "dashboard.h"
#else
  const char DASHBOARD_HTML[] PROGMEM = "<h1>Pakan Ikan Otomatis</h1><p>Gunakan dashboard online di Vercel.</p>";
#endif

#define PIN_MOTOR_IN4 4
#define PIN_SERVO1 13
#define PIN_HX_DT 18
#define PIN_HX_SCK 19
#define PIN_SDA 21
#define PIN_SCL 22
#define PIN_TARE 23
#define PIN_BUZZER 25
#define PIN_DS18B20 26
#define PIN_MOTOR_IN3 27
#define PIN_RELAY 16   // DIPINDAHKAN dari GPIO32 ke GPIO16
#define PIN_SERVO2 33
#define PIN_PH 34

#define BUZZER_ACTIVE_HIGH true

const char* WIFI_SSID = "realme 5 Pro";
const char* WIFI_PASS = "12344321";
const char* MDNS_NAME = "pakanikan";
const unsigned long WIFI_BOOT_TIMEOUT_MS = 12000UL;
const unsigned long WIFI_RETRY_MS = 10000UL;

#define FIREBASE_HOST "https://pakan-ikan-otomatis-ecde3-default-rtdb.asia-southeast1.firebasedatabase.app"
#define FIREBASE_API_KEY "AIzaSyBFHsVKfFtWnumDsZb7ji2Xcy74-lBKxFI"
#define FIREBASE_USER_EMAIL "admin@kolam.id"
#define FIREBASE_USER_PASS  "admin123"
#define FIREBASE_PLACEHOLDER_EMAIL "EMAIL_USER_FIREBASE_ANDA"

const unsigned long FB_STATUS_INTERVAL_MS = 2000UL; // Dikurangi ke 2000ms agar update status & presence realtime
const unsigned long FB_CMD_INTERVAL_MS = 250UL; // Cek perintah web setiap 250ms agar alat merespon seketika
const unsigned long FB_BACKOFF_MS = 5000UL;
const double FB_CMD_MAX_AGE_MS = 30000.0;
const int FB_TIMEOUT_SOCKET_MS = 3000;
const int FB_TIMEOUT_SSL_MS = 5000;
const int FB_TIMEOUT_RESPONSE_MS = 3000;
const int FBQ_N = 16;
const uint8_t FB_TASK_COUNT = 4;

const float PH_VOLT_MIN = 0.10f;
const float PH_VOLT_MAX = 3.20f;
const unsigned long PH_READ_MS = 1000UL;
const unsigned long PH_STALE_MS = 5000UL;
const unsigned long TEMP_REQ_MS = 2000UL;
const unsigned long TEMP_READ_DELAY_MS = 800UL;
const unsigned long TEMP_STALE_MS = 8000UL;
const unsigned long SENSOR_FAULT_MS = 15000UL;
const unsigned long VALVE_HARD_MS = 2400000UL;
// Setelah alat menyala, valve TIDAK boleh membuka otomatis selama jeda ini
// (memberi waktu probe pH stabil dan mencegah pembukaan akibat bacaan awal).
const unsigned long VALVE_BOOT_GUARD_MS = 60000UL;

const int S1_TUTUP = 80;
const int S1_BUKA = 50;
const int S2_TUTUP = 180;
const int S2_BUKA = 110;
const float MS_PER_GRAM = 7.14f;
const unsigned long SERVO2_BUKA_MS = 3000UL;
const unsigned long DURASI_MOTOR = 5000UL;
const unsigned long STABIL_HOLD_MS = 1000UL;
const unsigned long FINISH_HOLD_MS = 1000UL;
const float TARGET_MAX = 1000.0f;

const int SCHED_WINDOW_MIN = 15;
const int SCHED_MIN_GAP = 20;

const unsigned long HIST_INTERVAL_MS = 120000UL;
const int HIST_N = 360;
const int LOG_N = 40;

Preferences prefs;
WebServer server(80);
const uint8_t LCD_I2C_ADDR = 0x27; // Ubah ke alamat hasil I2C scan jika berbeda
LiquidCrystal_I2C lcd(LCD_I2C_ADDR, 16, 2);
OneWire oneWire(PIN_DS18B20);
DallasTemperature ds(&oneWire);
Servo servo1;
Servo servo2;

FirebaseData fbdoCmd;
FirebaseData fbdoStatus;
FirebaseData fbdoWrite;
FirebaseAuth fbAuth;
FirebaseConfig fbConfig;

struct Settings {
  float phMin;
  float phMax;
  float phHy;
  float tMin;
  float tMax;
  float tHy;
  int stableSec;
  int valveMaxMin;
  int apprMin;
  int alertDelaySec;
  int realertMin;
  bool buzzer;
};

struct Sched {
  int minutes;
  int grams;
  bool en;
  int lastDay;
};

struct LogEntry {
  uint32_t e;
  char m[56];
};

struct HistPoint {
  uint32_t ts;
  float t;
  float p;
};

struct CmdResult {
  bool ok = false;
  bool cal = false;
  const char* err = "";
  float v = 0.0f;
  float slope = 0.0f;
  float offset = 0.0f;
};

enum FeedState {
  FEED_IDLE,
  FEED_FILL,
  FEED_WAIT_STABLE,
  FEED_DUMP_OPEN,
  FEED_MOTOR_RUN,
  FEED_FINISH
};

Settings S;
Sched sch[2];
float phSlope = -5.0f;
float phOffset = 20.0f;
bool calHave1 = false;
float calV1 = 0.0f;
float calP1 = 7.0f;

float phVolt = 0.0f;
float phVal = 0.0f;
bool phHave = false;
unsigned long phLastGood = 0;
unsigned long phLastRead = 0;

float tempVal = 0.0f;
bool tempHave = false;
unsigned long tempLastGood = 0;
unsigned long tempLastReq = 0;
bool tempPending = false;

int phState = 0;
int tempState = 0;

bool phBad = true;
unsigned long phBadSince = 0;
bool tempBad = true;
unsigned long tempBadSince = 0;
bool sensorFault = false;

bool g_abnormal = false;
bool abnActive = false;
unsigned long abnSince = 0;
bool g_incidentActive = false;
bool stableActive = false;
unsigned long stableSince = 0;
unsigned long incidentSerial = 0;
bool muted = false;
unsigned long mutedAt = 0;

bool valveOn = false;
unsigned long valveOnAt = 0;
bool valveLock = false;
bool valveManual = false;
unsigned long bootAt = 0;

bool apprRunning = false;
bool apprCancelled = false;
unsigned long apprStart = 0;

FeedState feedState = FEED_IDLE;
unsigned long feedT0 = 0;
unsigned long fillDurationMs = 0;
unsigned long finishT0 = 0;
int feedTarget = 0;
float weightDisp = 0.0f;
bool hasLastFeed = false;
unsigned long lastFeedDoneMs = 0;
char lastFeedText[32] = "--";

const char* STAGE_FULL[] = {"STANDBY", "ISI", "STABIL", "BUKA2", "LEMPAR", "SELESAI"};
const char* STAGE_LCD[] = {"STAND", "ISI", "STABI", "BUKA2", "LEMPA", "SELES"};

LogEntry logs[LOG_N];
int logHead = 0;
int logCount = 0;

float histT[HIST_N];
float histP[HIST_N];
int histHead = 0;
int histCount = 0;
unsigned long histLast = 0;

LogEntry fbq[FBQ_N];
int fbqHead = 0;
int fbqCount = 0;
HistPoint fbHist;
bool fbHistPending = false;

bool fbBegun = false;
bool fbDisabled = false;
bool fbConfigPending = true;
uint8_t fbConfigStep = 0;
unsigned long fbBackoffUntil = 0;
unsigned long lastFbStatusMs = 0;
unsigned long lastFbCmdMs = 0;
uint8_t fbTurn = 0;
String lastDoneCmdId = "";

unsigned long lastWifiCheck = 0;
bool g_mdnsOk = false;
unsigned long lastLcd = 0;

bool tareStable = HIGH;
bool tareLast = HIGH;
unsigned long tareChg = 0;

unsigned long lastSchedCheck = 0;

void fbqPush(uint32_t epoch, const char* msg) {
  fbq[fbqHead].e = epoch;
  strncpy(fbq[fbqHead].m, msg, sizeof(fbq[fbqHead].m) - 1);
  fbq[fbqHead].m[sizeof(fbq[fbqHead].m) - 1] = 0;
  fbqHead = (fbqHead + 1) % FBQ_N;
  if (fbqCount < FBQ_N) fbqCount++;
}

bool fbqPeek(LogEntry &out) {
  if (fbqCount == 0) return false;
  int tail = (fbqHead - fbqCount + FBQ_N) % FBQ_N;
  out = fbq[tail];
  return true;
}

void fbqPop() {
  if (fbqCount > 0) fbqCount--;
}

void requestConfigSync() {
  fbConfigPending = true;
  fbConfigStep = 0;
}

void addLogf(const char* fmt, ...) {
  char buf[56];
  va_list ap;
  va_start(ap, fmt);
  vsnprintf(buf, sizeof(buf), fmt, ap);
  va_end(ap);
  for (int i = 0; buf[i]; i++) {
    if (buf[i] == '"') buf[i] = '\'';
    if (buf[i] == '\\') buf[i] = '/';
  }
  time_t t = time(nullptr);
  uint32_t epoch = (t > 1700000000) ? (uint32_t)t : 0;
  logs[logHead].e = epoch;
  strncpy(logs[logHead].m, buf, sizeof(logs[logHead].m) - 1);
  logs[logHead].m[sizeof(logs[logHead].m) - 1] = 0;
  logHead = (logHead + 1) % LOG_N;
  if (logCount < LOG_N) logCount++;
  Serial.println(buf);
  fbqPush(epoch, buf);
}

void buzzerWrite(bool on) {
  if (BUZZER_ACTIVE_HIGH) digitalWrite(PIN_BUZZER, on ? HIGH : LOW);
  else digitalWrite(PIN_BUZZER, on ? LOW : HIGH);
}

void motor1On() {
  digitalWrite(PIN_MOTOR_IN3, HIGH);
  digitalWrite(PIN_MOTOR_IN4, LOW);
}

void motor1Off() {
  digitalWrite(PIN_MOTOR_IN3, LOW);
  digitalWrite(PIN_MOTOR_IN4, LOW);
}

// Relay 5V Active LOW, kontak di Normally Open (NO):
// - LOW  : Relay AKTIF -> COM ke NO tersambung -> Valve MENYALA (Terbuka)
// - HIGH : Relay MATI  -> COM ke NO terputus  -> Valve MATI (Tertutup rapat)
//
// Pin relay dipakai dalam mode OUTPUT biasa (push-pull):
// - digitalWrite(HIGH) = pin 3.3V -> relay mati (kebanyakan modul relay 5V tetap
//   mengenali 3.3V sebagai HIGH; jika tidak, pasang resistor pull-up 10kΩ ke 5V).
// - digitalWrite(LOW)  = pin 0V   -> relay aktif.
//
// Catatan: Mode OUTPUT_OPEN_DRAIN sebelumnya tidak reliabel pada beberapa board
//          karena sinyal LOW open-drain tidak cukup kuat men-drive input relay.
//          Jika board pakai PSRAM (ESP32-WROVER), ganti PIN_RELAY ke GPIO14.
#define RELAY_VALVE_OPEN  LOW
#define RELAY_VALVE_CLOSE HIGH

// Dipanggil paling awal di setup(): level HIGH (valve mati) ditulis sebelum dan
// sesudah pin dijadikan output, sehingga tidak ada level LOW yang sempat keluar.
void initRelaySafe() {
  digitalWrite(PIN_RELAY, RELAY_VALVE_CLOSE);
  pinMode(PIN_RELAY, OUTPUT);
  digitalWrite(PIN_RELAY, RELAY_VALVE_CLOSE);
  valveOn = false;
  valveManual = false;
  valveLock = false;
}

void forceRelayOff() {
  digitalWrite(PIN_RELAY, RELAY_VALVE_CLOSE);
  valveOn = false;
  valveManual = false;
}

void setRelay(bool on) {
  if (on) {
    if (!valveOn) {
      valveOn = true;
      valveOnAt = millis();
    }
    digitalWrite(PIN_RELAY, RELAY_VALVE_OPEN);
  } else {
    valveOn = false;
    valveManual = false;
    digitalWrite(PIN_RELAY, RELAY_VALVE_CLOSE);
  }
}

bool timeValid() {
  return time(nullptr) > 1700000000;
}

int minutesNow(int &dayKey) {
  time_t t = time(nullptr);
  struct tm tmv;
  localtime_r(&t, &tmv);
  dayKey = tmv.tm_year * 1000 + tmv.tm_yday;
  return tmv.tm_hour * 60 + tmv.tm_min;
}

bool phValid() {
  return phHave && (millis() - phLastGood <= PH_STALE_MS);
}

bool tempValid() {
  return tempHave && (millis() - tempLastGood <= TEMP_STALE_MS);
}

void saveSettings() {
  prefs.putFloat("phMin", S.phMin);
  prefs.putFloat("phMax", S.phMax);
  prefs.putFloat("phHy", S.phHy);
  prefs.putFloat("tMin", S.tMin);
  prefs.putFloat("tMax", S.tMax);
  prefs.putFloat("tHy", S.tHy);
  prefs.putInt("stableSec", S.stableSec);
  prefs.putInt("valveMaxMin", S.valveMaxMin);
  prefs.putInt("apprMin", S.apprMin);
  prefs.putInt("alertDelaySec", S.alertDelaySec);
  prefs.putInt("realertMin", S.realertMin);
  prefs.putBool("buzzer", S.buzzer);
}

void saveSched(int i) {
  char k[8];
  snprintf(k, sizeof(k), "t%d", i + 1);
  prefs.putInt(k, sch[i].minutes);
  snprintf(k, sizeof(k), "g%d", i + 1);
  prefs.putInt(k, sch[i].grams);
  snprintf(k, sizeof(k), "e%d", i + 1);
  prefs.putBool(k, sch[i].en);
  snprintf(k, sizeof(k), "ld%d", i + 1);
  prefs.putInt(k, sch[i].lastDay);
}

void loadAll() {
  prefs.begin("fishfeed", false);
  int ver = prefs.getInt("phcal_v", 0);
  if (ver != 2) {
    prefs.putFloat("phslope", -5.0f);
    prefs.putFloat("phoffs", 20.0f);
    prefs.putInt("phcal_v", 2);
  }
  phSlope = prefs.getFloat("phslope", -5.0f);
  phOffset = prefs.getFloat("phoffs", 20.0f);
  S.phMin = prefs.getFloat("phMin", 6.5f);
  S.phMax = prefs.getFloat("phMax", 8.5f);
  S.phHy = prefs.getFloat("phHy", 0.2f);
  S.tMin = prefs.getFloat("tMin", 25.0f);
  S.tMax = prefs.getFloat("tMax", 32.0f);
  S.tHy = prefs.getFloat("tHy", 0.5f);
  S.stableSec = prefs.getInt("stableSec", 10);
  S.valveMaxMin = prefs.getInt("valveMaxMin", 10);
  S.apprMin = prefs.getInt("apprMin", 10);
  S.alertDelaySec = prefs.getInt("alertDelaySec", 30);
  S.realertMin = prefs.getInt("realertMin", 30);
  S.buzzer = prefs.getBool("buzzer", true);
  sch[0].minutes = prefs.getInt("t1", 7 * 60);
  sch[0].grams = prefs.getInt("g1", 200);
  sch[0].en = prefs.getBool("e1", true);
  sch[0].lastDay = prefs.getInt("ld1", -1);
  sch[1].minutes = prefs.getInt("t2", 15 * 60);
  sch[1].grams = prefs.getInt("g2", 200);
  sch[1].en = prefs.getBool("e2", true);
  sch[1].lastDay = prefs.getInt("ld2", -1);
}

bool applySettings(const Settings &n, const char* &err) {
  if (n.phMin < 0.0f || n.phMax > 14.0f || n.phMin >= n.phMax) {
    err = "batas pH tidak valid";
    return false;
  }
  if (n.phHy < 0.0f || n.phHy > 2.0f) {
    err = "histeresis pH tidak valid";
    return false;
  }
  if (n.tMin < -5.0f || n.tMax > 60.0f || n.tMin >= n.tMax) {
    err = "batas suhu tidak valid";
    return false;
  }
  if (n.tHy < 0.0f || n.tHy > 5.0f) {
    err = "histeresis suhu tidak valid";
    return false;
  }
  if (n.stableSec < 1 || n.stableSec > 600 || n.valveMaxMin < 1 || n.valveMaxMin > 40 ||
      n.apprMin < 1 || n.apprMin > 120 || n.alertDelaySec < 0 || n.alertDelaySec > 600 ||
      n.realertMin < 1 || n.realertMin > 720) {
    err = "nilai di luar rentang";
    return false;
  }
  S = n;
  saveSettings();
  requestConfigSync();
  addLogf("Pengaturan disimpan");
  return true;
}

bool applySchedule(const int tm[2], const int gr[2], const bool en[2], const char* &err) {
  for (int i = 0; i < 2; i++) {
    if (tm[i] < 0 || tm[i] > 1439) {
      err = "format waktu salah";
      return false;
    }
    if (gr[i] < 1 || gr[i] > (int)TARGET_MAX) {
      err = "target gram 1-1000";
      return false;
    }
  }
  if (en[0] && en[1]) {
    int gap = abs(tm[0] - tm[1]);
    if (gap > 720) gap = 1440 - gap;
    if (gap < SCHED_MIN_GAP) {
      err = "jarak jadwal minimal 20 menit";
      return false;
    }
  }
  for (int i = 0; i < 2; i++) {
    if (tm[i] != sch[i].minutes) sch[i].lastDay = -1;
    sch[i].minutes = tm[i];
    sch[i].grams = gr[i];
    sch[i].en = en[i];
    saveSched(i);
  }
  requestConfigSync();
  addLogf("Jadwal disimpan");
  return true;
}

void resetCal() {
  phSlope = -5.0f;
  phOffset = 20.0f;
  prefs.putFloat("phslope", phSlope);
  prefs.putFloat("phoffs", phOffset);
  calHave1 = false;
  phHave = false;
  addLogf("Kalibrasi pH direset");
}

bool calibratePoint(int point, float buf, float v, float &slope, float &offset, const char* &err) {
  if (buf < 0.0f || buf > 14.0f) {
    err = "nilai buffer tidak valid";
    return false;
  }
  if (point == 1) {
    calV1 = v;
    calP1 = buf;
    calHave1 = true;
    addLogf("Kal pH titik1 %.2fV=%.2f", v, buf);
    return true;
  }
  if (point != 2) {
    err = "point harus 1 atau 2";
    return false;
  }
  if (!calHave1) {
    err = "titik 1 belum diambil";
    return false;
  }
  float dv = v - calV1;
  if (fabsf(dv) < 0.05f) {
    err = "selisih tegangan terlalu kecil";
    return false;
  }
  float sl = (buf - calP1) / dv;
  if (fabsf(sl) < 0.5f || fabsf(sl) > 30.0f) {
    err = "slope tidak masuk akal";
    return false;
  }
  float off = calP1 - sl * calV1;
  phSlope = sl;
  phOffset = off;
  prefs.putFloat("phslope", phSlope);
  prefs.putFloat("phoffs", phOffset);
  phHave = false;
  calHave1 = false;
  slope = sl;
  offset = off;
  addLogf("Kal pH selesai s=%.2f o=%.2f", sl, off);
  return true;
}

bool sampleVoltage(float &v) {
  uint32_t s[15];
  for (int i = 0; i < 15; i++) {
    s[i] = analogReadMilliVolts(PIN_PH);
    delayMicroseconds(800);
  }
  for (int i = 1; i < 15; i++) {
    uint32_t key = s[i];
    int j = i - 1;
    while (j >= 0 && s[j] > key) {
      s[j + 1] = s[j];
      j--;
    }
    s[j + 1] = key;
  }
  uint32_t sum = 0;
  for (int i = 3; i <= 11; i++) sum += s[i];
  v = ((float)sum / 9.0f) / 1000.0f;
  return (v >= PH_VOLT_MIN && v <= PH_VOLT_MAX);
}

void readPh() {
  unsigned long now = millis();
  if (now - phLastRead < PH_READ_MS) return;
  phLastRead = now;
  float v;
  if (!sampleVoltage(v)) return;
  float p = phSlope * v + phOffset;
  if (p < 0.0f) p = 0.0f;
  if (p > 14.0f) p = 14.0f;
  if (!phHave) {
    phVolt = v;
    phVal = p;
    phHave = true;
  } else {
    phVolt = 0.90f * phVolt + 0.10f * v;
    phVal = 0.90f * phVal + 0.10f * p;
  }
  phLastGood = now;
}

void readTemp() {
  unsigned long now = millis();
  if (!tempPending) {
    if (now - tempLastReq >= TEMP_REQ_MS) {
      ds.requestTemperatures();
      tempLastReq = now;
      tempPending = true;
    }
  } else if (now - tempLastReq >= TEMP_READ_DELAY_MS) {
    tempPending = false;
    float t = ds.getTempCByIndex(0);
    if (t != DEVICE_DISCONNECTED_C && t > -50.0f && t < 85.0f) {
      tempVal = t;
      tempHave = true;
      tempLastGood = now;
    }
  }
}

void evalStates() {
  if (phValid()) {
    float p = phVal;
    if (phState == 0) {
      if (p < S.phMin) phState = -1;
      else if (p > S.phMax) phState = 1;
    } else if (phState == -1) {
      if (p >= S.phMin + S.phHy) phState = 0;
    } else {
      if (p <= S.phMax - S.phHy) phState = 0;
    }
  } else {
    phState = 0;
  }
  if (tempValid()) {
    float t = tempVal;
    if (tempState == 0) {
      if (t < S.tMin) tempState = -1;
      else if (t > S.tMax) tempState = 1;
    } else if (tempState == -1) {
      if (t >= S.tMin + S.tHy) tempState = 0;
    } else {
      if (t <= S.tMax - S.tHy) tempState = 0;
    }
  } else {
    tempState = 0;
  }
}

void faultLoop() {
  unsigned long now = millis();
  if (phValid()) {
    phBad = false;
  } else if (!phBad) {
    phBad = true;
    phBadSince = now;
  }
  if (tempValid()) {
    tempBad = false;
  } else if (!tempBad) {
    tempBad = true;
    tempBadSince = now;
  }
  bool pf = phBad && (now - phBadSince >= SENSOR_FAULT_MS);
  bool tf = tempBad && (now - tempBadSince >= SENSOR_FAULT_MS);
  sensorFault = pf || tf;
}

void endIncident(const char* why) {
  g_incidentActive = false;
  stableActive = false;
  abnActive = false;
  valveLock = false;
  apprRunning = false;
  apprCancelled = false;
  muted = false;
  if (valveOn) {
    setRelay(false);
    addLogf("Valve tutup: %s", why);
  }
  addLogf("Insiden selesai");
}

void incidentLoop() {
  unsigned long now = millis();
  bool phAb = phValid() && phState != 0;
  bool tAb = tempValid() && tempState != 0;
  g_abnormal = phAb || tAb;
  if (!g_incidentActive) {
    if (g_abnormal) {
      if (!abnActive) {
        abnActive = true;
        abnSince = now;
      }
      if (now - abnSince >= (unsigned long)S.alertDelaySec * 1000UL) {
        g_incidentActive = true;
        incidentSerial++;
        muted = false;
        valveLock = false;
        apprRunning = false;
        apprCancelled = false;
        stableActive = false;
        addLogf("Insiden: pH %.1f suhu %.1f", phVal, tempVal);
      }
    } else {
      abnActive = false;
    }
  } else {
    if (g_abnormal) {
      stableActive = false;
    } else {
      if (!stableActive) {
        stableActive = true;
        stableSince = now;
      }
      if (now - stableSince >= (unsigned long)S.stableSec * 1000UL) {
        endIncident("kondisi stabil");
      }
    }
  }
}

void valveLoop() {
  unsigned long now = millis();

  // Penjaga hardware: selama valve seharusnya mati, level relay ditegaskan ulang
  // setiap putaran loop agar glitch/noise (mis. lonjakan induktif solenoid)
  // tidak bisa membiarkan valve terbuka.
  if (!valveOn) digitalWrite(PIN_RELAY, RELAY_VALVE_CLOSE);

  if (valveOn) {
    unsigned long lim = (unsigned long)S.valveMaxMin * 60000UL;
    if (lim > VALVE_HARD_MS) lim = VALVE_HARD_MS;
    if (now - valveOnAt >= lim) {
      setRelay(false);
      valveManual = false;
      valveLock = true;
      addLogf("Valve tutup: batas waktu buka");
    } else if (sensorFault && !valveManual) {
      setRelay(false);
      addLogf("Valve tutup: sensor fault");
    }
  }
  bool bootGuard = (now - bootAt) < VALVE_BOOT_GUARD_MS;
  if (!valveOn && !valveManual && !bootGuard && g_incidentActive && phValid() && phState != 0 && !sensorFault && !valveLock) {
    setRelay(true);
    addLogf("Valve buka otomatis pH %.1f", phVal);
  }
}

bool apprActive() {
  if (!apprRunning) return false;
  unsigned long dur = (unsigned long)S.apprMin * 60000UL;
  return (millis() - apprStart) < dur;
}

void approvalLoop() {
  unsigned long now = millis();
  bool need = g_incidentActive && !valveOn && !sensorFault && !apprCancelled;
  if (!need) {
    apprRunning = false;
    return;
  }
  if (!apprRunning) {
    apprRunning = true;
    apprStart = now;
  } else {
    unsigned long dur = (unsigned long)S.apprMin * 60000UL;
    if (now - apprStart >= dur) {
      apprRunning = false;
      apprCancelled = true;
    }
  }
}

void buzzerLoop() {
  unsigned long now = millis();
  if (g_incidentActive && muted && (now - mutedAt >= (unsigned long)S.realertMin * 60000UL)) {
    muted = false;
  }
  bool alarm = g_incidentActive && !muted && S.buzzer;
  if (alarm) buzzerWrite((now % 1000UL) < 200UL);
  else buzzerWrite(false);
}

bool startFeed(int g, const char* src) {
  if (feedState != FEED_IDLE) return false;
  if (g < 1 || g > (int)TARGET_MAX) return false;
  feedTarget = g;
  fillDurationMs = (unsigned long)((float)g * MS_PER_GRAM);
  if (fillDurationMs < 100UL) fillDurationMs = 100UL;
  servo2.write(S2_TUTUP);
  servo1.write(S1_BUKA);
  motor1Off();
  feedT0 = millis();
  feedState = FEED_FILL;
  addLogf("Pakan mulai %dg (%s)", g, src);
  return true;
}

void feedLoop() {
  unsigned long now = millis();
  switch (feedState) {
    case FEED_IDLE:
      break;
    case FEED_FILL:
      if (now - feedT0 >= fillDurationMs) {
        servo1.write(S1_TUTUP);
        weightDisp = (float)feedTarget;
        feedState = FEED_WAIT_STABLE;
        feedT0 = now;
      }
      break;
    case FEED_WAIT_STABLE:
      if (now - feedT0 >= STABIL_HOLD_MS) {
        servo2.write(S2_BUKA);
        motor1On();
        feedState = FEED_DUMP_OPEN;
        feedT0 = now;
      }
      break;
    case FEED_DUMP_OPEN:
      if (now - feedT0 >= SERVO2_BUKA_MS) {
        servo2.write(S2_TUTUP);
        feedState = FEED_MOTOR_RUN;
      }
      break;
    case FEED_MOTOR_RUN:
      if (now - feedT0 >= DURASI_MOTOR) {
        motor1Off();
        feedState = FEED_FINISH;
        finishT0 = now;
      }
      break;
    case FEED_FINISH:
      if (now - finishT0 >= FINISH_HOLD_MS) {
        hasLastFeed = true;
        lastFeedDoneMs = now;
        if (timeValid()) {
          int dk;
          int m = minutesNow(dk);
          snprintf(lastFeedText, sizeof(lastFeedText), "%02d:%02d %dg", m / 60, m % 60, feedTarget);
        } else {
          snprintf(lastFeedText, sizeof(lastFeedText), "%dg", feedTarget);
        }
        addLogf("Pakan selesai %dg", feedTarget);
        weightDisp = 0.0f;
        feedState = FEED_IDLE;
      }
      break;
  }
}

int feedExtraSec() {
  if (feedState != FEED_DUMP_OPEN && feedState != FEED_MOTOR_RUN) return 0;
  unsigned long el = millis() - feedT0;
  if (el >= DURASI_MOTOR) return 0;
  return (int)((DURASI_MOTOR - el + 999UL) / 1000UL);
}

bool doTare() {
  if (feedState != FEED_IDLE) return false;
  weightDisp = 0.0f;
  addLogf("Tare");
  return true;
}

void tareLoop() {
  unsigned long now = millis();
  bool reading = digitalRead(PIN_TARE);
  if (reading != tareLast) {
    tareLast = reading;
    tareChg = now;
  }
  if ((now - tareChg >= 50UL) && reading != tareStable) {
    tareStable = reading;
    if (tareStable == LOW) doTare();
  }
}

void scheduleLoop() {
  unsigned long now = millis();
  if (now - lastSchedCheck < 1000UL) return;
  lastSchedCheck = now;
  if (!timeValid()) return;
  if (feedState != FEED_IDLE) return;
  int dayKey;
  int nowMin = minutesNow(dayKey);
  for (int i = 0; i < 2; i++) {
    if (!sch[i].en) continue;
    if (sch[i].lastDay == dayKey) continue;
    int delta = nowMin - sch[i].minutes;
    if (delta >= 0 && delta < SCHED_WINDOW_MIN) {
      char src[16];
      snprintf(src, sizeof(src), "jadwal %d", i + 1);
      if (startFeed(sch[i].grams, src)) {
        sch[i].lastDay = dayKey;
        saveSched(i);
      }
      return;
    }
  }
}

void historyLoop() {
  unsigned long now = millis();
  if (now - histLast < HIST_INTERVAL_MS) return;
  histLast = now;
  bool tv = tempValid();
  bool pv = phValid();
  float t = tv ? tempVal : NAN;
  float p = pv ? phVal : NAN;
  histT[histHead] = t;
  histP[histHead] = p;
  histHead = (histHead + 1) % HIST_N;
  if (histCount < HIST_N) histCount++;
  time_t ep = time(nullptr);
  fbHist.ts = (ep > 1700000000) ? (uint32_t)ep : 0;
  fbHist.t = tv ? tempVal : 0.0f;
  fbHist.p = pv ? phVal : 0.0f;
  fbHistPending = tv && pv && fbHist.ts != 0;
}

// LCD 16x2 I2C: setiap baris dipadatkan menjadi 16 karakter.
// Tulis ulang hanya jika isi berubah untuk mengurangi kedipan.
void lcdWriteLine(uint8_t row, const char* value) {
  static char previous[2][17] = {};
  char line[17];
  snprintf(line, sizeof(line), "%-16.16s", value);
  if (strcmp(previous[row], line) == 0) return;
  lcd.setCursor(0, row);
  lcd.print(line);
  memcpy(previous[row], line, sizeof(line));
}

void lcdShowBoot() {
  lcdWriteLine(0, "PAKAN IKAN ESP32");
  lcdWriteLine(1, "Sambung WiFi...");
}

void lcdShowIp(const String &ip) {
  lcdWriteLine(0, "WiFi Terhubung");
  lcdWriteLine(1, ip.c_str());
}

void lcdLoop() {
  unsigned long now = millis();
  if (now - lastLcd < 1000UL) return;
  lastLcd = now;

  // Halaman bergantian setiap 4 detik tanpa delay tambahan.
  static bool pageStarted = false;
  static bool feedPage = false;
  static unsigned long pageSince = 0;
  if (!pageStarted) {
    pageStarted = true;
    pageSince = now;
  } else if (now - pageSince >= 4000UL) {
    feedPage = !feedPage;
    pageSince = now;
  }

  char l0[32];
  char l1[32];
  bool conn = (WiFi.status() == WL_CONNECTED);

  if (!feedPage) {
    char pb[8];
    char tb[8];
    if (phValid()) snprintf(pb, sizeof(pb), "%.1f", phVal);
    else snprintf(pb, sizeof(pb), "--");
    if (tempValid()) snprintf(tb, sizeof(tb), "%.1f", tempVal);
    else snprintf(tb, sizeof(tb), "--");
    snprintf(l0, sizeof(l0), "pH:%s T:%sC", pb, tb);
    snprintf(l1, sizeof(l1), "Valve:%s W:%s", valveOn ? "ON" : "OFF", conn ? "OK" : "OFF");
  } else {
    char clk[12];
    if (timeValid()) {
      time_t t = time(nullptr);
      struct tm tmv;
      localtime_r(&t, &tmv);
      snprintf(clk, sizeof(clk), "%02d:%02d:%02d", tmv.tm_hour, tmv.tm_min, tmv.tm_sec);
    } else {
      snprintf(clk, sizeof(clk), "--:--:--");
    }
    snprintf(l0, sizeof(l0), "W:%s %s", conn ? "OK" : "OFF", clk);
    // LC~ menandakan berat simulasi, bukan pembacaan HX711 aktual.
    snprintf(l1, sizeof(l1), "LC~%dg %s", (int)(weightDisp + 0.5f), STAGE_LCD[(int)feedState]);
  }
  lcdWriteLine(0, l0);
  lcdWriteLine(1, l1);
}

void startMdns() {
  MDNS.end();
  if (MDNS.begin(MDNS_NAME)) {
    MDNS.addService("http", "tcp", 80);
    g_mdnsOk = true;
  }
}

void wifiLoop() {
  unsigned long now = millis();
  bool conn = (WiFi.status() == WL_CONNECTED);
  if (now - lastWifiCheck >= WIFI_RETRY_MS) {
    lastWifiCheck = now;
    if (!conn) WiFi.reconnect();
  }
  if (conn && !g_mdnsOk) startMdns();
  if (!conn) g_mdnsOk = false;
}

void buildStatusJson(String &s, bool forFirebase) {
  unsigned long now = millis();
  time_t t = time(nullptr);
  bool tv = t > 1700000000;
  char clk[12];
  snprintf(clk, sizeof(clk), "--:--:--");
  if (tv) {
    struct tm tmv;
    localtime_r(&t, &tmv);
    snprintf(clk, sizeof(clk), "%02d:%02d:%02d", tmv.tm_hour, tmv.tm_min, tmv.tm_sec);
  }
  bool conn = (WiFi.status() == WL_CONNECTED);
  String ip = conn ? WiFi.localIP().toString() : String("0.0.0.0");
  long doneAgo = hasLastFeed ? (long)((now - lastFeedDoneMs) / 1000UL) : -1L;
  bool pOk = phValid();
  bool tOk = tempValid();
  int level = 1;
  const char* text = "Normal";
  if (g_incidentActive) {
    level = 3;
    text = valveOn ? "Alarm: katup air terbuka" : "Alarm: kualitas air di luar batas";
  } else if (sensorFault) {
    level = 2;
    text = "Peringatan: sensor bermasalah";
  } else if (g_abnormal) {
    level = 2;
    text = "Peringatan: kondisi di luar batas";
  }
  bool want = g_incidentActive && pOk && phState != 0 && !sensorFault && !valveLock;
  int valveS = valveOn ? (int)((now - valveOnAt) / 1000UL) : 0;
  bool apprOn = apprActive();
  int apprLeft = 0;
  if (apprOn) {
    unsigned long dur = (unsigned long)S.apprMin * 60000UL;
    apprLeft = (int)((dur - (now - apprStart)) / 1000UL);
  }
  int stableS = (g_incidentActive && stableActive && !g_abnormal) ? (int)((now - stableSince) / 1000UL) : 0;
  unsigned long long lastSeenMs = tv ? ((unsigned long long)t * 1000ULL) : ((unsigned long long)now);
  char lastSeenStr[32];
  if (forFirebase) snprintf(lastSeenStr, sizeof(lastSeenStr), "{\".sv\":\"timestamp\"}");
  else snprintf(lastSeenStr, sizeof(lastSeenStr), "%llu", lastSeenMs);

  char b1[768];
  char b2[896];
  snprintf(b1, sizeof(b1),
           "{\"epoch\":%lu,\"uptime\":%lu,\"clients\":%d,\"ssid\":\"%s\",\"ip\":\"%s\",\"mdns\":\"%s.local\",\"clock\":\"%s\","
           "\"mega_online\":true,\"link_ok\":true,\"hx_ok\":true,\"weight_simulated\":true,\"weight_label\":\"Load Cell (Simulasi)\","
           "\"stage\":\"%s\",\"weight\":%.1f,\"extra\":%d,\"feed_busy\":%s,\"feed_target\":%d,\"done_ago\":%ld,\"last_feed\":\"%s\",",
           tv ? (unsigned long)t : 0UL, now / 1000UL, conn ? 1 : 0, WIFI_SSID, ip.c_str(), MDNS_NAME, clk,
           STAGE_FULL[(int)feedState], weightDisp, feedExtraSec(), feedState != FEED_IDLE ? "true" : "false", feedTarget, doneAgo, lastFeedText);
  snprintf(b2, sizeof(b2),
           "\"temp\":%.1f,\"temp_ok\":%s,\"temp_state\":%d,\"ph\":%.2f,\"ph_ok\":%s,\"ph_v\":%.3f,\"ph_state\":%d,"
           "\"ph_min\":%.1f,\"ph_max\":%.1f,\"t_min\":%.1f,\"t_max\":%.1f,\"stab_need\":%d,\"valve_max_s\":%d,"
           "\"valve\":%d,\"valve_want\":%d,\"valve_s\":%d,\"appr\":%d,\"appr_id\":%lu,\"appr_left\":%d,"
           "\"incident\":%s,\"stable_s\":%d,\"muted\":%s,\"sys_level\":%d,\"sys_text\":\"%s\","
           "\"lastSeen\":%s}",
           tOk ? tempVal : 0.0f, tOk ? "true" : "false", tempState, pOk ? phVal : 0.0f, pOk ? "true" : "false", phHave ? phVolt : 0.0f, phState,
           S.phMin, S.phMax, S.tMin, S.tMax, S.stableSec, S.valveMaxMin * 60,
           valveOn ? 1 : 0, want ? 1 : 0, valveS, apprOn ? 1 : 0, incidentSerial, apprLeft,
           g_incidentActive ? "true" : "false", stableS, muted ? "true" : "false", level, text,
           lastSeenStr);

  s.reserve(1700);
  s += b1;
  s += b2;
}

int parseTimeArg(const String &sv) {
  String v = sv;
  v.trim();
  if (v.length() == 0) return -1;
  int c = v.indexOf(':');
  if (c > 0) {
    int h = v.substring(0, c).toInt();
    int m = v.substring(c + 1).toInt();
    if (h < 0 || h > 23 || m < 0 || m > 59) return -1;
    return h * 60 + m;
  }
  int mm = v.toInt();
  if (mm < 0 || mm > 1439) return -1;
  return mm;
}

bool jF(FirebaseJson &j, const char* k, float &o) {
  FirebaseJsonData d;
  if (!j.get(d, k)) return false;
  o = d.floatValue;
  return true;
}

bool jI(FirebaseJson &j, const char* k, int &o) {
  FirebaseJsonData d;
  if (!j.get(d, k)) return false;
  o = d.intValue;
  return true;
}

bool jB(FirebaseJson &j, const char* k, bool &o) {
  FirebaseJsonData d;
  if (!j.get(d, k)) return false;
  o = d.boolValue;
  return true;
}

void fbMark(bool ok) {
  if (!ok) fbBackoffUntil = millis() + FB_BACKOFF_MS;
}

bool fbWrite(FirebaseData &d, const char* path, const char* raw, bool push) {
  FirebaseJson j;
  j.setJsonData(raw);
  bool ok = push ? Firebase.RTDB.pushJSON(&d, path, &j) : Firebase.RTDB.setJSON(&d, path, &j);
  fbMark(ok);
  return ok;
}

void firebaseBegin() {
  if (strcmp(FIREBASE_USER_EMAIL, FIREBASE_PLACEHOLDER_EMAIL) == 0) {
    fbDisabled = true;
    Serial.println("Firebase dinonaktifkan: kredensial belum diisi");
    return;
  }
  fbConfig.api_key = FIREBASE_API_KEY;
  fbConfig.database_url = FIREBASE_HOST;
  fbAuth.user.email = FIREBASE_USER_EMAIL;
  fbAuth.user.password = FIREBASE_USER_PASS;
  fbConfig.token_status_callback = tokenStatusCallback;
  fbConfig.timeout.socketConnection = FB_TIMEOUT_SOCKET_MS;
  fbConfig.timeout.sslHandshake = FB_TIMEOUT_SSL_MS;
  fbConfig.timeout.serverResponse = FB_TIMEOUT_RESPONSE_MS;
  Firebase.begin(&fbConfig, &fbAuth);
  Firebase.reconnectWiFi(true);
  fbdoCmd.setResponseSize(2048);
  fbdoStatus.setResponseSize(1024);
  fbdoWrite.setResponseSize(1024);
  fbBegun = true;
  Serial.println("Firebase diinisialisasi");
}

bool fbTaskConfig() {
  if (!fbConfigPending) return false;
  bool ok;
  if (fbConfigStep == 0) {
    char bSet[384];
    snprintf(bSet, sizeof(bSet),
             "{\"phMin\":%.1f,\"phMax\":%.1f,\"phHy\":%.1f,\"tMin\":%.1f,\"tMax\":%.1f,\"tHy\":%.1f,"
             "\"stableSec\":%d,\"valveMaxMin\":%d,\"apprMin\":%d,\"alertDelaySec\":%d,\"realertMin\":%d,\"buzzer\":%s}",
             S.phMin, S.phMax, S.phHy, S.tMin, S.tMax, S.tHy,
             S.stableSec, S.valveMaxMin, S.apprMin, S.alertDelaySec, S.realertMin, S.buzzer ? "true" : "false");
    ok = fbWrite(fbdoWrite, "/devices/main/config/settings", bSet, false);
  } else {
    int i = fbConfigStep - 1;
    char bItem[64];
    snprintf(bItem, sizeof(bItem), "{\"t\":\"%02d:%02d\",\"g\":%d,\"e\":%s}",
             sch[i].minutes / 60, sch[i].minutes % 60, sch[i].grams, sch[i].en ? "true" : "false");
    char path[48];
    snprintf(path, sizeof(path), "/devices/main/config/schedule/%d", i);
    ok = fbWrite(fbdoWrite, path, bItem, false);
  }
  if (ok) {
    fbConfigStep++;
    if (fbConfigStep > 2) {
      fbConfigStep = 0;
      fbConfigPending = false;
    }
  }
  return true;
}

bool fbTaskStatus() {
  unsigned long now = millis();
  if (now - lastFbStatusMs < FB_STATUS_INTERVAL_MS) return false;
  lastFbStatusMs = now;
  static FirebaseJson statusJson;
  String s;
  buildStatusJson(s, true);
  statusJson.clear();
  statusJson.setJsonData(s);
  bool ok = Firebase.RTDB.setJSONAsync(&fbdoStatus, "/devices/main/status", &statusJson);
  fbMark(ok);
  return true;
}

bool fbTaskLog() {
  LogEntry le;
  if (fbqPeek(le)) {
    char buf[128];
    snprintf(buf, sizeof(buf), "{\"e\":%lu,\"m\":\"%s\"}", (unsigned long)le.e, le.m);
    if (fbWrite(fbdoWrite, "/devices/main/log", buf, true)) fbqPop();
    return true;
  }
  if (fbHistPending) {
    char buf[112];
    snprintf(buf, sizeof(buf), "{\"ts\":%lu,\"t\":%.1f,\"p\":%.2f}", (unsigned long)fbHist.ts, fbHist.t, fbHist.p);
    if (fbWrite(fbdoWrite, "/devices/main/history", buf, true)) fbHistPending = false;
    return true;
  }
  return false;
}

CmdResult execCommand(const String &type, FirebaseJson &payload) {
  CmdResult r;
  if (type == "feed") {
    int g = 200;
    jI(payload, "g", g);
    if (g < 1 || g > (int)TARGET_MAX) r.err = "target gram 1-1000";
    else if (!startFeed(g, "web")) r.err = "pakan sedang berjalan";
    else r.ok = true;
  } else if (type == "tare") {
    r.ok = doTare();
    if (!r.ok) r.err = "gagal tare saat pakan aktif";
  } else if (type == "valve_on") {
    valveManual = true;
    valveLock = false;
    apprRunning = false;
    setRelay(true);
    addLogf("Valve dibuka manual (web)");
    r.ok = true;
  } else if (type == "valve_off") {
    valveManual = false;
    setRelay(false);
    valveLock = false;
    apprRunning = false;
    apprCancelled = true;
    addLogf("Valve ditutup manual (web)");
    r.ok = true;
  } else if (type == "valve_cancel") {
    apprRunning = false;
    apprCancelled = true;
    addLogf("Persetujuan valve dibatalkan");
    r.ok = true;
  } else if (type == "mute") {
    muted = true;
    mutedAt = millis();
    r.ok = true;
  } else if (type == "schedule") {
    FirebaseJsonData itemsData;
    if (payload.get(itemsData, "items") && itemsData.type == "array") {
      FirebaseJsonArray arr;
      arr.setJsonArrayData(itemsData.stringValue);
      int tm[2] = {sch[0].minutes, sch[1].minutes};
      int gr[2] = {sch[0].grams, sch[1].grams};
      bool en[2] = {sch[0].en, sch[1].en};
      bool bad = false;
      for (size_t j = 0; j < 2 && j < arr.size(); j++) {
        FirebaseJsonData itemVal;
        arr.get(itemVal, j);
        FirebaseJson itm;
        itm.setJsonData(itemVal.stringValue);
        FirebaseJsonData tVal;
        if (itm.get(tVal, "t")) {
          int m = parseTimeArg(tVal.stringValue);
          if (m < 0) bad = true;
          else tm[j] = m;
        }
        jI(itm, "g", gr[j]);
        jB(itm, "e", en[j]);
      }
      if (bad) r.err = "format waktu salah";
      else r.ok = applySchedule(tm, gr, en, r.err);
    } else {
      r.err = "format item jadwal tidak valid";
    }
  } else if (type == "settings") {
    Settings n = S;
    jF(payload, "phMin", n.phMin);
    jF(payload, "phMax", n.phMax);
    jF(payload, "phHy", n.phHy);
    jF(payload, "tMin", n.tMin);
    jF(payload, "tMax", n.tMax);
    jF(payload, "tHy", n.tHy);
    jI(payload, "stableSec", n.stableSec);
    jI(payload, "valveMaxMin", n.valveMaxMin);
    jI(payload, "apprMin", n.apprMin);
    jI(payload, "alertDelaySec", n.alertDelaySec);
    jI(payload, "realertMin", n.realertMin);
    jB(payload, "buzzer", n.buzzer);
    r.ok = applySettings(n, r.err);
  } else if (type == "cal") {
    bool rst = false;
    if (jB(payload, "reset", rst) && rst) {
      resetCal();
      r.ok = true;
    } else {
      int point = 1;
      jI(payload, "point", point);
      float buf = (point == 1) ? 7.0f : 4.0f;
      jF(payload, "value", buf);
      float v;
      if (!sampleVoltage(v)) {
        r.err = "tegangan pH di luar rentang valid";
      } else if (calibratePoint(point, buf, v, r.slope, r.offset, r.err)) {
        r.v = v;
        r.cal = true;
        r.ok = true;
      }
    }
  } else if (type == "time") {
    FirebaseJsonData d;
    double ep = 0;
    if (payload.get(d, "epoch")) ep = d.doubleValue;
    else if (payload.get(d, "e")) ep = d.doubleValue;
    if (ep > 100000000000.0) ep = ep / 1000.0;
    if (ep > 1700000000.0) {
      struct timeval tvv;
      tvv.tv_sec = (time_t)ep;
      tvv.tv_usec = 0;
      settimeofday(&tvv, NULL);
      addLogf("Waktu disinkronkan dari web: %lu", (unsigned long)ep);
      r.ok = true;
    } else {
      r.err = "epoch tidak valid";
    }
  } else {
    r.err = "perintah tidak dikenal";
  }
  return r;
}

bool fbTaskCommands() {
  unsigned long now = millis();
  if (now - lastFbCmdMs < FB_CMD_INTERVAL_MS) return false;
  lastFbCmdMs = now;

  bool got = Firebase.RTDB.getJSON(&fbdoCmd, "/devices/main/commands");
  fbMark(got);
  if (!got) return true;
  if (fbdoCmd.dataType() != "json" || fbdoCmd.jsonString() == "null") return true;

  FirebaseJson &json = fbdoCmd.jsonObject();
  size_t len = json.iteratorBegin();
  String key;
  String val;
  int type = 0;
  String commandId = "";
  String cmdPayloadRaw = "";

  for (size_t i = 0; i < len; i++) {
    json.iteratorGet(i, type, key, val);
    if (type == FirebaseJson::JSON_OBJECT) {
      commandId = key;
      cmdPayloadRaw = val;
      break;
    }
  }
  json.iteratorEnd();

  if (commandId.length() == 0) return true;

  String cmdPath = String("/devices/main/commands/") + commandId;
  if (commandId == lastDoneCmdId) {
    fbMark(Firebase.RTDB.deleteNode(&fbdoWrite, cmdPath.c_str()));
    return true;
  }

  FirebaseJson cmdObj;
  cmdObj.setJsonData(cmdPayloadRaw);

  FirebaseJsonData cmdTypeData;
  cmdObj.get(cmdTypeData, "type");
  String cmdType = cmdTypeData.stringValue;

  // Selama jam belum sinkron (umumnya tepat setelah boot), umur perintah tidak bisa
  // diperiksa, sehingga perintah lama yang tertinggal di antrean (mis. valve_on)
  // bisa tereksekusi. Hanya perintah yang aman yang diproses; sisanya dibuang.
  if (!timeValid()) {
    bool safeType = (cmdType == "time" || cmdType == "valve_off" || cmdType == "valve_cancel" || cmdType == "mute");
    if (!safeType) {
      lastDoneCmdId = commandId;
      fbMark(Firebase.RTDB.deleteNode(&fbdoWrite, cmdPath.c_str()));
      addLogf("Perintah dibuang: waktu belum sinkron");
      return true;
    }
  }

  FirebaseJsonData createdData;
  if (timeValid() && cmdObj.get(createdData, "createdAt")) {
    double createdMs = createdData.doubleValue;
    double nowMs = (double)time(nullptr) * 1000.0;
    if (createdMs > 0.0 && nowMs - createdMs > FB_CMD_MAX_AGE_MS) {
      lastDoneCmdId = commandId;
      fbMark(Firebase.RTDB.deleteNode(&fbdoWrite, cmdPath.c_str()));
      return true;
    }
  }

  FirebaseJsonData payloadData;
  FirebaseJson payloadObj;
  if (cmdObj.get(payloadData, "payload") && payloadData.type == "object") {
    payloadObj.setJsonData(payloadData.stringValue);
  }

  CmdResult r = execCommand(cmdType, payloadObj);
  lastDoneCmdId = commandId;

  time_t ep = time(nullptr);
  unsigned long long atMs = ep > 1700000000 ? ((unsigned long long)ep * 1000ULL) : ((unsigned long long)millis());
  char resJson[256];
  if (r.ok && r.cal) {
    snprintf(resJson, sizeof(resJson), "{\"ok\":true,\"at\":%llu,\"v\":%.3f,\"slope\":%.4f,\"offset\":%.4f}", atMs, r.v, r.slope, r.offset);
  } else if (r.ok) {
    snprintf(resJson, sizeof(resJson), "{\"ok\":true,\"at\":%llu}", atMs);
  } else {
    snprintf(resJson, sizeof(resJson), "{\"ok\":false,\"err\":\"%s\",\"at\":%llu}", r.err, atMs);
  }

  String resPath = String("/devices/main/results/") + commandId;
  fbWrite(fbdoWrite, resPath.c_str(), resJson, false);
  fbMark(Firebase.RTDB.deleteNode(&fbdoWrite, cmdPath.c_str()));
  return true;
}

bool runFbTask(uint8_t k) {
  switch (k) {
    case 0: return fbTaskConfig();
    case 1: return fbTaskStatus();
    case 2: return fbTaskLog();
    case 3: return fbTaskCommands();
  }
  return false;
}

void firebaseLoop() {
  if (fbDisabled) return;
  if (WiFi.status() != WL_CONNECTED) return;
  if (!fbBegun) {
    firebaseBegin();
    return;
  }
  if (!Firebase.ready()) return;
  if (millis() < fbBackoffUntil) return;

  // 1. Selalu prioritaskan cek dan eksekusi perintah web agar langsung merespon seketika
  if (fbTaskCommands()) {
    lastFbStatusMs = 0; // Langsung trigger pengiriman status terbaru
  }

  // 2. Jalankan tugas telemetri latar belakang secara bergantian (Config, Status, Log)
  for (uint8_t i = 0; i < 3; i++) {
    uint8_t k = (fbTurn + i) % 3;
    if (runFbTask(k)) {
      fbTurn = (k + 1) % 3;
      return;
    }
  }
}

void sendJson(int code, const String &body) {
  server.send(code, "application/json", body);
}

void sendOk() {
  sendJson(200, "{\"ok\":true}");
}

void sendErr(int code, const char* msg) {
  String s = "{\"ok\":false,\"err\":\"";
  s += msg;
  s += "\"}";
  sendJson(code, s);
}

bool argStr(const char* a, const char* b, String &out) {
  if (a && server.hasArg(a)) {
    out = server.arg(a);
    return true;
  }
  if (b && server.hasArg(b)) {
    out = server.arg(b);
    return true;
  }
  return false;
}

bool argF(const char* a, const char* b, float &out) {
  String v;
  if (!argStr(a, b, v)) return false;
  v.trim();
  if (v.length() == 0) return false;
  out = v.toFloat();
  return true;
}

bool argI(const char* a, const char* b, int &out) {
  String v;
  if (!argStr(a, b, v)) return false;
  v.trim();
  if (v.length() == 0) return false;
  out = (int)lroundf(v.toFloat());
  return true;
}

bool argB(const char* a, const char* b, bool &out) {
  String v;
  if (!argStr(a, b, v)) return false;
  v.trim();
  v.toLowerCase();
  out = (v == "1" || v == "true" || v == "on" || v == "yes");
  return true;
}

void appendNum(String &s, float v, int dec) {
  if (isnan(v)) s += "null";
  else s += String(v, dec);
}

void handleRoot() {
  server.send_P(200, "text/html", DASHBOARD_HTML);
}

void handleStatus() {
  String s;
  buildStatusJson(s, false);
  sendJson(200, s);
}

void handleConfig() {
  char b[900];
  snprintf(b, sizeof(b),
           "{\"set\":{\"phMin\":%.1f,\"phMax\":%.1f,\"phHy\":%.1f,\"tMin\":%.1f,\"tMax\":%.1f,\"tHy\":%.1f,"
           "\"stableSec\":%d,\"valveMaxMin\":%d,\"apprMin\":%d,\"alertDelaySec\":%d,\"realertMin\":%d,\"buzzer\":%s},"
           "\"sch\":[{\"t\":\"%02d:%02d\",\"h\":%d,\"m\":%d,\"g\":%d,\"e\":%s},{\"t\":\"%02d:%02d\",\"h\":%d,\"m\":%d,\"g\":%d,\"e\":%s}]}",
           S.phMin, S.phMax, S.phHy, S.tMin, S.tMax, S.tHy,
           S.stableSec, S.valveMaxMin, S.apprMin, S.alertDelaySec, S.realertMin, S.buzzer ? "true" : "false",
           sch[0].minutes / 60, sch[0].minutes % 60, sch[0].minutes / 60, sch[0].minutes % 60, sch[0].grams, sch[0].en ? "true" : "false",
           sch[1].minutes / 60, sch[1].minutes % 60, sch[1].minutes / 60, sch[1].minutes % 60, sch[1].grams, sch[1].en ? "true" : "false");
  sendJson(200, String(b));
}

void handleHistory() {
  server.setContentLength(CONTENT_LENGTH_UNKNOWN);
  server.send(200, "application/json", "");
  String s;
  s.reserve(1700);
  s += "{\"interval\":120,\"n\":";
  s += histCount;
  s += ",\"t\":[";
  for (int i = 0; i < histCount; i++) {
    int idx = (histHead - histCount + i + HIST_N) % HIST_N;
    if (i) s += ',';
    appendNum(s, histT[idx], 1);
    if (s.length() > 1400) {
      server.sendContent(s);
      s = "";
    }
  }
  s += "],\"p\":[";
  for (int i = 0; i < histCount; i++) {
    int idx = (histHead - histCount + i + HIST_N) % HIST_N;
    if (i) s += ',';
    appendNum(s, histP[idx], 2);
    if (s.length() > 1400) {
      server.sendContent(s);
      s = "";
    }
  }
  s += "]}";
  server.sendContent(s);
  server.sendContent("");
}

void handleLog() {
  String s;
  s.reserve(4000);
  s += "[";
  for (int i = 0; i < logCount; i++) {
    int idx = (logHead - 1 - i + LOG_N) % LOG_N;
    if (i) s += ',';
    s += "{\"e\":";
    s += (unsigned long)logs[idx].e;
    s += ",\"m\":\"";
    s += logs[idx].m;
    s += "\"}";
  }
  s += "]";
  sendJson(200, s);
}

void handleSchedule() {
  int tm[2] = {sch[0].minutes, sch[1].minutes};
  int gr[2] = {sch[0].grams, sch[1].grams};
  bool en[2] = {sch[0].en, sch[1].en};
  const char* tk[2] = {"t1", "t2"};
  const char* gk[2] = {"g1", "g2"};
  const char* ek[2] = {"e1", "e2"};
  for (int i = 0; i < 2; i++) {
    String tv;
    if (argStr(tk[i], NULL, tv)) {
      int m = parseTimeArg(tv);
      if (m < 0) {
        sendErr(400, "format waktu salah");
        return;
      }
      tm[i] = m;
    }
    argI(gk[i], NULL, gr[i]);
    argB(ek[i], NULL, en[i]);
  }
  const char* err = "";
  if (!applySchedule(tm, gr, en, err)) {
    sendErr(400, err);
    return;
  }
  sendOk();
}

void handleSettings() {
  Settings n = S;
  float f;
  int iv;
  bool bv;
  if (argF("phMin", "ph_min", f)) n.phMin = f;
  if (argF("phMax", "ph_max", f)) n.phMax = f;
  if (argF("phHy", "ph_hy", f)) n.phHy = f;
  if (argF("tMin", "t_min", f)) n.tMin = f;
  if (argF("tMax", "t_max", f)) n.tMax = f;
  if (argF("tHy", "t_hy", f)) n.tHy = f;
  if (argI("stableSec", "stable_sec", iv)) n.stableSec = iv;
  if (argI("valveMaxMin", "valve_max_min", iv)) n.valveMaxMin = iv;
  if (argI("apprMin", "appr_min", iv)) n.apprMin = iv;
  if (argI("alertDelaySec", "alert_delay", iv)) n.alertDelaySec = iv;
  if (argI("realertMin", "realert_min", iv)) n.realertMin = iv;
  if (argB("buzzer", NULL, bv)) n.buzzer = bv;
  const char* err = "";
  if (!applySettings(n, err)) {
    sendErr(400, err);
    return;
  }
  sendOk();
}

void handleCal() {
  if (server.hasArg("reset")) {
    resetCal();
    sendOk();
    return;
  }
  int point = 0;
  if (!argI("point", "p", point) || (point != 1 && point != 2)) {
    sendErr(400, "point harus 1 atau 2");
    return;
  }
  float buf = (point == 1) ? 7.0f : 4.0f;
  argF("ph", "buffer", buf);
  float v;
  if (!argF("v", "volt", v)) {
    if (!sampleVoltage(v)) {
      sendErr(503, "tegangan pH di luar batas valid");
      return;
    }
  }
  float sl = 0.0f;
  float off = 0.0f;
  const char* err = "";
  if (!calibratePoint(point, buf, v, sl, off, err)) {
    sendErr(400, err);
    return;
  }
  char b[128];
  if (point == 1) snprintf(b, sizeof(b), "{\"ok\":true,\"point\":1,\"v\":%.3f}", v);
  else snprintf(b, sizeof(b), "{\"ok\":true,\"point\":2,\"slope\":%.4f,\"offset\":%.4f}", sl, off);
  sendJson(200, String(b));
}

void handleFeed() {
  int g = 0;
  if (!argI("g", NULL, g)) {
    sendErr(400, "parameter g wajib");
    return;
  }
  if (g < 1 || g > (int)TARGET_MAX) {
    sendErr(400, "target gram 1-1000");
    return;
  }
  if (!startFeed(g, "manual")) {
    sendErr(409, "pakan sedang berjalan");
    return;
  }
  sendOk();
}

void handleTare() {
  if (!doTare()) {
    sendErr(409, "pakan sedang berjalan");
    return;
  }
  sendOk();
}

void handleValveOff() {
  if (valveOn) addLogf("Valve ditutup manual");
  setRelay(false);
  valveLock = true;
  apprRunning = false;
  apprCancelled = true;
  sendOk();
}

void handleValveOn() {
  int id = 0;
  if (!argI("id", NULL, id)) {
    sendErr(400, "id wajib");
    return;
  }
  if (!apprActive() || (unsigned long)id != incidentSerial) {
    sendErr(409, "persetujuan tidak valid");
    return;
  }
  if (sensorFault) {
    sendErr(409, "sensor fault");
    return;
  }
  valveLock = false;
  setRelay(true);
  apprRunning = false;
  addLogf("Valve dibuka (disetujui)");
  sendOk();
}

void handleValveCancel() {
  apprRunning = false;
  apprCancelled = true;
  addLogf("Persetujuan valve dibatalkan");
  sendOk();
}

void handleMute() {
  muted = true;
  mutedAt = millis();
  sendOk();
}

void handleTime() {
  String sv;
  if (!argStr("e", NULL, sv)) {
    sendErr(400, "parameter e wajib");
    return;
  }
  double ed = sv.toDouble();
  if (ed > 100000000000.0) ed = ed / 1000.0;
  if (ed < 1700000000.0) {
    sendErr(400, "epoch tidak valid");
    return;
  }
  struct timeval tvv;
  tvv.tv_sec = (time_t)ed;
  tvv.tv_usec = 0;
  settimeofday(&tvv, NULL);
  addLogf("Waktu disinkronkan");
  sendOk();
}

void handleNotFound() {
  sendErr(404, "not found");
}

void setup() {
  // PALING AWAL: pastikan valve mati sebelum apa pun dijalankan.
  initRelaySafe();
  bootAt = millis();

  Serial.begin(115200);
  delay(50);

  pinMode(PIN_MOTOR_IN3, OUTPUT);
  pinMode(PIN_MOTOR_IN4, OUTPUT);
  motor1Off();
  pinMode(PIN_BUZZER, OUTPUT);
  buzzerWrite(false);
  pinMode(PIN_TARE, INPUT_PULLUP);
  pinMode(PIN_HX_DT, INPUT);
  pinMode(PIN_HX_SCK, OUTPUT);
  digitalWrite(PIN_HX_SCK, LOW);

  analogReadResolution(12);
  analogSetPinAttenuation(PIN_PH, ADC_11db);

  Wire.begin(PIN_SDA, PIN_SCL);
  lcd.init();
  lcd.backlight();
  lcdShowBoot();

  loadAll();

  ds.begin();
  ds.setResolution(11);
  ds.setWaitForConversion(false);
  tempLastReq = millis() - TEMP_REQ_MS;

  ESP32PWM::allocateTimer(0);
  ESP32PWM::allocateTimer(1);
  servo1.setPeriodHertz(50);
  servo2.setPeriodHertz(50);
  servo1.attach(PIN_SERVO1, 500, 2400);
  servo1.write(S1_TUTUP);
  delay(150);
  servo2.attach(PIN_SERVO2, 500, 2400);
  servo2.write(S2_TUTUP);
  delay(150);

  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.setHostname(MDNS_NAME);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < WIFI_BOOT_TIMEOUT_MS) {
    delay(200);
  }

  configTzTime("WIB-7", "pool.ntp.org", "time.google.com");

  if (WiFi.status() == WL_CONNECTED) {
    startMdns();
    String ip = WiFi.localIP().toString();
    Serial.print("IP: ");
    Serial.println(ip);
    lcdShowIp(ip);
    delay(2000);
    addLogf("WiFi terhubung %s", ip.c_str());
  } else {
    addLogf("WiFi belum terhubung");
  }

  server.on("/", HTTP_GET, handleRoot);
  server.on("/api/status", HTTP_GET, handleStatus);
  server.on("/api/config", HTTP_GET, handleConfig);
  server.on("/api/history", HTTP_GET, handleHistory);
  server.on("/api/log", HTTP_GET, handleLog);
  server.on("/api/schedule", HTTP_POST, handleSchedule);
  server.on("/api/settings", HTTP_POST, handleSettings);
  server.on("/api/cal", HTTP_POST, handleCal);
  server.on("/api/feed", HTTP_POST, handleFeed);
  server.on("/api/tare", HTTP_POST, handleTare);
  server.on("/api/valve/off", HTTP_POST, handleValveOff);
  server.on("/api/valve/on", HTTP_POST, handleValveOn);
  server.on("/api/valve/cancel", HTTP_POST, handleValveCancel);
  server.on("/api/mute", HTTP_POST, handleMute);
  server.on("/api/time", HTTP_POST, handleTime);
  server.onNotFound(handleNotFound);
  server.begin();

  lastWifiCheck = millis();
  histLast = millis() - (HIST_INTERVAL_MS - 15000UL);
  phBadSince = millis();
  tempBadSince = millis();
  lastLcd = 0;
  addLogf("Sistem siap");
}

void loop() {
  server.handleClient();
  wifiLoop();
  readPh();
  readTemp();
  evalStates();
  faultLoop();
  incidentLoop();
  valveLoop();
  approvalLoop();
  buzzerLoop();
  feedLoop();
  scheduleLoop();
  tareLoop();
  historyLoop();
  lcdLoop();
  firebaseLoop();
}