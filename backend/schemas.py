from pydantic import BaseModel
from .models import RoleEnum
from typing import Optional
from typing import List
from uuid import UUID
import datetime

# --- Modelos de Entrada e Saída (Pydantic Schemas) ---

# Schema para expor estatísticas do usuário
class UserStatistics(BaseModel):
    user_id: Optional[int] = None
    time_active_ms: Optional[int] = None
    questions_answered: Optional[int] = None
    cumulative_points: Optional[float] = None
    quizzes_answered: Optional[int] = None
    trials_answered: Optional[int] = None
    updated_at: Optional[datetime.datetime] = None

    class Config:
        orm_mode = True
        try:
            from_attributes = True
        except Exception:
            pass


# Schema base para a representação de um usuário.
# Define os campos comuns a serem usados em outros schemas.
class UserBase(BaseModel):
    email: str
    matricula: Optional[str] = None
    name: str
    role: Optional[RoleEnum] = None
    avatar: Optional[str] = None
    created_by: Optional[str] = None
    is_active: Optional[bool] = True
    # Estatísticas opcionais do usuário
    statistics: Optional["UserStatistics"] = None

# Schema usado para criar um novo usuário.
# Herda do UserBase e adiciona o campo de senha.
# A senha será fornecida pelo cliente e usada para o hashing.
class UserCreate(UserBase):
    password: str
    # Para criação de usuários, a matrícula pode ser exigida pelo sistema
    matricula: Optional[str] = None


class RegistrationRequest(BaseModel):
    name: str
    email: str
    matricula: Optional[str] = None
    role: Optional[str] = None

# Schema de resposta para um usuário.
# Herda do UserBase e adiciona o ID gerado pelo banco de dados.
# Este é o formato dos dados que a API irá retornar.
class User(UserBase):
    id: int

    # Configuração necessária para que o Pydantic possa ler
    # dados de um objeto do SQLAlchemy (ORM).
    class Config:
        orm_mode = True
        # pydantic v2 renamed `orm_mode` to `from_attributes`; include both for compat
        try:
            from_attributes = True
        except Exception:
            pass

# Schema de entrada para a requisição de login.
# Define os campos esperados (email e senha) para autenticação.
class UserLogin(BaseModel):
    email: str
    password: str

# Schema de resposta para o token JWT.
# Define a estrutura de dados que será retornada após um login bem-sucedido.
class Token(BaseModel):
    access_token: str
    token_type: str


# Schema que combina o token com dados mínimos do usuário para facilitar integrações
# (útil para clientes mobile que querem token + perfil na mesma resposta)
class UserPublic(BaseModel):
    id: int
    email: str
    name: str
    role: Optional[str] = None
    avatar: Optional[str] = None
    statistics: Optional["UserStatistics"] = None

    class Config:
        orm_mode = True
        try:
            from_attributes = True
        except Exception:
            pass


class TokenWithUser(BaseModel):
    access_token: str
    token_type: str
    user: UserPublic

# Schema para os dados decodificados do token JWT.
# Representa as informações que serão extraídas do token para autenticação
# e autorização em endpoints protegidos.
class TokenData(BaseModel):
    email: Optional[str] = None
    # Roles possíveis: super_admin, prof_saude, estagiario, estudante
    role: Optional[str] = None

class ChangePassword(BaseModel):
    old_password: str
    new_password: str
    
class ForgotPasswordRequest(BaseModel):
    matricula: str
    email: str

class ResetPasswordCodeRequest(BaseModel):
    email: str
    code: str
    new_password: str

class UserUpdate(BaseModel): 
    name: Optional[str] = None
    email: Optional[str] = None
    # Roles possíveis: super_admin, prof_saude, estagiario, estudante
    role: Optional[str] = None
    matricula: Optional[str] = None
    password: Optional[str] = None

class PasswordCheckRequest(BaseModel):
    password: str


# --- Trial (Trilha) Schemas
class TrialCreate(BaseModel):
    name: str
    image: Optional[str] = None  # data URL or existing URL
    resume: Optional[str] = None
    category: Optional[str] = None
    is_active: Optional[bool] = False
    quizzes: Optional[List[int]] = None  # list of quiz ids to include in the trial


