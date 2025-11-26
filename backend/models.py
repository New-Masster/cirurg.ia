"""
models.py - Modelos SQLAlchemy do sistema CirurgIA.

Este módulo define todos os modelos de dados do sistema, incluindo:
- Usuários e autenticação (User, Notification, UserStatistics)
- Catálogo e instrumentos cirúrgicos (Category, Instrument)
- Quizzes e questões (Quiz, Question, Answer, QuizQuestion)
- Trilhas de avaliação (Trial, TrialQuiz)
- Tentativas e respostas (QuizAttempt, TrialAttempt, QuizAttemptAnswer, TrialAttemptQuiz)
- Histórico de pesquisas por imagem (Scan)

Observações importantes:
- As perguntas são sempre de múltipla escolha com EXATAMENTE UMA resposta correta
- A garantia de unicidade da resposta correta é aplicada via índice parcial + trigger no banco
- As tentativas armazenam apenas respostas fechadas (selected_answer_id)
- Enums são string-backed (native_enum=False) para compatibilidade com migrations SQL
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
    """
    Papéis/perfis de usuário no sistema.
    
    Valores:
        super_admin: Administrador com acesso total ao sistema
        prof_saude: Profissional de saúde com permissões de gestão
        estagiario: Estagiário com permissões intermediárias
        estudante: Estudante com permissões básicas
    """
    super_admin = "super_admin"
    prof_saude = "prof_saude"
    estagiario = "estagiario"
    estudante = "estudante"


class QuizStatusEnum(enum.Enum):
    """
    Status de publicação de quizzes e trilhas.
    
    Valores:
        draft: Rascunho, não visível para usuários
        published: Publicado e disponível para resposta
        archived: Arquivado, não mais disponível mas preservado
    """
    draft = "draft"
    published = "published"
    archived = "archived"


class AttemptStatusEnum(enum.Enum):
    """
    Status de tentativas de quiz ou trilha.
    
    Valores:
        in_progress: Tentativa iniciada mas não finalizada
        finished: Tentativa concluída normalmente
        aborted: Tentativa abandonada/cancelada pelo usuário
    """
    in_progress = "in_progress"
    finished = "finished"
    aborted = "aborted"


# -----------------------------
# Users / Notifications
# -----------------------------
class User(Base):
    """
    Modelo de usuário do sistema.
    
    Armazena informações de autenticação, perfil e controle de acesso.
    Suporta soft-delete através do campo is_active.
    
    Atributos:
        id: Identificador único do usuário
        email: Email único para login e comunicação
        matricula: Matrícula institucional única (opcional)
        name: Nome completo do usuário
        hashed_password: Senha criptografada (bcrypt)
        role: Papel do usuário no sistema (RoleEnum)
        reset_code: Código temporário para recuperação de senha
        reset_code_expiry: Data de expiração do código de recuperação
        avatar: URL ou caminho para imagem de avatar
        created_by: Identificador de quem criou o usuário
        is_active: Flag para soft-delete (padrão: True)
        created_at: Data de criação do registro
        updated_at: Data da última atualização
        
    Relacionamentos:
        quizzes_created: Quizzes criados pelo usuário
        questions_created: Questões criadas pelo usuário
        answers_created: Respostas criadas pelo usuário
        attempts: Tentativas de quiz do usuário
        statistics: Estatísticas de uso do usuário (one-to-one)
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    matricula = Column(String, unique=True, index=True, nullable=True)
    name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(RoleEnum, native_enum=False), nullable=False, default=RoleEnum.estudante)
    reset_code = Column(String, nullable=True)
    reset_code_expiry = Column(DateTime, nullable=True)
    avatar = Column(Text, nullable=True)
    created_by = Column(String, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    quizzes_created = relationship("Quiz", back_populates="creator", foreign_keys="Quiz.created_by")
    questions_created = relationship("Question", back_populates="creator", foreign_keys="Question.created_by")
    answers_created = relationship("Answer", back_populates="creator", foreign_keys="Answer.created_by")
    attempts = relationship("QuizAttempt", back_populates="user", foreign_keys="QuizAttempt.user_id")
    statistics = relationship("UserStatistics", back_populates="user", uselist=False, cascade="all, delete-orphan")


class Notification(Base):
    """
    Modelo de notificações do sistema.
    
    Gerencia alertas e mensagens para usuários e administradores.
    Suporta diferentes níveis de visibilidade e rastreamento de leitura.
    
    Atributos:
        id: Identificador único da notificação
        message: Conteúdo da notificação
        related_email: Email do usuário relacionado (opcional)
        visibility: Nível de visibilidade ('admin', 'prof_saude', 'all')
        created_at: Data de criação da notificação
        read_by: Lista de usuários que leram (formato JSON text)
        status: Status da notificação ('open', 'closed', etc)
        completed_by: Identificador de quem completou a ação
        completed_at: Data de conclusão da ação
        payload: Dados adicionais em formato livre
    """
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
    """
    Estatísticas acumuladas de uso por usuário.
    
    Relacionamento one-to-one com User. Armazena métricas de atividade
    e desempenho do usuário ao longo do tempo.
    
    Atributos:
        user_id: Referência ao usuário (PK e FK)
        time_active_ms: Tempo total ativo em milissegundos
        questions_answered: Total de questões respondidas
        cumulative_points: Pontos acumulados ao longo do tempo
        quizzes_answered: Total de quizzes respondidos
        trials_answered: Total de trilhas respondidas
        updated_at: Data da última atualização das estatísticas
        
    Relacionamentos:
        user: Usuário proprietário das estatísticas
    """
    __tablename__ = "user_statistics"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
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
    """
    Modelo de categorias para organização de quizzes.
    
    Agrupa quizzes por temas ou áreas de conhecimento.
    
    Atributos:
        id: Identificador único da categoria
        name: Nome da categoria (único)
        slug: Identificador amigável para URLs (único)
        description: Descrição detalhada da categoria
        created_at: Data de criação do registro
        updated_at: Data da última atualização
        
    Relacionamentos:
        quizzes: Quizzes associados a esta categoria
    """
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    slug = Column(String(255), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    quizzes = relationship("Quiz", back_populates="category")


class Instrument(Base):
    """
    Modelo de instrumentos cirúrgicos catalogados no sistema.
    
    Armazena informações detalhadas sobre instrumentos médicos e cirúrgicos,
    incluindo descrições, aplicações e características técnicas.
    
    Atributos:
        id: Identificador único UUID gerado automaticamente
        name: Nome do instrumento (único)
        photo: URL ou caminho para foto do instrumento
        description: Descrição detalhada do instrumento
        resume: Resumo curto sobre o instrumento (max 2048 caracteres)
        application: Aplicações e usos do instrumento
        types: Tipos e variações do instrumento
        main_functions: Principais funções e finalidades
        blade_and_usage: Informações sobre lâminas e uso técnico
        similars: Lista de instrumentos similares ou relacionados
        created_at: Data de criação do registro
    """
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
    """
    Modelo de quizzes/questionários do sistema.
    
    Representa um conjunto de questões organizadas para avaliação.
    Suporta publicação em rascunho, publicado ou arquivado.
    
    Atributos:
        id: Identificador único do quiz
        title: Título do quiz
        category_id: Referência à categoria (opcional)
        resume: Resumo/descrição do quiz
        image: URL ou caminho para imagem do quiz
        status: Status de publicação (draft/published/archived)
        created_by: ID do usuário criador
        created_at: Data de criação do registro
        updated_at: Data da última atualização
        
    Relacionamentos:
        category: Categoria do quiz
        creator: Usuário que criou o quiz
        quiz_questions: Associações com questões
        attempts: Tentativas de resposta ao quiz
        trial_links: Ligações com trilhas que incluem este quiz
    """
    __tablename__ = "quizzes"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="SET NULL"), nullable=True, index=True)
    resume = Column(Text, nullable=True)  # resumo / descrição / photoURL
    image = Column(Text, nullable=True)
    status = Column(Enum(QuizStatusEnum, native_enum=False), nullable=False, default=QuizStatusEnum.draft)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    category = relationship("Category", back_populates="quizzes", lazy="joined")
    creator = relationship("User", back_populates="quizzes_created", lazy="joined")
    quiz_questions = relationship("QuizQuestion", back_populates="quiz", cascade="all, delete-orphan")
    attempts = relationship("QuizAttempt", back_populates="quiz", cascade="all, delete-orphan")
    trial_links = relationship("TrialQuiz", back_populates="quiz", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_quizzes_status", "status"),
    )


