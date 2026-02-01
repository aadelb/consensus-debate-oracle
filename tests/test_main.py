"""
Unit tests for CONSENSUS - Multi-AI Debate Oracle.
"""
import asyncio
from datetime import datetime
from unittest.mock import patch

import pytest
from httpx import AsyncClient

# Import from main module
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from main import (
    app, debates, DebateResult, DebateMessage, ConfidenceLevel, AIModel
)


class TestRootEndpoint:
    """Tests for GET / endpoint."""

    @pytest.mark.anyio
    async def test_root_returns_correct_info(self, client: AsyncClient):
        """Test GET / returns correct application info."""
        response = await client.get("/")

        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "CONSENSUS"
        assert data["description"] == "Multi-AI Debate Oracle"
        assert data["version"] == "1.0.0"

    @pytest.mark.anyio
    async def test_root_contains_how_it_works(self, client: AsyncClient):
        """Test GET / returns how it works documentation."""
        response = await client.get("/")

        data = response.json()
        assert "how_it_works" in data
        how_it_works = data["how_it_works"]
        assert "round_1" in how_it_works
        assert "round_2" in how_it_works
        assert "round_3" in how_it_works
        assert "round_4" in how_it_works
        assert "deadlock" in how_it_works

    @pytest.mark.anyio
    async def test_root_contains_confidence_levels(self, client: AsyncClient):
        """Test GET / returns confidence level explanations."""
        response = await client.get("/")

        data = response.json()
        assert "confidence_levels" in data
        levels = data["confidence_levels"]
        assert "HIGH" in levels
        assert "MEDIUM" in levels
        assert "UNCERTAIN" in levels


class TestQuestionEndpoint:
    """Tests for POST /api/question endpoint."""

    @pytest.mark.anyio
    async def test_question_creates_debate(self, client: AsyncClient):
        """Test POST /api/question creates a new debate."""
        payload = {
            "question": "What is the best programming language for data science?",
            "context": "Consider performance, ecosystem, and ease of use",
            "require_sources": True
        }

        response = await client.post("/api/question", json=payload)

        assert response.status_code == 200
        data = response.json()
        assert "debate_id" in data
        assert data["question"] == payload["question"]
        assert data["status"] == "pending"

    @pytest.mark.anyio
    async def test_question_minimal_payload(self, client: AsyncClient):
        """Test POST /api/question with minimal required fields."""
        payload = {
            "question": "What is the capital of France?"
        }

        response = await client.post("/api/question", json=payload)

        assert response.status_code == 200
        data = response.json()
        assert data["question"] == payload["question"]

    @pytest.mark.anyio
    async def test_question_stores_in_memory(self, client: AsyncClient):
        """Test POST /api/question stores debate in memory."""
        payload = {
            "question": "Is Python better than JavaScript?"
        }

        response = await client.post("/api/question", json=payload)
        debate_id = response.json()["debate_id"]

        assert debate_id in debates
        assert debates[debate_id].question == payload["question"]

    @pytest.mark.anyio
    async def test_question_missing_required_fields(self, client: AsyncClient):
        """Test POST /api/question fails without required fields."""
        payload = {
            "context": "Some context"
            # Missing question
        }

        response = await client.post("/api/question", json=payload)

        assert response.status_code == 422

    @pytest.mark.anyio
    async def test_question_initializes_messages(self, client: AsyncClient):
        """Test POST /api/question initializes with empty messages."""
        payload = {
            "question": "Test question"
        }

        response = await client.post("/api/question", json=payload)

        data = response.json()
        assert data["messages"] == []


class TestGetDebateEndpoint:
    """Tests for GET /api/debate/{debate_id} endpoint."""

    @pytest.mark.anyio
    async def test_get_debate_returns_transcript(self, client: AsyncClient):
        """Test GET /api/debate/{id} returns debate transcript."""
        # Create a debate first
        payload = {
            "question": "Test question"
        }
        create_response = await client.post("/api/question", json=payload)
        debate_id = create_response.json()["debate_id"]

        # Get the debate
        response = await client.get(f"/api/debate/{debate_id}")

        assert response.status_code == 200
        data = response.json()
        assert data["debate_id"] == debate_id
        assert data["question"] == payload["question"]

    @pytest.mark.anyio
    async def test_get_debate_not_found(self, client: AsyncClient):
        """Test GET /api/debate/{id} returns 404 for non-existent debate."""
        response = await client.get("/api/debate/non-existent-id")

        assert response.status_code == 404
        assert "Debate not found" in response.json()["detail"]

    @pytest.mark.anyio
    async def test_get_debate_after_completion(self, client: AsyncClient):
        """Test GET /api/debate/{id} returns completed debate with messages."""
        payload = {
            "question": "What is 2 + 2?"
        }
        create_response = await client.post("/api/question", json=payload)
        debate_id = create_response.json()["debate_id"]

        # Wait for debate to complete
        await asyncio.sleep(4)

        response = await client.get(f"/api/debate/{debate_id}")

        data = response.json()
        assert data["status"] in ["debating", "voting", "completed"]
        assert len(data["messages"]) > 0

    @pytest.mark.anyio
    async def test_get_debate_message_structure(self, client: AsyncClient):
        """Test debate messages have correct structure."""
        payload = {
            "question": "Test question"
        }
        create_response = await client.post("/api/question", json=payload)
        debate_id = create_response.json()["debate_id"]

        await asyncio.sleep(4)

        response = await client.get(f"/api/debate/{debate_id}")

        data = response.json()
        if data["messages"]:
            message = data["messages"][0]
            assert "model" in message
            assert "round" in message
            assert "content" in message
            assert "timestamp" in message


