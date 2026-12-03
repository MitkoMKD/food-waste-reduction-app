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

If a physical phone cannot connect on Windows, first check the firewall and network profile; see [Troubleshooting](#troubleshooting-physical-phone-cannot-connect-windows). The ngrok tunnel is a fallback only, because it can drop and does not carry API traffic:

```powershell
npm --prefix mobile run start:tunnel
```

This project targets **iOS and Android**, not browser web. In the Expo terminal, press `a` to open an Android emulator or scan the QR code with Expo Go on a phone on the same network. Do not press `w`; web bundling is not configured and reports a missing `react-native-web` dependency.

On Windows, use an Android emulator or Expo Go on a physical phone. The iOS simulator requires macOS and Xcode. Stripe or other native config changes require a development build; use Android Studio locally or EAS Build.

## Troubleshooting: physical phone cannot connect (Windows)

**Symptoms**

- Expo Go shows "Something went wrong", and the error log says `java.io.IOException: Failed to download remote update`.
- Metro logs no bundle request from the phone.
- In tunnel mode, the `exp.direct` URL sometimes shows `ERR_NGROK_3200` (endpoint offline).

**Root cause**

The Windows Wi-Fi network profile was set to **Public**, and Windows Firewall had no inbound rule for Node or ports `3000` (API) and `8081` (Metro). The phone could not reach the computer at all.

The ngrok tunnel (`start:tunnel`) is not a reliable workaround:

- The tunnel periodically drops with "Tunnel connection has been closed", which makes the QR endpoint go offline.
- The tunnel only carries the JavaScript bundle. The app still calls the API at `EXPO_PUBLIC_API_URL` (the computer's LAN IP), which the firewall also blocks.

**Diagnose** (read-only, no admin needed)

```powershell
Get-NetConnectionProfile | Select-Object InterfaceAlias, NetworkCategory
Get-NetFirewallPortFilter -Protocol TCP | Where-Object { $_.LocalPort -in '8081','3000' } | Get-NetFirewallRule | Where-Object Direction -eq 'Inbound'
```

If the network category is `Public` and no inbound rules are listed, the phone is blocked.

**Fix** (requires administrator rights)

1. On a trusted network only, set the Wi-Fi profile to **Private**: Settings → Network & internet → Wi-Fi → your network → Network profile type → Private.
2. In an elevated PowerShell, allow the dev ports on private networks only:

   ```powershell
   New-NetFirewallRule -DisplayName "CrumbSave dev (3000, 8081)" -Direction Inbound -Protocol TCP -LocalPort 3000,8081 -Action Allow -Profile Private
   ```

3. Start Expo in LAN mode with `npm --prefix mobile start`.
4. On the phone, open `http://<computer-LAN-IP>:8081/status` in Chrome. It should show `packager-status:running`.
5. In Expo Go, close any old project and scan the new QR code.

To remove the rule after development:

```powershell
Remove-NetFirewallRule -DisplayName "CrumbSave dev (3000, 8081)"
```

**If you cannot change the firewall:** use an Android emulator. Set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api` in `mobile/.env`, restart Expo, and press `a`.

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
