import { ConfigPlugin, withProjectBuildGradle } from '@expo/config-plugins';

/**
 * Config plugin to fix react-native-bluetooth-classic BuildConfig generation
 * and ensure Java 11 compatibility for all Android subprojects
 */
const withBluetoothClassicCompat: ConfigPlugin = (config) => {
  config = withProjectBuildGradle(config, async (config) => {
    let buildGradle = config.modResults.contents;

    // Fix 1: Add Java compatibility settings to allprojects
    if (!buildGradle.includes('sourceCompatibility JavaVersion.VERSION_11')) {
      const allprojectsMatch = buildGradle.match(/allprojects\s*\{([^}]*(?:\{[^}]*\}[^}]*)*)\}/);
      
      if (allprojectsMatch) {
        const allprojectsContent = allprojectsMatch[0];
        const repositoriesEnd = allprojectsContent.lastIndexOf('}');
        
        const javaCompatConfig = `
  
  // Configure Java compatibility for all subprojects
  afterEvaluate { project ->
    if (project.plugins.hasPlugin('com.android.library') || project.plugins.hasPlugin('com.android.application')) {
      project.android {
        compileOptions {
          sourceCompatibility JavaVersion.VERSION_11
          targetCompatibility JavaVersion.VERSION_11
        }
      }
    }
  }`;

        const updatedAllprojects = allprojectsContent.slice(0, repositoriesEnd) + javaCompatConfig + '\n}';
        buildGradle = buildGradle.replace(allprojectsContent, updatedAllprojects);
      }
    }

    // Fix 2: Configure react-native-bluetooth-classic to generate BuildConfig
    // Add a configuration to handle the library's BuildConfig generation
    if (!buildGradle.includes('react-native-bluetooth-classic')) {
      // Add configuration after allprojects block
      const configBlockForBluetooth = `

// Fix BuildConfig generation for react-native-bluetooth-classic
gradle.projectsEvaluated {
  rootProject.allprojects { project ->
    if (project.name == 'react-native-bluetooth-classic' && project.plugins.hasPlugin('com.android.library')) {
      project.android {
        // Ensure BuildConfig is generated for the library
        buildFeatures {
          buildConfig true
        }
        // Set buildConfigFields to ensure BuildConfig.DEBUG is available
        buildTypes {
          debug {
            buildConfigField "boolean", "DEBUG", "true"
          }
          release {
            buildConfigField "boolean", "DEBUG", "false"
          }
        }
      }
    }
  }
}`;
      
      // Insert before 'apply plugin' statements
      buildGradle = buildGradle.replace(
        /apply plugin: "expo-root-project"/,
        configBlockForBluetooth + '\n\napply plugin: "expo-root-project"'
      );
    }

    config.modResults.contents = buildGradle;
    return config;
  });

  return config;
};

export default withBluetoothClassicCompat;

