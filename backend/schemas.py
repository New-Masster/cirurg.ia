"""
schemas.py - Schemas Pydantic do sistema CirurgIA.

Este módulo define todos os schemas de validação e serialização de dados
usados pela API FastAPI, incluindo:

- Usuários e autenticação (User, UserCreate, UserLogin, Token, etc.)
- Estatísticas de usuário (UserStatistics)
- Trilhas de avaliação (Trial, TrialCreate, TrialDetail)
- Quizzes e questões (QuizCreate, QuestionCreate, AnswerCreate, QuizListItem)
- Instrumentos cirúrgicos (InstrumentOut, InstrumentWithHistory)
- Histórico de pesquisas por imagem (ScanCreate, ScanOut, ScanBrief)

Os schemas são usados para:
- Validação de dados de entrada (requisições)
- Serialização de dados de saída (respostas)
- Documentação automática da API (OpenAPI/Swagger)
"""

from pydantic import BaseModel
from .models import RoleEnum
from typing import Optional
from typing import List
from uuid import UUID
import datetime


# -----------------------------
# User Statistics Schemas
# -----------------------------
class UserStatistics(BaseModel):
    """
    Schema para estatísticas de uso do usuário.
    
    Usado para expor métricas de atividade e desempenho do usuário.
    
    Atributos:
        user_id: Identificador do usuário
        time_active_ms: Tempo total ativo em milissegundos
        questions_answered: Total de questões respondidas
        cumulative_points: Pontos acumulados
        quizzes_answered: Total de quizzes respondidos
        trials_answered: Total de trilhas respondidas
        updated_at: Data da última atualização
    """
    user_id: Optional[int] = None
    time_active_ms: Optional[int] = None
    questions_answered: Optional[int] = None
    cumulative_points: Optional[float] = None
    quizzes_answered: Optional[int] = None
    trials_answered: Optional[int] = None
    updated_at: Optional[datetime.datetime] = None

    model_config = {"from_attributes": True}


# -----------------------------
# User Schemas
# -----------------------------
class UserBase(BaseModel):
    """
    Schema base para representação de usuário.
    
    Define os campos comuns compartilhados por outros schemas de usuário.
    Usado como base para criação, atualização e resposta de usuários.
    
    Atributos:
        email: Email único do usuário
        matricula: Matrícula institucional (opcional)
        name: Nome completo do usuário
        role: Papel/perfil do usuário no sistema
        avatar: URL ou caminho para imagem de avatar
        created_by: Identificador de quem criou o usuário
        is_active: Flag de ativação do usuário
        statistics: Estatísticas de uso do usuário
    """
    email: str
    matricula: Optional[str] = None
    name: str
    role: Optional[RoleEnum] = None
    avatar: Optional[str] = None
    created_by: Optional[str] = None
    is_active: Optional[bool] = True
    statistics: Optional["UserStatistics"] = None


class UserCreate(UserBase):
    """
    Schema para criação de novo usuário.
    
    Herda de UserBase e adiciona o campo de senha para registro.
    A senha será hasheada antes de ser armazenada no banco.
    
    Atributos:
        password: Senha em texto plano (será hasheada)
        matricula: Matrícula institucional (opcional no cadastro)
    """
    password: str
    matricula: Optional[str] = None


class RegistrationRequest(BaseModel):
    """
    Schema para requisição de registro de usuário.
    
    Usado em fluxos de auto-registro onde a senha pode ser
    gerada automaticamente ou enviada posteriormente.
    
    Atributos:
        name: Nome completo do usuário
        email: Email único do usuário
        matricula: Matrícula institucional (opcional)
        role: Papel desejado no sistema (opcional)
    """
    name: str
    email: str
    matricula: Optional[str] = None
    role: Optional[str] = None


class User(UserBase):
    """
    Schema de resposta para dados de usuário.
    
    Representa um usuário completo retornado pela API.
    Inclui o ID gerado pelo banco de dados.
    
    Atributos:
        id: Identificador único do usuário
    """
    id: int

    model_config = {"from_attributes": True}

class UserLogin(BaseModel):
    """
    Schema para requisição de login.
    
    Define os campos esperados para autenticação de usuário.
    
    Atributos:
        email: Email do usuário cadastrado
        password: Senha em texto plano (será verificada contra o hash)
    """
    email: str
    password: str


