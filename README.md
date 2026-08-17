# ScalperPro MT5 Mobile

Expo React Native frontend for the ScalperPro MT5 backend.

## Current backend capabilities
The supplied backend currently exposes:
- GET /health
- POST /api/ea/start
- POST /api/ea/stop
- POST /api/ea/emergency-stop
- GET /api/ea/command
- GET /api/ea/status

The app therefore controls and monitors EA commands/status. Balance, equity,
positions and trade history require additional telemetry endpoints from the
MT5 EA/backend.

## Run
1. Install Node.js and Expo tooling on a development computer, or use a
   cloud development environment.
2. `npm install`
3. `npx expo start`

## APK
Install EAS CLI, log into Expo, then:
`eas build -p android --profile preview`

Do not hard-code the EA control secret into a production APK. The current
backend uses a shared secret; this is suitable for an early private demo but
should be replaced with user authentication/token-based authorization before
public release.
