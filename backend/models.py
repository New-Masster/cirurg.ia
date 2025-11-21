"""
models.py - modelo único organizado para o sistema (quizzes, perguntas reutilizáveis,
respostas, tentativas, usuários e notificações).

Observação importante: as perguntas são sempre de múltipla escolha COM EXATAMENTE UMA
resposta correta. As tentativas só armazenam respostas fechadas (selected_answer_id).
"""

import enum
import datetime
from sqlalchemy import (
    Column, Integer, String, Enum, DateTime, ForeignKey, Boolean, Text, BigInteger,
    Float, Numeric,
    CheckConstraint, UniqueConstraint, Index, text as sa_text
)
from sqlalchemy import func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from .database import Base


# -----------------------------
# Enums
# -----------------------------
class RoleEnum(enum.Enum):
    super_admin = "super_admin"
    prof_saude = "prof_saude"
    estagiario = "estagiario"
    estudante = "estudante"


class QuizStatusEnum(enum.Enum):
    draft = "draft"
    published = "published"
    archived = "archived"


class AttemptStatusEnum(enum.Enum):
    in_progress = "in_progress"
    finished = "finished"
    aborted = "aborted"


# -----------------------------
# Users / Notifications
# -----------------------------
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    matricula = Column(String, unique=True, index=True, nullable=True)
    name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    # use string-backed enums (native_enum=False) so the DB columns are VARCHAR
    # and remain compatible with the raw SQL migrations which use VARCHAR + CHECK.
    role = Column(Enum(RoleEnum, native_enum=False), nullable=False, default=RoleEnum.estudante)
    reset_code = Column(String, nullable=True)
    reset_code_expiry = Column(DateTime, nullable=True)
    avatar = Column(Text, nullable=True)
    created_by = Column(String, nullable=True)
    # indica se o usuário está ativo; usado para soft-delete (inativação)
    # NOTE: default=True to match the SQL migration which creates users with is_active DEFAULT true
    is_active = Column(Boolean, nullable=False, default=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # relações (backrefs)
    quizzes_created = relationship("Quiz", back_populates="creator", foreign_keys="Quiz.created_by")
    questions_created = relationship("Question", back_populates="creator", foreign_keys="Question.created_by")
    answers_created = relationship("Answer", back_populates="creator", foreign_keys="Answer.created_by")
    attempts = relationship("QuizAttempt", back_populates="user", foreign_keys="QuizAttempt.user_id")
    # one-to-one statistics row per user
    statistics = relationship("UserStatistics", back_populates="user", uselist=False, cascade="all, delete-orphan")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    message = Column(Text, nullable=False)
    related_email = Column(String, nullable=True)
    visibility = Column(String, nullable=False, default="admin")  # ex.: 'admin' / 'prof_saude' / 'all'
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    read_by = Column(Text, nullable=True)  # formato livre (ex.: JSON text com lista) — ajustar conforme uso
    status = Column(String, nullable=False, default="open")
    completed_by = Column(String, nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    payload = Column(Text, nullable=True)


class UserStatistics(Base):
    __tablename__ = "user_statistics"

    # one-to-one row per user (user.id is Integer in current schema)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    # accumulated active time in milliseconds
    time_active_ms = Column(BigInteger, nullable=False, default=0)
    questions_answered = Column(Integer, nullable=False, default=0)
    cumulative_points = Column(Numeric, nullable=False, default=0)
    quizzes_answered = Column(Integer, nullable=False, default=0)
    trials_answered = Column(Integer, nullable=False, default=0)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="statistics", lazy="joined")


# -----------------------------
# Catalog / suporte
# -----------------------------
class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    slug = Column(String(255), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    quizzes = relationship("Quiz", back_populates="category")


# Instruments table mapping
class Instrument(Base):
    __tablename__ = "instruments"

    id = Column(String, primary_key=True, index=True, server_default=sa_text("gen_random_uuid()"))
    name = Column(String(255), nullable=False, unique=True)
    photo = Column(String(1024), nullable=True)
    description = Column(Text, nullable=True)
    resume = Column(String(2048), nullable=True)
    application = Column(Text, nullable=True)
    types = Column(Text, nullable=True)
    main_functions = Column(Text, nullable=True)
    blade_and_usage = Column(Text, nullable=True)
    similars = Column(String(1024), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# -----------------------------
# Core Quiz models
# -----------------------------
class Quiz(Base):
    __tablename__ = "quizzes"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="SET NULL"), nullable=True, index=True)
    resume = Column(Text, nullable=True)  # resumo / descrição / photoURL
    image = Column(Text, nullable=True)
    # string-backed enum to match the migration's VARCHAR + CHECK constraints
    status = Column(Enum(QuizStatusEnum, native_enum=False), nullable=False, default=QuizStatusEnum.draft)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # relationships
    category = relationship("Category", back_populates="quizzes", lazy="joined")
    creator = relationship("User", back_populates="quizzes_created", lazy="joined")
    quiz_questions = relationship("QuizQuestion", back_populates="quiz", cascade="all, delete-orphan")
    attempts = relationship("QuizAttempt", back_populates="quiz", cascade="all, delete-orphan")
    # ligações com trials (Trilhas)
    trial_links = relationship("TrialQuiz", back_populates="quiz", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_quizzes_status", "status"),
    )


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    text = Column(Text, nullable=False)
    photo = Column(String, nullable=True)
    # base_points é o valor padrão global por questão (puede ser usado quando não houver pontuação por-quiz)
    base_points = Column(Integer, nullable=False, default=1)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # NOTE: `created_by` stores the user's id (users.id). The API should return this id
    # and clients should resolve the user's name/email separately when needed.
    creator = relationship("User", back_populates="questions_created", lazy="joined")
    answers = relationship("Answer", back_populates="question", cascade="all, delete-orphan")
    quiz_links = relationship("QuizQuestion", back_populates="question", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_questions_created_by", "created_by"),
    )


class QuizQuestion(Base):
    """
    Associação many-to-many entre quizzes e questions.
    Guarda display_order e pontos por-quiz (override), e flags como shuffle_answers.
    PK composta (quiz_id, question_id) garante que um par não se repete.
    """
    __tablename__ = "quiz_questions"

    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), primary_key=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), primary_key=True)

    # campos por-associação
    display_order = Column(Integer, nullable=False, default=0)
    shuffle_answers = Column(Boolean, nullable=False, default=False)

    quiz = relationship("Quiz", back_populates="quiz_questions", lazy="joined")
    question = relationship("Question", back_populates="quiz_links", lazy="joined")

    __table_args__ = (
        UniqueConstraint("quiz_id", "display_order", name="uq_quiz_display_order"),
    )


