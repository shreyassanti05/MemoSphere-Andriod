# MemoSphere Android — Day 1 Setup & Run Guide

Follow these exact steps on your computer to get the Day 1 foundation running on your Android phone (via Expo Go) or emulator.

## Step 1: Create the Expo Project
```bash
npx create-expo-app@latest MemoSphere-Android --template blank-typescript
cd MemoSphere-Android
```

Test that the default Expo app runs on your phone (install **Expo Go** from the Play Store):
```bash
npx expo start
# If your phone cannot reach your PC over Wi-Fi, run:
npx expo start --tunnel
```

## Step 2: Install Day 1 Dependencies
```bash
npx expo install react-native-paper react-native-safe-area-context react-native-screens expo-secure-store
npm install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs
npm install axios @tanstack/react-query zustand zod
```

## Step 3: Copy the Day 1 Files Into `MemoSphere-Android/`
Extract `MemoSphere-Android-Day1.zip` and copy its contents (`App.tsx`, `.env.example`, `.gitignore`, and the entire `src/` folder) directly into the root of `MemoSphere-Android/`.

Create your local `.env` file (ignored by Git):
```bash
cp .env.example .env
```
*(If using Expo's newer app-router template that created an `app/` folder, delete the default `app/` folder and make sure `"main": "index.ts"` in `package.json` points to `App.tsx` via `registerRootComponent(App)`.)*

## Step 4: Run & Verify Day 1 Checklist
```bash
npx tsc --noEmit
npx expo start
```
Verify on your Android phone/emulator:
- [ ] App launches cleanly with zero crashes
- [ ] Login screen renders with MemoSphere branding, email/password fields, and Create account / Forgot password links
- [ ] Entering an email and tapping **Login (Mock Preview)** navigates to the Dashboard
- [ ] Bottom tabs reach **Dashboard**, **Assistant**, **Memory**, **Approvals**, and **Alarms**
- [ ] Back navigation works from Register and Forgot Password back to Login
- [ ] Keyboard does not cover Login or Assistant inputs
- [ ] Every screen shows clean, honest empty/placeholder states

## Step 5: Share `src/types/contracts.ts` With Your Friend
Send `src/types/contracts.ts` to your friend building the desktop app so both clients and the shared FastAPI backend agree on exact field names and statuses (`pending | approved | edited | rejected | dismissed`).

## Step 6: First Git Commit
Verify `.env` is ignored (`git status` should NOT list `.env`), then commit:
```bash
git init
git add .
git commit -m "Set up MemoSphere Android app foundation"
```
