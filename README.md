# Real-time Translation Frontend

React-based web interface for the real-time English → {Hindi | Telugu} speech translation system.

## Features

- Split-screen interface showing source (English) and target (Hindi/Telugu) segments
- Real-time audio streaming via LiveKit
- Segment-level highlighting while the translated audio is spoken
- Live microphone controls (start/stop) and connection state indicators
- Dynamic target language selector that syncs with the Python agent
- Visual status indicators for speech activity
- Modern, responsive UI with Tailwind CSS

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Usage

1. Start the Python agent first (see backend README)
2. Open the frontend in your browser
3. Enter your LiveKit server URL (e.g., `wss://your-project.livekit.cloud`)
4. Enter your LiveKit access token
5. Pick a target language (Hindi or Telugu)
6. Click **Connect**
7. Start speaking in English - you'll see:
   - English segments streaming in the left panel
   - Translated segments in the right panel (highlighted while spoken)
   - Audio playback of the translated speech

## LiveKit Connection

You'll need:
- **LiveKit Server URL**: Your LiveKit Cloud URL or self-hosted server URL
- **Access Token**: Generate a token with appropriate permissions

### Generating a Token

For development, you can use the LiveKit CLI:

```bash
livekit-cli token create \
  --api-key <your-api-key> \
  --api-secret <your-api-secret> \
  --join --room translation-room \
  --identity user123 \
  --valid-for 24h
```

Or use LiveKit Cloud's token generator in the dashboard.

## Build for Production

```bash
npm run build
```

The production build will be in the `dist/` directory.
