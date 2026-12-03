# Fresh-Machine Setup Prompts

Use these copy-and-paste prompts with a coding assistant on a new development machine. Run them from the repository root after cloning the `feat/expo-mobile-app` branch.

> Do not paste passwords, database URLs containing passwords, JWT secrets, Stripe keys, or other credentials into an AI chat. Put secrets only in local ignored `.env` files. Never commit `.env`, `mobile/.env`, `node_modules`, or generated build output.

## 1. Web App and Backend

```text
I cloned the CrumbSave repository on a new machine. Please help me configure and run the existing Next.js web app and PostgreSQL API locally.

Start by reading AGENTS.md and the root README.md. Inspect git status and preserve all existing changes. Do not reset, clean, switch branches, or overwrite files without asking me.

Check that Node.js is version 22.13 or newer and npm is available. Inspect .env.example and drizzle.config.json before suggesting database commands. Help me create a local .env.local with a local DATABASE_URL and a unique random JWT_SECRET. Do not ask me to paste secrets into chat or print secret values. STRIPE_SECRET_KEY is optional for local setup.

Help me start PostgreSQL, create a local app_db database, and verify that Drizzle uses the same local connection settings. Do not run schema push or migrations against a non-empty or remote database without first explaining the target and getting my confirmation.

Then install dependencies with npm install, apply the local schema only after confirming the database target, and start the app with npm run dev. Verify http://localhost:3000/api/health and report the web URL, API URL, any setup issues, and commands I should use next time.
```

Expected local URLs:

- Web: `http://localhost:3000`
- Health: `http://localhost:3000/api/health`
- API docs: `http://localhost:3000/api-docs`

## 2. Mobile App on Android

```text
I want to configure the CrumbSave Expo mobile app on this machine and run it on my Android device. Read AGENTS.md, mobile/README.md, mobile/package.json, and mobile/app.json first. Preserve existing changes and do not reset or clean the repository.

Check that Node.js is version 22.13 or newer. Install mobile dependencies with npm --prefix mobile install. Create mobile/.env locally from mobile/.env.example if needed, but do not commit it. Set EXPO_PUBLIC_API_URL to http://<THIS_COMPUTER_LAN_IP>:3000/api for a physical phone. Explain how to find the computer's LAN IP and ensure the phone and computer can reach each other; check Windows Firewall if necessary. The API must be running from the repository root with npm run dev.

On Windows, check that the Wi-Fi network profile is Private and that Windows Firewall allows inbound TCP 3000 and 8081 on the Private profile (see the troubleshooting section in mobile/README.md). Changing these requires administrator rights, so give me the commands to run myself rather than trying to elevate. Start Expo in LAN mode with npm --prefix mobile start. Use npm --prefix mobile run start:tunnel only as a fallback; it can drop and does not carry API traffic. Keep the Expo terminal open and have me scan the current QR code using Expo Go. Do not select the web target; this project is configured for iOS and Android only. If Expo Go fails, inspect the Metro terminal and the Expo Go error log before changing code.

After setup, verify npm --prefix mobile run typecheck and, if useful, npm --prefix mobile run export:android. Tell me the current Expo URL, the API URL used by the phone, and which terminal processes must stay running.
```

Notes for device URLs:

- Android emulator: `http://10.0.2.2:3000/api`
- Physical Android phone: `http://<computer-LAN-IP>:3000/api`
- iOS simulator: `http://localhost:3000/api` (requires macOS and Xcode)
- Expo's tunnel carries the JavaScript bundle, but it does not tunnel the API. A physical phone still needs to reach the computer's API URL, normally over the same Wi-Fi.

## 3. Expo Go Troubleshooting

```text
CrumbSave mobile is failing to open in Expo Go on Android. Diagnose the existing setup before editing anything.

Read mobile/README.md and inspect mobile/app.json, mobile/.env, and mobile/package.json without displaying any secrets. Check whether the current Expo Metro process is still running, whether its QR/tunnel endpoint is current, and whether the repository's /api/health endpoint responds. Read the full Metro output and ask me for the Expo Go "View error log" message if the failure is still ambiguous.

First check the known Windows cause: run Get-NetConnectionProfile and list inbound firewall rules for TCP 3000 and 8081. A Public network profile with no matching rules blocks the phone from both Metro and the API.

For ERR_NGROK_3200 or an offline exp.direct URL, confirm that the Expo tunnel process is still running and tell me to use a newly generated QR code. For "Failed to download remote update", determine whether the phone can reach the current tunnel's /status URL. For API failures after the bundle loads, verify EXPO_PUBLIC_API_URL from the phone's network perspective; localhost on a physical phone refers to the phone itself, not this computer.

Do not add react-native-web or switch to web bundling. Do not enable Stripe in Expo Go; card checkout is intentionally disabled until the backend has a confirmed Stripe payment flow. Make only the smallest verified fix and rerun the relevant mobile check.
```

## Current Mobile Scope

- Expo SDK 58, React Native, TypeScript, Expo Router
- Browse/search bakery packages, reserve with Cash on pickup, and view orders/pickup codes
- Bearer authentication stored with Expo SecureStore
- Stripe native dependency is present for future custom development builds, but StripeProvider is not imported in Expo Go
- Expo Notifications package is installed, but push delivery is not implemented
- The app is native iOS/Android only; browser web bundling is not configured
