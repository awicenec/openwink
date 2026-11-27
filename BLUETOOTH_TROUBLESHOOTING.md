# Bluetooth Connection Troubleshooting Guide

The app can now scan and find the BT device, but it fails to connect. This guide will help us diagnose the issue.

## What Was Changed

Enhanced error logging has been added to:
- `ClassicConnectionProvider.tsx` - Connection setup and state management
- `ClassicBluetooth.ts` - Device connection and scanning

## Steps to Diagnose the Issue

### 1. Run the Dev Server and Watch Console Logs

```bash
cd openwink-app
npm start
```

Watch the terminal output for `[Classic]`, `[ClassicManager]`, or `Connection error:` messages.

### 2. Use ADB to See Android Logs

In a separate terminal:

```bash
adb logcat | grep -E "\[Classic\]|\[ClassicManager\]|Bluetooth"
```

This will show:
- Native Bluetooth logs
- React Native errors
- Our custom [Classic] and [ClassicManager] logs

### 3. Try to Connect in the App

1. Open the app on your device
2. Tap "Scan for Module" 
3. Watch the console output as it:
   - Finds the device
   - Attempts to connect
   - Shows any errors

### 4. What to Look For

The console should show progression like:

```
[ClassicManager] Found X devices during scan
[ClassicManager] Device: OpenWink (AB:CD:EF:12:34:56)
Connecting to device AB:CD:EF:12:34:56
[ClassicManager] Attempting to connect to AB:CD:EF:12:34:56
[ClassicManager] Device AB:CD:EF:12:34:56 bonded: true/false
[ClassicManager] Successfully connected to AB:CD:EF:12:34:56
[Classic] Setting up connection monitoring...
[Classic] Sending auth...
[Classic] Writing initial settings...
[Classic] Reading initial values...
[Classic] Connection setup complete!
Connected
Successfully connected to module.
```

**If it fails**, you'll see an error like:

```
Connection error: [specific error message]
[ClassicManager] Connection failed for AB:CD:EF:12:34:56: [error details]
```

## Common Issues & Solutions

### Issue: "Device not bonded" or "Bond not ready"
**Solution**: The device needs to be paired in Android Settings first.
- Go to Android Settings → Connected devices → Pair new device
- Find "OpenWink" and pair it
- Try connecting in the app again

### Issue: "Socket creation failed" or "Connection refused"
**Solution**: The MCU might not be advertising the SPP (Serial Port Profile) UUID.
- Check the MCU firmware - it should advertise UUID `00001101-0000-1000-8000-00805F9B34FB`
- Try unplugging and replugging the MCU

### Issue: "Timeout" or "Device not found during connection"
**Solution**: The device was found but isn't responding to connection attempts.
- Check if the MCU is powered on
- Check if the MCU is in a listening state
- Try moving closer to the device

### Issue: "Connection established but then immediately disconnects"
**Solution**: The auth handshake is failing.
- Check if `getDevicePasskey()` is returning the correct value
- Ensure the MCU recognizes the passkey or "CLAIM" command

## Expected Behavior When Working

1. Device found in scan ✓
2. Attempting connection ✓
3. Rfcomm socket created with SPP UUID ✓
4. Connection established ✓
5. Auth message sent ("CLAIM" or passkey) ✓
6. Settings written ✓
7. Initial values read ✓
8. Toast shows "Successfully connected" ✓
9. App shows connected state ✓

## Please Report

Share the console output from both:
1. `npm start` terminal
2. `adb logcat` terminal

When trying to connect, so we can see exactly where it's failing.