class Token(BaseModel):
    """
    Schema de resposta para token JWT.
    
    Define a estrutura retornada após autenticação bem-sucedida.
    
    Atributos:
        access_token: Token JWT gerado
        token_type: Tipo do token (geralmente "bearer")
    """
    access_token: str
    token_type: str


class UserPublic(BaseModel):
    """
    Schema para dados públicos de usuário.
    
    Representa informações básicas do usuário sem dados sensíveis.
    Usado em respostas que combinam token com perfil do usuário.
    
    Atributos:
        id: Identificador único do usuário
        email: Email do usuário
        name: Nome completo do usuário
        role: Papel/perfil do usuário
        avatar: URL da imagem de avatar
        statistics: Estatísticas de uso do usuário
    """
    id: int
    email: str
    name: str
    role: Optional[str] = None
    avatar: Optional[str] = None
    statistics: Optional["UserStatistics"] = None

    model_config = {"from_attributes": True}


class TokenWithUser(BaseModel):
    """
    Schema combinado de token com dados do usuário.
    
    Útil para clientes que precisam de token e perfil na mesma resposta.
    Facilita integrações em aplicações mobile/web.
    
    Atributos:
        access_token: Token JWT gerado
        token_type: Tipo do token (geralmente "bearer")
        user: Dados públicos do usuário autenticado
    """
    access_token: str
    token_type: str
    user: UserPublic


class TokenData(BaseModel):
    """
    Schema para dados decodificados do token JWT.
    
    Representa as informações extraídas do token para autenticação
    e autorização em endpoints protegidos.
    
    Atributos:
        email: Email do usuário autenticado
        role: Papel do usuário (super_admin, prof_saude, estagiario, estudante)
    """
    email: Optional[str] = None
    role: Optional[str] = None


class ChangePassword(BaseModel):
    """
    Schema para requisição de mudança de senha.
    
    Usado quando o usuário autenticado deseja alterar sua senha.
    
    Atributos:
        old_password: Senha atual do usuário
        new_password: Nova senha desejada
    """
    old_password: str
    new_password: str


class ForgotPasswordRequest(BaseModel):
    """
    Schema para requisição de recuperação de senha.
    
    Usado quando o usuário esqueceu sua senha e solicita código de recuperação.
    
    Atributos:
        matricula: Matrícula institucional do usuário
        email: Email cadastrado do usuário
    """
    matricula: str
    email: str


class ResetPasswordCodeRequest(BaseModel):
    """
    Schema para redefinição de senha com código.
    
    Usado após o usuário receber o código de recuperação.
    
    Atributos:
        email: Email do usuário
        code: Código de recuperação recebido
        new_password: Nova senha desejada
    """
    email: str
    code: str
    new_password: str


class UserUpdate(BaseModel):
    """
    Schema para atualização de dados de usuário.
    
    Todos os campos são opcionais, permitindo atualização parcial.
    
    Atributos:
        name: Novo nome do usuário
        email: Novo email do usuário
        role: Novo papel do usuário (super_admin, prof_saude, estagiario, estudante)
        matricula: Nova matrícula institucional
        password: Nova senha (será hasheada)
    """
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    matricula: Optional[str] = None
    password: Optional[str] = None


class PasswordCheckRequest(BaseModel):
    """
    Schema para verificação de senha.
    
    Usado para validar a senha atual do usuário antes de operações sensíveis.
    
    Atributos:
        password: Senha a ser verificada
    """
    password: str


# -----------------------------
# Trial (Trilha) Schemas
# -----------------------------
class TrialCreate(BaseModel):
    """
    Schema para criação de nova trilha de avaliação.
    
    Define os dados necessários para criar uma trilha, incluindo
    metadados e lista de quizzes associados.
    
    Atributos:
        name: Nome da trilha
        image: URL ou data URL da imagem (opcional)
        resume: Resumo/descrição da trilha (opcional)
        category: Nome da categoria (opcional)
        is_active: Indica se a trilha está ativa (padrão: False)
        quizzes: Lista de IDs dos quizzes a incluir na trilha (opcional)
    """
    name: str
    image: Optional[str] = None
    resume: Optional[str] = None
    category: Optional[str] = None
    is_active: Optional[bool] = False
    quizzes: Optional[List[int]] = None


