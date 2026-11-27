import { ConfigContext, ExpoConfig } from '@expo/config';
import dotenv from 'dotenv';

require('ts-node/register/transpile-only');

dotenv.config({ path: ['.env.local', '.env'], quiet: true });

const UPDATE_SERVER_BASE = process.env.EXPO_PUBLIC_UPDATE_SERVER_BASE ?? "https://update-server.netlify.app";
const OTA_API_KEY = process.env.EXPO_PUBLIC_OTA_API_KEY ?? "Cb8VHA})liX~azNU&+;KV{22:`16'S{@g;d<$Cu@H0`0k/Qh>]";

const variant = process.env.APP_VARIANT ?? 'production';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: variant === "development" ? "OpenWink Development" : "OpenWink",
  slug: process.env.EXPO_SLUG ?? "wink",
  version: "2.2.0",
  runtimeVersion: variant === "development" ? undefined : "2.2.0",
  updates: variant === "development" ? {
    enabled: false,
  } : {
    enabled: true,
    checkAutomatically: "NEVER",
    url: `${UPDATE_SERVER_BASE}/.netlify/functions/api/update/app/manifest`,
    fallbackToCacheTimeout: 0,
    requestHeaders: {
      authorization: OTA_API_KEY,
    },
    codeSigningCertificate: "./certs/certificate.pem",
    codeSigningMetadata: {
      keyid: "main",
      alg: "rsa-v1_5-sha256",
    },
  },
  orientation: "portrait",
  icon: "./assets/icon_british_racing_green.png",
  userInterfaceStyle: "automatic",
  experiments: {
    reactCompiler: true,
  },
  splash: {
    image: "./assets/splash_transparent.png",
    resizeMode: "contain",
    backgroundColor: "#004d26",
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: variant === "development" ? "com.seasaltsaige.openwink.dev" : "com.seasaltsaige.openwink",
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false
    }
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/icon_british_racing_green_android.png",
      backgroundColor: "#004d26"
    },
    permissions: [
      "android.permission.BLUETOOTH",
      "android.permission.BLUETOOTH_ADMIN",
      "android.permission.BLUETOOTH_CONNECT",
      "android.permission.BLUETOOTH_SCAN",
      "android.permission.ACCESS_FINE_LOCATION"
    ],
    package: variant === "development" ? "com.seasaltsaige.openwink.dev" : "com.seasaltsaige.openwink"
  },
  web: {
    favicon: "./assets/favicon.png"
  },
  plugins: [
    "expo-sharing",
    "expo-splash-screen",
    "expo-font",
    "./Plugins/WithJavaCompilerCompat",
    [
      "expo-build-properties",
      {
        android: {
          compileSdkVersion: 37,
          targetSdkVersion: 35,
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          useLegacyPackaging: variant !== "production",
          kotlinVersion: "1.8.0"
        },
        ios: {
          deploymentTarget: "16.4"
        }
      }
    ],
    "./Plugins/WithDynamicSplashTheme",
    ...(variant === "production"
      ? [
        [
          "@howincodes/expo-dynamic-app-icon",
          {
            white: {
              ios: "./assets/icon_crystal_white.png",
              android: "./assets/icon_crystal_white_android.png"
            },
            black: {
              ios: "./assets/icon_burgundy.png",
              android: "./assets/icon_burgundy_android.png"
            },
            red: {
              ios: "./assets/icon_classic_red.png",
              android: "./assets/icon_classic_red_android.png"
            },
            yellow: {
              ios: "./assets/icon_sunburst_yellow.png",
              android: "./assets/icon_sunburst_yellow_android.png"
            },
            blue: {
              ios: "./assets/icon_marina_blue.png",
              android: "./assets/icon_marina_blue_android.png"
            },
            green: {
              ios: "./assets/icon_british_racing_green.png",
              android: "./assets/icon_british_racing_green_android.png"
            }
          }
        ]
      ]
      : []),
    ...(variant === "development"
      ? [
        [
          "expo-dev-client",
          {
            launchMode: "most-recent",
          },
        ] as [string, any],
      ]
      : []),
  ],
  owner: process.env.EXPO_OWNER ?? "awici",
  extra: {
    eas: {
      projectId: process.env.EXPO_PROJECT_ID ?? "cb18afe4-3783-4fa3-bc10-1edf604c7c49"
    }
  }
});
