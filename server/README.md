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