class Trial(Base):
    """
    Trilhas (trials) - conjunto de quizzes aplicados como avaliação.
    Uma trilha, uma vez criada, não pode ser editada (enforced in DB migration via trigger).
    """
    __tablename__ = "trials"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="SET NULL"), nullable=True, index=True)
    resume = Column(Text, nullable=True)
    image = Column(Text, nullable=True)
    # status similar to quizzes: draft / published / archived
    status = Column(Enum(QuizStatusEnum, native_enum=False), nullable=False, default=QuizStatusEnum.draft)
    # In migrations trials were created with DEFAULT FALSE; keep model consistent with migrations
    is_active = Column(Boolean, nullable=False, default=False)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # relationships
    category = relationship("Category", lazy="joined")
    creator = relationship("User", lazy="joined")
    trial_quizzes = relationship("TrialQuiz", back_populates="trial", cascade="all, delete-orphan")


class TrialQuiz(Base):
    """
    Associação many-to-many entre trials e quizzes.
    PK composta (trial_id, quiz_id).
    """
    __tablename__ = "trial_quizzes"

    trial_id = Column(Integer, ForeignKey("trials.id", ondelete="CASCADE"), primary_key=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), primary_key=True)
    display_order = Column(Integer, nullable=False, default=0)

    trial = relationship("Trial", back_populates="trial_quizzes", lazy="joined")
    quiz = relationship("Quiz", back_populates="trial_links", lazy="joined")



class Answer(Base):
    __tablename__ = "answers"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True)
    text = Column(Text, nullable=False)
    photo = Column(String, nullable=True)
    # NOTA: is_correct é NOT NULL e default=False.
    # A garantia "exatamente UMA resposta correta por pergunta" é feita no banco via
    # combinação de índice parcial + trigger (definidos em backend/migrations/001_create_full_schema.sql).
    is_correct = Column(Boolean, nullable=False, default=False)
    explanation = Column(Text, nullable=True)
    display_order = Column(Integer, nullable=False, default=0)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    question = relationship("Question", back_populates="answers", lazy="joined")
    creator = relationship("User", back_populates="answers_created", lazy="joined")

    __table_args__ = (
        UniqueConstraint("question_id", "display_order", name="uq_question_display_order"),
    )


