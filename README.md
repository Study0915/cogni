# Cogni

> Your AI-powered second brain — turn scattered knowledge into connected insights

Cogni is a desktop application that helps you manage and retrieve knowledge from various sources using AI-powered RAG (Retrieval-Augmented Generation) and knowledge graph visualization.

## Features

- 📚 **Multi-modal Knowledge Ingestion**: Support for PDF, Markdown, code, web content, audio, and images
- 🔍 **AI-powered Search**: Natural language queries with source attribution
- 🕸️ **Knowledge Graph**: Interactive visualization of knowledge relationships
- ⏱️ **Timeline View**: Track your knowledge acquisition over time
- 🔒 **Local-first**: Your data stays on your device
- 🤖 **DeepSeek AI**: Powered by DeepSeek LLM for intelligent responses
- 📊 **Knowledge Insights**: Discover patterns and gaps in your knowledge

## Tech Stack

- **Desktop**: Tauri 2.0 (Rust + Web)
- **Frontend**: React + TypeScript + TailwindCSS
- **Backend**: Python FastAPI (Sidecar)
- **AI**: DeepSeek (primary) / OpenAI / Claude via LiteLLM
- **Embeddings**: Sentence Transformers (local) or OpenAI
- **Vector DB**: ChromaDB
- **Database**: SQLite
- **OCR**: PaddleOCR
- **Web Scraping**: Trafilatura + BeautifulSoup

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

4. Configure API keys:
   - Copy `python-sidecar/.env.example` to `python-sidecar/.env`
   - Add your DeepSeek API key: `DEEPSEEK_API_KEY=your_key_here`
   - (Optional) Add OpenAI API key for embeddings: `OPENAI_API_KEY=your_key_here`

5. Run the development server:
   ```bash
   # Windows
   dev.bat
   
   # Or manually
   npm run tauri dev
   ```

## Project Structure

```
cogni/
├── src/                    # React frontend
│   ├── components/         # UI components
│   ├── stores/             # Zustand state management
│   ├── utils/              # Utility functions
│   └── styles/             # CSS styles
├── src-tauri/              # Tauri Rust backend
│   └── src/                # Rust source code
├── python-sidecar/         # Python AI backend
│   ├── src/                # Python source code
│   │   ├── api/            # FastAPI endpoints
│   │   ├── db/             # Database models
│   │   ├── kg/             # Knowledge graph
│   │   ├── llm/            # LLM client
│   │   ├── parsers/        # File parsers
│   │   └── rag/            # RAG components
│   └── requirements.txt    # Python dependencies
├── package.json
├── dev.bat                 # Development script (Windows)
├── build.bat               # Build script (Windows)
└── README.md
```

## Development

### Quick Start (Windows)
```bash
# Start development environment
dev.bat

# Build for production
build.bat
```

### Development Verification

```bash
# Backend tests
cd python-sidecar
python -m pytest -q

# Frontend tests
npm test -- --run

# Smoke test checklist
# See docs/ops/windows-smoke-checklist.md
```

### Manual Commands
```bash
# Start Vite dev server only
npm run dev

# Start Tauri development mode
npm run tauri dev

# Build frontend only
npm run build

# Build Tauri application
npm run tauri build
```

### Python Backend
```bash
cd python-sidecar
python -m uvicorn src.main:app --host 127.0.0.1 --port 8000 --reload
```

## API Configuration

### DeepSeek (Recommended)
1. Get API key from [DeepSeek](https://platform.deepseek.com/)
2. Add to `python-sidecar/.env`:
   ```
   DEEPSEEK_API_KEY=your_key_here
   ```

### OpenAI (Optional, for embeddings)
1. Get API key from [OpenAI](https://platform.openai.com/)
2. Add to `python-sidecar/.env`:
   ```
   OPENAI_API_KEY=your_key_here
   ```

## Features in Detail

### Knowledge Ingestion
- **PDF**: Text extraction with PyMuPDF
- **Markdown**: Full markdown parsing
- **Code**: Syntax-aware parsing for Python, JavaScript, TypeScript, Rust, Go
- **Images**: OCR text extraction with PaddleOCR
- **Audio**: Transcription with OpenAI Whisper
- **Web**: Content extraction with Trafilatura

### AI Features
- **RAG (Retrieval-Augmented Generation)**: Search your knowledge base with natural language
- **Knowledge Graph**: Automatic entity and relationship extraction
- **Streaming Responses**: Real-time AI response streaming
- **Source Attribution**: See which documents informed each answer

### Knowledge Management
- **Timeline View**: Visualize your knowledge acquisition over time
- **Insights Dashboard**: Discover patterns and gaps in your knowledge
- **Graph Visualization**: Interactive knowledge graph with Cytoscape.js
- **Search**: Full-text search across all your knowledge

## Building for Production

### Windows
```bash
# Using the build script
build.bat

# Or manually
npm run tauri build
```

### Output Files
After building, you can find the application in:
- `src-tauri/target/release/` - Executable file
- `src-tauri/target/release/bundle/` - Installer packages

## License

MIT

## Acknowledgments

- [Tauri](https://tauri.app/) - Desktop application framework
- [FastAPI](https://fastapi.tiangolo.com/) - Python web framework
- [DeepSeek](https://deepseek.com/) - AI language model
- [Sentence Transformers](https://www.sbert.net/) - Text embeddings
- [Cytoscape.js](https://js.cytoscape.org/) - Graph visualization
