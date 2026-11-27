# MemoSphere Android — Day 2 Setup & Test Guide

## Step 1: Apply the Day 2 Delta Zip (1 Command)
Inside `D:\NEXUS_AI\MemoSphere-Android` (PowerShell):
```powershell
Expand-Archive -Path "$HOME\Downloads\MemoSphere-Android-Day2.zip" -DestinationPath . -Force
```

## Step 2: Update Your Local `.env` With Your PC LAN IP
Find your PC's IPv4 address (look for Wireless LAN adapter Wi-Fi -> IPv4 Address):
```powershell
ipconfig
```
Update `.env` (do NOT commit `.env`):
```env
EXPO_PUBLIC_API_URL=http://192.168.1.XXX:8000
EXPO_PUBLIC_WS_URL=ws://192.168.1.XXX:8000
EXPO_PUBLIC_USE_MOCK=false
```
*(If your friend's backend isn't running yet, you can either toggle **Preview** right inside the Dashboard, OR test against a tiny local FastAPI `/health` server on your PC.)*

## Step 3: Verify TypeScript & Restart Expo (Clear Env Cache)
```powershell
npx tsc --noEmit
npx expo start -c
```

## Step 4: Run the 8 Day 2 Tests on Your Phone
1. **Backend running & reachable**: Dashboard pill shows green **Connected**.
2. **Backend stopped**: Dashboard pill shows red **Unavailable** + error banner with **Retry**.
3. **Phone Wi-Fi off**: Shows clear connection error, app never crashes.
4. **Slow backend / timeout**: Shows **Connecting**, then timeout message after 10s.
5. **Backend returns error / bad JSON**: Displays clean error state safely.
6. **Retry after backend comes back**: Tap **Retry** -> flips cleanly back to **Connected**.
7. **Preview mode**: Tap **Preview** chip -> shows **Preview mode** + **Preview data** label.
8. **Navigation**: All 5 bottom tabs remain smooth even when backend is offline.

## Step 5: Commit Day 2 to GitHub
```powershell
git status   # verify .env is NOT listed
git add .
git commit -m "Day 2: Add backend health check, API client, and offline/loading states"
git push
```
