# MemoSphere — Day 5 Setup & Test Guide (Alarms, Notifications & WebSocket)

## Step 1: Update FastAPI Backend (`D:\NEXUS_AI\MemoSphere-Backend`)
Press `Ctrl + C` if uvicorn is running, then run:
```powershell
cd D:\NEXUS_AI\MemoSphere-Backend
Expand-Archive -Path "$HOME\Downloads\MemoSphere-Backend-Day5.zip" -DestinationPath . -Force
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

## Step 2: Update Android App & Install `expo-notifications` (`D:\NEXUS_AI\MemoSphere-Android`)
```powershell
cd D:\NEXUS_AI\MemoSphere-Android
Expand-Archive -Path "$HOME\Downloads\MemoSphere-Android-Day5.zip" -DestinationPath . -Force
npx expo install expo-notifications
npx tsc --noEmit
npx expo start -c
```

## Step 3: Test All Day 5 Features on Your Phone
1. Open the **Alarms** tab -> check the **Live sync** chip (proves WebSocket connected cleanly).
2. Tap **Enable Notifications** if prompted.
3. Tap **Test (5s)** -> wait 5 seconds (try both with app open AND minimized to home screen!) -> watch the real Android notification + `ActiveAlarmModal` (Snooze 10m / Dismiss)!
4. Tap **Create Alarm** -> pick `+1 min`, enter a label, Save -> verify it persists in SQLite, appears on **Dashboard** (`Upcoming alarms`), and rings on your phone after 1 minute!
5. Test **Switch (enable/disable)**, **Edit**, and **Delete** -> verify changes sync immediately.
6. Go to **Approvals** -> approve a **Create Reminder** suggestion -> watch it automatically create a real Alarm and push live to **Alarms** over WebSocket!

## Step 4: Commit & Push Day 5
```powershell
cd D:\NEXUS_AI\MemoSphere-Android
git add .
git commit -m "Day 5: Add backend-synced alarms, Android notifications, and WebSocket live updates"
git push
```
