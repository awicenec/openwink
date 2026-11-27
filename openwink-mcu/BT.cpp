#include "BT.h"
#include "ButtonHandler.h"
#include "CommandHandler.h"
#include "MainFunctions.h"
#include "Storage.h"
#include "constants.h"
#include <Arduino.h>
#include <Update.h>
#include <mbedtls/base64.h>
#include <string>
#include <vector>

using namespace std;

RTC_DATA_ATTR int leftStatus = 0;
RTC_DATA_ATTR int rightStatus = 0;
RTC_DATA_ATTR double headlightMultiplier = 0.5;
std::vector<std::string> customButtonPressArray(20, "0");
bool customButtonPressLoopArray[9] = { false, false, false, false, false, false, false, false, false };
RTC_DATA_ATTR int maxTimeBetween_ms = 500;
RTC_DATA_ATTR bool customButtonStatusEnabled = false;
std::string queuedCustomCommand = "";

bool BT::deviceConnected = false;
bool BT::initialized = false;
String BT::receiveBuffer;
BluetoothSerial SerialBT;
static bool wasConnected = false;  // Track connection state changes

AuthState auth_status = WAIT_CLAIM;
uint32_t authTimer = 0;
bool otaUpdateRestartQueued = false;
unsigned long updateRestartTimer = 0;
int queuedCommand = -1;
static int customButtonUpdateState = 0;
static int customButtonIndex = 0;
static bool otaInProgress = false;
static size_t otaTotal = 0;
static size_t otaWritten = 0;

static String base64Encode(const String& value) {
  size_t outputLength = 0;
  mbedtls_base64_encode(nullptr, 0, &outputLength,
                        reinterpret_cast<const unsigned char*>(value.c_str()), value.length());
  unsigned char* output = new unsigned char[outputLength + 1];
  if (mbedtls_base64_encode(output, outputLength, &outputLength,
                            reinterpret_cast<const unsigned char*>(value.c_str()), value.length()) != 0) {
    delete[] output;
    return "";
  }
  output[outputLength] = '\0';
  String result(reinterpret_cast<char*>(output));
  delete[] output;
  return result;
}

static String base64Decode(const String& value) {
  size_t outputLength = 0;
  mbedtls_base64_decode(nullptr, 0, &outputLength,
                        reinterpret_cast<const unsigned char*>(value.c_str()), value.length());
  unsigned char* output = new unsigned char[outputLength + 1];
  if (mbedtls_base64_decode(output, outputLength, &outputLength,
                            reinterpret_cast<const unsigned char*>(value.c_str()), value.length()) != 0) {
    delete[] output;
    return "";
  }
  String result;
  for (size_t index = 0; index < outputLength; index++) result += static_cast<char>(output[index]);
  delete[] output;
  return result;
}

void BT::init(string deviceName) {
  if (!SerialBT.begin(deviceName.c_str(), true)) {
    Serial.println("========== serialBT failed!");
    initialized = false;
  } else {
    initialized = true;
  }
}

void BT::start() {
  Serial.println("Started Bluetooth Classic SPP");
}

void BT::loop() {
  if (!SerialBT.hasClient()) {
    if (wasConnected) {
      // Client disconnected
      Serial.println("[BT] Client disconnected");
      deviceConnected = false;
      wasConnected = false;
      auth_status = WAIT_CLAIM;
      authTimer = 0;
    }
    return;
  }
  
  // Client is connected
  if (!wasConnected) {
    // New client just connected - send greeting to ensure socket has data
    Serial.println("[BT] New client connected, sending greeting...");
    wasConnected = true;
    deviceConnected = true;
    // Send a small greeting to wake up the socket
    SerialBT.print("N|READY|MQ==\n");
    return;  // Skip processing this frame, give client time to initialize
  }
  
  deviceConnected = true;
  while (SerialBT.available()) {
    const char character = static_cast<char>(SerialBT.read());
    if (character == '\n') {
      String frame = receiveBuffer;
      receiveBuffer = "";
      int firstSeparator = frame.indexOf('|');
      int secondSeparator = frame.indexOf('|', firstSeparator + 1);
      if (firstSeparator < 1) continue;
      String type = frame.substring(0, firstSeparator);
      String characteristic = secondSeparator < 0 ? frame.substring(firstSeparator + 1) : frame.substring(firstSeparator + 1, secondSeparator);
      String value = secondSeparator < 0 ? "" : base64Decode(frame.substring(secondSeparator + 1));
      if (type == "W") handleWrite(characteristic, value);
      else if (type == "R") handleRead(characteristic);
    } else if (character != '\r') {
      receiveBuffer += character;
    }
  }
  if (auth_status != AUTHENTICATED && millis() > authTimer + AUTH_TIME_MS) {
    SerialBT.disconnect();
    authTimer = millis();
  }
}

void BT::sendValue(const char* characteristic, const String& value, bool readResponse) {
  if (!deviceConnected) return;
  SerialBT.print(readResponse ? "V|" : "N|");
  SerialBT.print(characteristic);
  SerialBT.print('|');
  SerialBT.print(base64Encode(value));
  SerialBT.print('\n');
}

String BT::decodeValue(const String& value) { return base64Decode(value); }
String BT::encodeValue(const String& value) { return base64Encode(value); }

