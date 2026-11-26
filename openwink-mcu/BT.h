#pragma once

#include <Arduino.h>
#include <stdint.h>
#include <BluetoothSerial.h>
#include "constants.h"

#if !defined(CONFIG_IDF_TARGET_ESP32) || !CONFIG_IDF_TARGET_ESP32
#error "Bluetooth Classic SPP requires a classic ESP32 target. ESP32-S2, ESP32-S3, and ESP32-C3 support BT only; select an ESP32 board or restore the BT transport."
#endif

using namespace std;

enum AuthState { UNCLAIMED, WAIT_CLAIM, WAIT_TOKEN, AUTHENTICATED };
extern AuthState auth_status;
extern uint32_t authTimer;
extern bool otaUpdateRestartQueued;
extern unsigned long updateRestartTimer;
extern int queuedCommand;

extern int leftStatus;
extern int rightStatus;
extern BluetoothSerial SerialBT;

class BT {
private:
  static bool deviceConnected;
  static bool initialized;
  static String receiveBuffer;
  static void sendValue(const char* characteristic, const String& value, bool readResponse);
  static String decodeValue(const String& value);
  static String encodeValue(const String& value);
  static void handleWrite(const String& characteristic, const String& value);
  static void handleRead(const String& characteristic);

public:
  static void init(string deviceName);
  static void start();
  static void loop();
  static void updateHeadlightChars();
  static void setBusy(bool busy);
  static void setFirmwareUpdateStatus(string status);
  static void setFirmwarePercent(string stringPercentage);
  static void setMotionInValue(string value);
  static void setSwapStatus(bool swap) {
    sendValue(SWAP_ORIENTATION_UUID, swap ? "1" : "0", false);
  }
  static void setCustomStatus(int value) {
    sendValue(CUSTOM_COMMAND_UUID, value == 0 ? "0" : "1", false);
  }

  static bool getDeviceConnected() {
    return deviceConnected;
  }

  static void setDeviceConnected(bool deviceStatus) {
    deviceConnected = deviceStatus;
  }

  static void sendReset() {
    sendValue(RESET_UUID, "1", false);
  }
};
