"""Fast, database-free unit tests for booking domain rules."""

import os

# Importing the domain modules creates a lazy Mongo client; no server is contacted by these tests.
os.environ.setdefault("MONGO_URL", "mongodb://127.0.0.1:27017")
os.environ.setdefault("DB_NAME", "bookly_unit_tests")

import pytest
from fastapi import HTTPException

from lib.booking_core import validate_status_transition


@pytest.mark.parametrize(
    ("current", "target"),
    [
        ("pending", "pending"),
        ("pending", "confirmed"),
        ("pending", "completed"),
        ("pending", "no_show"),
        ("pending", "cancelled"),
        ("confirmed", "confirmed"),
        ("confirmed", "completed"),
        ("confirmed", "no_show"),
        ("confirmed", "cancelled"),
        ("completed", "completed"),
        ("cancelled", "cancelled"),
        ("no_show", "no_show"),
    ],
)
def test_valid_status_transitions_are_accepted(current: str, target: str) -> None:
    assert validate_status_transition(current, target) is None


@pytest.mark.parametrize(
    ("current", "target"),
    [
        ("pending", "unknown"),
        ("confirmed", "pending"),
        ("completed", "pending"),
        ("completed", "cancelled"),
        ("cancelled", "confirmed"),
        ("no_show", "completed"),
        ("unknown", "confirmed"),
    ],
)
def test_invalid_status_transitions_return_conflict(current: str, target: str) -> None:
    with pytest.raises(HTTPException) as exc:
        validate_status_transition(current, target)

    assert exc.value.status_code == 409
