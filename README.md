# Cogni

> Your AI-powered second brain — turn scattered knowledge into connected insights

Cogni is a desktop application that helps you manage and retrieve knowledge from various sources using AI-powered RAG (Retrieval-Augmented Generation) and knowledge graph visualization.

## Features

- 📚 **Multi-modal Knowledge Ingestion**: Support for PDF, Markdown, code, web content, audio, and images
- 🔍 **AI-powered Search**: Natural language queries with source attribution
- 🕸️ **Knowledge Graph**: Interactive visualization of knowledge relationships
- ⏱️ **Timeline View**: Track your knowledge acquisition over time
- 🔒 **Local-first**: Your data stays on your device

## Tech Stack

- **Desktop**: Tauri 2.0 (Rust + Web)
- **Frontend**: React + TypeScript + TailwindCSS
- **Backend**: Python FastAPI (Sidecar)
- **AI**: OpenAI/Claude/DeepSeek via LiteLLM
- **Vector DB**: ChromaDB
- **Database**: SQLite

## Getting Started

### Prerequisites

- Node.js >= 18
- Python >= 3.9
- Rust (via [rustup](https://rustup.rs/))

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/cogni.git
   cd cogni
   ```

2. Install frontend dependencies:
   ```bash
   npm install
   ```

3. Set up Python sidecar:
   ```bash
   cd python-sidecar
   python -m venv venv
   .\venv\Scripts\activate  # Windows
   # source venv/bin/activate  # macOS/Linux
   pip install -r requirements.txt
   cd ..
   ```

4. Run the development server:
   ```bash
   npm run tauri dev
   ```

## Project Structure

```
cogni/
├── src/                    # React frontend
├── src-tauri/              # Tauri Rust backend
├── python-sidecar/         # Python AI backend
├── package.json
└── README.md
```

## Development

- `npm run dev` - Start Vite dev server
- `npm run tauri dev` - Start Tauri development mode
- `npm run build` - Build for production
- `npm run tauri build` - Build Tauri application

## License

MIT
