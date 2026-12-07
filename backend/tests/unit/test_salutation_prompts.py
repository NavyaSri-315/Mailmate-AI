"""Unit and service tests for respectful salutation rules in email generation and regeneration."""

from unittest.mock import MagicMock

from sqlalchemy.orm import Session

from app.ai.client import AICompletionResult
from app.ai.prompts import build_generate_prompt, build_regenerate_prompt
from app.core.auth import hash_password
from app.db.models.user import User
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.repositories.user_repository import UserRepository
from app.schemas.email_ai import GenerateEmailRequest, RegenerateEmailRequest
from app.services.email_ai_service import EmailAIService


def _create_test_user(db_session: Session, email: str = "salutation@example.com") -> User:
    repo = UserRepository(db_session)
    user = repo.create(
        email=email,
        full_name="Salutation Tester",
        hashed_password=hash_password("StrongPass123!"),
    )
    db_session.commit()
    return user


def test_formal_email_to_hod_salutation_rules() -> None:
    """Formal emails to HOD must prefer Respected Sir/Madam and forbid Dear HOD."""
    pair = build_generate_prompt(
        prompt="Request permission for an industrial visit",
        tone="formal",
        recipient="HOD",
    )
    assert "Respected Sir/Madam" in pair.system_prompt
    assert "Never invent dates, durations, recipient names or genders" in pair.system_prompt
    assert "NEVER use a bare designation as a direct salutation" in pair.system_prompt
    assert "'Dear HOD'" in pair.system_prompt
    assert "both generated alternatives" in pair.system_prompt.lower()
    assert "repeat the word 'Respected' inside the email body" in pair.system_prompt
    assert "Recipient: HOD" in pair.user_prompt


def test_professional_email_to_principal_salutation_rules() -> None:
    """Professional emails to Principal must prefer Respected Sir/Madam and forbid Dear Principal."""
    pair = build_generate_prompt(
        prompt="Request a bonafide certificate from the Principal",
        tone="professional",
        recipient="Principal",
    )
    assert "Respected Sir/Madam" in pair.system_prompt
    assert "Never invent dates, durations, recipient names or genders" in pair.system_prompt
    assert "'Dear Principal'" in pair.system_prompt
    assert "Recipient: Principal" in pair.user_prompt


def test_formal_email_to_dean_salutation_rules() -> None:
    """Formal emails to Dean must forbid Dear Dean and avoid inventing names or gender."""
    pair = build_generate_prompt(
        prompt="Submit a medical leave application to the Dean",
        tone="formal",
        recipient="Dean",
    )
    assert "Respected Sir/Madam" in pair.system_prompt
    assert "Never invent dates, durations, recipient names or genders" in pair.system_prompt
    assert "'Dear Dean'" in pair.system_prompt
    assert "'Dear Director'" in pair.system_prompt


def test_named_professor_and_doctor_salutation_rules() -> None:
    """Named Professor and Dr. recipients must have dedicated respectful salutation guidance."""
    prof_pair = build_generate_prompt(
        prompt="Request project guidance",
        tone="formal",
        recipient="Professor Sharma",
    )
    assert "Respected Professor [Name]" in prof_pair.system_prompt
    assert "Recipient: Professor Sharma" in prof_pair.user_prompt

    doc_pair = build_generate_prompt(
        prompt="Request thesis review",
        tone="professional",
        recipient="Dr. Nair",
    )
    assert "Respected Dr. [Name]" in doc_pair.system_prompt
    assert "Recipient: Dr. Nair" in doc_pair.user_prompt


def test_unknown_gender_salutation_rules() -> None:
    """Prompts must forbid inventing names or assuming gender when unknown."""
    pair = build_generate_prompt(
        prompt="Write to the Director requesting lab access",
        tone="formal",
    )
    assert "NEVER invent recipient names and NEVER assume gender" in pair.system_prompt
    assert "Only use 'Respected Sir' or 'Respected Madam' if the recipient's gender is explicitly known; otherwise use 'Respected Sir/Madam'" in pair.system_prompt


def test_casual_friendly_tone_does_not_force_formal_salutation() -> None:
    """Casual or friendly emails must not force formal institutional salutations."""
    for casual_tone in ("friendly", "casual", "informal"):
        pair = build_generate_prompt(
            prompt="Invite my friend Rohan for weekend coffee",
            tone=casual_tone,
            recipient="Rohan",
        )
        assert "Do not force formal institutional salutations" in pair.system_prompt
        assert "'Dear HOD'" not in pair.system_prompt


