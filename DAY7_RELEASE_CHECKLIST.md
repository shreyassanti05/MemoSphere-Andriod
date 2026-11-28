# MemoSphere Android — Day 7 Final Testing & APK Build Guide

## Step 1: Run Automated Backend Security & End-to-End Tests (`D:\NEXUS_AI\MemoSphere-Backend`)
```powershell
cd D:\NEXUS_AI\MemoSphere-Backend
Expand-Archive -Path "$HOME\Downloads\MemoSphere-Backend-Day7.zip" -DestinationPath . -Force
.\.venv\Scripts\pip.exe install pytest httpx
.\.venv\Scripts\python.exe -m pytest -v
```
This automatically verifies `/health`, Register/Login/Refresh, multi-user isolation (User B cannot access User A's memories or alarms), Approvals, Alarms, Assistant, and Privacy Redaction.

## Step 2: Apply Day 7 Android Update (`D:\NEXUS_AI\MemoSphere-Android`)
```powershell
cd D:\NEXUS_AI\MemoSphere-Android
Expand-Archive -Path "$HOME\Downloads\MemoSphere-Android-Day7.zip" -DestinationPath . -Force
npx expo install expo-build-properties
npx tsc --noEmit
npx expo-doctor
```
*(If `eas.json` has `http://10.141.206.120:8000`, confirm that matches your current PC Wi-Fi IP via `ipconfig`—or replace with your deployed HTTPS backend URL before building!)*

## Step 3: Build Your Installable Android APK via EAS Build
1. Install EAS CLI and log into your free Expo account:
   ```powershell
   npm install -g eas-cli
   eas login
   ```
2. Build the standalone installable **`.apk`** (`preview` profile — includes your native Kotlin `MediaProjection` Live Capture module + Foreground Service!):
   ```powershell
   eas build --platform android --profile preview
   ```
3. When EAS finishes (~5–10 minutes), scan the QR code or open the download link on your Android phone and install **MemoSphere.apk** directly (allow "Install from unknown sources" if prompted).

## Step 4: Test the Installed APK (Not Expo Go!)
- [ ] Register / Login / Close & reopen app (session persists in SecureStore) / Sign out
- [ ] Assistant chat (normal message, follow-up, empty input, offline recovery)
- [ ] Memory (load, search, filter, edit, forget with confirmation)
- [ ] Approvals (edit, approve into Memory/Alarms, reject)
- [ ] Alarms & Notifications (create, edit, toggle, delete, foreground + background notification)
- [ ] Live Capture (`Live Capture` -> Android system consent popup -> visible Foreground Service notification -> switch to Gmail/WhatsApp -> detections appear in **Approvals** -> `Stop Live` ends capture cleanly)

## Step 5: Final Git Commit & Push
Verify `.env` is NOT listed in `git status`, then push both repos!
```powershell
git status
git add .
git commit -m "Day 7: Final polish, Kotlin live screen observer, tests, and EAS APK build config"
git push
```
