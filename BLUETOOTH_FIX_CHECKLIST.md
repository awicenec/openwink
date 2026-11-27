# Bluetooth Socket Timeout Fix - Build & Test Checklist

## ✅ Pre-Flight Checklist

Before starting, verify these prerequisites:

- [ ] MCU (ESP32) is powered on and in Bluetooth listen mode
- [ ] Android device has USB debugging enabled
- [ ] `adb` is accessible at `~/Android/Sdk/platform-tools/adb`
- [ ] Git repository is clean (no uncommitted changes you need to preserve)
- [ ] Network connection is stable for EAS build
- [ ] At least 2GB free disk space for builds

---

## 🔧 Step 1: Build MCU Firmware

**Time estimate: 5-10 minutes**

### 1.1 Navigate to MCU directory
```bash
cd /home/awicenec/git/openwink/openwink-mcu
```

### 1.2 Verify BT.cpp contains the fix
Run:
```bash
grep -n "wasConnected" BT.cpp
```

Expected output: Should show `static bool wasConnected = false;` around line 25

- [ ] Found `wasConnected` variable in BT.cpp

### 1.3 Connect ESP32 via USB
Plug ESP32 into computer via USB cable.

Verify detection:
```bash
ls -la /dev/ttyUSB* 2>/dev/null || echo "No USB device found"
```

Expected: Should show `/dev/ttyUSB0` or similar

- [ ] ESP32 detected on USB

### 1.4 Build and upload firmware
```bash
pio run -e esp32dev -t upload
```

Expected output:
```
Uploading .pio/build/esp32dev/firmware.bin
...
Hard resetting via RTS pin...
```

- [ ] Upload completed successfully
- [ ] No errors in output

### 1.5 Verify firmware running
Open serial monitor:
```bash
pio device monitor -b 115200
```

Look for boot messages. Press ESP32 reset button if needed.

Expected: Should see startup messages from MCU firmware

- [ ] Serial monitor shows MCU is running
- [ ] No errors in serial output

Exit monitor: Press `Ctrl+C` or use `Ctrl+]`

---

## 📱 Step 2: Build Android Development Client

**Time estimate: 15-20 minutes (mostly waiting)**

### 2.1 Navigate to app directory
```bash
cd /home/awicenec/git/openwink/openwink-app
```

### 2.2 Verify ClassicConnectionProvider.tsx contains the fix
Run:
```bash
grep -n "withRetry\|500\|exponential" Providers/ClassicConnectionProvider.tsx
```

Expected output: Should show retry logic and 500ms delay

- [ ] Found retry logic in ClassicConnectionProvider.tsx

### 2.3 Clean and install dependencies (if needed)
```bash
rm -rf node_modules .expo
npm install
```

Skip if you just built recently.

- [ ] Dependencies installed (or skipped)

### 2.4 Start EAS build
```bash
eas build --profile development --platform android
```

Expected prompts:
- EAS may ask for account/credentials
- Build should start and show progress

**Important:** Keep the terminal window open and watch for the build link.

- [ ] Build started successfully
- [ ] Build is in progress or queued

### 2.5 Wait for build to complete
The build takes 10-20 minutes. While waiting, you can:
- Review the code changes
- Read `BLUETOOTH_CHANGES.md` for technical details
- Prepare the Android device

Indicators of completion:
- EAS CLI shows a link to download the build
- Shows a QR code for Expo Go installation
- Returns to command prompt

- [ ] Build completed successfully
- [ ] Have the EAS download link or QR code

### 2.6 Save the build link
Copy the EAS link somewhere safe, e.g.:
```bash
# Example output
# Download link: https://eas.expo.dev/builds/xxx
# Or scan QR code in terminal output
```

- [ ] Saved EAS build link or took screenshot of QR code

---

## 📲 Step 3: Install Development Client on Android Device

**Time estimate: 5 minutes**

### 3.1 Prepare Android device
- [ ] Device is charged
- [ ] USB debugging is enabled (Settings > Developer Options > USB Debugging)
- [ ] Device has internet connection (WiFi or mobile data)

### 3.2 Install from EAS link

**Option A: Via QR Code (easiest)**
1. Run the EAS build command again or check email/account
2. Display QR code on computer screen
3. On Android device: Open camera or QR scanner
4. Tap the notification that appears
5. Tap "Open in Expo Go"
6. Wait for download and installation

