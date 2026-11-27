# MemoSphere — Day 4 Setup & End-to-End Test Guide

## Step 1: Update the FastAPI Backend (`D:\NEXUS_AI\MemoSphere-Backend`)
In your Backend PowerShell window (press `Ctrl + C` if uvicorn is running):
```powershell
cd D:\NEXUS_AI\MemoSphere-Backend
Expand-Archive -Path "$HOME\Downloads\MemoSphere-Backend-Day4.zip" -DestinationPath . -Force
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
New SQLite tables (`memories`, `detections`, `suggested_actions`, `audit_logs`) are created automatically on startup.

## Step 2: Update the Android App (`D:\NEXUS_AI\MemoSphere-Android`)
In your Android PowerShell window:
```powershell
cd D:\NEXUS_AI\MemoSphere-Android
Expand-Archive -Path "$HOME\Downloads\MemoSphere-Android-Day4.zip" -DestinationPath . -Force
npx tsc --noEmit
npx expo start
```

## Step 3: Test the Complete Real Day 4 Flow on Your Phone
1. Open the **Approvals** tab -> tap **Load Labelled Test Detections** (writes real `is_test_data=true` detections with multiple suggested actions into SQLite).
2. Notice **1 Detection -> 2 Suggested Actions** (`Save Memory` + `Create Reminder`, and `Save Memory` + `Draft Reply`).
3. Tap **Edit** on a suggestion -> change title/details -> tap **Save Edit** (stays pending until you explicitly approve).
4. Tap **Approve** -> confirm dialog -> waits for backend -> disappears from Pending -> switch to **Memory** tab and see it saved in SQLite!
5. Tap **Reject** on another suggestion -> optional reason -> disappears after backend confirms.
6. On the **Memory** tab: test **Search**, **Channel Filter chips**, **Details**, **Edit**, and **Forget** (permanent deletion after confirmation).
7. Switch back to **Dashboard** -> watch live counts update directly from SQLite!

## Step 4: Commit & Push Day 4
```powershell
cd D:\NEXUS_AI\MemoSphere-Android
git add .
git commit -m "Day 4: Add live Unified Memory and Human Approval Queue"
git push
```