class Question(Base):
    """
    Modelo de questões reutilizáveis.
    
    Questões são sempre de múltipla escolha com exatamente uma resposta correta.
    Podem ser associadas a múltiplos quizzes através de QuizQuestion.
    
    Atributos:
        id: Identificador único da questão
        text: Texto/enunciado da questão
        photo: URL ou caminho para imagem ilustrativa (opcional)
        base_points: Pontuação padrão da questão (default: 1)
        created_by: ID do usuário criador
        created_at: Data de criação do registro
        updated_at: Data da última atualização
        
    Relacionamentos:
        creator: Usuário que criou a questão
        answers: Respostas/alternativas da questão
        quiz_links: Associações com quizzes que incluem esta questão
    """
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    text = Column(Text, nullable=False)
    photo = Column(String, nullable=True)
    base_points = Column(Integer, nullable=False, default=1)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    creator = relationship("User", back_populates="questions_created", lazy="joined")
    answers = relationship("Answer", back_populates="question", cascade="all, delete-orphan")
    quiz_links = relationship("QuizQuestion", back_populates="question", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_questions_created_by", "created_by"),
    )


class QuizQuestion(Base):
    """
    Associação many-to-many entre quizzes e questions.
    
    Representa a ligação entre um quiz e suas questões, permitindo
    reutilização de questões em múltiplos quizzes.
    
    Atributos:
        quiz_id: Referência ao quiz (PK composta)
        question_id: Referência à questão (PK composta)
        display_order: Ordem de exibição da questão no quiz
        shuffle_answers: Se as respostas devem ser embaralhadas
        
    Relacionamentos:
        quiz: Quiz que contém a questão
        question: Questão incluída no quiz
        
    Restrições:
        - PK composta (quiz_id, question_id) garante unicidade do par
        - display_order deve ser único por quiz
    """
    __tablename__ = "quiz_questions"

    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), primary_key=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), primary_key=True)

    display_order = Column(Integer, nullable=False, default=0)
    shuffle_answers = Column(Boolean, nullable=False, default=False)

    quiz = relationship("Quiz", back_populates="quiz_questions", lazy="joined")
    question = relationship("Question", back_populates="quiz_links", lazy="joined")

    __table_args__ = (
        UniqueConstraint("quiz_id", "display_order", name="uq_quiz_display_order"),
    )