# -----------------------------
# Attempts models
# -----------------------------
class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True)
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    finished_at = Column(DateTime(timezone=True), nullable=True)
    time_spent_ms = Column(BigInteger, nullable=True)
    total_score = Column(Integer, nullable=True)
    # string-backed enum to match the migration's VARCHAR + CHECK constraints
    status = Column(Enum(AttemptStatusEnum, native_enum=False), nullable=False, default=AttemptStatusEnum.in_progress)
    # JSONB snapshot redundante (por segurança/export). Mantive o nome original answers_json + report_json.
    answers_json = Column(JSONB, nullable=True)
    report_json = Column(JSONB, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # relações
    user = relationship("User", back_populates="attempts", lazy="joined")
    quiz = relationship("Quiz", back_populates="attempts", lazy="joined")
    attempt_answers = relationship("QuizAttemptAnswer", back_populates="attempt", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("coalesce(octet_length(answers_json::text),0) <= 1048576", name="ck_quiz_attempts_answers_json_maxsize"),
        Index("ix_quiz_attempts_user_quiz", "user_id", "quiz_id"),
        Index("ix_quiz_attempts_status", "status"),
    )


class TrialAttempt(Base):
    __tablename__ = "trial_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    trial_id = Column(Integer, ForeignKey("trials.id", ondelete="CASCADE"), nullable=False, index=True)
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    finished_at = Column(DateTime(timezone=True), nullable=True)
    time_spent_ms = Column(BigInteger, nullable=True)
    total_score = Column(Integer, nullable=True)
    status = Column(Enum(AttemptStatusEnum, native_enum=False), nullable=False, default=AttemptStatusEnum.in_progress)
    report_json = Column(JSONB, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", lazy="joined")
    trial = relationship("Trial", lazy="joined")
    trial_quiz_attempts = relationship("TrialAttemptQuiz", back_populates="trial_attempt", cascade="all, delete-orphan")


class TrialAttemptQuiz(Base):
    __tablename__ = "trial_attempt_quizzes"

    id = Column(Integer, primary_key=True, index=True)
    trial_attempt_id = Column(Integer, ForeignKey("trial_attempts.id", ondelete="CASCADE"), nullable=False, index=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True)
    display_order = Column(Integer, nullable=False, default=0)
    report_json = Column(JSONB, nullable=True)
    score = Column(Integer, nullable=True)

    trial_attempt = relationship("TrialAttempt", back_populates="trial_quiz_attempts", lazy="joined")
    quiz = relationship("Quiz", lazy="joined")


class QuizAttemptAnswer(Base):
    __tablename__ = "quiz_attempt_answers"

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("quiz_attempts.id", ondelete="CASCADE"), nullable=False, index=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True)
    # selected_answer_id: referência à alternativa escolhida. Pode ser NULL para "pulou".
    selected_answer_id = Column(Integer, ForeignKey("answers.id", ondelete="SET NULL"), nullable=True, index=True)
    # Como as perguntas são sempre de escolha única, is_correct é NOT NULL e default False.
    is_correct = Column(Boolean, nullable=False, default=False)
    points_awarded = Column(Integer, nullable=True)
    time_spent_ms = Column(BigInteger, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    attempt = relationship("QuizAttempt", back_populates="attempt_answers", lazy="joined")

    __table_args__ = (
        Index("ix_attempt_answer_attempt_question", "attempt_id", "question_id"),
    )


# -----------------------------
# Notas de aplicação / migração
# -----------------------------
# - A garantia "EXATAMENTE UMA resposta correta por pergunta" agora é aplicada no banco (índice parcial + trigger)
#   através da migration `backend/migrations/001_create_full_schema.sql`.
# - Como as respostas de tentativa são sempre fechadas e single-choice, removi payloads JSONB por resposta.
# - is_correct em QuizAttemptAnswer é NOT NULL com default False; ao gravar a tentativa, a aplicação deve:
#     * preencher selected_answer_id (ou deixar NULL quando usuário pulou),
#     * calcular is_correct comparando a alternativa selecionada com answers.is_correct,
#     * calcular points_awarded usando Question.base_points (o schema atual não define pontos por-associação).
#
# Próximos passos que posso gerar pra você:
# - Alembic migration UP/DOWN para criar esse schema e (opcional) migrar dados existentes.
# - Trigger/funcão adicional que auto-popula is_correct/points_awarded na inserção de QuizAttemptAnswer (se quiser fazer no DB).
# - Se no futuro desejar pontos por-quiz, adicione uma coluna `points` em `quiz_questions` via migration
#
# Quer que eu gere a migration Alembic (com UP/DOWN) agora ou uma função/trigger que preencha is_correct automaticamente?


# -----------------------------
# Scans (histórico de pesquisas por imagem)
# -----------------------------
class Scan(Base):
    __tablename__ = "scans"

    id = Column(String, primary_key=True, index=True, server_default=sa_text("gen_random_uuid()"))
    photo = Column(String(1024), nullable=False)
    was_detected = Column(Boolean, nullable=False, default=False)
    statistics = Column(JSONB, nullable=True)
    result_label = Column(String, nullable=True)
    result_confidence = Column(Float, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    photo_taken_at = Column(DateTime(timezone=True), nullable=True)
    requested_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", lazy="joined")