# Nexora Telegram Web — Cosmic Client (Real MTProto Build)

Nexora is a third-party **Telegram user client** that talks to Telegram directly from the browser using MTProto via `@mtcute/web`. It is not a mock chat app and is not affiliated with Telegram.

This project deliberately contains **no sample conversations or fake messages**. The chat list, contact list, message history, outgoing text, uploads, search results, and archive list are requested from Telegram after the user authorizes their own account. There is no local mock-data fallback: when Telegram cannot be reached, the interface reports the actual error or an empty result.

## Implemented in this build

- Real Telegram user authorization: phone number, one-time code, and optional 2-step verification password.
- Session restore from the same IndexedDB storage key used by the earlier Nexora project: `nexora-telegram-account`.
- MTProto engine runs in a dedicated Web Worker so encryption, transport, and update processing do not block the visual UI.
- Older message history can be requested from Telegram using its real pagination cursor.
- Telegram dialogs loaded from `iterDialogs` (normal and archived folder views).
- Actual history loaded from `getHistory`.
- Actual outgoing text via `sendText`.
- Actual file/photo/document upload via `sendMedia` + `InputMedia.auto`, with upload progress.
- On-demand media download via `downloadAsBuffer`.
- Real Telegram contacts through `getContacts`.
- Global account message search through `searchGlobal`.
- Incoming/edit/delete updates trigger a refresh of the selected chat and dialog list; unread state comes from Telegram dialogs.
- Mark history as read when a chat is opened.
- Open public `t.me` / `telegram.me` usernames, public message links, supported private `t.me/c/...` links for chats the account can already access, invite links, chatlist links, and common `tg://resolve` / `tg://join` links.
- Android PWA Share Target: accept Telegram links shared from WhatsApp or another app through the Android share sheet.
- Cosmic UI, responsive mobile/desktop layout, dark/light theme, Vercel SPA rewrite, PWA metadata and service worker shell cache.

## Not Telegram feature parity yet

This is a functional client foundation, not a full replacement for the official Telegram apps. The following are **not implemented** in this delivery: voice/video calls, in-app voice recording, sticker picker, emoji/reaction picker, message edit/delete UI, reply/forward UI, QR login, profile-photo gallery, stories, secret chats, polls and full forum-topic controls. Media can be uploaded and downloaded; richer inline media previews and streaming are future work. Bot web-app/mini-app experiences and some special deep links need dedicated implementations.

Telegram may also limit certain actions according to account type, chat permissions, membership, premium status, region, or API restrictions.

## 1. Telegram API credentials

1. Visit <https://my.telegram.org/apps> and create your Telegram API application.
2. In Vercel → Project → Settings → Environment Variables, add:
   - `VITE_TELEGRAM_API_ID`
   - `VITE_TELEGRAM_API_HASH`
3. Enable the variables for Production and Preview, save, then redeploy.

For local development, copy `.env.example` to `.env` and fill in the values. **`.env.example` is only a template and is not read as an active environment file.** Never commit `.env`.

Because this is a browser MTProto client, Vite's `VITE_` configuration is bundled into browser JavaScript and can be inspected by visitors. Telegram API ID/hash are application credentials, not the user's account session. Do not put phone codes, 2FA passwords, bot tokens, or exported user session strings into environment variables or source control. Telegram warns that API hashes cannot be revoked, so keep the application credentials private to the extent possible and use them only for this application.

## 2. Local development

```bash
npm install
npm run dev
```

Build and preview:

```bash
npm run build
npm run preview
```

## 3. Vercel deployment

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Add the two `VITE_TELEGRAM_*` environment variables as above.
- Use the same production hostname each time. IndexedDB sessions are origin-specific; a different preview URL or domain will have a separate browser session.

## 4. Android: open Telegram links shared from WhatsApp

A normal website/PWA cannot take over the `t.me` domain when a person simply taps a link inside WhatsApp. Android verified App Links require a domain-association file on the domain owner’s website; Nexora does not own `t.me`.

Supported workflow:

1. Open the production Nexora site in Chrome on Android.
2. Chrome menu → **Install app** / **Add to Home screen**.
3. In WhatsApp, use **Share** on the Telegram link.
4. Select **Nexora** in Android's share sheet.
5. Nexora receives the link, waits until the Telegram account is authorized, then resolves the link with MTProto.

You can also copy a link from WhatsApp and paste it into Nexora's `Tempel link t.me dari WhatsApp` field.

Direct link takeover on a tap, without Share, requires a native Android APK that registers a URL intent filter. Even then, automatic priority over Telegram's own verified links cannot be guaranteed because Nexora does not control the `t.me` domain; Android may display a chooser or keep opening the official Telegram app/browser.

## 5. Session persistence and privacy

- `@mtcute/web` stores the Telegram authorization in browser IndexedDB under `nexora-telegram-account`; the browser worker accesses the same origin's storage.
- The app checks the stored authorization with Telegram on refresh. A temporary network/API failure is shown as a connection error instead of being treated as a logged-out session.
- Session data is not sent to a Nexora backend. Vercel serves the static web application; MTProto requests go from the browser to Telegram.
- Refreshing the same domain/browser profile should preserve the session. Clearing site storage, logging out, switching browser/profile, or using a different preview URL removes access to that local session.
- Never share a browser profile/device while signed in. Use Logout on shared devices.

## 6. Troubleshooting

**It keeps returning to login after refresh**
- Confirm the browser did not clear site data and the production hostname did not change.
- Confirm the deployment still uses the same IndexedDB storage name `nexora-telegram-account`.
- If the session was revoked by Telegram or logged out from another session, sign in again.
- A network failure should show a connection error with Retry; it should not be confused with an empty Telegram account.

**The inbox is empty**
- This build does not seed test messages. An empty inbox means Telegram returned no dialogs for the logged-in account/folder, or the account has no conversations visible to the API.
- Use Refresh, check that you signed in to the intended account, and check the notice message for Telegram RPC errors.

**No Nexora choice in WhatsApp share sheet**
- Install the production site as a PWA from Chrome, then reopen WhatsApp.
- Ensure the shared item contains an actual `t.me` or `telegram.me` URL.

## 7. References

- Telegram API and MTProto: <https://core.telegram.org/api>
- Telegram API terms: <https://core.telegram.org/api/terms>
- mtcute browser quick start and Web Worker setup: <https://ref.mtcute.dev/modules/_mtcute_web>
- mtcute browser quick start: <https://mtcute.dev/guide/>
- mtcute sign-in: <https://mtcute.dev/guide/intro/sign-in>
- mtcute updates: <https://mtcute.dev/guide/intro/updates>
- mtcute file/media guide: <https://mtcute.dev/guide/topics/files>
- mtcute API reference: <https://ref.mtcute.dev/modules/_mtcute_web>
- Chrome PWA Share Target: <https://developer.chrome.com/docs/capabilities/web-apis/web-share-target>
