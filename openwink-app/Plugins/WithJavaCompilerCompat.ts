import { ConfigPlugin, withBuildProperties, withProjectBuildGradle } from '@expo/config-plugins';

/**
 * Config plugin to ensure Java 11 compatibility for react-native-bluetooth-classic
 * while allowing Gradle to run on Java 17+
 */
const withJavaCompilerCompat: ConfigPlugin = (config) => {
  // Add compileOptions to the root build.gradle to apply to all subprojects
  config = withProjectBuildGradle(config, async (config) => {
    const buildGradle = config.modResults.contents;

    // Check if allprojects block already has compileOptions configuration
    if (!buildGradle.includes('sourceCompatibility JavaVersion.VERSION_11')) {
      // Insert the compileOptions configuration into the allprojects block
      const allprojectsMatch = buildGradle.match(/allprojects\s*\{([^}]*(?:\{[^}]*\}[^}]*)*)\}/);
      
      if (allprojectsMatch) {
        const allprojectsContent = allprojectsMatch[0];
        const repositoriesEnd = allprojectsContent.lastIndexOf('}');
        
        const javaCompatConfig = `
  
  // Configure Java compatibility for react-native-bluetooth-classic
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
        config.modResults.contents = buildGradle.replace(allprojectsContent, updatedAllprojects);
      }
    }

    return config;
  });

  return config;
};

export default withJavaCompilerCompat;
