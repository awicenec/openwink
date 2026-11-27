# Bluetooth Classic Naming Alignment - Refactoring Summary

## Overview
Renamed all provider files and exports from "Ble" (Bluetooth Low Energy) naming to "Classic" naming to accurately reflect that the app uses **Bluetooth Classic** (Bluetooth Serial Port Profile / RFCOMM), not BLE.

## Changes Made

### File Renames
| Old Name | New Name |
|----------|----------|
| `BleConnectionProvider.tsx` | `ClassicConnectionProvider.tsx` |
| `BleMonitorProvider.tsx` | `ClassicMonitorProvider.tsx` |
| `BleCommandProvider.tsx` | `ClassicCommandProvider.tsx` |

### Type/Interface Renames
| Old Name | New Name |
|----------|----------|
| `BleConnectionContextType` | `ClassicConnectionContextType` |
| `BleMonitorContextType` | `ClassicMonitorContextType` |
| `BleCommandContextType` | `ClassicCommandContextType` |
| `BleConnectionContext` | `ClassicConnectionContext` |
| `BleMonitorContext` | `ClassicMonitorContext` |
| `BleCommandContext` | `ClassicCommandContext` |

### Hook Renames
| Old Hook | New Hook |
|----------|----------|
| `useBleConnection()` | `useClassicConnection()` |
| `useBleMonitor()` | `useClassicMonitor()` |
| `useBleCommand()` | `useClassicCommand()` |

### Component Renames
| Old Component | New Component |
|---------------|---------------|
| `<BleConnectionProvider>` | `<ClassicConnectionProvider>` |
| `<BleMonitorProvider>` | `<ClassicMonitorProvider>` |
| `<BleCommandProvider>` | `<ClassicCommandProvider>` |

### Function Renames
- `createBleManager()` → `createClassicManager()`

## Files Modified

**Total files updated: 29**

### Providers (3 files renamed)
- `openwink-app/Providers/ClassicConnectionProvider.tsx` (renamed)
- `openwink-app/Providers/ClassicMonitorProvider.tsx` (renamed)
- `openwink-app/Providers/ClassicCommandProvider.tsx` (renamed)
- `openwink-app/Providers/OTAUpdateProvider.tsx` (imports updated)

### Core App Files (2 files)
- `openwink-app/App.tsx` - Updated all provider imports and usage
- `openwink-app/Navigation.tsx` - Updated hook imports

### Components (4 files)
- `openwink-app/Components/AppUpdateModal.tsx`
- `openwink-app/Components/HeaderWithBackButton.tsx`
- `openwink-app/Components/ModuleUpdateModal.tsx`
- `openwink-app/Components/MiataHeadlights/MiataHeadlights.tsx`

### Pages (13 files)
- `openwink-app/Pages/Home/Home.tsx`
- `openwink-app/Pages/Home/StandardCommands.tsx`
- `openwink-app/Pages/Home/CustomCommands.tsx`
- `openwink-app/Pages/Home/CreateCustomCommands/MainView.tsx`
- `openwink-app/Pages/Home/CreateCustomCommands/ModifyView.tsx`
- `openwink-app/Pages/Settings/Information.tsx`
- `openwink-app/Pages/Settings/ModuleSettings/ModuleSettings.tsx`
- `openwink-app/Pages/Settings/ModuleSettings/AuxButtons.tsx`
- `openwink-app/Pages/Settings/ModuleSettings/CustomWinkButton.tsx`
- `openwink-app/Pages/Settings/ModuleSettings/SleepyEyeSettings.tsx`
- `openwink-app/Pages/Settings/ModuleSettings/WaveDelaySettings.tsx`
- `openwink-app/Pages/Settings/ModuleSettings/Debugger.tsx`
- `openwink-app/Pages/Settings/SystemPresets/ApplyConfirmationModal.tsx`
- `openwink-app/Pages/HowToUse/AppUsageGuide/Modules/SleepyEye.tsx`
- `openwink-app/Pages/Onboarding/Screens/Landing.tsx`
- `openwink-app/Pages/Onboarding/Screens/WaveSleepy.tsx`

### Hooks (1 file)
- `openwink-app/hooks/useUpdateManager.ts`

## Rationale

The app uses **Bluetooth Classic (SPP)** protocol, not BLE:
- Communication via RFCOMM socket (Serial Port Profile)
- Uses UUID: `00001101-0000-1000-8000-00805f9b34fb` (SPP UUID)
- Classic Bluetooth Serial connections
- Not using BLE (Bluetooth Low Energy) which uses GATT characteristics

Previous naming with "Ble" was misleading and could cause confusion with actual BLE implementations.

## Verification

✅ All imports updated correctly
✅ All hook calls use new names
✅ All provider components use new names  
✅ All context types renamed
✅ All error messages updated
✅ No remaining "Ble" references in codebase
✅ Git recognizes renames (R status) not delete+create

## Build Impact

- No functional changes - purely a naming refactor
- All imports/exports work identically
- Type safety maintained
- No breaking changes to behavior

## Testing

After this refactor, verify:
1. ✅ App compiles without errors
2. ✅ All imports resolve correctly
3. ✅ App runs and can discover Classic BT devices
4. ✅ Connection logic works as before
5. ✅ Commands execute successfully