def test_salutation_rules_coexist_with_multilingual_and_length() -> None:
    """Salutation rules must preserve requested output language and length guidance."""
    pair = build_generate_prompt(
        prompt="Write to HOD for attendance condonation",
        tone="formal",
        language="Hindi",
        length="Small",
        recipient="HOD",
    )
    assert "exclusively in Hindi" in pair.system_prompt
    assert "Length requirement (Small)" in pair.system_prompt
    assert "Respected Sir/Madam" in pair.system_prompt
    assert "Never invent dates, durations, recipient names or genders" in pair.system_prompt


def test_regenerate_prompt_preserves_salutation_unless_asked() -> None:
    """Contextual regeneration must preserve appropriate salutation unless asked to change it."""
    formal_reg = build_regenerate_prompt(
        original_prompt="Request leave from HOD",
        selected_subject="Leave Request",
        selected_body="Respected Sir/Madam,\n\nI request leave for two days.",
        modification_instructions="Make it slightly more concise",
        tone="formal",
        recipient="HOD",
    )
    assert "Preserve the selected email's appropriate salutation" in formal_reg.system_prompt
    assert "Respected Sir/Madam" in formal_reg.system_prompt

    casual_reg = build_regenerate_prompt(
        original_prompt="Catch up with friend",
        selected_subject="Coffee?",
        selected_body="Hey Rohan,\n\nWant to grab coffee?",
        modification_instructions="Make it warmer",
        tone="friendly",
        recipient="Rohan",
    )
    assert "Do not force formal institutional salutations" in casual_reg.system_prompt
    assert "Preserve the selected email's appropriate salutation" in casual_reg.system_prompt


def test_email_ai_service_forwards_tone_and_recipient(db_session: Session) -> None:
    """EmailAIService must pass tone and recipient into prompts for generate and regenerate."""
    user = _create_test_user(db_session)

    mock_groq = MagicMock()
    mock_groq.chat_completion.side_effect = [
        AICompletionResult(
            content=(
                '{"alternatives": ['
                '{"subject": "Permission for Industrial Visit", "body": "Respected Sir/Madam,\\n\\nRequesting permission."},'
                '{"subject": "Request for Industrial Visit Approval", "body": "Respected Sir/Madam,\\n\\nKindly approve."}'
                "]}"
            ),
            model="test-model",
            prompt_tokens=20,
            completion_tokens=40,
        ),
        AICompletionResult(
            content='{"subject": "Permission for Industrial Visit", "body": "Respected Sir/Madam,\\n\\nRequesting approval for 20 students."}',
            model="test-model",
            prompt_tokens=20,
            completion_tokens=30,
        ),
    ]

    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=HistoryRepository(db_session),
        draft_repo=DraftRepository(db_session),
    )

    gen_result = service.generate_email(
        user_id=user.id,
        payload=GenerateEmailRequest(
            prompt="Request permission for industrial visit",
            tone="formal",
            language="English",
            length="Medium",
            recipient="HOD",
        ),
    )
    assert len(gen_result.alternatives) == 2

    gen_kwargs = mock_groq.chat_completion.call_args_list[0].kwargs
    assert "Respected Sir/Madam" in gen_kwargs["system_prompt"]
    assert "'Dear HOD'" in gen_kwargs["system_prompt"]
    assert "Recipient: HOD" in gen_kwargs["user_prompt"]

    regen_result = service.regenerate_email(
        user_id=user.id,
        payload=RegenerateEmailRequest(
            original_prompt="Request permission for industrial visit",
            selected_subject="Permission for Industrial Visit",
            selected_body="Respected Sir/Madam,\n\nRequesting permission.",
            modification_instructions="Mention 20 students",
            tone="formal",
            language="English",
            length="Medium",
            recipient="HOD",
        ),
    )
    assert regen_result.subject == "Permission for Industrial Visit"

    regen_kwargs = mock_groq.chat_completion.call_args_list[1].kwargs
    assert "Preserve the selected email's appropriate salutation" in regen_kwargs["system_prompt"]
    assert "Recipient: HOD" in regen_kwargs["user_prompt"]
