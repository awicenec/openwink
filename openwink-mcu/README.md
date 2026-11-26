<div align="center">

# Open Wink Module

This directory contains the firmware for the OpenWink receiver module. The module installs between the NA Miata/MX-5 headlight connectors and provides Bluetooth Classic SPP control, headlight command execution, OEM retractor button actions, auxiliary button inputs, persistent settings, movement timing, and module status reporting.

Please keep in mind, this directory is highly volatile. See [issue #14](https://github.com/seasaltsaige/openwink/issues/14) for more information.

[![C++](https://img.shields.io/badge/c++-%2300599C.svg?style=for-the-badge&logo=c%2B%2B&logoColor=white)](https://cplusplus.com/)
[![Espressif](https://img.shields.io/badge/espressif-E7352C.svg?style=for-the-badge&logo=espressif&logoColor=white)](https://www.espressif.com/)
[![Bluetooth Classic](https://img.shields.io/badge/Bluetooth_Classic-0082FC.svg?style=for-the-badge&logo=Bluetooth&logoColor=white)](https://www.bluetooth.com/learn-about-bluetooth/tech-overview/)
</div>

## Getting Started
The firmware is built with [PlatformIO](https://platformio.org/). Open this directory as the PlatformIO project and use a classic ESP32 board (the configuration targets `esp32dev`). Do not use an ESP32-S2, ESP32-S3, or ESP32-C3 because those variants do not provide Bluetooth Classic SPP.

Compile the firmware with:

```bash
pio run
```

Connect the module and upload it:

```bash
pio run -t upload
```

If PlatformIO cannot select the correct serial port, list available ports and pass the desired port with `--upload-port`:

```bash
pio device list
pio run -t upload --upload-port /dev/ttyUSB0
```

Open the serial monitor at 115200 baud with:

```bash
pio device monitor
```

The firmware uses the `BluetoothSerial` library included with the ESP32 Arduino framework. Pair the module in the operating system Bluetooth settings before connecting from the Android app. The module advertises as `OpenWink` and communicates over SPP using newline-delimited frames.

## Light Simulation and Tests

The simulator firmware uses `pio run -e esp32dev-sim`. It emulates left/right light travel and feedback without driving the headlight output pins, so the MCU can be exercised without the lights connected. Bluetooth and the OEM/auxiliary inputs remain active. The default `esp32dev` environment continues to use physical light outputs and feedback.

Run the host-side simulator tests from the repository root:

```bash
cmake -S tests/light-simulator -B /tmp/openwink-light-simulator-tests
cmake --build /tmp/openwink-light-simulator-tests
ctest --test-dir /tmp/openwink-light-simulator-tests --output-on-failure
```

The tests cover proportional position updates, independent left/right travel and feedback, stopping on conflicting outputs, stopping and reversing from a partial position, zero configured travel time, and `millis()` counter wraparound.

Build the simulator firmware from this directory with:

```bash
pio run -e esp32dev-sim
```

## About the Code

This firmware is responsible for the low-level behavior of the OpenWink module. It receives commands from the controller app over Bluetooth Classic SPP, controls the headlight outputs, monitors button inputs, stores module settings, and reports module/headlight state back to the app.

Current module capabilities include:

- **Bluetooth Classic Communication**: Communicates with the OpenWink controller app using Bluetooth Classic SPP.
- **Pairing Security**: Generates and uses a pairing key so only the paired app/device can reconnect to the module.
- **Default Headlight Actions**: Supports left/right/both up, down, wink, blink, wave, and sleepy-eye behavior.
- **Command Execution**: Runs commands received from the app, OEM retractor button, or auxiliary button inputs.
- **Custom Command Support**: Executes app-defined command sequences and supports looping behavior where configured.
- **OEM Retractor Button Handling**: Supports custom multi-press actions from the factory retractor button.
- **Auxiliary Button Inputs**: Supports additional physical button inputs with configurable actions, button type behavior, and macro looping.
- **Headlight Bypass Behavior**: Supports configurable bypass behavior for allowing custom button actions while headlights are on.
- **Headlight Perspective**: Supports swapped left/right behavior for driver-side or outside-car perspective.
- **Wave Delay Timing**: Stores and applies configurable timing between left and right headlight actuation.
- **Press Interval Timing**: Stores and applies configurable timing for detecting sequential button presses.
- **Sleepy Eye Positioning**: Stores and applies sleepy-eye configuration for each headlight.
- **Headlight Position Reporting**: Reports current left and right headlight position state to the controller app.
- **Movement Timing**: Tracks left and right headlight movement times, which can be used to monitor motor behavior and spot potential mechanical or electrical issues over time.
- **Persistent Storage**: Saves module settings so configuration survives power loss.
- **OTA Update Support**: Supports firmware update behavior used by the controller app and update server.
- **Module Sleep/Recovery Behavior**: Provides module-level behavior for app-driven sleep, reset, and recovery workflows where supported.

This code base is split up into multiple files to separate functionality and allow reuse throughout the project.

`openwink-mcu.ino` is the main entry point of the program, initializing and starting the firmware components that work together.

`constants.cpp/h` contains constants and definitions that get used throughout the project files.

`BT.cpp/h` contains code which initializes and starts corresponding BT services and characteristics.

`BTCallbacks.h` contains shared firmware state declarations used by the Classic transport and command handlers.

`ButtonHandler.cpp/h` contains code which handles interactions with the OEM retractor button, including default behavior, custom actions, press timing, and looping behavior.

`AuxHandler.cpp/h` contains code which handles additional auxiliary button inputs, including configured actions, momentary/latching behavior, and macro looping.

`CommandHandler.cpp/h` contains command parsing and command dispatch behavior for actions received from the app, OEM retractor button, or auxiliary button inputs.

`MainFunctions.cpp/h` contains main headlight action functions which get reused throughout the code base. These are functions which define specific headlight movement actions.

`Storage.cpp/h` contains code which initiates and provides storage options to save settings in the case the module loses power completely.

## Acknowledgements

- Project originally inspired by [MX-5 Tech Wink Mod](https://mx5tech.co.uk/wink-sleepy-eye-mod) and [instructables tutorial](https://www.instructables.com/Popup-headlight-wink-with-arduino-and-relay-board-/).
- Special thanks to [pyroxenes](https://github.com/pyroxenes/) for creating and assembling the custom circuit board this project utilizes.
