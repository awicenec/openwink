#pragma once

#include "BT.h"
#include <string>
#include <vector>

extern double headlightMultiplier;
extern bool otaUpdateRestartQueued;
extern unsigned long updateRestartTimer;
extern uint32_t authTimer;
extern enum AuthState auth_status;
extern std::vector<std::string> customButtonPressArray;
extern bool customButtonPressLoopArray[9];
extern int maxTimeBetween_ms;
extern bool customButtonStatusEnabled;
extern int queuedCommand;
extern std::string queuedCustomCommand;
