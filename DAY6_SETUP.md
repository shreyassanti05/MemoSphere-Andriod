# MemoSphere — Day 6 Setup & Test Guide (AI Assistant + Screen Observer)

## Step 1: Update Backend & Add Your Gemini API Key (`D:\NEXUS_AI\MemoSphere-Backend`)
Press `Ctrl + C` if uvicorn is running, then run:
```powershell
cd D:\NEXUS_AI\MemoSphere-Backend
Expand-Archive -Path "$HOME\Downloads\MemoSphere-Backend-Day6.zip" -DestinationPath . -Force
```
Open `D:\NEXUS_AI\MemoSphere-Backend\.env` in VS Code and add your Gemini API key (NEVER put it in the Android app or commit `.env`):
```env
GEMINI_API_KEY=your_real_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```
Start the backend:
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

## Step 2: Update Android App & Install `expo-image-picker` (`D:\NEXUS_AI\MemoSphere-Android`)
```powershell
cd D:\NEXUS_AI\MemoSphere-Android
Expand-Archive -Path "$HOME\Downloads\MemoSphere-Android-Day6.zip" -DestinationPath . -Force
npx expo install expo-image-picker
npx tsc --noEmit
npx expo start -c
```

## Step 3: Test the Complete Real Day 6 Flow on Your Phone
1. **Live AI Assistant**: Open the **Assistant** tab -> ask *"What alarms do I have?"* or *"Summarize my memories"* -> watch Gemini answer using your real SQLite data (follow up in the same conversation to verify `conversation_id` works!).
2. **Real Screen / Screenshot Analysis -> Approvals**:
   - On the **Dashboard**, inside the **Screen Observer** card, tap **Analyze Screenshot** -> pick a real screenshot of an email, WhatsApp chat, or missed call on your phone.
   - Gemini Vision analyzes it, redacts any OTP/card numbers, creates a real **Detection** + **Pending Suggested Actions** in SQLite, and pushes `detection_created` over WebSocket.
   - Tap **Review in Approvals** -> confirm the real AI suggestion is **PENDING** (never auto-executed) -> **Edit / Approve / Reject** it!
3. **Commit Day 6**:
   ```powershell
   git add .
   git commit -m "Day 6 - assistant and screen observer integration"
   git push
   ```
