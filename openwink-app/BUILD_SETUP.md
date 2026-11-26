# Build Setup Instructions

## Java Version Requirements

This project requires specific Java versions for the build to work correctly with react-native-bluetooth-classic:

- **Gradle Runtime**: Java 17+ (Gradle 9.4.1 requirement)
- **Compilation Target**: Java 11 (react-native-bluetooth-classic requirement)

### Setup

1. **Install Java 17 and Java 11**:
   ```bash
   sudo apt-get install openjdk-17-jdk openjdk-11-jdk
   ```

2. **Set JAVA_HOME before building**:
   ```bash
   export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
   export PATH=$JAVA_HOME/bin:$PATH
   ```

   Or add to your shell configuration (~/.bashrc, ~/.zshrc, etc.):
   ```bash
   export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
   ```

3. **Verify Java version**:
   ```bash
   java -version
   # Should show: openjdk version "17.0.x.x"
   ```

### How It Works

- The `Plugins/WithJavaCompilerCompat.ts` config plugin automatically configures all Android subprojects (including react-native-bluetooth-classic) to compile with Java 11 compatibility.
- Gradle itself runs on Java 17, which is required for Gradle 9.4.1.
- The compilation target is Java 11, which satisfies react-native-bluetooth-classic's requirements.

### Building

```bash
# Local Android build (requires Android SDK/emulator)
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
npm run run:android

# EAS build (uses Expo's build infrastructure)
npm run build:dev:all
```

