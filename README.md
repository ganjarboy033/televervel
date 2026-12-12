# Nexora Telegram Web

**Premium Cosmic Telegram Web Client** powered by real MTProto (`@mtcute/web`).

> No simulated chats. No fake messages. Every dialog and message comes from your Telegram account.

## Features

- **Real MTProto** via `@mtcute/web` (not Bot API)
- Login: phone → OTP → 2FA
- Persistent session (IndexedDB)
- Real dialogs, history, send/receive
- Deep links: `t.me/username`, invite hashes, message links
- PWA + Share Target
- Theme Engine: Cosmic / Light / Midnight / Aurora + density, glow, particles, blur
- Responsive glassmorphism UI

## Setup

1. Clone / open this folder
2. Copy `.env.example` → `.env` and fill your API credentials from [my.telegram.org](https://my.telegram.org)
3. Install & run:

```bash
npm install
npm run dev
```

4. Open http://localhost:5173

## Build

```bash
npm run build
npm run preview
```

## Architecture

```
src/
  lib/telegram/     → client, chats, deeplink (MTProto)
  themes/           → engine + cosmic CSS tokens
  components/       → Sidebar, ChatPanel, ThemePanel, Particles
  pages/            → LoginScreen, MainLayout
```

## Honest status

| Feature                    | Status                          |
|---------------------------|---------------------------------|
| Login + session restore   | Implemented (needs real API ID) |
| Dialog list               | Implemented                     |
| Message history           | Implemented                     |
| Send text                 | Implemented                     |
| Realtime new messages     | Basic listener                  |
| Edit / delete / forward   | API helpers ready               |
| Media upload/download     | Not yet (UI disabled)           |
| Voice messages            | Not yet                         |
| Reactions / typing        | Not yet                         |
| Search                    | Not yet                         |
| Virtualized list          | Planned                         |

Do **not** claim a feature works until you have tested it against a real Telegram account.

## License

MIT · Nexora
