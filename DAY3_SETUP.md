# MemoSphere Android — Day 3 Setup & Test Guide

## Step 1: Apply the Day 3 Delta Zip (1 Command)
Inside `D:\NEXUS_AI\MemoSphere-Android` (PowerShell):
```powershell
Expand-Archive -Path "$HOME\Downloads\MemoSphere-Android-Day3.zip" -DestinationPath . -Force
```

## Step 2: Check TypeScript & Start Expo
```powershell
npx tsc --noEmit
npx expo start -c
```

## Step 3: Test Parts A, B & C on Your Android Phone (Expo Go)
1. **Startup session check**: App briefly checks SecureStore, then shows **Login**.
2. **Real Login & Register**:
   - Test validation (empty/short password) -> shows readable inline error.
   - Test with your friend's FastAPI backend (`POST /auth/login`, `POST /auth/register`, `GET /users/me`, `PATCH /users/me`, `GET/PATCH /users/me/settings`).
   - If the backend isn't running yet, tap **Continue in Preview Mode (Backend Offline)** to test all Account & Settings screens immediately.
3. **Account & Settings (Gear icon on Dashboard)**:
   - Open **Profile & Account**: edit Full Name, Save, and test **Log Out** (clears SecureStore tokens and returns to Login).
   - Open **Privacy & Alarm Rules**: adjust **Meeting alarm lead time** (1h–24h), **Missed-call reminder** (1d–7d), **Screen observation preference**, and **Memory retention**.
   - Open **Permissions & Screen Capture Test**: view Notification & MediaProjection status.

## Step 4: Part D — Screen-Observer Feasibility Prototype (Expo Development Build)
`modules/screen-observer/` contains the isolated Kotlin `MediaProjection` prototype. Because Expo Go cannot load custom Kotlin modules, when you are ready to run the native test on your phone:
```powershell
npx expo install expo-dev-client
npx expo prebuild --platform android
# Then build locally with Android Studio (`npx expo run:android`) or via EAS:
# eas build --profile development --platform android
```
Record your phone test results for: consent prompt, Start, Stop, Deny, system revoke, backgrounding, and recovery.

## Step 5: Commit & Push Day 3
```powershell
git status
git add .
git commit -m "Day 3: Add real auth flow, SecureStore, account/alarm settings, and screen-observer prototype"
git push
```
