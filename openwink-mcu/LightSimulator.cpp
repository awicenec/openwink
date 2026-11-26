#include "LightSimulator.h"

namespace {
uint32_t positiveDuration(uint32_t duration) {
  return duration == 0 ? 1 : duration;
}

uint32_t distance(uint16_t from, uint16_t to) {
  return from > to ? from - to : to - from;
}
}  // namespace

void LightSimulator::configure(Pins leftPins, Pins rightPins,
                               uint32_t leftTravelMs,
                               uint32_t rightTravelMs) {
  left_.pins = leftPins;
  right_.pins = rightPins;
  left_.fullTravelMs = positiveDuration(leftTravelMs);
  right_.fullTravelMs = positiveDuration(rightTravelMs);
}

void LightSimulator::writeOutput(int pin, bool high, uint32_t nowMs) {
  Light* light = findOutput(pin);
  if (light == nullptr) return;

  advance(*light, nowMs);
  const int previousDirection = light->commandDirection;

  if (pin == light->pins.up) {
    light->upOutputHigh = high;
  } else {
    light->downOutputHigh = high;
  }

  const int nextDirection = direction(*light);
  if (nextDirection == previousDirection) return;

  light->commandDirection = nextDirection;
  if (nextDirection == 0) {
    light->moving = false;
    return;
  }

  startMovement(*light, nextDirection, nowMs);
}

bool LightSimulator::readFeedback(int pin, uint32_t nowMs) {
  Light* light = findFeedback(pin);
  if (light == nullptr) return false;
  advance(*light, nowMs);
  return light->moving;
}

uint16_t LightSimulator::positionPermille(Side side, uint32_t nowMs) {
  Light& light = getSide(side);
  advance(light, nowMs);
  return light.position;
}

void LightSimulator::advance(Light& light, uint32_t nowMs) {
  if (!light.moving) return;

  const uint32_t elapsedMs = nowMs - light.movementStartedAt;
  if (elapsedMs >= light.movementDurationMs) {
    light.position = light.targetPosition;
    light.moving = false;
    return;
  }

  const uint32_t travelDistance =
      distance(light.movementStartPosition, light.targetPosition);
  const uint32_t progressed = static_cast<uint32_t>(
      (static_cast<uint64_t>(travelDistance) * elapsedMs) /
      light.movementDurationMs);

  if (light.targetPosition > light.movementStartPosition) {
    light.position =
        static_cast<uint16_t>(light.movementStartPosition + progressed);
  } else {
    light.position =
        static_cast<uint16_t>(light.movementStartPosition - progressed);
  }
}

int LightSimulator::direction(const Light& light) {
  if (light.upOutputHigh == light.downOutputHigh) return 0;
  return light.upOutputHigh ? 1 : -1;
}

void LightSimulator::startMovement(Light& light, int movementDirection,
                                   uint32_t nowMs) {
  light.movementStartPosition = light.position;
  light.targetPosition = movementDirection > 0 ? 1000 : 0;
  light.movementStartedAt = nowMs;

  const uint32_t travelDistance =
      distance(light.movementStartPosition, light.targetPosition);
  if (travelDistance == 0) {
    light.movementDurationMs = 0;
    light.moving = false;
    return;
  }

  const uint64_t scaledDuration =
      static_cast<uint64_t>(light.fullTravelMs) * travelDistance;
  light.movementDurationMs =
      static_cast<uint32_t>((scaledDuration + 999) / 1000);
  light.moving = true;
}

LightSimulator::Light* LightSimulator::findOutput(int pin) {
  if (pin == left_.pins.up || pin == left_.pins.down) return &left_;
  if (pin == right_.pins.up || pin == right_.pins.down) return &right_;
  return nullptr;
}

LightSimulator::Light* LightSimulator::findFeedback(int pin) {
  if (pin == left_.pins.feedback) return &left_;
  if (pin == right_.pins.feedback) return &right_;
  return nullptr;
}

LightSimulator::Light& LightSimulator::getSide(Side side) {
  return side == Side::Left ? left_ : right_;
}
