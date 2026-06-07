# 🇲🇲 SRT Myanmar Translator

Translate any subtitle (.srt) file into native, natural-sounding **Myanmar (Burmese)** language using AI — free with Gemini, or via OpenAI.

## ✦ Features

- Upload any `.srt` subtitle file
- Translate from **any language** → **Myanmar (Burmese)**
- Supports **Gemini 2.0 Flash** (free tier) and **GPT-4o Mini**
- Browser-side API key input — **never stored on the server**
- Chunked translation for large files (handles 500+ subtitle blocks)
- Download translated `.srt` instantly

---

## 🚀 Deploy to Vercel (one-click)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/srt-myanmar-translator)

---

## 🛠 Local Development

```bash
# 1. Clone
git clone https://github.com/YOUR_USERNAME/srt-myanmar-translator.git
cd srt-myanmar-translator

# 2. Install
npm install

# 3. Run
npm run dev
# → http://localhost:3000
```

No `.env` needed — API keys are entered in the UI at runtime.

---

## 📡 API

The app exposes a single endpoint:

```
POST /api/translate
Content-Type: multipart/form-data
```

| Field | Type | Description |
|-------|------|-------------|
| `file` | File | `.srt` subtitle file |
| `apiKey` | string | Gemini or OpenAI API key |
| `provider` | `gemini` \| `openai` | AI provider (default: `gemini`) |
| `sourceLang` | string | Source language or `auto` (default: `auto`) |

**Response:**
```json
{
  "success": true,
  "srt": "1\n00:00:01,000 --> 00:00:03,000\nမြန်မာဘာသာပြန်...\n\n...",
  "blockCount": 142
}
```

---

## 🔑 Getting a Free Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Click **Create API Key**
3. Paste it into the translator UI

Gemini 2.0 Flash free tier: **1,500 requests/day**, **1M tokens/min**

---

## 🏗 Tech Stack

- **Next.js 14** App Router
- **TypeScript**
- **Gemini 2.0 Flash** / **GPT-4o Mini**
- Custom SRT parser (no external deps)
- Deployed on **Vercel**

---

## 📄 License

MIT — free to use, fork, and modify.
