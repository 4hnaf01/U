# Ahnaf AI setup

The updated `index.html`, `style.css`, and `script.js` add the chatbot interface. A separate backend is required because GitHub Pages only hosts static files.

## Before enabling it
OpenAI API usage may cost money. Ask a parent or guardian to help review the account, billing, and usage limits before enabling API access.

## Deploy the backend
1. In Cloudflare, open **Workers & Pages** and create a Worker.
2. Replace its starter code with `worker.js` from this package.
3. In Worker Settings → Variables and Secrets, add a SECRET named `OPENAI_API_KEY` with your OpenAI API key.
4. Add a variable named `ALLOWED_ORIGIN` with your exact GitHub Pages origin, e.g. `https://YOUR-USERNAME.github.io` (no trailing slash).
5. Deploy and copy the Worker URL ending in `.workers.dev`.

## Connect the website
In `script.js`, replace `PASTE_YOUR_CLOUDFLARE_WORKER_URL_HERE` in `AI_API_URL` with your deployed Worker URL. Keep the quotation marks. Upload the updated `index.html`, `style.css`, and `script.js` to your GitHub repository.

## Test
Open the live site and send a message in Ask Ahnaf AI. If it fails, check the Worker logs and confirm the secret, origin, and URL.

## Security
- Never put the API key in HTML, CSS, or browser JavaScript.
- A public chatbot can be used by anyone. Add usage limits/budget alerts and rate limiting before sharing widely.
- Chat history is kept only in the current browser tab's memory; there is no database or persistent chat storage.
- The assistant is instructed to state only the Ahnaf profile facts included in `worker.js`.
