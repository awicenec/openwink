#include "LightSimulator.h"

#include <exception>
#include <iostream>
#include <stdexcept>

namespace {
void require(bool condition, const char* message) {
  if (!condition) throw std::runtime_error(message);
}

LightSimulator createSimulator(uint32_t leftTravelMs = 1000,
                               uint32_t rightTravelMs = 800) {
  LightSimulator simulator;
  simulator.configure({1, 2, 3}, {4, 5, 6}, leftTravelMs, rightTravelMs);
  return simulator;
}

void testFullTravelRaisesAndClearsFeedback() {
  LightSimulator simulator = createSimulator();

  require(!simulator.readFeedback(3, 0), "idle light reported movement");
  simulator.writeOutput(1, true, 10);
  require(simulator.readFeedback(3, 10), "up command did not start movement");
  require(simulator.positionPermille(LightSimulator::Side::Left, 510) == 500,
          "light position did not advance proportionally");
  require(!simulator.readFeedback(3, 1010),
          "feedback stayed active after full travel");
  require(simulator.positionPermille(LightSimulator::Side::Left, 1010) == 1000,
          "light did not reach the raised endpoint");
}

void testLightsMoveIndependently() {
  LightSimulator simulator = createSimulator();

  simulator.writeOutput(1, true, 0);
  simulator.writeOutput(4, true, 0);

  require(simulator.readFeedback(3, 500), "left light stopped too early");
  require(!simulator.readFeedback(6, 800),
          "right light did not stop at its own travel time");
  require(simulator.positionPermille(LightSimulator::Side::Right, 800) == 1000,
          "right light did not reach its endpoint");
}

void testConflictingOutputsStopMovement() {
  LightSimulator simulator = createSimulator();

  simulator.writeOutput(1, true, 0);
  simulator.writeOutput(2, true, 300);
  require(!simulator.readFeedback(3, 300),
          "conflicting outputs did not stop movement");
  require(simulator.positionPermille(LightSimulator::Side::Left, 300) == 300,
          "conflicting outputs did not preserve the position");
}

void testStoppingAndReversingPreservesPosition() {
  LightSimulator simulator = createSimulator();

  simulator.writeOutput(1, true, 100);
  simulator.writeOutput(1, false, 400);
  require(!simulator.readFeedback(3, 400),
          "stopped light still reported movement");
  require(simulator.positionPermille(LightSimulator::Side::Left, 400) == 300,
          "stopping did not preserve the partial position");

  simulator.writeOutput(2, true, 400);
  require(simulator.readFeedback(3, 400),
          "reverse command did not start movement");
  require(!simulator.readFeedback(3, 700),
          "reverse movement did not finish at the expected time");
  require(simulator.positionPermille(LightSimulator::Side::Left, 700) == 0,
          "reverse movement did not return to the lowered endpoint");
}

void testZeroTravelTimeStillCompletes() {
  LightSimulator simulator = createSimulator(0, 0);

  simulator.writeOutput(1, true, 10);
  require(simulator.readFeedback(3, 10),
          "zero configured travel time did not start movement");
  require(!simulator.readFeedback(3, 11),
          "zero configured travel time did not complete");
  require(simulator.positionPermille(LightSimulator::Side::Left, 11) == 1000,
          "zero configured travel time did not reach the endpoint");
}

void testMillisWraparound() {
  LightSimulator simulator = createSimulator(100, 100);
  const uint32_t start = 0xFFFFFFCEu;

  simulator.writeOutput(1, true, start);
  require(simulator.readFeedback(3, 25),
          "millis wraparound ended movement early");
  require(simulator.positionPermille(LightSimulator::Side::Left, 25) == 750,
          "millis wraparound produced the wrong position");
  require(!simulator.readFeedback(3, 50),
          "millis wraparound did not complete movement");
}
}  // namespace

int main() {
  try {
    testFullTravelRaisesAndClearsFeedback();
    testLightsMoveIndependently();
    testConflictingOutputsStopMovement();
    testStoppingAndReversingPreservesPosition();
    testZeroTravelTimeStillCompletes();
    testMillisWraparound();
  } catch (const std::exception& error) {
    std::cerr << "Light simulator test failed: " << error.what() << '\n';
    return 1;
  }

  std::cout << "All light simulator tests passed.\n";
  return 0;
}
