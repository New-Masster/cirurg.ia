"""
auth.py - Módulo de autenticação e autorização do sistema CirurgIA.

Este módulo gerencia toda a segurança do sistema, incluindo:
- Hashing e verificação de senhas usando bcrypt
- Geração e validação de tokens JWT
- Autenticação de usuários via OAuth2
- Autorização baseada em papéis (roles)
- Gerenciamento de tokens revogados (logout)

Componentes principais:
- pwd_context: Contexto de criptografia para senhas
- oauth2_scheme: Esquema OAuth2 para extração de tokens
- revoked_tokens: Cache em memória para tokens revogados
- Funções de hash e verificação de senha
- Funções de criação e validação de JWT
- Dependências de autenticação e autorização para endpoints

Variáveis de ambiente necessárias:
- SECRET_KEY: Chave secreta para assinatura de tokens JWT
- ALGORITHM: Algoritmo de criptografia JWT (ex: HS256)
"""

from passlib.context import CryptContext
from datetime import datetime, timedelta
import os
from typing import Union, List
from jose import jwt, JWTError
from fastapi import HTTPException, status, Depends
from fastapi.security import OAuth2PasswordBearer
from . import schemas
import time
from .database import get_db
from sqlalchemy.orm import Session
from . import models


# -----------------------------
# Configuração de Segurança
# -----------------------------

# Configuração do contexto de criptografia para o hashing de senhas.
# 'bcrypt' é o algoritmo recomendado por ser seguro e resistente a ataques de força bruta.
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Carrega as chaves secretas e configurações do ambiente.
# Isso evita que segredos fiquem expostos no código-fonte.
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM")
ACCESS_TOKEN_EXPIRE_MINUTES = 30  # Tempo de validade do token de acesso em minutos.

# Configura o esquema de autenticação OAuth2, que informa ao FastAPI como
# esperar o token nas requisições (no cabeçalho 'Authorization: Bearer <token>').
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# Dicionário para armazenar tokens revogados (logout).
# NOTA: Em produção com múltiplas instâncias, migrar para Redis.
# A chave é o token JWT e o valor é o timestamp de expiração.
revoked_tokens = {}


# -----------------------------
# Funções de Segurança de Senha
# -----------------------------

def hash_password(password: str) -> str:
    """
    Cria um hash seguro de uma senha usando bcrypt.
    
    Args:
        password: Senha em texto plano a ser hasheada
        
    Returns:
        String com o hash bcrypt da senha
        
    Exemplo:
        >>> hashed = hash_password("minha_senha_123")
        >>> print(hashed)
        $2b$12$...
    """
    return pwd_context.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    """
    Verifica se uma senha em texto plano corresponde a um hash bcrypt.
    
    Args:
        password: Senha em texto plano a ser verificada
        hashed_password: Hash bcrypt armazenado no banco de dados
        
    Returns:
        True se a senha corresponde ao hash, False caso contrário
        
    Exemplo:
        >>> hashed = hash_password("minha_senha_123")
        >>> verify_password("minha_senha_123", hashed)
        True
        >>> verify_password("senha_errada", hashed)
        False
    """
    try:
        return pwd_context.verify(password, hashed_password)
    except ValueError as e:
        # Passlib/bcrypt raises ValueError when password bytes length > 72.
        # As a fallback, safely truncate the UTF-8 bytes to 72 and retry verification.
        msg = str(e)
        if "72" in msg or "bytes" in msg:
            password_bytes = password.encode("utf-8")[:72]
            truncated = password_bytes.decode("utf-8", errors="ignore")
            return pwd_context.verify(truncated, hashed_password)
        # Re-raise if it's a different ValueError
        raise


# -----------------------------
# Funções para JWT (JSON Web Tokens)
# -----------------------------

