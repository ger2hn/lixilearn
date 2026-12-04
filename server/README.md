# LixiLearn server

## Requirements

- Node.js 20 or newer and npm.
- Java 17 or newer for Firebase Emulator Suite.
- Firebase CLI (`npm install --global firebase-tools`).

## Install and run

From this directory:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

The health endpoint is available at `http://localhost:3000/health`.

Run the type check and tests with:

```powershell
npm run typecheck
npm test
```

## Firebase Emulator

Install Java and make sure `java -version` works in PowerShell. Install the Firebase CLI with
`npm install --global firebase-tools`, then start the Auth and Firestore emulators from this
directory:

```powershell
npm run emulator
```

The emulator project is `demo-lixilearn`; Auth uses port 9099 and Firestore uses port 8080.
The `.env.example` points the server at these local emulators. Never put production credentials
or API keys in source control.

## API conventions

All application endpoints use the `/api` prefix and require a Firebase ID token in the
`Authorization: Bearer <token>` header; `/health` is public. Attempt payloads use
`tzOffsetMinutes` with the same sign convention as JavaScript `Date.getTimezoneOffset()`:
UTC minus local time (for example, `-420` for UTC+7).

Run the API and Firestore rules integration tests against started emulators with:

```powershell
$env:RUN_FIRESTORE_INTEGRATION = "true"
$env:FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080"
$env:FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"
npm test
```

`firestore.rules` permits authenticated clients to read only their own user documents and
subcollections; all client writes and all other direct Firestore access are denied.

`POST /api/chat` uses `GEMINI_API_KEY` from the server environment and returns a friendly
message when the key is not configured. `GET /api/recommend` currently returns due SRS items
with `probability: null`; `ML_SERVICE_URL` is reserved for a future compatible `/predict`
integration.

## Learning content

From this directory, generate the original grammar exercises, validate the JSON, then seed it:

```powershell
npm run generate:questions
npm run validate:content
npm run seed
```

The generator imports the tense catalog from `mobile/data/tenses.ts` and writes 13 grammar
lessons (including Near Future) with eight reviewed-false questions each. Oxford-derived
vocabulary content is intentionally not generated; no Oxford definitions or examples are
copied into this server.
