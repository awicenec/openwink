let storage: any;

try {
  const { MMKV } = require('react-native-mmkv');
  storage = new MMKV();
} catch (error) {
  // Fallback for development when NitroModules aren't available
  // This provides a mock implementation that stores in memory
  console.warn('Failed to load MMKV storage:', error);
  
  const inMemoryStorage: { [key: string]: any } = {};
  
  storage = {
    getString: (key: string) => inMemoryStorage[key],
    set: (key: string, value: string) => { inMemoryStorage[key] = value; },
    getBoolean: (key: string) => inMemoryStorage[key] === 'true',
    setBoolean: (key: string, value: boolean) => { inMemoryStorage[key] = String(value); },
    getNumber: (key: string) => Number(inMemoryStorage[key]),
    setNumber: (key: string, value: number) => { inMemoryStorage[key] = String(value); },
    delete: (key: string) => { delete inMemoryStorage[key]; },
    clearAll: () => { Object.keys(inMemoryStorage).forEach(key => delete inMemoryStorage[key]); },
    getAllKeys: () => Object.keys(inMemoryStorage),
  };
}

export default storage;