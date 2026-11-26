# Building and Flashing the Module

The module firmware uses PlatformIO with the Arduino framework. Install [PlatformIO Core](https://docs.platformio.org/en/latest/core/installation/index.html) or the PlatformIO IDE extension for VS Code, then connect a classic ESP32 board over USB.

From the firmware project directory:

```bash
cd openwink-mcu
pio run
```

The build configuration targets the `esp32dev` board and requires Bluetooth Classic support. ESP32-S2, ESP32-S3, and ESP32-C3 boards are not compatible.

To flash the connected module:

```bash
pio run -t upload
```

If automatic serial-port selection fails, list ports and specify the module's port:

```bash
pio device list
pio run -t upload --upload-port /dev/ttyUSB0
```

To view serial output at 115200 baud:

```bash
pio device monitor
```

PlatformIO writes generated build files to `openwink-mcu/.pio/`.