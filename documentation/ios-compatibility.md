# iOS compatibility inventory

Do not assume mixed iOS versions share the same automation compatibility.

Record per physical phone:
- Friendly name
- UDID (store securely; do not publish)
- Hardware model identifier
- iOS version and build
- Windows detection result
- Pairing/trust result
- Service access result
- Mac/Xcode version when tested
- Appium XCUITest driver version
- WebDriverAgent signing and launch result
- Screenshot/action smoke-test result

USB detection, pairing, service access and UI automation readiness are separate states.