class Trial(BaseModel):
    """
    Schema de resposta para dados de trilha.
    
    Representa uma trilha completa retornada pela API.
    
    Atributos:
        id: Identificador único da trilha
        name: Nome da trilha
        image: URL da imagem da trilha
        resume: Resumo/descrição da trilha
        category: Nome da categoria
        is_active: Indica se a trilha está ativa
        created_by: ID do usuário criador
        created_at: Data de criação
        quizzes: Lista de IDs dos quizzes da trilha
    """
    id: int
    name: str
    image: Optional[str] = None
    resume: Optional[str] = None
    category: Optional[str] = None
    is_active: bool
    created_by: Optional[int] = None
    created_at: Optional[str] = None
    quizzes: Optional[List[int]] = None

    model_config = {"from_attributes": True}


class QuizListItem(BaseModel):
    """
    Schema resumido de quiz para listagem em trilhas.
    
    Fornece informações básicas sobre um quiz sem detalhes completos.
    Usado para reduzir o tamanho do payload em listagens.
    
    Atributos:
        id: Identificador único do quiz
        title: Título do quiz
        category: Nome da categoria
        num_questions: Número de questões no quiz
    """
    id: int
    title: Optional[str] = None
    category: Optional[str] = None
    num_questions: Optional[int] = None

    model_config = {"from_attributes": True}


class TrialDetail(Trial):
    """
    Schema detalhado de trilha com quizzes expandidos.
    
    Estende Trial substituindo a lista de IDs por objetos QuizListItem completos.
    
    Atributos:
        quizzes: Lista de quizzes com informações resumidas
    """
    quizzes: Optional[List[QuizListItem]] = None


# -----------------------------
# Quiz Creation Schemas
# -----------------------------
class AnswerCreate(BaseModel):
    """
    Schema para criação de alternativa/resposta.
    
    Define uma opção de resposta para questões de múltipla escolha.
    
    Atributos:
        text: Texto da alternativa (opcional se houver foto)
        photo: URL ou data URL da imagem da alternativa (opcional)
        is_correct: Indica se é a resposta correta (padrão: False)
    """
    text: Optional[str] = None
    photo: Optional[str] = None
    is_correct: Optional[bool] = False


class QuestionCreate(BaseModel):
    """
    Schema para criação de questão em quiz.
    
    Suporta dois formatos:
    1. Referência a questão existente: apenas question_id
    2. Criação de nova questão: text, image, options e correctIndex
    
    Atributos:
        question_id: ID de questão existente para reutilização (opcional)
        text: Texto/enunciado da questão (opcional se question_id fornecido)
        image: URL ou data URL da imagem ilustrativa (opcional)
        options: Lista de alternativas/respostas (opcional se question_id fornecido)
        correctIndex: Índice da resposta correta na lista options (padrão: 0)
    """
    question_id: Optional[int] = None
    text: Optional[str] = None
    image: Optional[str] = None
    options: Optional[List[AnswerCreate]] = None
    correctIndex: Optional[int] = 0


class QuizCreate(BaseModel):
    """
    Schema para criação de novo quiz.
    
    Define todos os dados necessários para criar um quiz completo,
    incluindo metadados e lista de questões.
    
    Atributos:
        category: Nome da categoria (opcional)
        title: Título do quiz (padrão: 'Untitled')
        image: URL ou data URL da imagem do quiz (opcional)
        resume: Resumo/descrição do quiz (opcional)
        questions: Lista de questões (novas ou referências) a incluir no quiz
    """
    category: Optional[str] = None
    title: Optional[str] = 'Untitled'
    image: Optional[str] = None
    resume: Optional[str] = None
    questions: List[QuestionCreate]


