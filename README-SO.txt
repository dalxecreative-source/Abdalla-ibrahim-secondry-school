ABDALLA IBRAHIM SECONDARY SCHOOL — PWA FILES

This package adds installable PWA support to the existing Vite + React project.

FILES
- index.html: updated page metadata, manifest link, and service-worker registration.
- src/App.jsx: the App.jsx file you uploaded, copied unchanged.
- public/manifest.webmanifest: Android install metadata.
- public/sw.js: service worker. It caches the app shell/static same-origin files only.
- public/icons/: app icons.

HOW TO ADD TO YOUR EXISTING GITHUB PROJECT
1. Keep your existing project files and package.json.
2. Replace the project's root index.html with this package's index.html.
3. Put src/App.jsx in the project's src folder only if it is the same file currently used by src/main.jsx. If your current App.jsx is already in src, it is the same source.
4. Copy the entire public folder into the project root. If a public folder already exists, merge these files into it; do not delete your existing public files.
5. Do not replace main.jsx, package.json, or your Supabase environment variables.
6. Commit/push to GitHub. Netlify should build again automatically.

IMPORTANT
- Your existing src/main.jsx must import the App component from the matching file path (for example: import App from "./App.jsx";).
- Keep VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Netlify Environment variables.
- PWA installation requires the site to be served over HTTPS.
- After deploy, open the website in Chrome on Android, open the browser menu, and choose "Install app" or "Add to Home screen".
- Offline mode is limited to the cached app shell/static files. Supabase login and live database features still require internet.
