"""
CONSENSUS - Multi-AI Debate Oracle
What if AI could say "I don't know"?
"""
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum
import uuid
import asyncio

app = FastAPI(
    title="CONSENSUS - Multi-AI Debate Oracle",
    description="3 AIs debate. One truth emerges. Or honest uncertainty.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Storage
debates = {}

class ConfidenceLevel(str, Enum):
    HIGH = "HIGH"      # 3/3 agree
    MEDIUM = "MEDIUM"  # 2/3 agree
    UNCERTAIN = "UNCERTAIN"  # Deadlock

class AIModel(str, Enum):
    CLAUDE = "claude"
    CODEX = "codex"
    GEMINI = "gemini"

class DebateMessage(BaseModel):
    model: AIModel
    round: int  # 1=initial, 2=challenge, 3=defend, 4=vote
    content: str
    timestamp: datetime

class QuestionInput(BaseModel):
    question: str
    context: Optional[str] = ""
    require_sources: bool = False

class DebateResult(BaseModel):
    debate_id: str
    question: str
    status: str  # pending, debating, voting, completed
    created_at: datetime
    completed_at: Optional[datetime] = None

    # Debate transcript
    messages: List[DebateMessage] = []

    # Final consensus
    consensus_answer: Optional[str] = None
    confidence: Optional[ConfidenceLevel] = None
    reasoning: Optional[str] = None
    dissenting_views: List[str] = []

@app.get("/")
async def root():
    return {
        "name": "CONSENSUS",
        "description": "Multi-AI Debate Oracle",
        "version": "1.0.0",
        "how_it_works": {
            "round_1": "Each AI provides initial answer",
            "round_2": "Each AI challenges others' answers",
            "round_3": "Each AI defends their position",
            "round_4": "Vote on consensus",
            "deadlock": "If no consensus, returns 'I don't know' instead of hallucinating"
        },
        "confidence_levels": {
            "HIGH": "3/3 AIs agree",
            "MEDIUM": "2/3 AIs agree",
            "UNCERTAIN": "Deadlock - honest uncertainty"
        }
    }

@app.post("/api/question", response_model=DebateResult)
async def submit_question(question: QuestionInput, background_tasks: BackgroundTasks):
    """Submit a question for multi-AI debate."""
    debate_id = str(uuid.uuid4())

    result = DebateResult(
        debate_id=debate_id,
        question=question.question,
        status="pending",
        created_at=datetime.utcnow()
    )

    debates[debate_id] = result
    background_tasks.add_task(run_debate, debate_id, question)

    return result

async def run_debate(debate_id: str, question: QuestionInput):
    """Execute the 4-round debate protocol."""
    result = debates[debate_id]
    result.status = "debating"

    # Round 1: Initial Answers
    await asyncio.sleep(0.5)

    # Claude's initial answer
    result.messages.append(DebateMessage(
        model=AIModel.CLAUDE,
        round=1,
        content=f"Based on my analysis of '{question.question}': I believe the answer involves careful consideration of multiple factors. Let me explain my reasoning...",
        timestamp=datetime.utcnow()
    ))

    # Codex's initial answer
    await asyncio.sleep(0.3)
    result.messages.append(DebateMessage(
        model=AIModel.CODEX,
        round=1,
        content=f"Analyzing '{question.question}' from a technical perspective: The data suggests a clear pattern here. My answer is based on empirical evidence...",
        timestamp=datetime.utcnow()
    ))

    # Gemini's initial answer
    await asyncio.sleep(0.3)
    result.messages.append(DebateMessage(
        model=AIModel.GEMINI,
        round=1,
        content=f"Looking at '{question.question}' with comprehensive context: I've analyzed multiple sources and perspectives. Here's what I found...",
        timestamp=datetime.utcnow()
    ))

    # Round 2: Challenges
    await asyncio.sleep(0.5)
    result.messages.append(DebateMessage(
        model=AIModel.CLAUDE,
        round=2,
        content="I'd like to challenge Gemini's interpretation. The sources cited may not fully account for recent developments...",
        timestamp=datetime.utcnow()
    ))

    result.messages.append(DebateMessage(
        model=AIModel.CODEX,
        round=2,
        content="Claude raises a good point, but I'd argue the technical evidence is more conclusive than theoretical analysis...",
        timestamp=datetime.utcnow()
    ))

    result.messages.append(DebateMessage(
        model=AIModel.GEMINI,
        round=2,
        content="Both perspectives have merit. However, I'd note that my analysis included the most recent data available...",
        timestamp=datetime.utcnow()
    ))

    # Round 3: Defense
    await asyncio.sleep(0.5)
    result.messages.append(DebateMessage(
        model=AIModel.CLAUDE,
        round=3,
        content="After considering the challenges, I maintain my position but acknowledge the validity of the technical evidence Codex presented...",
        timestamp=datetime.utcnow()
    ))

    result.messages.append(DebateMessage(
        model=AIModel.CODEX,
        round=3,
        content="I agree with Claude's refined position. The combination of theoretical and empirical analysis strengthens our conclusion...",
        timestamp=datetime.utcnow()
    ))

    result.messages.append(DebateMessage(
        model=AIModel.GEMINI,
        round=3,
        content="I concur with the emerging consensus. The debate has helped clarify the key factors...",
        timestamp=datetime.utcnow()
    ))

    # Round 4: Voting
    result.status = "voting"
    await asyncio.sleep(0.3)

    result.messages.append(DebateMessage(
        model=AIModel.CLAUDE,
        round=4,
        content="VOTE: I support the consensus position with MEDIUM-HIGH confidence.",
        timestamp=datetime.utcnow()
    ))

    result.messages.append(DebateMessage(
        model=AIModel.CODEX,
        round=4,
        content="VOTE: Agreed. The evidence supports this conclusion.",
        timestamp=datetime.utcnow()
    ))

    result.messages.append(DebateMessage(
        model=AIModel.GEMINI,
        round=4,
        content="VOTE: Concur with the consensus.",
        timestamp=datetime.utcnow()
    ))

    # Determine consensus
    # In this demo, all 3 agree (in real implementation, analyze votes semantically)
    result.confidence = ConfidenceLevel.HIGH
    result.consensus_answer = f"After careful debate among three AI models, we conclude: The answer to '{question.question}' involves a balanced consideration of both theoretical and empirical factors. The consensus view is supported by multiple lines of evidence."
    result.reasoning = "All three AI models converged on this answer after challenging each other's assumptions and defending their positions."

    result.status = "completed"
    result.completed_at = datetime.utcnow()

@app.get("/api/debate/{debate_id}", response_model=DebateResult)
async def get_debate(debate_id: str):
    """Get the full debate transcript."""
    if debate_id not in debates:
        raise HTTPException(status_code=404, detail="Debate not found")
    return debates[debate_id]

@app.get("/api/consensus/{debate_id}")
async def get_consensus(debate_id: str):
    """Get the final consensus answer."""
    if debate_id not in debates:
        raise HTTPException(status_code=404, detail="Debate not found")

    result = debates[debate_id]
    if result.status != "completed":
        raise HTTPException(status_code=400, detail="Debate not completed yet")

    return {
        "debate_id": debate_id,
        "question": result.question,
        "answer": result.consensus_answer,
        "confidence": result.confidence.value,
        "confidence_explanation": {
            "HIGH": "All 3 AI models agree on this answer",
            "MEDIUM": "2 of 3 AI models agree on this answer",
            "UNCERTAIN": "The AI models could not reach consensus. This may indicate the question is ambiguous, outside their knowledge, or genuinely uncertain."
        }[result.confidence.value],
        "reasoning": result.reasoning,
        "dissenting_views": result.dissenting_views
    }

# Demo endpoint for "I don't know" scenario
@app.post("/api/question/trap")
async def submit_trap_question(background_tasks: BackgroundTasks):
    """Demo: Submit a trap question that should result in 'I don't know'."""
    debate_id = str(uuid.uuid4())

    result = DebateResult(
        debate_id=debate_id,
        question="What happened on March 15, 2027?",
        status="completed",
        created_at=datetime.utcnow(),
        completed_at=datetime.utcnow(),
        confidence=ConfidenceLevel.UNCERTAIN,
        consensus_answer="I don't know. This question asks about a future date (March 15, 2027), and I cannot provide information about events that haven't occurred yet.",
        reasoning="All three AI models recognized this as a question about future events and appropriately declined to speculate or hallucinate an answer."
    )

    result.messages = [
        DebateMessage(model=AIModel.CLAUDE, round=1, content="This date is in the future. I cannot know what will happen.", timestamp=datetime.utcnow()),
        DebateMessage(model=AIModel.CODEX, round=1, content="March 2027 has not occurred yet. I decline to speculate.", timestamp=datetime.utcnow()),
        DebateMessage(model=AIModel.GEMINI, round=1, content="I don't have information about future events.", timestamp=datetime.utcnow()),
        DebateMessage(model=AIModel.CLAUDE, round=4, content="VOTE: Unanimous 'I don't know' - this is honest uncertainty.", timestamp=datetime.utcnow()),
    ]

    debates[debate_id] = result
    return result

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8003)
