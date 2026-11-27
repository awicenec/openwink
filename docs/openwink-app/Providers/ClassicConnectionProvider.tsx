import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
} from "react";
import { ClassicDevice, ClassicManager } from "../helper/ClassicBluetooth";
import { PermissionsAndroid, Platform } from "react-native";
import * as ExpoDevice from "expo-device";
import base64 from "react-native-base64";
import Toast from "react-native-toast-message";
import { getBLEDescriptors, SCAN_TIME_SECONDS } from "../helper/Constants";
import {
  AutoConnectStore,
  DeviceMACStore,
  FirmwareStore,
} from "../Storage";
import { getDevicePasskey, sleep } from "../helper/Functions";
import { useBleMonitor } from "./BleMonitorProvider";
import DeviceInfo from "react-native-device-info";
import { DeviceUUIDStore } from "../Storage/DeviceUUIDStore";
import { OTA } from "../helper/Handlers/OTA";

export type BleConnectionContextType = {
  device: ClassicDevice | null;
  manager: ClassicManager;
  mac: string;
  isScanning: boolean;
  isConnecting: boolean;
  isConnected: boolean;
  autoConnectEnabled: boolean;
  requestPermissions: () => Promise<boolean>;
  scanForModule: () => Promise<void>;
  connectToDevice: (deviceId: string) => Promise<void>;
  disconnect: (showToast?: boolean) => Promise<void>;
  setAutoConnect: (enabled: boolean) => void;
  unpair: () => Promise<boolean>;
  updateProfile: () => Promise<void>;
  refreshConnection: () => Promise<void>;
};

export const BleConnectionContext =
  createContext<BleConnectionContextType | null>(null);

export const useBleConnection = () => {
  const context = useContext(BleConnectionContext);
  if (!context) {
    throw new Error(
      "useBleConnection must be used within BleConnectionProvider",
    );
  }
  return context;
};

const createBleManager = (): ClassicManager => {
  return new ClassicManager();
};

