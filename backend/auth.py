from passlib.context import CryptContext
from datetime import datetime, timedelta
import os
from typing import Union, List
from jose import jwt, JWTError
from fastapi import HTTPException, status, Depends
from fastapi.security import OAuth2PasswordBearer
from . import schemas
import time

# --- Configuração de Segurança ---

# Configuração do contexto de criptografia para o hashing de senhas.
# 'bcrypt' é o algoritmo recomendado por ser seguro e resistente a ataques de força bruta.
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Carrega as chaves secretas e configurações do ambiente.
# Isso evita que segredos fiquem expostos no código-fonte.
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM")
ACCESS_TOKEN_EXPIRE_MINUTES = 30  # Tempo de validade do token de acesso em minutos.

# Configura o esquema de autenticação OAuth2, que informa ao FastAPI como
# esperar o token nas requisições (no cabeçalho 'Authorization').
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login", auto_error=False)

# Dicionário para armazenar tokens revogados (logout).
# Futurarmente implementar Redis quando for implementar back end em Docker.
# A chave é o token e o valor é o timestamp de expiração.
revoked_tokens = {}

# --- Funções de Segurança de Senha ---

def hash_password(password: str) -> str:
    """Cria um hash seguro de uma senha."""
    return pwd_context.hash(password)

def verify_password(password: str, hashed_password: str) -> bool:
    """Verifica se uma senha em texto simples corresponde a um hash."""
    return pwd_context.verify(password, hashed_password)

# --- Funções para JWT (JSON Web Tokens) ---

def create_access_token(data: dict, expires_delta: Union[timedelta, None] = None):
    """Gera um token JWT com dados do usuário e tempo de expiração."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    # Adiciona o tempo de expiração ('exp') ao payload do token.
    to_encode.update({"exp": expire})
    
    # Codifica o token com a chave secreta e o algoritmo definidos.
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

# --- Dependências para Autenticação e Autorização ---

async def get_current_user(token: str = Depends(oauth2_scheme)):
    """
    Dependência que decodifica e valida o token JWT.
    
    Se o token for inválido, ausente ou expirado, ela lança uma exceção.
    Caso contrário, retorna um objeto com os dados do token (email e role).
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Não foi possível validar as credenciais.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    now = time.time()
    tokens_to_remove = [t for t, exp in revoked_tokens.items() if exp < now]
    for t in tokens_to_remove:
        del revoked_tokens[t]

    if token in revoked_tokens:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token revogado. Por favor, faça login novamente.",
        )
    try:
        # Decodifica o token usando a chave secreta e o algoritmo.
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        
        # Extrai o email ('sub') e a role do payload do token.
        email: str = payload.get("sub")
        role: str = payload.get("role")
        
        if email is None or role is None:
            raise credentials_exception
            
        # Retorna um modelo Pydantic com os dados do token.
        token_data = schemas.TokenData(email=email, role=role)
        
    except JWTError:
        raise credentials_exception
    
    return token_data


async def get_current_user_optional(token: str = Depends(oauth2_scheme)):
    """
    Versão opcional da dependência de autenticação.
    Se o token estiver ausente ou inválido, não lança exceção — retorna None.
    Útil para endpoints que podem aceitar requests anônimas em desenvolvimento.
    """
    try:
        return await get_current_user(token)
    except Exception:
        return None

def get_current_active_user_with_role(required_roles: List[str]):
    """
    Uma 'fábrica' de dependências para autorização baseada em roles.
    
    Esta função retorna uma dependência que verifica se o usuário autenticado
    possui uma das roles necessárias para acessar o endpoint.
    """
    def role_checker(user: schemas.TokenData = Depends(get_current_user)):
        # Verifica se a role do usuário está na lista de roles permitidas.
        if user.role not in required_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Acesso não autorizado. Você não tem permissão para acessar este recurso."
            )
        return user
    return role_checker