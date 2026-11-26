#include "HeadlightIO.h"

#include <Arduino.h>

#include "ButtonHandler.h"
#include "constants.h"

#ifdef OPENWINK_LIGHT_SIMULATOR
#include "LightSimulator.h"

#include <freertos/FreeRTOS.h>

namespace {
LightSimulator simulator;
portMUX_TYPE simulatorMux = portMUX_INITIALIZER_UNLOCKED;

void configureSimulator() {
  simulator.configure(
      {OUT_PIN_LEFT_UP, OUT_PIN_LEFT_DOWN, OEM_HEADLIGHT_STATUS_LEFT},
      {OUT_PIN_RIGHT_UP, OUT_PIN_RIGHT_DOWN, OEM_HEADLIGHT_STATUS_RIGHT},
      ButtonHandler::leftMoveTime > 0
          ? static_cast<uint32_t>(ButtonHandler::leftMoveTime)
          : 1,
      ButtonHandler::rightMoveTime > 0
          ? static_cast<uint32_t>(ButtonHandler::rightMoveTime)
          : 1);
}
}  // namespace
#endif

namespace HeadlightIO {
void write(int pin, int value) {
#ifdef OPENWINK_LIGHT_SIMULATOR
  const uint32_t nowMs = millis();
  portENTER_CRITICAL(&simulatorMux);
  configureSimulator();
  simulator.writeOutput(pin, value == HIGH, nowMs);
  portEXIT_CRITICAL(&simulatorMux);
#else
  ::digitalWrite(pin, value);
#endif
}

int readFeedback(int pin) {
#ifdef OPENWINK_LIGHT_SIMULATOR
  const uint32_t nowMs = millis();
  portENTER_CRITICAL(&simulatorMux);
  configureSimulator();
  const bool moving = simulator.readFeedback(pin, nowMs);
  portEXIT_CRITICAL(&simulatorMux);
  return moving ? HIGH : LOW;
#else
  return ::digitalRead(pin);
#endif
}
}  // namespace HeadlightIO