class TestGetConsensusEndpoint:
    """Tests for GET /api/consensus/{debate_id} endpoint."""

    @pytest.mark.anyio
    async def test_consensus_not_found(self, client: AsyncClient):
        """Test GET /api/consensus/{id} returns 404 for non-existent debate."""
        response = await client.get("/api/consensus/non-existent-id")

        assert response.status_code == 404
        assert "Debate not found" in response.json()["detail"]

    @pytest.mark.anyio
    async def test_consensus_not_completed(self, client: AsyncClient):
        """Test GET /api/consensus/{id} returns 400 if debate not completed."""
        # Directly create a pending debate in storage to avoid race conditions
        debate_id = "test-pending-debate"
        debates[debate_id] = DebateResult(
            debate_id=debate_id,
            question="Test question",
            status="pending",  # Explicitly set to pending
            created_at=datetime.utcnow()
        )

        # Try to get consensus
        response = await client.get(f"/api/consensus/{debate_id}")

        assert response.status_code == 400
        assert "not completed" in response.json()["detail"]

    @pytest.mark.anyio
    async def test_consensus_debating_not_completed(self, client: AsyncClient):
        """Test GET /api/consensus/{id} returns 400 if still debating."""
        debate_id = "test-debating"
        debates[debate_id] = DebateResult(
            debate_id=debate_id,
            question="Test question",
            status="debating",  # Debate in progress
            created_at=datetime.utcnow()
        )

        response = await client.get(f"/api/consensus/{debate_id}")

        assert response.status_code == 400
        assert "not completed" in response.json()["detail"]

    @pytest.mark.anyio
    async def test_consensus_returns_answer(self, client: AsyncClient):
        """Test GET /api/consensus/{id} returns final answer."""
        payload = {
            "question": "What is the best programming paradigm?"
        }
        create_response = await client.post("/api/question", json=payload)
        debate_id = create_response.json()["debate_id"]

        # Wait for debate to complete
        await asyncio.sleep(4)

        response = await client.get(f"/api/consensus/{debate_id}")

        assert response.status_code == 200
        data = response.json()
        assert "debate_id" in data
        assert "question" in data
        assert "answer" in data
        assert "confidence" in data
        assert "reasoning" in data

    @pytest.mark.anyio
    async def test_consensus_structure(self, client: AsyncClient):
        """Test consensus response has correct structure."""
        payload = {
            "question": "Test question"
        }
        create_response = await client.post("/api/question", json=payload)
        debate_id = create_response.json()["debate_id"]

        await asyncio.sleep(4)

        response = await client.get(f"/api/consensus/{debate_id}")

        data = response.json()
        assert data["confidence"] in ["HIGH", "MEDIUM", "UNCERTAIN"]
        assert "confidence_explanation" in data
        assert "dissenting_views" in data