class Trial(Base):
    """
    Modelo de trilhas de avaliação.
    
    Trilhas são conjuntos de quizzes aplicados como avaliação sequencial.
    Uma vez criada, uma trilha não pode ser editada (enforced via trigger no banco).
    
    Atributos:
        id: Identificador único da trilha
        name: Nome da trilha
        category_id: Referência à categoria (opcional)
        resume: Resumo/descrição da trilha
        image: URL ou caminho para imagem da trilha
        status: Status de publicação (draft/published/archived)
        is_active: Indica se a trilha está ativa (default: False)
        created_by: ID do usuário criador
        created_at: Data de criação do registro
        
    Relacionamentos:
        category: Categoria da trilha
        creator: Usuário que criou a trilha
        trial_quizzes: Quizzes que compõem a trilha
    """
    __tablename__ = "trials"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="SET NULL"), nullable=True, index=True)
    resume = Column(Text, nullable=True)
    image = Column(Text, nullable=True)
    status = Column(Enum(QuizStatusEnum, native_enum=False), nullable=False, default=QuizStatusEnum.draft)
    is_active = Column(Boolean, nullable=False, default=False)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    category = relationship("Category", lazy="joined")
    creator = relationship("User", lazy="joined")
    trial_quizzes = relationship("TrialQuiz", back_populates="trial", cascade="all, delete-orphan")


class TrialQuiz(Base):
    """
    Associação many-to-many entre trials e quizzes.
    
    Representa a ligação entre uma trilha e seus quizzes constituintes.
    
    Atributos:
        trial_id: Referência à trilha (PK composta)
        quiz_id: Referência ao quiz (PK composta)
        display_order: Ordem de exibição do quiz na trilha
        
    Relacionamentos:
        trial: Trilha que contém o quiz
        quiz: Quiz incluído na trilha
        
    Restrições:
        - PK composta (trial_id, quiz_id) garante unicidade do par
    """
    __tablename__ = "trial_quizzes"

    trial_id = Column(Integer, ForeignKey("trials.id", ondelete="CASCADE"), primary_key=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), primary_key=True)
    display_order = Column(Integer, nullable=False, default=0)

    trial = relationship("Trial", back_populates="trial_quizzes", lazy="joined")
    quiz = relationship("Quiz", back_populates="trial_links", lazy="joined")



