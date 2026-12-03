# CrumbSave Mobile

Expo + React Native app for iOS and Android. The existing Next.js app remains the backend and web client.

## Stack

- Expo SDK 58, React Native, TypeScript, Expo Router
- TanStack Query for API data and cache invalidation
- React Hook Form + Zod for account form validation
- Expo SecureStore for the Bearer token
- Stripe React Native SDK configured for a future confirmed checkout flow
- Expo Notifications installed for future device-token and push support
- EAS Build / Submit configuration

## Run locally

Use Node.js 22.13 or newer. From this directory:

```powershell
npm install
```

Set `EXPO_PUBLIC_API_URL` in a local `.env` file:

```dotenv
# iOS simulator
EXPO_PUBLIC_API_URL=http://localhost:3000/api

# Android emulator
# EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api

# Physical device: use the computer's LAN IP, e.g.
# EXPO_PUBLIC_API_URL=http://192.168.1.25:3000/api
```

Start the existing backend/web app from the repository root in another terminal:

```powershell
npm run dev
```

Start the mobile app from `mobile/`:

```powershell
npm start
```

For a physical phone that cannot reach the computer over the local network, start Expo using the ngrok tunnel from the repository root:

```powershell
npm --prefix mobile run start:tunnel
```

This project targets **iOS and Android**, not browser web. In the Expo terminal, press `a` to open an Android emulator or scan the QR code with Expo Go on a phone on the same network. Do not press `w`; web bundling is not configured and reports a missing `react-native-web` dependency.

On Windows, use an Android emulator or Expo Go on a physical phone. The iOS simulator requires macOS and Xcode. Stripe or other native config changes require a development build; use Android Studio locally or EAS Build.

## App flows currently wired

- Browse and search available package listings
- Filter by Bread, Pastry, and Sweets
- Reserve quantity with Cash on pickup
- Register/login using the existing API and store the Bearer token in SecureStore
- View user impact and order pickup codes
- Refresh package and order data

Card checkout is intentionally not exposed yet. The current backend marks card payments as paid without a confirmed Stripe payment; implement PaymentIntent confirmation and signed webhooks before enabling it. Push notifications are not yet sent because the backend has no device-token registration or notification delivery endpoints.

## Validation and builds

```powershell
npm --prefix mobile run typecheck
npm --prefix mobile run export:android
npm --prefix mobile run export:ios
```

EAS build profiles are in `eas.json`. Before publishing, register the iOS bundle ID and Android package ID, create the Apple Pay merchant identifier, configure Stripe and EAS credentials, and use production API URLs.