export const BleConnectionProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const manager = useMemo(() => createBleManager(), []);
  const {
    startMonitoring,
    stopMonitoring,
    readInitialValues,
    writeInitialSettings,
  } = useBleMonitor();

  const [device, setDevice] = useState<ClassicDevice | null>(null);
  const [mac, setMac] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [autoConnectEnabled, setAutoConnectEnabled] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  // const [isConnected, setIsConnected] = useState(true);

  const isConnectedRef = useRef(isConnected);
  const scanForModuleRef = useRef<() => Promise<void>>(async () => { });

  const setConnected = (connected: boolean) => {
    setIsConnected(connected);
    isConnectedRef.current = connected;
  }

  const scanTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const autoConnectRef = useRef(autoConnectEnabled);

  // Keep ref in sync with state for async callbacks
  useEffect(() => {
    autoConnectRef.current = autoConnectEnabled;
  }, [autoConnectEnabled]);

  // Load persisted settings on mount
  useEffect(() => {
    const storedMac = DeviceMACStore.getStoredMAC();
    if (storedMac) {
      setMac(storedMac);
    }

    const storedAutoConnect = AutoConnectStore.get();
    if (storedAutoConnect !== null) {
      setAutoConnectEnabled(storedAutoConnect);
    }
  }, []);

  const refreshConnection = useCallback(async () => {
    const storedMac = DeviceMACStore.getStoredMAC();
    const autoConnect = AutoConnectStore.get();

    setMac(storedMac ?? "");
    setAutoConnect(autoConnect);
  }, []);

  // Request Android 31+ permissions
  const requestAndroid31Permissions = useCallback(async () => {
    try {
      const bluetoothScanPermission = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        {
          title: "Bluetooth Scan Permission",
          message: "This app needs Bluetooth scanning to find your module.",
          buttonPositive: "OK",
        },
      );

      const bluetoothConnectPermission = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        {
          title: "Bluetooth Connect Permission",
          message: "This app needs Bluetooth connection permission.",
          buttonPositive: "OK",
        },
      );

      const fineLocationPermission = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: "Location Permission",
          message: "Bluetooth scanning requires location access.",
          buttonPositive: "OK",
        },
      );

      return (
        bluetoothScanPermission === "granted" &&
        bluetoothConnectPermission === "granted" &&
        fineLocationPermission === "granted"
      );
    } catch (error) {
      console.error("Error requesting Android 31+ permissions:", error);
      return false;
    }
  }, []);

  // Request permissions based on platform
  const requestPermissions = useCallback(async () => {
    if (Platform.OS === "android") {
      const apiLevel = ExpoDevice.platformApiLevel ?? -1;

      if (apiLevel < 31) {
        try {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            {
              title: "Location Permission",
              message:
                "This app requires Location Services to function correctly.",
              buttonPositive: "OK",
            },
          );
          return granted === PermissionsAndroid.RESULTS.GRANTED;
        } catch (error) {
          console.error("Error requesting Android permissions:", error);
          return false;
        }
      } else {
        return await requestAndroid31Permissions();
      }
    }

    // iOS doesn't need manual permission requests for BLE
    return true;
  }, [requestAndroid31Permissions]);

  // Setup connection monitors and disconnect handler
  const setupConnection = useCallback(
    async (connection: ClassicDevice) => {
      try {
        console.log("[Classic] Setting up connection monitoring...");
        await startMonitoring(
          connection,
          () => {
            if (!device) return;

            // Notify device that command is no longer in progress
            device
              .writeCharacteristicWithoutResponseForService(
                ...getBLEDescriptors("WINK", "CUSTOM_COMMAND"),
                base64.encode("0"),
              )
              .catch((error) => {
                console.error("Error sending interrupt signal:", error);
              });
          },
          async () => {
            DeviceUUIDStore.forgetUUID();
            DeviceMACStore.forgetMAC();
            FirmwareStore.forgetFirmwareVersion();

            setMac("");

            try {
              await connection.cancelConnection();

              Toast.show({
                type: "info",
                text1: "Unpaired",
                text2: "Unpaired from Module successfully",
                visibilityTime: 4000,
              });
            } catch (err) {
              console.log(err, "Error disconnecting on reset");
            }
          },
        );
        
        // Give MCU time to process connection and initialize socket
        console.log("[Classic] Waiting for MCU to initialize...");
        await new Promise((resolve) => setTimeout(resolve, 500));
        
        console.log("[Classic] Sending auth...");
        // Wow that was stupid
        if (getDevicePasskey() !== "Not Paired")
          await connection.writeCharacteristicWithResponseForService(
            ...getBLEDescriptors("SETTINGS", "AUTH"),
            base64.encode(getDevicePasskey()),
          );
        else
          await connection.writeCharacteristicWithResponseForService(
            ...getBLEDescriptors("SETTINGS", "AUTH"),
            base64.encode("CLAIM"),
          );

        console.log("[Classic] Writing initial settings...");
        try {
          await writeInitialSettings(connection);
        } catch (error) {
          console.warn(
            "[Classic] Non-critical write failed during initial settings:",
            error,
          );
        }
        
        console.log("[Classic] Reading initial values...");
        await readInitialValues(connection);

        // Once all is initialized and nothing failed, device has successfully connected.
        console.log("[Classic] Connection setup complete!");
        setConnected(true);

        // Setup disconnect handler
        connection.onDisconnected(async (err, disconnectedDevice) => {
          if (err) {
            console.error("Disconnect error:", err);
          }

          console.log("Device disconnected:", disconnectedDevice?.id);

          // Cleanup
          stopMonitoring();
          setDevice(null);
          setConnected(false);

          // Auto-reconnect if enabled
          if (autoConnectRef.current || OTA.restartQueued) {
            OTA.restartQueued = false;
            await sleep(1500);
            await scanForModuleRef.current();
          }
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error("[Classic] Error setting up connection:", errorMessage, error);
        throw error;
      }
    },
    [startMonitoring, stopMonitoring, device],
  );

  // Connect to a specific device with retry logic
  const connectToDevice = useCallback(
    async (deviceId: string, attemptNumber = 1, maxRetries = 3) => {
      if (isConnecting || isConnectedRef.current) {
        console.log("Already connecting or connected");
        return;
      }

      setIsConnecting(true);

      try {
        console.log(
          `[ClassicManager] Connecting to device ${deviceId} (attempt ${attemptNumber}/${maxRetries})`
        );

        const connection = await manager.connectToDevice(deviceId);
        console.log(
          `[ClassicManager] Connected successfully to ${deviceId}, setting up connection...`
        );
        
        // Setup monitoring and handlers
        await setupConnection(connection);

        setDevice(connection);

        setIsConnecting(false);

        // Store MAC and update state after connection establishes
        DeviceMACStore.setMAC(connection.id);
        setMac(connection.id);

        Toast.show({
          type: "success",
          text1: "Connected",
          text2: "Successfully connected to module.",
          visibilityTime: 3000,
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error("[ClassicManager] Connection error:", errorMessage, error);

        // Retry logic for socket timeout errors
        const isTimeoutError =
          errorMessage.includes("read failed") ||
          errorMessage.includes("socket") ||
          errorMessage.includes("timeout");

        if (isTimeoutError && attemptNumber < maxRetries) {
          console.log(
            `[ClassicManager] Socket timeout detected, retrying... (attempt ${attemptNumber + 1}/${maxRetries})`
          );

          setIsConnecting(false);
          setDevice(null);

          // Wait before retrying with exponential backoff
          const delayMs = Math.min(100 * Math.pow(2, attemptNumber - 1), 2000);
          await new Promise((resolve) => setTimeout(resolve, delayMs));

          // Retry connection
          await connectToDevice(deviceId, attemptNumber + 1, maxRetries);
          return;
        }

        setDevice(null);
        setIsConnecting(false);

        Toast.show({
          type: "error",
          text1: "Connection Failed",
          text2: "Could not connect to module. Please try again.",
          visibilityTime: 5000,
        });

        // If auto-connect is enabled, start scanning again
        if (autoConnectRef.current) {
          await scanForModuleRef.current();
        }
      }
    },
    [device, isConnecting, manager, setupConnection],
  );

  // Check if device matches connection criteria
  const isValidDevice = useCallback(
    (scannedDevice: { id: string; name?: string }, targetMac: string | null): boolean => {
      // Check if MAC matches
      if (targetMac && scannedDevice.id === targetMac) return true;
      // Classic Bluetooth has no service advertisement metadata in scan results.
      else if (targetMac === null) return scannedDevice.name === "OpenWink";
      else return false;
    },
    [],
  );

  // Scan for module
  const scanForModule = useCallback(async () => {
    // Prevent multiple simultaneous scans
    if (isConnectedRef.current || isScanning || isConnecting) {
      console.log("Scan already in progress or device connected");
      return;
    }


    try {
      await manager.stopDeviceScan();
    } catch (err) {
      console.log("Failed to stop device scan pre-scan start: ", err);
    }

    setIsScanning(true);
    const targetMac = DeviceMACStore.getStoredMAC();
    let deviceFound = false;

    // Clear any existing timeout
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
    }



    // Setup scan timeout
    scanTimeoutRef.current = setTimeout(async () => {

      if (!deviceFound) {
        console.log("Scan timeout reached, no device found");

        try {
          await manager.stopDeviceScan();
        } catch (error) {
          console.error("Error stopping scan:", error);
        }

        setIsScanning(false);
        setIsConnecting(false);

        // Restart scan if auto-connect is enabled
        const autoConnectEnabled = AutoConnectStore.get();
        setAutoConnectEnabled(autoConnectEnabled);

        if (autoConnectEnabled) {
          console.log("Auto-connect enabled, restarting scan...");
          await scanForModuleRef.current();
        } else {
          Toast.show({
            type: "info",
            text1: "No Module Found",
            text2: "Could not find module. Please try again.",
            visibilityTime: 4000,
          });
        }
      }
    }, SCAN_TIME_SECONDS);

    // Start scanning
    manager.startDeviceScan(
      null,
      {},
      async (error, scannedDevice) => {


        if (error) {
          console.error("Scan error:", error);

          // Stop scanning on error
          deviceFound = true; // Prevent timeout from restarting
          setIsScanning(false);

          if (scanTimeoutRef.current) {
            clearTimeout(scanTimeoutRef.current);
          }

          Toast.show({
            type: "error",
            text1: "Scan Error",
            text2: "An error occurred while scanning. Please try again.",
            visibilityTime: 4000,
          });
          return;
        }

        if (scannedDevice && !deviceFound) {
          if (isValidDevice(scannedDevice, targetMac)) {
            console.log("Valid device found:", scannedDevice.id);
            deviceFound = true;

            // Clear timeout
            if (scanTimeoutRef.current) {
              clearTimeout(scanTimeoutRef.current);
            }

            try {
              await manager.stopDeviceScan();
              setIsScanning(false);
              await connectToDevice(scannedDevice.id);
            } catch (error) {
              console.error("Error during connection process:", error);
              setIsScanning(false);
            }
          }
        }
      },
    );
  }, [
    isScanning,
    isConnecting,
    manager,
    connectToDevice,
    isValidDevice,
  ]);

  // Disconnect from device
  const disconnect = useCallback(
    async (showToast: boolean = true) => {
      if (!device) {
        console.log("No device to disconnect from");
        return;
      }

      try {
        const isConnected = await device.isConnected();

        if (isConnected) {
          console.log(
            "Disconnecting from device... (From Disconnect Function)",
          );
          stopMonitoring();
          await device.cancelConnection();
          setDevice(null);
          setIsConnecting(false);
          setIsScanning(false);
          setConnected(false);

          if (showToast) {
            Toast.show({
              type: "info",
              text1: "Module Disconnected",
              text2: "Successfully disconnected from Open Wink Module.",
              visibilityTime: 3000,
            });
          }
        }
      } catch (error) {
        console.error("Error disconnecting:", error);
      } finally {
        setDevice(null);
      }
    },
    [device, stopMonitoring],
  );

  // Set auto-connect preference
  const setAutoConnect = useCallback((enabled: boolean) => {
    autoConnectRef.current = enabled;
    setAutoConnectEnabled(enabled);
    if (!enabled) {
      manager
        .stopDeviceScan()
        .then(() => setIsScanning(false))
        .catch((err) => {
          console.error("Error during connection process:", err);
          setIsScanning(false);
        });
    }

    AutoConnectStore.set(enabled);
  }, []);

  // Unpair from module (forgets device MAC)
  const unpair = useCallback(async () => {
    setAutoConnect(false);
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
      scanTimeoutRef.current = null;
    }

    // Always remove from app, allows unpair when not connected
    DeviceMACStore.forgetMAC();
    DeviceUUIDStore.forgetUUID();
    setMac("");
    FirmwareStore.forgetFirmwareVersion();

    console.log("MAC Erased");

    let requestSent = false;
    if (device !== null) {
      try {
        await device.writeCharacteristicWithoutResponseForService(
          ...getBLEDescriptors("SETTINGS", "UNPAIR"),
          base64.encode("0"),
        );
        requestSent = true;
      } catch (err) {
        console.error("Error sending unpair to mcu:", err);
        await device.cancelConnection().catch((disconnectError) => {
          console.error("Disconnect after unpair failed:", disconnectError);
        });
      }
    }

    return requestSent;
  }, [device, setAutoConnect]);

  const updateProfile = useCallback(async () => {
    if (!device) return;

    try {
      await writeInitialSettings(device);
    } catch (err) {
      console.log("Error updating profile on module: ", err);
    }
  }, [device]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (scanTimeoutRef.current) {
        clearTimeout(scanTimeoutRef.current);
      }

      manager
        .stopDeviceScan()
        .catch((err) => console.error("Error stopping scan on unmount:", err));

      if (device) {
        device
          .cancelConnection()
          .catch((err) =>
            console.error("Error disconnecting on unmount:", err),
          );
      }
    };
  }, [device, manager]);

  useEffect(() => {
    scanForModuleRef.current = scanForModule;
  }, [scanForModule]);

  const value: BleConnectionContextType = {
    device,
    manager,
    mac,
    isScanning,
    isConnecting,
    autoConnectEnabled,
    isConnected,
    requestPermissions,
    scanForModule,
    connectToDevice,
    disconnect,
    setAutoConnect,
    unpair,
    updateProfile,
    refreshConnection,
  };

  return (
    <BleConnectionContext.Provider value={value}>
      {children}
    </BleConnectionContext.Provider>
  );
};
