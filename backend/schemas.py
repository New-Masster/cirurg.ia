from pydantic import BaseModel
from .models import RoleEnum
from typing import Optional

# --- Modelos de Entrada e Saída (Pydantic Schemas) ---

# Schema base para a representação de um usuário.
# Define os campos comuns a serem usados em outros schemas.
class UserBase(BaseModel):
    email: str
    matricula: Optional[str] = None
    name: str
    role: Optional[RoleEnum] = None
    avatar: Optional[str] = None
    created_by: Optional[str] = None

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