- [ ] Installed via QR code, OR

**Option B: Via Direct Link**
1. On Android device, go to: `https://[your-eas-link]`
2. Tap download link
3. When prompted, tap "Open in Expo Go"
4. Wait for download and installation

- [ ] Installed via direct link

### 3.3 Verify installation
After installation, Expo Go should show:
- App name: "OpenWink" or project name
- Status: Ready to run
- Should NOT show any red error messages

- [ ] App installed in Expo Go
- [ ] No installation errors

---

## 🧪 Step 4: Test Connection

**Time estimate: 5-10 minutes**

### 4.1 Prepare for testing

Ensure:
- [ ] MCU is powered on and in range
- [ ] MCU's Bluetooth name is visible
- [ ] Android device is in same room as MCU
- [ ] Terminal is ready to capture logs

### 4.2 Start log capture in terminal
In a new terminal, run the automated log capture script:
```bash
bash /home/awicenec/git/openwink/CAPTURE_BT_LOGS.sh
```

Expected output:
```
Starting Bluetooth log capture...
Filtering for Bluetooth-related logs...
Logs will be saved to: /tmp/bt_logs_[timestamp].txt
```

Script will display logs in real-time and filter for Bluetooth messages.

- [ ] Log capture script running

### 4.3 Open app and attempt connection

On Android device:
1. Tap to open OpenWink app in Expo Go
2. Wait for app to load (10-30 seconds)
3. Tap "Scan for Module" or similar button
4. Wait for device list to appear
5. Tap on your MCU device (should see BT name)
6. Tap "Connect"

**Expected behavior:**
- Connection attempt starts
- In logs: See multiple retry attempts (normal)
- After 2-5 seconds: "[Classic] Connection setup complete!" appears
- App shows device is connected
- No "read failed" errors in logs

- [ ] Connection attempt started
- [ ] Watched logs for 10+ seconds

### 4.4 Check logs for success

In the terminal with log capture, look for:
```
[Classic] Connection setup complete!
```

This indicates successful connection. You should NOT see:
```
read failed, socket might closed or timeout, read ret: -1
```

If you see success messages:
- [ ] Success! No timeout errors
- [ ] Connection completed in reasonable time (< 5 seconds)

### 4.5 Test communication (optional)

If connection succeeded, try:
1. Tap "Get Status" or similar button
2. Wait 2-3 seconds
3. Should see device response (e.g., status display)

- [ ] (Optional) Device status displayed successfully

### 4.6 Stop log capture

In the terminal running `CAPTURE_BT_LOGS.sh`:
- Press `Ctrl+C` to stop
- Note the log file location printed

- [ ] Log capture stopped
- [ ] Log file saved

---

## ✅ Verification Checklist

After testing, verify these success criteria:

**Connection Success:**
- [ ] App connects to MCU without timeout errors
- [ ] Connection completes in < 5 seconds
- [ ] No "read failed" errors in logs
- [ ] Can send/receive data to MCU

**Log Quality:**
- [ ] Logs show "[Classic] Connection setup complete!"
- [ ] Multiple retry attempts visible (expected)
- [ ] Clear timestamp progression
- [ ] No Java exceptions in app logs

**Stability:**
- [ ] Can disconnect and reconnect successfully
- [ ] No crashes when connecting
- [ ] Device commands work after connection

---

## 🐛 Troubleshooting Guide

### Problem: "read failed, socket might closed or timeout"

**Still seeing timeout errors?**

1. **Check MCU firmware has the fix**
   ```bash
   cd /home/awicenec/git/openwink/openwink-mcu
   grep "wasConnected" BT.cpp
   ```
   Must show the variable. If not, BT.cpp wasn't updated. Rebuild with:
   ```bash
   pio run -e esp32dev -t upload
   ```

2. **Check MCU is sending greeting**
   - Open serial monitor: `pio device monitor -b 115200`
   - In app, attempt connection
   - Look for Bluetooth activity in serial output
   - Should see connection debug messages

3. **Verify socket timeout is not very short**
   - App retry logic should give 3 attempts
   - If all 3 fail, timeout is real issue
   - Try increasing delay in retry logic

### Problem: App won't install

