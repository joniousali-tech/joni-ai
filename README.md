# JONI AI — Free Hybrid Edition

A Persian RTL React + Vite chatbot with two inference paths:

- **Cloud:** Groq API using its free tier (quota/rate limits apply). The API key stays on the server.
- **Local:** Qwen2.5-0.5B-Instruct through Transformers.js in the user's browser. The model is downloaded on first use and runs on WebGPU when available, otherwise WASM/CPU.
- **Hybrid (default):** tries Groq first, then automatically falls back to the local browser model if the cloud endpoint fails.

There is no OpenAI API dependency or OpenAI API key requirement.

## Run locally

```bash
npm install
npm run dev
```

To test the cloud function locally, install Vercel CLI and run `vercel dev`, with `GROQ_API_KEY` set in your local environment. Local mode does not require a cloud API key.

## Deploy on Vercel

1. Push the project to GitHub and import the repository in Vercel.
2. Framework: Vite; Build command: `npm run build`; Output directory: `dist`.
3. In Vercel → Project → Settings → Environment Variables, add:
   - Name: `GROQ_API_KEY`
   - Value: your Groq API key
   - Environment: Production (and Preview if desired)
4. Save and redeploy. Do not put the key in GitHub, frontend code, or chat messages.
5. If you do not want to create a Groq key, leave it unset and choose **Local on device** or **Hybrid**; hybrid will fall back to local mode.

Create a Groq key at https://console.groq.com/keys. Groq's free tier has model-specific rate limits and can change; check https://console.groq.com/docs/rate-limits. When its free quota is reached, hybrid mode uses the local model if the user's device supports it.

## Important limits

- Free cloud service is quota-limited, not unlimited. Do not promise unlimited free usage to visitors.
- Local mode downloads a model from Hugging Face the first time (several hundred MB may be required). It needs a modern browser and enough RAM/storage. WebGPU availability varies; WASM/CPU fallback can be much slower.
- The local model is small and may be less capable than a large hosted model, especially for Persian, long prompts, and complex reasoning.
- The first local response can take a while. Model files are cached by the browser when possible.
- Cloud requests are processed by Groq. Local requests are processed in the visitor's browser.

## Project structure

- `src/` — React interface and local model loader
- `api/chat.js` — serverless Groq proxy
- `vercel.json` — Vercel routing
