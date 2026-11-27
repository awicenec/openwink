# Quick Bluetooth Test & Debug Reference Card

## 🚀 Fast Track - 3 Minutes to Diagnosis

### Step 1: Build (5 min)
```bash
cd openwink-app
eas build --profile development --platform android
# Wait for build to complete
```

### Step 2: Install (2 min)
- Open Expo Go / Dev Client on device
- Scan QR code from build output
- Wait for app to load

### Step 3: Debug (5 min)
```bash
# Terminal 1: Watch app logs
cd openwink-app
npm start

# Terminal 2 (new window): Watch Android logs  
adb logcat | grep -E "\[Classic\]|\[ClassicManager\]|Bluetooth"

# Terminal 3 (new window): Optional - full Android logs
adb logcat
```

### Step 4: Test
1. Click "Scan for Module"
2. Watch Terminal 1 and 2 for logs
3. When connection fails, copy the error message
4. Send us the full error output

---

## 📱 What You'll See

### ✅ Device Found
```
[ClassicManager] Found 1 devices during scan
[ClassicManager] Device: OpenWink (AB:CD:EF:12:34:56)
```

### ✅ Connected
```
[ClassicManager] Successfully connected to AB:CD:EF:12:34:56
[Classic] Setting up connection monitoring...
[Classic] Connection setup complete!
Connected
Successfully connected to module.
```

### ❌ Connection Failed
```
[ClassicManager] Connection failed for AB:CD:EF:12:34:56: [ERROR]
Connection error: [ERROR MESSAGE]
Connection Failed
```

---

## 🔍 Quick Checks Before Testing

- [ ] MCU is powered on
- [ ] MCU is within 10 meters
- [ ] Android Bluetooth is ON
- [ ] App permissions granted (Location, Bluetooth, Bluetooth Connect/Scan)
- [ ] Device NOT already paired in Android Settings (optional but helps)

---

## 🛠️ Common Issues & Quick Fixes

| Issue | Quick Fix |
|-------|-----------|
| Device not found | Restart MCU, move closer, check Bluetooth ON |
| Connection refused | Restart MCU, check if it's in listen mode |
| Device not bonded | Pair in Android Settings first OR app will auto-pair |
| Connects then disconnects | Check if passkey is correct |
| Timeout | Move closer, check MCU is responding |

---

## 📋 Info to Share When Reporting Issues

When connection fails, please provide:

1. **Error message from Terminal 1:**
   ```
   Connection error: [copy this]
   ```

2. **Error from [ClassicManager]:**
   ```
   [ClassicManager] Connection failed: [copy this]
   ```

3. **Device info:**
   - MCU model: _______________
   - MCU firmware version (if known): _______________
   - Android version on phone: _______________

4. **What was tried:**
   - [ ] Restarted MCU
   - [ ] Restarted app
   - [ ] Moved closer
   - [ ] Tried pairing in settings first

---

## 🎯 Success Criteria

Connection should work if:
1. Device is found in scan
2. No error message on connection attempt
3. Toast says "Successfully connected"
4. App shows "Connected" state

---

## 💡 Pro Tips

**To see ONLY Bluetooth logs** (no other noise):
```bash
npm start 2>&1 | grep -E "\[Classic\]|\[ClassicManager\]"
```

**To save full log to file** (for detailed analysis):
```bash
adb logcat > /tmp/bt_logs.txt &
# [do your test]
# Ctrl+C to stop, then send /tmp/bt_logs.txt
```

**To see device was found** (even if connection fails):
```bash
npm start 2>&1 | grep "Device:"
```

**To check if bonding is the issue**:
```bash
adb logcat | grep -A1 "Device.*bonded"
```

---

## 🔄 Process Flow Diagram

```
Tap Scan
  ↓
[ClassicManager] startDiscovery() 
  ↓
[ClassicManager] Found X devices
  ↓
Device: OpenWink (AB:CD:EF...)
  ↓
Tap Connect
  ↓
[ClassicManager] connectToDevice()
  ├─ Check if bonded
  ├─ Pair if needed
  ├─ Create RFCOMM socket to SPP UUID
  │  00001101-0000-1000-8000-00805F9B34FB
  └─ Open socket
      ↓
      ✅ Connected OR ❌ Error: [reason]
      ↓
[Classic] setupConnection()
  ├─ Start monitoring
  ├─ Send auth (passkey or CLAIM)
  ├─ Write settings
  └─ Read values
      ↓
      ✅ Ready OR ❌ Error: [reason]
```

---

**Ready? Build, test, and share the error output!** 🚀
