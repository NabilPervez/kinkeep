# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
# kinkeep


## v1.4.1 — ideas that sound like me

- Every message idea and reply is rewritten: warm, casual, confident, short sentences that ask how people are. The rules are at the top of `src/data/messageLines.ts`, and tests hold new lines to them.
- People greeted with salaam also get lines with insha'Allah and a dua.

## v1.4 — calmer layout

- **One layout for every screen:** a two-line title, plain rows with hairlines, one solid button. Boxes, gradients and coloured chips are gone; the category colour is on the avatar only. Rules from the `web-design-cisco` and `taste-frontend` skills.
- **Today** leads with who is due and one person to message. People due later are folded away.
- **People** is one A to Z list. Exports and the rhythm planner are under the ••• button.
- **Message screen:** Text, WhatsApp and Call stay above the keyboard. The app you last used with someone gets the solid button. Email, Telegram, sharing and copying are under More ways.
- **Messages:** a button adds the person's name, with a preview, and groups can be skipped.
- Shared parts: `PageHeader`, `PersonRow`, `ActionRow`, `MessageField`, and the `kk-` classes in `src/index.css`.

## v1.3 — fresh start

- **1.3.2, tab bar:** the app frame is pinned to the screen edges. Chrome on Android can keep an old `100dvh` value after switching apps, which pushed the tab bar 56px off the screen.
- **1.3.2, freezing:** a second open copy of KinKeep can no longer lock the saved list (`src/db/useLive.ts`). A slow list says it's loading instead of "0 people", and the app asks Android to keep its data when storage is low.
- **1.3.1, adding people:** new people show at the top of People as soon as they're saved, big selections load in parts, and an update can no longer reload the app while you're adding someone. Contact files from Samsung phones keep accented and Arabic names.

- When eight or more people are due, Today offers to spread them out at 2, 3 or 5 a day. "Last talked" doesn't change, and it can be undone.

## v1.2 — messages that sound like you

- **Three different ideas per person:** a question, an offer and a plain hello, matched to how you talk to them (playful, warm, respectful, professional) and greeting (Hey or Salaam).
- **Uses what's true:** your last note, birthdays, Eid, Ramadan, Jummah and long gaps. Gentle after hard news. The wording is in `src/data/messageLines.ts`.
- **No repeats:** a line isn't suggested twice to one person until the rest run out, or to two people in a week.
- **Reply ideas:** paste what they wrote. It is read on the device and not saved.
- **Updates:** Settings > Check for updates.
- Messages you send from KinKeep are now kept in that person's history, on the device, to avoid repeats and match your style.

### Simpler adding

- **Adding people:** choose them from the phone (Chrome on Android), set how often on one review screen, done. It replaces the four-page intro and the six frequency screens.
- **New people** show "Not talked yet", and first check-ins are spread out at two a day.
- **Fixes:** people without a last name can be saved; the same person isn't added twice; WhatsApp and Telegram links work for numbers saved without a country code (asks for your home country once, editable in Settings).
- **Tests:** `npm test`.

## v1.1 — Jewel Box redesign (Nov 2026)

- **New look:** light mode only, jewel tones (emerald accent; sapphire, amethyst, topaz, ruby, turquoise, onyx for categories), one font (Outfit), hairlines instead of glass and glows. Follows the Quiet Precision rules from the `web-design-cisco` skill.
- **Clearer UX:** 4-tab nav (Today · People · Messages · Settings); every screen opens at the top; 360px-safe layouts.
- **Easier to talk to friends:**
  - Editable message box before sending, plus "Need an opener?" conversation starters.
  - Call, Text, WhatsApp, Email and native Share from one dock; copy message; Telegram via the email sheet.
  - "Note for next time" saved with each check-in, shown as a *Remember* card next time you reach out.
  - Recent conversation history per person.
  - Snooze for tomorrow / 3 days / a week.
  - Favourites (star) pinned at the top of People.
  - Weekly pulse on Today: due now, reached this week, birthdays soon.
  - Restore from a JSON backup (Settings).
- **Fix:** Today's category filter used the pre-v4 `category` field, so filters showed nobody; it now reads `categories[]`.
