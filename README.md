# MemoSphere — Android Client (Expo + Custom Kotlin)

> **Your Personal Intelligence Layer** — Mobile client for MemoSphere, connecting over HTTPS & WSS to the shared [MemoSphere FastAPI Backend](https://github.com/shreyassanti05/MemoSphere-Backend).

[![Live API Docs](https://img.shields.io/badge/Live%20Backend-Swagger%20Docs-3657C8?style=for-the-badge&logo=fastapi)](https://memosphere-backend.onrender.com/docs)
[![Platform](https://img.shields.io/badge/Android-Expo%20%2B%20Kotlin-0F9D91?style=for-the-badge&logo=android)](#native-android-modules)
[![OTA](https://img.shields.io/badge/Updates-EAS%20OTA-6D5CE7?style=for-the-badge&logo=expo)](#build--ota-updates)

---

## Highlights

- **Aurora Indigo Design System**: Cohesive Light (default) and Dark modes with selective frosted glass surfaces, high-contrast solid content cards, left slide-out Quick Access sidebar, and full OS + in-app **Reduce Motion** support.
- **Native Kotlin Screen Observation (`modules/screen-observer/`)**:
  - Uses Android `MediaProjection`, `VirtualDisplay`, and `ImageReader` with an Android 14/15 `onForegroundReady` foreground-service handshake.
  - On-device frame-signature change detection skips unchanged screens locally.
  - Configurable capture speeds (**Fast 2.5s**, **Balanced 4s**, **Saver 8s**) controllable live from the Observation Centre.
- **Native Android Share Sheet (`plugins/withAndroidShareIntent.js`)**: Share text or links from WhatsApp, Chrome, or Gmail directly into MemoSphere's **Remember This** screen.
- **Dedicated Contact Details & Unified Memory**: Separates *Needs Your Attention* (pending/postponed follow-ups) from *Confirmed Memories*, *Scheduled Alarms*, and chronological *Activity History*, plus Date & Time alarm scheduling.
- **6-State Signature AI Orb**: Real-state driven orb (`idle`, `listening`, `thinking`, `responding`, `error`, `paused`) powered by the cloud Gemini assistant.

---

## Architecture Overview

```mermaid
flowchart LR
    UI["Aurora Indigo Screens
Home · Memory · Contact Details · AI · Approvals · Alarms"]
    KT["Kotlin ScreenObserverModule
MediaProjection (2.5s / 4s / 8s)
+ Share Intent Receiver"]
    STATE["TanStack Query + Zustand + Zod v4
Expo SecureStore & Notifications"]
    API["Render Cloud Backend
https://memosphere-backend.onrender.com
HTTPS REST + WSS Alerts"]

    KT --> STATE
    UI <--> STATE
    STATE <-->|"JWT Auth + Auto Refresh"| API
```

---

## Tech Stack

- **Framework**: React Native `0.88`, Expo (`expo-dev-client`, `expo-updates`), TypeScript
- **Native Android**: Custom Kotlin Expo Module (`MediaProjection` + `ForegroundService`), Expo Config Plugin (`ACTION_SEND` Share Sheet)
- **Navigation & State**: React Navigation v7, TanStack Query, Zustand, Zod v4, React Native Paper
- **Security & Realtime**: Expo SecureStore (JWT access/refresh), authenticated `WSS` WebSockets, Expo Notifications

---

## Local Development

```powershell
npm install
npx tsc --noEmit
npx expo start --dev-client
```

Set your backend URL in `.env` (never commit `.env`):
```env
EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:8000
EXPO_PUBLIC_USE_MOCK=false
```

---

## Build & OTA Updates

- **Standalone Cloud APK**:
  ```powershell
  eas build -p android --profile preview
  ```
- **Over-the-Air UI Update (~20 seconds, no APK rebuild)**:
  ```powershell
  eas update --branch preview --message "UI update"
  ```

---

## Related Repository

- **Backend (FastAPI + PostgreSQL + Docker + ML)**: [shreyassanti05/MemoSphere-Backend](https://github.com/shreyassanti05/MemoSphere-Backend)

Built by **Shreyas Santi** · [GitHub](https://github.com/shreyassanti05)