**Can't install development client?**

1. Check EAS build succeeded
   ```bash
   eas build:list --platform android --limit 1
   ```

2. Try direct link instead of QR code

3. Clear Expo Go cache: Settings > Apps > Expo Go > Storage > Clear Cache

4. Reinstall Expo Go from Google Play Store

### Problem: "Cannot find native module 'ExpoDynamicAppIcon'"

**This should be fixed, but if it reappears:**

1. Rebuild with clean cache:
   ```bash
   cd /home/awicenec/git/openwink/openwink-app
   rm -rf node_modules .expo
   npm install
   eas build --profile development --platform android --clear-cache
   ```

2. This takes longer but fixes module resolution issues

### Problem: Can't connect to MCU but other devices work

**MCU connection specific issue?**

1. Restart MCU (power cycle)
2. Check Bluetooth is not disabled on MCU
3. Verify BT device name is correct in app
4. Check if any other app is connected to MCU (disconnect first)

### Problem: Logs are empty or no Bluetooth messages

**Not seeing any connection attempts?**

1. Verify adb is working:
   ```bash
   ~/Android/Sdk/platform-tools/adb devices
   ```
   Should show device in list.

2. Check USB debugging is enabled on device

3. Try reconnecting USB or restarting device

4. Run logs manually:
   ```bash
   ~/Android/Sdk/platform-tools/adb logcat | grep -i bluetooth
   ```

---

## 📊 Expected Log Output

### Success case:
```
[Classic] Connection attempt to device: ESP32_BT
[Classic] Socket connected, initializing...
[Classic] Sending auth message...
[Classic] Auth response received
[Classic] Connection setup complete!
[Classic] Ready for commands
```

### With retries (also success):
```
[Classic] Connection attempt to device: ESP32_BT
[ClassicManager] Socket read timeout, retrying (attempt 1/3)
[ClassicManager] Socket read timeout, retrying (attempt 2/3)
[Classic] Connection setup complete!
```

### Failure case (DO NOT WANT):
```
[Classic] Connection attempt to device: ESP32_BT
read failed, socket might closed or timeout, read ret: -1
[Classic] Connection failed
Error: Socket closed
```

---

## 🎯 Quick Success Test (5 minutes)

If you just want to verify the fix works quickly:

1. **Build MCU:** `cd openwink-mcu && pio run -e esp32dev -t upload`
2. **Build App:** `cd openwink-app && eas build --profile development --platform android`
3. **Install:** Use QR code from EAS build output
4. **Test:** Run `CAPTURE_BT_LOGS.sh`, then connect in app
5. **Verify:** Look for "Connection setup complete!" in logs

**Success = No timeout errors + Device connects in <5 seconds**

---

## 📝 Notes

- **Timeout delays:** 100ms, 200ms, 2000ms (exponential backoff). Adjust if needed.
- **MCU init delay:** 500ms after socket connect before auth. Provides safety margin.
- **Greeting message:** `N|READY|MQ==\n` sent by MCU on connection.
- **Backward compatible:** App works even if MCU firmware not updated (slower).

---

## 🎉 When Testing Complete

After successful testing:

1. **Document results:**
   ```bash
   cp /tmp/bt_logs_*.txt /home/awicenec/git/openwink/logs/successful_connection.log
   ```

2. **Commit changes:**
   ```bash
   cd /home/awicenec/git/openwink
   git add -A
   git commit -m "Fix Bluetooth socket timeout issue

   - MCU firmware sends greeting on new connection
   - Android app retries with exponential backoff
   - Prevents socket read timeout on first connection
   
   Fixes: Connection fails with 'read failed, socket might closed or timeout'
   
   Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
   ```

3. **Tag the fix:**
   ```bash
   git tag -a bluetooth-fixed -m "Bluetooth connection socket timeout fixed"
   git push origin bluetooth-fixed
   ```

---

## 📞 Support

If you encounter issues not covered here:

1. Check `BLUETOOTH_CHANGES.md` for code change details
2. Review `QUICK_BT_TEST.md` for quick reference
3. See `BLUETOOTH_TROUBLESHOOTING.md` for advanced issues

For detailed technical information, see:
- `docs/openwink-app/BLUETOOTH_CHANGES.md` - Full code changes with explanations
