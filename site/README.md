# Apple Wrapped React app

Run commands from the repository root:

```sh
npm install
npm run dev
```

The React + Vite app runs at http://localhost:3000. Components live in `src/App.jsx`, the connection hook in `src/useReplay.js`, and styles in `src/styles.css`. The shared data model is imported from `../extension/replay-model.js`.

`npm run build` creates the portable static build in `site/dist/`. `npm run preview` serves that build locally on port 3000. `npm run prepare:companion` regenerates the companion ZIP in `site/public/` using Node only.

There is no OpenAI/Sites hosting configuration. The companion allows only the local app's origin and communicates directly with Apple for authentication and data retrieval. No API keys are required for the main app.