class Trial(BaseModel):
    id: int
    name: str
    image: Optional[str] = None
    resume: Optional[str] = None
    category: Optional[str] = None
    is_active: bool
    created_by: Optional[int] = None
    created_at: Optional[str] = None
    quizzes: Optional[List[int]] = None

    class Config:
        orm_mode = True
        try:
            from_attributes = True
        except Exception:
            pass



# --- Small DTO for quiz listing used in trial details
class QuizListItem(BaseModel):
    id: int
    title: Optional[str] = None
    category: Optional[str] = None
    num_questions: Optional[int] = None

    class Config:
        orm_mode = True
        try:
            from_attributes = True
        except Exception:
            pass


class TrialDetail(Trial):
    quizzes: Optional[List[QuizListItem]] = None


# --- Schemas for Quiz creation (input DTOs)
class AnswerCreate(BaseModel):
    text: Optional[str] = None
    photo: Optional[str] = None
    is_correct: Optional[bool] = False


class QuestionCreate(BaseModel):
    # Support two shapes for questions in payload:
    #  - reference to existing question: { "question_id": 123 }
    #  - full question creation: { text, image?, options: [...], correctIndex }
    question_id: Optional[int] = None
    text: Optional[str] = None
    image: Optional[str] = None
    options: Optional[List[AnswerCreate]] = None
    correctIndex: Optional[int] = 0


class QuizCreate(BaseModel):
    category: Optional[str] = None
    title: Optional[str] = 'Untitled'
    image: Optional[str] = None
    resume: Optional[str] = None
    questions: List[QuestionCreate]


# Instrument schema
class InstrumentOut(BaseModel):
    id: Optional[UUID] = None
    name: Optional[str] = None
    photo: Optional[str] = None
    resume: Optional[str] = None
    description: Optional[str] = None
    main_functions: Optional[str] = None
    application: Optional[str] = None
    types: Optional[str] = None
    blade_and_usage: Optional[str] = None
    similars: Optional[str] = None
    created_at: Optional[datetime.datetime] = None

    class Config:
        orm_mode = True
        try:
            from_attributes = True
        except Exception:
            pass


# -----------------------------
# Scan schemas (camera search history)
# -----------------------------
class ScanCreate(BaseModel):
    photo: Optional[str] = None
    was_detected: bool
    statistics: Optional[dict] = None
    # allow clients to send ISO datetime strings; pydantic will parse into datetime
    photo_taken_at: Optional[datetime.datetime] = None
    requested_at: Optional[datetime.datetime] = None


class ScanOut(BaseModel):
    id: UUID
    photo: Optional[str] = None
    was_detected: bool
    statistics: Optional[dict] = None
    user_id: Optional[int] = None
    photo_taken_at: Optional[datetime.datetime] = None
    requested_at: Optional[datetime.datetime] = None
    created_at: Optional[datetime.datetime] = None
    # Convenience fields extracted from `statistics` for easier consumption by clients
    result_label: Optional[str] = None
    result_confidence: Optional[float] = None
    result_confidence_percent: Optional[str] = None
    # Instrument quick-lookup fields (joined from instruments table)
    instrument_id: Optional[UUID] = None
    instrument_name: Optional[str] = None
    instrument_resume: Optional[str] = None
    instrument_photo: Optional[str] = None

    class Config:
        orm_mode = True
        try:
            from_attributes = True
        except Exception:
            pass


# Brief scan used inside instrument listing to reduce payload
class ScanBrief(BaseModel):
    id: UUID
    photo: Optional[str] = None
    result_label: Optional[str] = None
    result_confidence: Optional[float] = None
    created_at: Optional[datetime.datetime] = None
    instrument_photo: Optional[str] = None

    class Config:
        orm_mode = True
        try:
            from_attributes = True
        except Exception:
            pass


class InstrumentWithHistory(InstrumentOut):
    recent_scans: Optional[List[ScanBrief]] = None

    class Config:
        orm_mode = True
        try:
            from_attributes = True
        except Exception:
            pass