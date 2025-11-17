import os
import pytest
from fastapi.testclient import TestClient

# This test requires a real database and proper environment. It is skipped by default.
pytestmark = pytest.mark.skipif(os.getenv('TEST_WITH_DB', 'false').lower() != 'true', reason='Integration test requiring DB')

from backend.main import app

client = TestClient(app)


def test_create_quiz_minimal():
    payload = {
        "category": "Test",
        "title": "Teste automatizado",
        "questions": [
            {
                "text": "Q1",
                "options": [
                    {"text": "A1"},
                    {"text": "A2"}
                ],
                "correctIndex": 0
            }
        ]
    }

    resp = client.post('/quizzes/create', json=payload)
    # If DB and auth are configured, expect 201; otherwise this test is skipped by default.
    assert resp.status_code in (201, 401, 403)