import RNBluetoothClassic, {
  BluetoothDevice,
  BluetoothDeviceReadEvent,
  BluetoothEventSubscription,
} from "react-native-bluetooth-classic";

export type ClassicCharacteristic = { value?: string };
export type ClassicCharacteristicCallback = (
  error: Error | null,
  characteristic: ClassicCharacteristic | null,
) => void;

const FRAME_SEPARATOR = "|";

export class ClassicDevice {
  public readonly id: string;
  public readonly name: string;
  public readonly mtu = 1024;

  private readonly device: BluetoothDevice;
  private readonly listeners = new Map<string, Set<ClassicCharacteristicCallback>>();
  private readonly pendingReads = new Map<string, Array<(value: ClassicCharacteristic) => void>>();
  private readonly dataSubscription: BluetoothEventSubscription;
  private receiveBuffer = "";

  public constructor(device: BluetoothDevice) {
    this.device = device;
    this.id = device.address;
    this.name = device.name;
    this.dataSubscription = device.onDataReceived((event: BluetoothDeviceReadEvent) => {
      this.receiveBuffer += event.data;
      const frames = this.receiveBuffer.split("\n");
      this.receiveBuffer = frames.pop() ?? "";
      frames.forEach((frame) => this.handleFrame(frame.trim()));
    });
  }

  private handleFrame(frame: string): void {
    const [kind, characteristic, value = ""] = frame.split(FRAME_SEPARATOR);
    if (kind !== "N" && kind !== "V") return;

    const result = { value };
    if (kind === "V") {
      const reader = this.pendingReads.get(characteristic)?.shift();
      if (reader) reader(result);
    }

    this.listeners.get(characteristic)?.forEach((listener) => listener(null, result));
  }

  private async writeFrame(
    characteristic: string,
    value: string,
  ): Promise<void> {
    await this.device.write(
      `W${FRAME_SEPARATOR}${characteristic}${FRAME_SEPARATOR}${value}\n`,
      "utf8",
    );
  }

  public async writeCharacteristicWithoutResponseForService(
    _service: string,
    characteristic: string,
    value: string,
  ): Promise<ClassicCharacteristic> {
    await this.writeFrame(characteristic, value);
    return { value };
  }

  public async writeCharacteristicWithResponseForService(
    service: string,
    characteristic: string,
    value: string,
  ): Promise<ClassicCharacteristic> {
    return this.writeCharacteristicWithoutResponseForService(service, characteristic, value);
  }

  public async readCharacteristicForService(
    _service: string,
    characteristic: string,
  ): Promise<ClassicCharacteristic> {
    const result = new Promise<ClassicCharacteristic>((resolve) => {
      const reads = this.pendingReads.get(characteristic) ?? [];
      reads.push(resolve);
      this.pendingReads.set(characteristic, reads);
    });
    await this.device.write(`R${FRAME_SEPARATOR}${characteristic}\n`, "utf8");
    return result;
  }

  public monitorCharacteristicForService(
    _service: string,
    characteristic: string,
    callback: ClassicCharacteristicCallback,
  ): BluetoothEventSubscription {
    const listeners = this.listeners.get(characteristic) ?? new Set();
    listeners.add(callback);
    this.listeners.set(characteristic, listeners);
    return {
      remove: () => {
        listeners.delete(callback);
        if (listeners.size === 0) this.listeners.delete(characteristic);
      },
    };
  }

  public async isConnected(): Promise<boolean> {
    return this.device.isConnected();
  }

  public async cancelConnection(): Promise<boolean> {
    this.dataSubscription.remove();
    this.listeners.clear();
    return this.device.disconnect();
  }

  public onDisconnected(callback: (error: Error | null, device: ClassicDevice) => void): BluetoothEventSubscription {
    return RNBluetoothClassic.onDeviceDisconnected((event) => {
      if (event.device.address === this.id) callback(null, this);
    });
  }
}

export class ClassicManager {
  public async stopDeviceScan(): Promise<void> {
    await RNBluetoothClassic.cancelDiscovery().catch(() => undefined);
  }

  public async pairDevice(deviceId: string): Promise<void> {
    try {
      console.log(`[ClassicManager] Attempting to pair device ${deviceId}`);
      await RNBluetoothClassic.pairDevice(deviceId);
      console.log(`[ClassicManager] Successfully paired device ${deviceId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.warn(`[ClassicManager] Pairing failed for ${deviceId}:`, errorMessage);
      // Don't throw - pairing might not be needed if already paired
    }
  }

  public async connectToDevice(deviceId: string): Promise<ClassicDevice> {
    try {
      console.log(`[ClassicManager] Attempting to connect to ${deviceId}`);
      
      // Check if device is bonded first
      try {
        const bonded = await RNBluetoothClassic.getBondedDevices();
        const isBonded = bonded.some((d: any) => d.address === deviceId);
        console.log(`[ClassicManager] Device ${deviceId} bonded: ${isBonded}`);
        
        // If not bonded, try to pair
        if (!isBonded) {
          console.log(`[ClassicManager] Device not bonded, attempting to pair...`);
          await this.pairDevice(deviceId);
        }
      } catch (err) {
        console.warn(`[ClassicManager] Could not check bonded devices:`, err);
      }
      
      const device = await RNBluetoothClassic.connectToDevice(deviceId);
      console.log(`[ClassicManager] Successfully connected to ${deviceId}`);
      return new ClassicDevice(device);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`[ClassicManager] Connection failed for ${deviceId}:`, errorMessage, error);
      throw error;
    }
  }

  public startDeviceScan(
    _filters: unknown,
    _options: unknown,
    callback: (error: Error | null, device: BluetoothDevice | null) => void,
  ): void {
    RNBluetoothClassic.startDiscovery()
      .then((devices) => {
        console.log(`[ClassicManager] Found ${devices.length} devices during scan`);
        devices.forEach((device) => {
          console.log(`[ClassicManager] Device: ${device.name} (${device.address})`);
          callback(null, device);
        });
      })
      .catch((error) => {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`[ClassicManager] Scan error:`, errorMessage);
        callback(error, null);
      });
  }
}

export { RNBluetoothClassic };
export type { BluetoothDevice };
