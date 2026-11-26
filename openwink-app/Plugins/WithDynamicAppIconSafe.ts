import { ConfigPlugin } from '@expo/config-plugins';

/**
 * Wrapper plugin for @howincodes/expo-dynamic-app-icon that handles
 * cases where the native module isn't available (e.g., in dev client)
 */
const withDynamicAppIconSafe: ConfigPlugin<any> = (config, props = {}) => {
  try {
    // Try to load and apply the actual plugin
    const dynamicAppIconPlugin = require('@howincodes/expo-dynamic-app-icon').default;
    
    if (!dynamicAppIconPlugin) {
      throw new Error('expo-dynamic-app-icon plugin not found');
    }
    
    return dynamicAppIconPlugin(config, props);
  } catch (error) {
    console.warn(
      'Dynamic app icon plugin failed to load. ' +
      'This is expected in development client where native modules may not be available. ' +
      'Dynamic app icon will not be available until you build a release or new dev client. ' +
      'Error: ' + String(error)
    );
    
    // Return config unchanged if plugin fails to load
    return config;
  }
};

export default withDynamicAppIconSafe;