class Answer(Base):
    """
    Modelo de respostas/alternativas para questões.
    
    Cada questão possui múltiplas respostas, sendo exatamente uma correta.
    A garantia de unicidade da resposta correta é aplicada via trigger no banco.
    
    Atributos:
        id: Identificador único da resposta
        question_id: Referência à questão pai
        text: Texto da alternativa
        photo: URL ou caminho para imagem da alternativa (opcional)
        is_correct: Indica se é a resposta correta (exatamente uma por questão)
        explanation: Explicação sobre a resposta (opcional)
        display_order: Ordem de exibição da alternativa
        created_by: ID do usuário criador
        created_at: Data de criação do registro
        
    Relacionamentos:
        question: Questão à qual esta resposta pertence
        creator: Usuário que criou a resposta
        
    Restrições:
        - display_order deve ser único por questão
        - Apenas uma resposta pode ter is_correct=True por questão (via trigger DB)
    """
    __tablename__ = "answers"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True)
    text = Column(Text, nullable=False)
    photo = Column(String, nullable=True)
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
    """
    Modelo de tentativas de resposta a quizzes.
    
    Registra todas as tentativas de usuários em quizzes, incluindo
    respostas, pontuação e tempo gasto.
    
    Atributos:
        id: Identificador único da tentativa
        user_id: Referência ao usuário que realizou a tentativa
        quiz_id: Referência ao quiz respondido
        started_at: Data/hora de início da tentativa
        finished_at: Data/hora de finalização (NULL se em andamento)
        time_spent_ms: Tempo total gasto em milissegundos
        total_score: Pontuação total obtida
        status: Status da tentativa (in_progress/finished/aborted)
        answers_json: Snapshot JSONB das respostas (redundância para export)
        report_json: Relatório JSONB com detalhes da tentativa
        created_at: Data de criação do registro
        
    Relacionamentos:
        user: Usuário que realizou a tentativa
        quiz: Quiz respondido
        attempt_answers: Respostas individuais da tentativa
        
    Restrições:
        - answers_json limitado a 1MB (via CheckConstraint)
        - Índice composto em (user_id, quiz_id)
        - Índice em status para filtragem
    """
    __tablename__ = "quiz_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True)
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    finished_at = Column(DateTime(timezone=True), nullable=True)
    time_spent_ms = Column(BigInteger, nullable=True)
    total_score = Column(Integer, nullable=True)
    status = Column(Enum(AttemptStatusEnum, native_enum=False), nullable=False, default=AttemptStatusEnum.in_progress)
    answers_json = Column(JSONB, nullable=True)
    report_json = Column(JSONB, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="attempts", lazy="joined")
    quiz = relationship("Quiz", back_populates="attempts", lazy="joined")
    attempt_answers = relationship("QuizAttemptAnswer", back_populates="attempt", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("coalesce(octet_length(answers_json::text),0) <= 1048576", name="ck_quiz_attempts_answers_json_maxsize"),
        Index("ix_quiz_attempts_user_quiz", "user_id", "quiz_id"),
        Index("ix_quiz_attempts_status", "status"),
    )


