# Bluetooth Connection Debugging - Next Steps

## Changes Made

We've added comprehensive error logging to help diagnose why the connection is failing:

### Files Modified:
1. **openwink-app/Providers/ClassicConnectionProvider.tsx**
   - Added detailed logging in `connectToDevice()` - now logs actual error messages
   - Added detailed logging in `setupConnection()` - shows each setup step

2. **openwink-app/helper/ClassicBluetooth.ts**
   - Added logging in `connectToDevice()` - shows connection attempts and failures
   - Added bonded device checking
   - Added device scan logging - shows all devices found

## What to Do Now

1. **Rebuild the dev client:**
   ```bash
   eas build --profile development --platform android
   ```

2. **Install on device** and launch via Expo dev client

3. **Try to connect** while watching logs:
   - Terminal 1: `npm start` (watch for [Classic] and [ClassicManager] logs)
   - Terminal 2: `adb logcat | grep -E "\[Classic\]|\[ClassicManager\]|Bluetooth"` (native logs)

4. **Share the error message** when connection fails

## Expected Error Messages & What They Mean

| Error | Likely Cause |
|-------|--------------|
| "Connection refused" | MCU not listening, or not advertising SPP UUID |
| "Device not bonded" | Device not paired in Android settings |
| "Socket creation failed" | Native socket error, likely firmware issue |
| "No data from device" / Timeout | Device found but not responding |
| "Auth failed" | Passkey mismatch or MCU not recognizing CLAIM |

## Quick Diagnostic Checklist

- [ ] Is the MCU powered on?
- [ ] Is the MCU within range?
- [ ] Can you see it in Android Bluetooth settings?
- [ ] Is it paired in Android settings?
- [ ] Are Bluetooth permissions granted in app?
- [ ] Does the app scan detect the device?
- [ ] What exact error do you see when connection fails?

## Possible Quick Fixes

**If device isn't being found:**
- Unpair and repair in Android settings
- Restart app
- Restart MCU

**If device is found but won't connect:**
- Ensure MCU is in connection-listening mode
- Check MCU firmware - should advertise SPP profile
- Try connecting from Android settings first to test BT stack

**If it connects then immediately disconnects:**
- Check passkey/CLAIM handshake logic
- Verify MCU recognizes the auth message format

Ready to test? Let's get those error logs!