# -----------------------------
# Instrument Schemas
# -----------------------------
class InstrumentOut(BaseModel):
    """
    Schema de resposta para dados de instrumento cirúrgico.
    
    Representa um instrumento completo retornado pela API com
    todas as informações técnicas e descritivas.
    
    Atributos:
        id: Identificador único UUID do instrumento
        name: Nome do instrumento
        photo: URL da foto do instrumento
        resume: Resumo curto do instrumento
        description: Descrição detalhada do instrumento
        main_functions: Principais funções e finalidades
        application: Aplicações e usos práticos
        types: Tipos e variações do instrumento
        blade_and_usage: Informações sobre lâminas e uso técnico
        similars: Instrumentos similares ou relacionados
        created_at: Data de criação do registro
    """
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

    model_config = {"from_attributes": True}


# -----------------------------
# Scan Schemas (Camera Search History)
# -----------------------------
class ScanCreate(BaseModel):
    """
    Schema para criação de registro de busca por imagem.
    
    Usado ao registrar uma nova pesquisa de instrumento usando foto.
    
    Atributos:
        photo: URL ou data URL da foto pesquisada (opcional)
        was_detected: Indica se houve detecção bem-sucedida
        statistics: Dados estatísticos da inferência (dict/JSON opcional)
        photo_taken_at: Data/hora em que a foto foi capturada (ISO datetime)
        requested_at: Data/hora da requisição de busca (ISO datetime)
    """
    photo: Optional[str] = None
    was_detected: bool
    statistics: Optional[dict] = None
    photo_taken_at: Optional[datetime.datetime] = None
    requested_at: Optional[datetime.datetime] = None


class ScanOut(BaseModel):
    """
    Schema de resposta para dados de busca por imagem.
    
    Representa um registro completo de busca retornado pela API,
    incluindo resultados de detecção e informações do instrumento.
    
    Atributos:
        id: Identificador único UUID da busca
        photo: URL da foto pesquisada
        was_detected: Indica se houve detecção bem-sucedida
        statistics: Dados estatísticos da inferência
        user_id: ID do usuário que realizou a busca
        photo_taken_at: Data/hora de captura da foto
        requested_at: Data/hora da requisição
        created_at: Data de criação do registro
        result_label: Rótulo do instrumento detectado
        result_confidence: Confiança da detecção (0.0 a 1.0)
        result_confidence_percent: Confiança em formato percentual
        instrument_id: ID do instrumento detectado (joined)
        instrument_name: Nome do instrumento (joined)
        instrument_resume: Resumo do instrumento (joined)
        instrument_photo: Foto do instrumento (joined)
    """
    id: UUID
    photo: Optional[str] = None
    was_detected: bool
    statistics: Optional[dict] = None
    user_id: Optional[int] = None
    photo_taken_at: Optional[datetime.datetime] = None
    requested_at: Optional[datetime.datetime] = None
    created_at: Optional[datetime.datetime] = None
    result_label: Optional[str] = None
    result_confidence: Optional[float] = None
    result_confidence_percent: Optional[str] = None
    instrument_id: Optional[UUID] = None
    instrument_name: Optional[str] = None
    instrument_resume: Optional[str] = None
    instrument_photo: Optional[str] = None

    model_config = {"from_attributes": True}


class ScanBrief(BaseModel):
    """
    Schema resumido de busca para listagem.
    
    Fornece informações básicas sobre uma busca sem detalhes completos.
    Usado dentro de listagens de instrumentos para reduzir payload.
    
    Atributos:
        id: Identificador único UUID da busca
        photo: URL da foto pesquisada
        result_label: Rótulo do instrumento detectado
        result_confidence: Confiança da detecção (0.0 a 1.0)
        created_at: Data de criação do registro
        instrument_photo: Foto do instrumento detectado
    """
    id: UUID
    photo: Optional[str] = None
    result_label: Optional[str] = None
    result_confidence: Optional[float] = None
    created_at: Optional[datetime.datetime] = None
    instrument_photo: Optional[str] = None

    model_config = {"from_attributes": True}


class InstrumentWithHistory(InstrumentOut):
    """
    Schema de instrumento com histórico de buscas recentes.
    
    Estende InstrumentOut adicionando lista de buscas recentes que
    detectaram este instrumento.
    
    Atributos:
        recent_scans: Lista resumida de buscas recentes deste instrumento
    """
    recent_scans: Optional[List[ScanBrief]] = None
    model_config = {"from_attributes": True}