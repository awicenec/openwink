#include "esp_mac.h"
#include <Arduino.h>
#include <string.h>

#include "AuxHandler.h"
#include "ButtonHandler.h"
#include "CommandHandler.h"
#include "MainFunctions.h"
#include "Storage.h"
#include "constants.h"
#include "BT.h"
#include "BTCallbacks.h"

using namespace std;

void motionInMonitorTask(void *params);

void setup() {
  Serial.begin(115200);

  // Variable to store the MAC address
  uint8_t baseMac[6];

  esp_read_mac(baseMac, ESP_MAC_BT);
  Serial.print("Bluetooth MAC: ");
  for (int i = 0; i < 5; i++) {
    Serial.printf("%02X:", baseMac[i]);
  }
  Serial.printf("%02X\n", baseMac[5]);

  ButtonHandler::setupGPIO();
  AuxHandler::setupAuxGPIO();
  ButtonHandler::init();

  ButtonHandler::readOnWakeup();

  BT::init("OpenWink");

  ButtonHandler::readOnWakeup();
  Storage::begin("oem-store");
  Storage::getFromStorage();
  esp_sleep_disable_wakeup_source(ESP_SLEEP_WAKEUP_ALL);
  setCpuFrequencyMhz(80);
  ButtonHandler::readOnWakeup();
  esp_sleep_enable_timer_wakeup(sleepTime_us);

  printf("Firmware version %s\n", FIRMWARE_VERSION);
  ButtonHandler::readOnWakeup();
  BT::start();

  ButtonHandler::readWakeUpReason();
  ButtonHandler::readOnWakeup();

  if (AuxHandler::getAuxStatus()) {
    AuxHandler::auxReadWakeup();
    AuxHandler::readWakeupReason();
  }

  xTaskCreate(motionInMonitorTask, "MONITOR", 4096, NULL, 1, NULL);
}

void motionInMonitorTask(void *params) {
  for (;;) {
    ButtonHandler::loopLeftMonitor();
    ButtonHandler::loopRightMonitor();
    vTaskDelay(pdMS_TO_TICKS(2.5));
  }
}

void loop() {

  BT::loop();

  if (otaUpdateRestartQueued && millis() > (updateRestartTimer + 3000))
    ESP.restart();

  if (queuedCommand != -1) {
    // handle sent command
    CommandHandler::handleQueuedCommand();
  }
  if (queuedCustomCommand != "")
    CommandHandler::handleQueuedCustomCommand();

  ButtonHandler::loopButtonHandler();

  if (AuxHandler::getAuxStatus())
    AuxHandler::loopAuxHandler();

  ButtonHandler::updateButtonSleep();
}