void BT::handleRead(const String& characteristic) {
  if (characteristic == LEFT_STATUS_UUID) sendValue(LEFT_STATUS_UUID, String(leftStatus), true);
  else if (characteristic == RIGHT_STATUS_UUID) sendValue(RIGHT_STATUS_UUID, String(rightStatus), true);
  else if (characteristic == FIRMWARE_UUID) sendValue(FIRMWARE_UUID, FIRMWARE_VERSION, true);
  else if (characteristic == HEADLIGHT_MOTION_IN_UUID) sendValue(HEADLIGHT_MOTION_IN_UUID, String(ButtonHandler::leftMoveTime) + "-" + String(ButtonHandler::rightMoveTime), true);
  else if (characteristic == SOFTWARE_STATUS_CHAR_UUID) sendValue(SOFTWARE_STATUS_CHAR_UUID, otaInProgress ? "1" : "0", true);
  else if (characteristic == SWAP_ORIENTATION_UUID) sendValue(SWAP_ORIENTATION_UUID, Storage::getHeadlightOrientation() ? "1" : "0", true);
}

void BT::handleWrite(const String& characteristic, const String& value) {
  authTimer = millis();
  if (characteristic == PASSKEY_UUID) {
    if (auth_status == WAIT_CLAIM && value == "CLAIM") {
      char token[33];
      generateToken(token);
      Storage::setBond(token);
      sendValue(PASSKEY_UUID, token, false);
      auth_status = AUTHENTICATED;
    } else if (auth_status == WAIT_TOKEN && value == String(Storage::getBond().c_str())) {
      auth_status = AUTHENTICATED;
    } else {
      SerialBT.disconnect();
    }
    return;
  }
  if (auth_status != AUTHENTICATED) return;

  if (characteristic == HEADLIGHT_CHAR_UUID) queuedCommand = value.toInt();
  else if (characteristic == SLEEPY_EYE_UUID) sleepyEye(true, true);
  else if (characteristic == SYNC_UUID) sleepyReset(true, true);
  else if (characteristic == CUSTOM_COMMAND_UUID) {
    if (value == "loop") CommandHandler::custom_command_loop = true;
    else if (value.length() == 1) ButtonHandler::setCustomCommandActive(value == "1");
    else queuedCustomCommand = value.c_str();
  } else if (characteristic == HEADLIGHT_MOVEMENT_DELAY_UUID) {
    headlightMultiplier = value.toDouble();
    Storage::setHeadlightMulti(headlightMultiplier);
  } else if (characteristic == HEADLIGHT_BYPASS_UUID) {
    bypassHeadlightOverride = value == "1";
    Storage::setHeadlightBypass(bypassHeadlightOverride);
  } else if (characteristic == SWAP_ORIENTATION_UUID) {
    Storage::setHeadlightOrientation(value == "1");
  } else if (characteristic == UNPAIR_UUID) {
    Storage::resetBond();
    SerialBT.disconnect();
  } else if (characteristic == RESET_UUID) {
    Storage::reset();
    leftWink(); setAllOff(); rightWink(); setAllOff(); bothBlink(); setAllOff();
    SerialBT.disconnect();
  } else if (characteristic == CUSTOM_BUTTON_UPDATE_UUID) {
    if (value == "enable") Storage::setCustomOEMButtonStatus(true);
    else if (value == "disable") Storage::setCustomOEMButtonStatus(false);
    else if (value == "delay") customButtonUpdateState = 3;
    else if (customButtonUpdateState == 0) { customButtonIndex = value.toInt(); customButtonUpdateState = 1; }
    else if (customButtonUpdateState == 1) { Storage::setCustomButtonPressArray(customButtonIndex, string(value.c_str())); customButtonUpdateState = 2; }
    else if (customButtonUpdateState == 2) { Storage::setCustomButtonPressLoop(customButtonIndex, value == "1"); customButtonUpdateState = 0; }
    else { Storage::setDelay(value.toInt()); customButtonUpdateState = 0; }
  } else if (characteristic == OTA_UUID) {
    if (value == "START") { otaInProgress = true; otaTotal = otaWritten = 0; sendValue(SOFTWARE_STATUS_CHAR_UUID, "1", false); }
    else if (otaInProgress && otaTotal == 0) { otaTotal = value.toInt(); Update.begin(otaTotal, U_FLASH); }
    else if (otaInProgress && value == "DONE") { otaInProgress = false; if (otaWritten == otaTotal && Update.end(true)) { sendValue(SOFTWARE_STATUS_CHAR_UUID, "7", false); otaUpdateRestartQueued = true; updateRestartTimer = millis(); } else { Update.abort(); sendValue(SOFTWARE_STATUS_CHAR_UUID, "4", false); } }
    else if (otaInProgress) { size_t written = Update.write(reinterpret_cast<uint8_t*>(const_cast<char*>(value.c_str())), value.length()); otaWritten += written; sendValue(SOFTWARE_UPDATING_CHAR_UUID, String((otaWritten * 100) / max((size_t)1, otaTotal)), false); }
  }
}

void BT::updateHeadlightChars() {
  sendValue(LEFT_STATUS_UUID, String(leftStatus), false);
  sendValue(RIGHT_STATUS_UUID, String(rightStatus), false);
}

void BT::setMotionInValue(string value) { sendValue(HEADLIGHT_MOTION_IN_UUID, value.c_str(), false); }
void BT::setBusy(bool busy) { sendValue(BUSY_CHAR_UUID, busy ? "1" : "0", false); }
void BT::setFirmwareUpdateStatus(string status) { sendValue(SOFTWARE_STATUS_CHAR_UUID, status.c_str(), false); }
void BT::setFirmwarePercent(string value) { sendValue(SOFTWARE_UPDATING_CHAR_UUID, value.c_str(), false); }
