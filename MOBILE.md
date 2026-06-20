# Robots for Everyone — Phone App

The phone app uses [Capacitor](https://capacitorjs.com/) to wrap the same website UI in a native Android (and optionally iOS) shell.

## Prerequisites

- Node.js (already used for the website)
- **Android:** [Android Studio](https://developer.android.com/studio) with SDK installed
- **iOS (Mac only):** Xcode

## One-time setup

```bash
npm install
npm run cap:sync
```

## Configure the API for the app

Forms (Support, Create Account) call your Express server. In the phone app, set the server URL in `config.js`:

```javascript
window.APP_CONFIG = {
  apiBaseUrl: "https://your-deployed-server.com",
};
```

Then sync again:

```bash
npm run cap:sync
```

**Local testing on Android emulator** (with `npm start` on your PC):

```javascript
apiBaseUrl: "http://10.0.2.2:3000",
```

## Run on Android

```bash
npm run mobile:android
```

This opens Android Studio. Click **Run** to launch on an emulator or a connected phone.

Or from the command line:

```bash
npm run cap:sync
npx cap run android
```

## Run on iOS (Mac only)

```bash
npx cap add ios
npm run cap:sync
npx cap open ios
```

## After website changes

Whenever you edit `index.html`, `styles.css`, or `script.js`:

```bash
npm run cap:sync
```

Then rebuild/run the app in Android Studio or Xcode.

## Deploy the backend

The app UI runs on the device, but Support and Account forms still need your Node server deployed somewhere public (Railway, Render, VPS, etc.) with `SUPPORT_EMAIL` set in `.env`.