class TestTrapQuestionEndpoint:
    """Tests for POST /api/question/trap endpoint."""

    @pytest.mark.anyio
    async def test_trap_returns_uncertain(self, client: AsyncClient):
        """Test POST /api/question/trap returns UNCERTAIN confidence."""
        response = await client.post("/api/question/trap")

        assert response.status_code == 200
        data = response.json()
        assert data["confidence"] == "UNCERTAIN"

    @pytest.mark.anyio
    async def test_trap_admits_uncertainty(self, client: AsyncClient):
        """Test trap question response admits it doesn't know."""
        response = await client.post("/api/question/trap")

        data = response.json()
        assert "don't know" in data["consensus_answer"].lower()

    @pytest.mark.anyio
    async def test_trap_is_about_future(self, client: AsyncClient):
        """Test trap question is about future date."""
        response = await client.post("/api/question/trap")

        data = response.json()
        assert "2027" in data["question"]
        assert data["status"] == "completed"

    @pytest.mark.anyio
    async def test_trap_has_messages(self, client: AsyncClient):
        """Test trap question has debate messages."""
        response = await client.post("/api/question/trap")

        data = response.json()
        assert len(data["messages"]) > 0
        # All AIs should recognize they don't know - check for various uncertainty indicators
        for message in data["messages"]:
            if message["round"] == 1:
                content_lower = message["content"].lower()
                # Accept any uncertainty indicator
                uncertainty_indicators = [
                    "future", "don't", "cannot", "not occurred",
                    "hasn't", "will not", "unable", "speculate", "decline"
                ]
                assert any(indicator in content_lower for indicator in uncertainty_indicators), \
                    f"Expected uncertainty indicator in: {content_lower}"

    @pytest.mark.anyio
    async def test_trap_stores_in_memory(self, client: AsyncClient):
        """Test trap question is stored in memory."""
        response = await client.post("/api/question/trap")
        debate_id = response.json()["debate_id"]

        assert debate_id in debates

    @pytest.mark.anyio
    async def test_trap_has_reasoning(self, client: AsyncClient):
        """Test trap question has reasoning about uncertainty."""
        response = await client.post("/api/question/trap")

        data = response.json()
        assert data["reasoning"] is not None
        assert len(data["reasoning"]) > 0


class TestConfidenceLevelEnum:
    """Tests for ConfidenceLevel enum."""

    def test_high_confidence(self):
        """Test HIGH confidence level."""
        assert ConfidenceLevel.HIGH.value == "HIGH"

    def test_medium_confidence(self):
        """Test MEDIUM confidence level."""
        assert ConfidenceLevel.MEDIUM.value == "MEDIUM"

    def test_uncertain_confidence(self):
        """Test UNCERTAIN confidence level."""
        assert ConfidenceLevel.UNCERTAIN.value == "UNCERTAIN"


class TestAIModelEnum:
    """Tests for AIModel enum."""

    def test_claude_model(self):
        """Test CLAUDE model enum."""
        assert AIModel.CLAUDE.value == "claude"

    def test_codex_model(self):
        """Test CODEX model enum."""
        assert AIModel.CODEX.value == "codex"

    def test_gemini_model(self):
        """Test GEMINI model enum."""
        assert AIModel.GEMINI.value == "gemini"


class TestDebateMessageModel:
    """Tests for DebateMessage model."""

    def test_debate_message_creation(self):
        """Test DebateMessage model can be created."""
        message = DebateMessage(
            model=AIModel.CLAUDE,
            round=1,
            content="This is my initial answer",
            timestamp=datetime.utcnow()
        )

        assert message.model == AIModel.CLAUDE
        assert message.round == 1
        assert "initial answer" in message.content

    def test_debate_message_different_rounds(self):
        """Test DebateMessage for different rounds."""
        for round_num in [1, 2, 3, 4]:
            message = DebateMessage(
                model=AIModel.CODEX,
                round=round_num,
                content=f"Round {round_num} content",
                timestamp=datetime.utcnow()
            )
            assert message.round == round_num


class TestDebateResultModel:
    """Tests for DebateResult model."""

    def test_debate_result_creation(self):
        """Test DebateResult model can be created."""
        result = DebateResult(
            debate_id="test-123",
            question="What is the meaning of life?",
            status="pending",
            created_at=datetime.utcnow()
        )

        assert result.debate_id == "test-123"
        assert result.status == "pending"
        assert result.messages == []
        assert result.consensus_answer is None
        assert result.confidence is None

    def test_debate_result_with_consensus(self):
        """Test DebateResult with consensus."""
        result = DebateResult(
            debate_id="test-123",
            question="What is 2+2?",
            status="completed",
            created_at=datetime.utcnow(),
            completed_at=datetime.utcnow(),
            consensus_answer="The answer is 4",
            confidence=ConfidenceLevel.HIGH,
            reasoning="All AIs agree on basic math"
        )

        assert result.status == "completed"
        assert result.consensus_answer == "The answer is 4"
        assert result.confidence == ConfidenceLevel.HIGH

    def test_debate_result_with_dissenting_views(self):
        """Test DebateResult with dissenting views."""
        result = DebateResult(
            debate_id="test-123",
            question="Best programming language?",
            status="completed",
            created_at=datetime.utcnow(),
            completed_at=datetime.utcnow(),
            consensus_answer="Python is versatile",
            confidence=ConfidenceLevel.MEDIUM,
            reasoning="2/3 agree",
            dissenting_views=["JavaScript is better for web development"]
        )

        assert result.confidence == ConfidenceLevel.MEDIUM
        assert len(result.dissenting_views) == 1