def create_access_token(data: dict, expires_delta: Union[timedelta, None] = None):
    """
    Gera um token JWT assinado com dados do usuário e tempo de expiração.
    
    O token é usado para autenticar requisições subsequentes do usuário
    sem necessidade de enviar credenciais a cada chamada.
    
    Args:
        data: Dicionário com dados a serem codificados no token.
              Tipicamente contém 'sub' (email) e 'role' (papel do usuário).
        expires_delta: Tempo de vida do token. Se None, usa ACCESS_TOKEN_EXPIRE_MINUTES.
        
    Returns:
        String JWT codificada e assinada
        
    Exemplo:
        >>> token = create_access_token(
        ...     data={"sub": "usuario@email.com", "role": "estudante"},
        ...     expires_delta=timedelta(minutes=30)
        ... )
        >>> print(token)
        eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    """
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


# -----------------------------
# Dependências para Autenticação e Autorização
# -----------------------------

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """
    Dependência FastAPI que valida o token JWT e retorna os dados do usuário autenticado.
    
    Esta função é usada como dependência em endpoints protegidos para garantir
    que apenas usuários autenticados com tokens válidos possam acessá-los.
    
    Funcionalidades:
    1. Limpa tokens revogados expirados do cache
    2. Verifica se o token foi revogado (logout)
    3. Decodifica e valida o token JWT
    4. Verifica se o usuário existe e está ativo no banco
    5. Retorna os dados do token (email e role)
    
    Args:
        token: Token JWT extraído do cabeçalho Authorization pelo oauth2_scheme
        db: Sessão de banco de dados injetada pela dependência get_db
        
    Returns:
        schemas.TokenData com email e role do usuário autenticado
        
    Raises:
        HTTPException 401: Se o token for inválido, expirado, revogado ou
                          se o usuário não existir/não estiver ativo
                          
    Exemplo de uso:
        @app.get("/perfil")
        async def meu_perfil(user: TokenData = Depends(get_current_user)):
            return {"email": user.email, "role": user.role}
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Não foi possível validar as credenciais.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    # Limpeza periódica de tokens revogados expirados
    now = time.time()
    tokens_to_remove = [t for t, exp in revoked_tokens.items() if exp < now]
    for t in tokens_to_remove:
        del revoked_tokens[t]

    # Verifica se o token foi revogado (logout)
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
            
        # Verifica se o usuário existe e está ativo no banco.
        # Usuários inativos não podem usar o sistema (soft-delete).
        db_user = db.query(models.User).filter(models.User.email == email).first()
        if not db_user or not getattr(db_user, 'is_active', True):
            raise credentials_exception

        # Retorna um modelo Pydantic com os dados do token.
        token_data = schemas.TokenData(email=email, role=role)
        
    except JWTError:
        raise credentials_exception
    
    return token_data


def get_current_active_user_with_role(required_roles: List[str]):
    """
    Fábrica de dependências para autorização baseada em papéis (roles).
    
    Esta função retorna uma dependência que verifica se o usuário autenticado
    possui um dos papéis necessários para acessar o endpoint protegido.
    
    Args:
        required_roles: Lista de papéis permitidos para acessar o recurso.
                       Valores possíveis: ["super_admin", "prof_saude", "estagiario", "estudante"]
        
    Returns:
        Função de dependência que valida a role do usuário
        
    Raises:
        HTTPException 403: Se o usuário não possuir uma das roles necessárias
        
    Exemplo de uso:
        # Endpoint acessível apenas por super_admin e prof_saude
        @app.delete("/usuarios/{user_id}")
        async def deletar_usuario(
            user_id: int,
            current_user: TokenData = Depends(
                get_current_active_user_with_role(["super_admin", "prof_saude"])
            )
        ):
            # Lógica de deleção
            return {"message": "Usuário deletado"}
        
        # Endpoint acessível por qualquer usuário autenticado
        @app.get("/perfil")
        async def ver_perfil(
            current_user: TokenData = Depends(
                get_current_active_user_with_role(
                    ["super_admin", "prof_saude", "estagiario", "estudante"]
                )
            )
        ):
            return {"email": current_user.email}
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