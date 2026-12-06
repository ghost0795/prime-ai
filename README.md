# Prime AI

Prime AI is a personal AI assistant project.

## Current status

The first responsive chat interface is in place. Conversations are stored locally in the browser. The AI engine, accounts, cloud sync, web search, image generation, file analysis and voice features are not connected yet.

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

## Next milestones

1. Connect a real AI model through a secure server-side API.
2. Add authentication and cloud conversation storage.
3. Add web search, file/image support and voice features.
4. Make the app installable as a Progressive Web App (PWA).

Never put private API keys in frontend code or commit them to GitHub.