import { NavigationContainer } from '@react-navigation/native';
import { useFonts } from "expo-font";
import {
  IBMPlexSans_700Bold,
  IBMPlexSans_500Medium,
  IBMPlexSans_400Regular,
  IBMPlexSans_300Light
} from "@expo-google-fonts/ibm-plex-sans";
import { PortalProvider } from '@gorhom/portal';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClassicCommandProvider } from './Providers/ClassicCommandProvider';
import { ClassicMonitorProvider } from './Providers/ClassicMonitorProvider';
import { ClassicConnectionProvider } from './Providers/ClassicConnectionProvider';
import { ThemeProvider } from './Providers/ThemeProvider';
import { AppNavigator } from './Navigation';
import { OTAUpdateProvider } from './Providers/OTAUpdateProvider';
import { CustomButtonFrequencyStore, ThemeStore } from './Storage';
import { ThemedSplash, splashBackgroundByTheme } from './Components';

SplashScreen.preventAutoHideAsync();

const isIOS = Platform.OS === "ios";
const initialThemeName = ThemeStore.getStoredTheme();

export default function App() {

  const [loaded, error] = useFonts({
    IBMPlexSans_300Light,
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_700Bold,
  });

  const [splashHidden, setSplashHidden] = useState(!isIOS);

  useEffect(() => {
    // Decay frequencies on app startup (so that over time, if a new button action is used, it appears higher)
    CustomButtonFrequencyStore.decay();
  }, []);

  // iOS LaunchScreen is static, so a JS overlay drives the themed splash —
  // its onLayout hides the native screen as soon as the overlay is on screen.
  // Android's native SplashScreen API already renders the per-theme icon and
  // background via the dynamic-splash-theme plugin, so we just hide it once
  // fonts are ready.
  const handleOverlayLayout = useCallback(() => {
    SplashScreen.hideAsync().catch(() => { });
  }, []);

  useEffect(() => {
    if (!isIOS && loaded) {
      SplashScreen.hideAsync().catch(() => { });
    }
  }, [loaded]);

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: splashBackgroundByTheme[initialThemeName] }}>
        {loaded && (
          <NavigationContainer>
            <ClassicMonitorProvider>
              <ClassicConnectionProvider>
                <ClassicCommandProvider>
                  <OTAUpdateProvider>
                    <ThemeProvider>
                      <GestureHandlerRootView style={{ flex: 1 }}>
                        <PortalProvider>
                          <AppNavigator />
                        </PortalProvider>
                      </GestureHandlerRootView>
                    </ThemeProvider>
                  </OTAUpdateProvider>
                </ClassicCommandProvider>
              </ClassicConnectionProvider>
            </ClassicMonitorProvider>
          </NavigationContainer>
        )}
        {isIOS && !splashHidden && (
          <ThemedSplash
            themeName={initialThemeName}
            contentReady={loaded}
            onLayout={handleOverlayLayout}
            onHidden={() => setSplashHidden(true)}
          />
        )}
      </View>
    </SafeAreaProvider>
  );
}
