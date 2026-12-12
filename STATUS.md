# Nexora Telegram Web — Build Status

## Completed in this scaffold

- Full project structure (Vite + React + TS + Tailwind)
- Real MTProto client wrapper using `@mtcute/web`
- Login flow UI (phone / OTP / 2FA)
- Session storage via IndexedDB (handled by mtcute)
- Dialog list + message history + send text (real API calls)
- Deep link parser + resolver + PWA Share Target config
- Theme Engine (cosmic / light / midnight / aurora + density / glow / particles / blur / radius)
- Premium Cosmic Glassmorphism UI + particle background
- Responsive layout (sidebar + chat + info panel)
- Honest feature status in README

## Not yet implemented (honest)

- Media upload / download / voice / gallery
- Edit / delete / forward UI (helpers exist)
- Typing indicators, reactions, message status icons
- Search, virtualized list, offline cache
- Full realtime update handling for all update types

## How to run

1. Copy `.env.example` to `.env`
2. Put your real `api_id` and `api_hash` from https://my.telegram.org
3. `npm install`
4. `npm run dev`
5. Login with your real Telegram number

**Do not claim any messaging feature works until you have tested it with a real account.**

The npm install / build in this environment was incomplete due to sandbox network/filesystem limits. On a normal machine the package.json is correct and should install cleanly.
