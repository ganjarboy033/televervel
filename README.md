# Nexora Telegram Web — Premium Cosmic Edition

A browser-based Telegram **user client** built with Vite + React + TypeScript and `@mtcute/web` (MTProto). The current revision replaces sample conversations with actual Telegram dialogs, loads actual message history, sends text messages through MTProto, restores an existing session from IndexedDB on refresh, and accepts Telegram links shared from other Android apps through the installed PWA share target.

> Nexora is a third-party client and is not affiliated with Telegram. Use your own Telegram API credentials. Never provide your OTP or 2FA password to anyone other than this client during your own login.

## Features in this revision

- Phone number + Telegram code + optional 2-step verification login.
- Session restoration from the same IndexedDB database name used in the previous build: `nexora-telegram-account`.
- Real Telegram dialog list via `iterDialogs`.
- Real chat history via `getHistory`.
- Text sending via `sendText`.
- Incoming and edited message update listeners.
- PWA install metadata and Android share target for `t.me` / `telegram.me` links.
- Paste a Telegram link directly into the sidebar to open a public account, group, channel or invite link.
- Premium Cosmic UI, dark/light theme, mobile layout.

## 1. Configure Telegram API credentials

Create an app at https://my.telegram.org/apps. Add the credentials in Vercel → Project → Settings → Environment Variables:

- `VITE_TELEGRAM_API_ID`
- `VITE_TELEGRAM_API_HASH`

Redeploy after changing environment variables. `.env.example` is only a template; Vite/Vercel does not read `.env.example` as an active environment file. For local development, copy it to `.env` and fill the values.

Important: variables prefixed with `VITE_` are bundled into client-side JavaScript and are visible to visitors. Telegram API ID/hash are app credentials, not account session credentials. Never put phone codes, 2FA passwords, bot tokens, or exported session strings in Vercel environment variables or source control.

## 2. Run locally

```bash
npm install
npm run dev
```

Build locally:

```bash
npm run build
npm run preview
```

## 3. Deploy to Vercel

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Add both environment variables above for Production and Preview.
- Deploy again after saving environment variables.

The `vercel.json` rewrite sends app routes such as `/share` back to the Vite SPA entry point.

## 4. Use Telegram links from WhatsApp

A web app cannot register itself as Android's universal handler for Telegram's `t.me` domain because Nexora does not own that domain. This PWA includes the supported share-target route instead:

1. Open Nexora in Chrome on Android.
2. Install it using Chrome menu → **Add to Home screen / Install app**.
3. In WhatsApp, long-press or open a Telegram link, choose **Share**, then choose **Nexora**.
4. Nexora receives the shared URL and attempts to open the corresponding Telegram public chat or invite link using your signed-in Telegram account.

You can also copy a `t.me/...` link in WhatsApp and paste it into the "Tempel link t.me dari WhatsApp" field in Nexora.

For automatic interception when the user simply taps `https://t.me/...` inside WhatsApp without using Share, a native Android wrapper/APK with Android intent filters is required. A normal website/PWA cannot take ownership of another company's domain. Even with an APK, Android may show a chooser or require the user to set the app as a preferred link handler.

Supported link intent in this build: public username/chat links, public message links, and invite links accepted by mtcute's `joinChat`. Telegram special links (stickers, proxy, login widgets, bot start parameters, private `t.me/c/...` message routes) may need their own dedicated handling and are not guaranteed to open as a chat.

## 5. Persistence and privacy

- The Telegram authorization key is stored locally by mtcute in browser IndexedDB, using the stable database name `nexora-telegram-account`.
- Refreshing the page should recreate the client and restore that stored authorization. Clearing site data, changing browser profile, opening a different browser, or logging out removes access to that local session.
- The web app does not upload the Telegram session to the Nexora/Vercel server.
- Do not share your browser profile or device while signed in. Use Logout on shared devices.

## 6. Scope / remaining work

This revision makes the inbox, history, and text-send path real; it is not yet a full feature-parity Telegram client. Media upload/download, profile pictures, unread read receipts, folders/archive, contacts screens, stickers/reactions, voice notes, QR login, and full private-link routing remain future work. Voice/video calls are not included.

## References

- mtcute browser client: https://ref.mtcute.dev/modules/_mtcute_web
- mtcute storage guide: https://mtcute.dev/guide/topics/storage
- mtcute sign-in: https://mtcute.dev/guide/intro/sign-in
- mtcute dialogs/history API: https://ref.mtcute.dev/classes/_mtcute_web.index.TelegramClient
- Chrome PWA navigation: https://developer.chrome.com/docs/capabilities/pwa-navigation-management
- Telegram API: https://core.telegram.org/api
