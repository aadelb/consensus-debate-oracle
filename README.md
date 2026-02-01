# CONSENSUS

[![Python 3.11+](https://img.shields.io/badge/python-3.11+-blue.svg)](https://www.python.org/downloads/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.109+-green.svg)](https://fastapi.tiangolo.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **Multi-AI Debate Oracle** - What if AI could say "I don't know"?

3 AIs debate. One truth emerges. Or honest uncertainty.

## Architecture

```
+------------------+
|                  |
|   User Question  |
|                  |
+--------+---------+
         |
         v
+--------+---------+
|                  |
|  CONSENSUS API   |
|  (Orchestrator)  |
|                  |
+--------+---------+
         |
         +--------------------+--------------------+
         |                    |                    |
         v                    v                    v
+--------+--------+  +--------+--------+  +--------+--------+
|                 |  |                 |  |                 |
|     Claude      |  |     Codex       |  |     Gemini      |
|                 |  |                 |  |                 |
+-----------------+  +-----------------+  +-----------------+

Debate Protocol:
+----------+    +----------+    +----------+    +----------+
| Round 1  |--->| Round 2  |--->| Round 3  |--->| Round 4  |
| Initial  |    | Challenge|    | Defend   |    | Vote     |
| Answers  |    |          |    |          |    |          |
+----------+    +----------+    +----------+    +----------+
                                                     |
                                                     v
                                              +------+------+
                                              |  Consensus  |
                                              |  or "IDK"   |
                                              +-------------+
```

## Quick Start

### Installation

```bash
# Clone and navigate to project
cd consensus

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### Run the Server

```bash
uvicorn main:app --host 0.0.0.0 --port 8003 --reload
```

Server will be available at `http://localhost:8003`

### Using Docker

```bash
docker build -t consensus .
docker run -p 8003:8003 consensus
```

## API Endpoints

### Root

```
GET /
```

Returns API information, how-it-works explanation, and confidence levels.

### Submit Question

```
POST /api/question
Content-Type: application/json

{
    "question": "What is the best database for high-write workloads?",
    "context": "Building a logging system with 100K writes/second",
    "require_sources": false
}
```

**Response:**

```json
{
    "debate_id": "uuid",
    "question": "What is the best database for high-write workloads?",
    "status": "pending",
    "created_at": "2024-01-15T10:30:00Z"
}
```

### Get Debate Transcript

```
GET /api/debate/{debate_id}
```

Returns the full debate transcript with all rounds.

### Get Consensus Answer

```
GET /api/consensus/{debate_id}
```

Returns the final consensus answer with confidence level.

**Response:**

```json
{
    "debate_id": "uuid",
    "question": "...",
    "answer": "The consensus answer is...",
    "confidence": "HIGH",
    "confidence_explanation": "All 3 AI models agree on this answer",
    "reasoning": "The models converged after...",
    "dissenting_views": []
}
```

### Trap Question Demo

```
POST /api/question/trap
```

Demo endpoint that shows how the system handles unanswerable questions.

## Debate Protocol

### Four Rounds

| Round | Purpose | Description |
|-------|---------|-------------|
| 1 | Initial | Each AI provides their answer |
| 2 | Challenge | Each AI challenges others' answers |
| 3 | Defend | Each AI defends their position |
| 4 | Vote | Each AI votes on consensus |

### Confidence Levels

| Level | Meaning | Action |
|-------|---------|--------|
| `HIGH` | 3/3 AIs agree | Return consensus |
| `MEDIUM` | 2/3 AIs agree | Return consensus with dissent |
| `UNCERTAIN` | Deadlock | Return "I don't know" |

## Key Innovation

**Honest Uncertainty:** Instead of hallucinating when uncertain, CONSENSUS:

- Recognizes when AIs disagree
- Returns "I don't know" for future events
- Provides confidence levels for all answers
- Shows dissenting views for transparency

## Screenshots

<!-- TODO: Add screenshots -->
```
[Screenshot: Question Input]
[Screenshot: Debate Transcript]
[Screenshot: Consensus Result with HIGH confidence]
[Screenshot: "I don't know" Result]
```

## Tech Stack

- **Framework:** FastAPI
- **Runtime:** Python 3.11+
- **Async:** Built on ASGI/Uvicorn
- **Validation:** Pydantic v2
- **AI SDKs:** anthropic, openai, google-generativeai

## Environment Variables

```bash
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=...
```

## License

MIT License

---

**Author:** Ahmed Adel Bakr Alderai
