# MemoSphere — Anti-Distraction AI Personal Assistant

MemoSphere is an Android AI personal assistant built to protect your attention instead of spamming you with notifications. It quietly captures context in the background, organizes your memories, and surfaces only what matters through a clean Daily Briefing and human-in-the-loop approvals.

## What It Does
- **Daily Briefing:** One calm, structured summary of your day instead of noisy push alerts.
- **Smart Memory & Assistant:** Remembers your context and lets you set reminders or alarms in plain English.
- **Native Kotlin Screen Observer:** Runs on Android with 3 battery modes (**2.5s Fast**, **4s Balanced**, **8s Battery Saver**) and skips duplicate screens to save battery and data.
- **Human-in-the-Loop Approvals:** The AI asks for your sign-off before taking important actions.
- **Aurora Indigo UI:** Dark-mode glassmorphic interface designed to be easy on the eyes.

## How It Works

```mermaid
flowchart LR
    A[Android App<br/>Expo + Native Kotlin] <-->|HTTPS / WebSockets| B[FastAPI Backend<br/>Docker on Render]
    B <--> C[(PostgreSQL Database)]
```

## Tech Stack
- **Mobile App:** Expo (React Native), TypeScript, Native Kotlin Module
- **Backend:** FastAPI (Python), WebSockets (WSS), Rate Limiting
- **Database:** PostgreSQL
- **Deployment:** Docker on Render

## Links
- **Live API Docs (Swagger):** https://memosphere-backend.onrender.com/docs
- **Demo Video:** *(Coming soon)*
