#pragma once

#include <cstdint>

class LightSimulator {
public:
  struct Pins {
    int up;
    int down;
    int feedback;
  };

  enum class Side {
    Left,
    Right,
  };

  void configure(Pins leftPins, Pins rightPins, uint32_t leftTravelMs,
                 uint32_t rightTravelMs);
  void writeOutput(int pin, bool high, uint32_t nowMs);
  bool readFeedback(int pin, uint32_t nowMs);
  uint16_t positionPermille(Side side, uint32_t nowMs);

private:
  struct Light {
    Pins pins = {-1, -1, -1};
    uint32_t fullTravelMs = 1;
    uint32_t movementStartedAt = 0;
    uint32_t movementDurationMs = 0;
    uint16_t position = 0;
    uint16_t movementStartPosition = 0;
    uint16_t targetPosition = 0;
    int commandDirection = 0;
    bool upOutputHigh = false;
    bool downOutputHigh = false;
    bool moving = false;
  };

  Light left_;
  Light right_;

  static void advance(Light& light, uint32_t nowMs);
  static int direction(const Light& light);
  static void startMovement(Light& light, int direction, uint32_t nowMs);
  Light* findOutput(int pin);
  Light* findFeedback(int pin);
  Light& getSide(Side side);
};
