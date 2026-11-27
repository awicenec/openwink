# Bluetooth Connection - Code Changes

## Overview
Enhanced Bluetooth Classic connection debugging with detailed error logging and auto-pairing support.

## Modified Files

### 1. `Providers/ClassicConnectionProvider.tsx`

**Function: `connectToDevice()`**
- Added detailed error logging with error message extraction
- Now catches and logs actual error from connection attempt
- Error format: `Connection error: [message]`

**Function: `setupConnection()`**
- Added step-by-step progress logging:
  - `[Classic] Setting up connection monitoring...`
  - `[Classic] Sending auth...`
  - `[Classic] Writing initial settings...`
  - `[Classic] Reading initial values...`
  - `[Classic] Connection setup complete!`
- Added detailed error logging with full error object

### 2. `helper/ClassicBluetooth.ts`

**Class: `ClassicManager`**

**New Method: `pairDevice(deviceId: string)`**
- Attempts to pair device before connection
- Logs success or failure
- Non-fatal - doesn't throw if already paired

**Modified Method: `connectToDevice(deviceId: string)`**
- Added logging at start: `[ClassicManager] Attempting to connect to...`
- Checks if device is bonded: `[ClassicManager] Device ... bonded: true/false`
- Calls `pairDevice()` if not bonded
- Logs on success: `[ClassicManager] Successfully connected to...`
- Logs on failure with actual error message

**Modified Method: `startDeviceScan()`**
- Logs found device count: `[ClassicManager] Found X devices during scan`
- Logs each device: `[ClassicManager] Device: [name] ([address])`
- Logs scan errors with details

## Log Output Examples

### Successful Connection Flow
```
[ClassicManager] Found 2 devices during scan
[ClassicManager] Device: OpenWink (AA:BB:CC:DD:EE:FF)
[ClassicManager] Device: Other Device (11:22:33:44:55:66)
Connecting to device AA:BB:CC:DD:EE:FF
[ClassicManager] Attempting to connect to AA:BB:CC:DD:EE:FF
[ClassicManager] Device AA:BB:CC:DD:EE:FF bonded: true
[ClassicManager] Successfully connected to AA:BB:CC:DD:EE:FF
[Classic] Setting up connection monitoring...
[Classic] Sending auth...
[Classic] Writing initial settings...
[Classic] Reading initial values...
[Classic] Connection setup complete!
Connected
Successfully connected to module.
```

### Failed Connection - Device Not Bonded
```
[ClassicManager] Attempting to connect to AA:BB:CC:DD:EE:FF
[ClassicManager] Device AA:BB:CC:DD:EE:FF bonded: false
[ClassicManager] Attempting to pair device AA:BB:CC:DD:EE:FF
[ClassicManager] Pairing failed for AA:BB:CC:DD:EE:FF: [pairing error]
[ClassicManager] Connection failed for AA:BB:CC:DD:EE:FF: Device not bonded
Connection error: Device not bonded
Connection Failed
Could not connect to module. Please try again.
```

### Failed Connection - Socket Error
```
[ClassicManager] Attempting to connect to AA:BB:CC:DD:EE:FF
[ClassicManager] Device AA:BB:CC:DD:EE:FF bonded: true
[ClassicManager] Connection failed for AA:BB:CC:DD:EE:FF: IOException: Connection refused
Connection error: IOException: Connection refused
Connection Failed
Could not connect to module. Please try again.
```

## Diagnostic Workflow

1. **Device Scanning** - See which devices are found
   ```
   [ClassicManager] Device: OpenWink (AA:BB:CC:DD:EE:FF)
   ```

2. **Bonding Check** - Verify device is paired
   ```
   [ClassicManager] Device AA:BB:CC:DD:EE:FF bonded: true
   ```

3. **Auto-Pairing** - If needed, device is paired
   ```
   [ClassicManager] Attempting to pair device AA:BB:CC:DD:EE:FF
   ```

4. **Connection Attempt** - Try to connect
   ```
   [ClassicManager] Attempting to connect to AA:BB:CC:DD:EE:FF
   [ClassicManager] Successfully connected to AA:BB:CC:DD:EE:FF
   ```

5. **Connection Setup** - Initialize communication
   ```
   [Classic] Setting up connection monitoring...
   [Classic] Sending auth...
   ```

6. **Success or Failure**
   ```
   [Classic] Connection setup complete!
   ```
   OR
   ```
   [Classic] Error setting up connection: [specific error]
   ```

## Debugging Tips

### To see only Bluetooth logs:
```bash
npm start 2>&1 | grep -E "\[Classic\]|\[ClassicManager\]"
```

### To see native Android Bluetooth logs:
```bash
adb logcat | grep -i bluetooth
```

### To see all app logs related to connection:
```bash
adb logcat | grep -E "openwink|BLE|Bluetooth|reactnative"
```

## Error Message Reference

| Error | Meaning |
|-------|---------|
| "Device not bonded" | Device needs to be paired in Android settings |
| "Connection refused" | MCU not accepting connections / not in listen mode |
| "IOException: socket broken" | Connection lost unexpectedly |
| "Timeout" | Device not responding within expected time |
| "No data received" | Connected but MCU not sending expected messages |
| "Auth failed" | Passkey incorrect or MCU not recognizing CLAIM |

## Next Phase Improvements (If Needed)

After seeing actual error messages, we can:
- [ ] Add retry logic with exponential backoff
- [ ] Add configurable connection timeout
- [ ] Add SPP UUID verification
- [ ] Add socket creation logging
- [ ] Add firmware version detection
- [ ] Add connection stability monitoring
