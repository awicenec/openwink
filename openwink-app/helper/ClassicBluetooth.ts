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
  private greetingReceived = false;
  private greetingPromise: Promise<void>;
  private greetingResolve: (() => void) | null = null;

  public constructor(device: BluetoothDevice) {
    this.device = device;
    this.id = device.address;
    this.name = device.name;
    
    // Setup greeting promise to wait for MCU greeting
    this.greetingPromise = new Promise((resolve) => {
      this.greetingResolve = resolve;
    });
    
    this.dataSubscription = device.onDataReceived((event: BluetoothDeviceReadEvent) => {
      this.receiveBuffer += event.data;
      const frames = this.receiveBuffer.split("\n");
      this.receiveBuffer = frames.pop() ?? "";
      frames.forEach((frame) => this.handleFrame(frame.trim()));
    });
  }

  private handleFrame(frame: string): void {
    const [kind, characteristic, value = ""] = frame.split(FRAME_SEPARATOR);
    
    // Handle MCU greeting to establish connection
    if (!this.greetingReceived && characteristic === "READY") {
      console.log("[Classic] Received MCU greeting");
      this.greetingReceived = true;
      if (this.greetingResolve) {
        this.greetingResolve();
        this.greetingResolve = null;
      }
      return;
    }
    
    if (kind !== "N" && kind !== "V") return;

    const result = { value };
    if (kind === "V") {
      const reader = this.pendingReads.get(characteristic)?.shift();
      if (reader) reader(result);
    }

    this.listeners.get(characteristic)?.forEach((listener) => listener(null, result));
  }
  
  public async waitForGreeting(timeoutMs: number = 5000): Promise<void> {
    return Promise.race([
      this.greetingPromise,
      new Promise<void>((_, reject) => 
        setTimeout(() => reject(new Error("MCU greeting timeout")), timeoutMs)
      )
    ]);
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

  public async connectToDevice(deviceId: string): Promise<ClassicDevice> {
    console.log(`[Classic] Connecting to device ${deviceId}...`);
    const device = await RNBluetoothClassic.connectToDevice(deviceId);
    const classicDevice = new ClassicDevice(device);
    
    // Wait for MCU greeting to ensure connection is properly established
    console.log(`[Classic] Waiting for MCU greeting...`);
    await classicDevice.waitForGreeting(5000);
    console.log(`[Classic] MCU greeting received, connection established`);
    
    return classicDevice;
  }

  public startDeviceScan(
    _filters: unknown,
    _options: unknown,
    callback: (error: Error | null, device: BluetoothDevice | null) => void,
  ): void {
    RNBluetoothClassic.startDiscovery()
      .then((devices) => devices.forEach((device) => callback(null, device)))
      .catch((error) => callback(error, null));
  }
}

export { RNBluetoothClassic };
export type { BluetoothDevice };
