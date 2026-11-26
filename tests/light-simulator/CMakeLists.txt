cmake_minimum_required(VERSION 3.16)
project(OpenWinkLightSimulatorTests LANGUAGES CXX)

enable_testing()

add_executable(light-simulator-tests
  LightSimulatorTests.cpp
  ../../openwink-mcu/LightSimulator.cpp
)
target_include_directories(light-simulator-tests PRIVATE
  ../../openwink-mcu
)
target_compile_features(light-simulator-tests PRIVATE cxx_std_11)
target_compile_options(light-simulator-tests PRIVATE -Wall -Wextra -Wpedantic)

add_test(NAME light-simulator COMMAND light-simulator-tests)
