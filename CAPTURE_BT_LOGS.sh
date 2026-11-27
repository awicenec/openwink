#!/bin/bash

# Bluetooth Connection Testing & Log Capture Script
# This script monitors adb logcat for Bluetooth connection logs

export ADB="$HOME/Android/Sdk/platform-tools/adb"

echo "╔════════════════════════════════════════════════════════════════╗"
echo "║   OpenWink Bluetooth Connection Testing & Log Capture          ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

# Check if device is connected
if ! $ADB devices | grep -q "device$"; then
    echo "❌ ERROR: No Android device connected!"
    echo "Connect a device and try again."
    exit 1
fi

echo "✓ Device connected"
echo ""

# Clear logcat buffer
echo "Clearing logcat buffer..."
$ADB logcat -c
sleep 1

# Create output directory
LOG_DIR="/tmp/openwink_bt_logs"
mkdir -p "$LOG_DIR"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
LOG_FILE="$LOG_DIR/bt_test_${TIMESTAMP}.log"

echo "📋 Capturing logs to: $LOG_FILE"
echo ""
echo "INSTRUCTIONS:"
echo "1. Watch this console for connection attempts"
echo "2. In the app on your device: tap 'Scan for Module'"
echo "3. Wait for devices to appear"
echo "4. Tap the OpenWink device to connect"
echo "5. Watch the logs below for errors"
echo ""
echo "Press Ctrl+C when done capturing (or after 2 minutes)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Start capturing in background
{
    # Full log for analysis
    $ADB logcat "*:V" 2>&1 | tee "$LOG_FILE"
} &

LOGCAT_PID=$!

# Display filtered output in foreground for real-time viewing
$ADB logcat "*:V" 2>&1 | grep -E "\[BLE\]|\[ClassicManager\]|BluetoothAdapter|BluetoothSocket|RFCOMM|openwink" --line-buffered

# Clean up
kill $LOGCAT_PID 2>/dev/null

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✓ Log capture complete!"
echo ""
echo "📊 Analysis:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Count key events
if [ -f "$LOG_FILE" ]; then
    echo "Event Summary:"
    echo ""
    
    BLE_LOGS=$(grep -c "\[BLE\]" "$LOG_FILE" || echo 0)
    CLASSIC_LOGS=$(grep -c "\[ClassicManager\]" "$LOG_FILE" || echo 0)
    ERRORS=$(grep -c "error\|Error\|ERROR\|failed\|Failed" "$LOG_FILE" || echo 0)
    
    echo "  [BLE] log entries: $BLE_LOGS"
    echo "  [ClassicManager] log entries: $CLASSIC_LOGS"
    echo "  Error-related lines: $ERRORS"
    echo ""
    
    # Show any BLE or ClassicManager lines
    echo "Bluetooth Connection Logs:"
    echo "─────────────────────────────────────────────────────"
    grep -E "\[BLE\]|\[ClassicManager\]" "$LOG_FILE" || echo "  (No BLE/ClassicManager logs found)"
    echo ""
    
    # Show errors
    echo "Error Messages:"
    echo "─────────────────────────────────────────────────────"
    grep -i "error\|failed" "$LOG_FILE" | head -10 || echo "  (No errors found)"
    echo ""
fi

echo "Full log saved to:"
echo "  $LOG_FILE"
echo ""
echo "To view full logs:"
echo "  cat $LOG_FILE"
echo ""
echo "To search logs:"
echo "  grep 'Connection' $LOG_FILE"
echo "  grep 'error' $LOG_FILE"
echo ""