class TrialAttempt(Base):
    """
    Modelo de tentativas de resposta a trilhas.
    
    Registra todas as tentativas de usuários em trilhas de avaliação,
    agregando informações dos quizzes constituintes.
    
    Atributos:
        id: Identificador único da tentativa
        user_id: Referência ao usuário que realizou a tentativa
        trial_id: Referência à trilha respondida
        started_at: Data/hora de início da tentativa
        finished_at: Data/hora de finalização (NULL se em andamento)
        time_spent_ms: Tempo total gasto em milissegundos
        total_score: Pontuação total obtida em todos os quizzes
        status: Status da tentativa (in_progress/finished/aborted)
        report_json: Relatório JSONB com detalhes agregados da tentativa
        created_at: Data de criação do registro
        
    Relacionamentos:
        user: Usuário que realizou a tentativa
        trial: Trilha respondida
        trial_quiz_attempts: Tentativas dos quizzes individuais da trilha
    """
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
    """
    Modelo de tentativas de quizzes dentro de trilhas.
    
    Representa a tentativa de um quiz específico dentro de uma tentativa de trilha.
    Armazena o desempenho individual em cada quiz da trilha.
    
    Atributos:
        id: Identificador único da tentativa de quiz na trilha
        trial_attempt_id: Referência à tentativa da trilha pai
        quiz_id: Referência ao quiz respondido
        display_order: Ordem do quiz na trilha
        report_json: Relatório JSONB com detalhes do quiz
        score: Pontuação obtida neste quiz específico
        
    Relacionamentos:
        trial_attempt: Tentativa de trilha pai
        quiz: Quiz respondido
    """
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
    """
    Modelo de respostas individuais em tentativas de quiz.
    
    Registra cada resposta dada pelo usuário durante uma tentativa de quiz.
    Como as perguntas são sempre de escolha única, cada registro representa
    uma única seleção de alternativa.
    
    Atributos:
        id: Identificador único da resposta na tentativa
        attempt_id: Referência à tentativa de quiz pai
        quiz_id: Referência ao quiz (redundante, para índices)
        question_id: Referência à questão respondida
        selected_answer_id: Alternativa selecionada (NULL se pulou)
        is_correct: Indica se a resposta está correta
        points_awarded: Pontos concedidos por esta resposta
        time_spent_ms: Tempo gasto nesta questão em milissegundos
        created_at: Data de criação do registro
        
    Relacionamentos:
        attempt: Tentativa de quiz pai
        
    Restrições:
        - Índice composto em (attempt_id, question_id)
        
    Notas:
        - is_correct é calculado comparando selected_answer_id com answers.is_correct
        - points_awarded usa Question.base_points como referência
        - selected_answer_id NULL indica que o usuário pulou a questão
    """
    __tablename__ = "quiz_attempt_answers"

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("quiz_attempts.id", ondelete="CASCADE"), nullable=False, index=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True)
    selected_answer_id = Column(Integer, ForeignKey("answers.id", ondelete="SET NULL"), nullable=True, index=True)
    is_correct = Column(Boolean, nullable=False, default=False)
    points_awarded = Column(Integer, nullable=True)
    time_spent_ms = Column(BigInteger, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    attempt = relationship("QuizAttempt", back_populates="attempt_answers", lazy="joined")

    __table_args__ = (
        Index("ix_attempt_answer_attempt_question", "attempt_id", "question_id"),
    )

# -----------------------------
# Notas de implementação
# -----------------------------
# 
# Integridade de dados:
# - A garantia "EXATAMENTE UMA resposta correta por pergunta" é aplicada no banco
#   através de índice parcial + trigger definidos em backend/migrations/001_create_full_schema.sql
# 
# Tentativas e respostas:
# - As tentativas armazenam apenas respostas fechadas (selected_answer_id)
# - is_correct em QuizAttemptAnswer é calculado comparando selected_answer_id com answers.is_correct
# - points_awarded usa Question.base_points como referência base
# 
# Trilhas (Trials):
# - Uma vez criada, uma trilha não pode ser editada (enforced via trigger no banco)
# - O campo is_active controla se a trilha está disponível para tentativas
# 
# Pontuação:
# - Atualmente usa Question.base_points para todas as questões
# - Para pontuação por-quiz, adicione coluna `points` em `quiz_questions` via migration futura
#
# Enums:
# - Todos os enums usam native_enum=False para compatibilidade com migrations SQL
# - Valores armazenados como VARCHAR com CHECK constraints no banco


# -----------------------------
# Scans (histórico de pesquisas por imagem)
# -----------------------------
class Scan(Base):
    """
    Modelo de histórico de pesquisas por imagem de instrumentos.
    
    Registra todas as buscas realizadas usando reconhecimento de imagem,
    incluindo resultados de detecção e estatísticas de inferência.
    
    Atributos:
        id: Identificador único UUID gerado automaticamente
        photo: URL ou caminho para a foto pesquisada
        was_detected: Indica se houve detecção bem-sucedida
        statistics: Estatísticas JSONB da inferência (confiança, tempo, etc)
        result_label: Rótulo/nome do instrumento detectado
        result_confidence: Nível de confiança da detecção (0.0 a 1.0)
        user_id: Referência ao usuário que realizou a busca (opcional)
        photo_taken_at: Data/hora em que a foto foi capturada
        requested_at: Data/hora da requisição de busca
        created_at: Data de criação do registro
        
    Relacionamentos:
        user: Usuário que realizou a busca (se autenticado)
    """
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