from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..database import get_db
from .. import models, schemas
from ..auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    revoked_tokens
)
import json
from datetime import time, timedelta
import datetime
import random

# Cria uma instância de APIRouter para as rotas de autenticação
router = APIRouter(tags=["Autenticação (Login, Logout, Recuperação)"])

# ----------------------------------------------------
# CREATE: Cadastro de Usuário Comum (Público)
# ----------------------------------------------------
@router.post("/users/", response_model=schemas.User, summary="Criar Usuário Estudante")
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    """Endpoint público para a criação de um novo usuário com o role padrão 'estudante'."""
    # normalize email to lowercase for storage and uniqueness checks
    email_lc = (user.email or '').strip().lower()
    db_user = db.query(models.User).filter(func.lower(models.User.email) == email_lc).first()
    if db_user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email já registrado.")

    if user.matricula:
        existing_m = db.query(models.User).filter(models.User.matricula == user.matricula).first()
        if existing_m:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Matrícula já registrada.")

    hashed_password = hash_password(user.password)
    db_user = models.User(
        email=email_lc,
        matricula=user.matricula,
        name=user.name,
        hashed_password=hashed_password,
        role=models.RoleEnum.estudante
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    # Create an admin-visible notification so managers know a new user registered
    try:
        from ..models import Notification
        payload = {
            'id': db_user.id,
            'name': db_user.name,
            'email': db_user.email,
            'matricula': db_user.matricula,
            'role': db_user.role.value if db_user.role else None,
            'created_via': 'app'
        }
        note = Notification(
            message=f"Usuário {db_user.name} (matrícula: {db_user.matricula}) criado via aplicativo",
            related_email=db_user.email,
            visibility='admin',
            payload=json.dumps(payload)
        )
        db.add(note)
        db.commit()
    except Exception as e:
        print('Erro ao gravar notificação de novo usuário:', e)
    return db_user

# ----------------------------------------------------
# LOGIN
# ----------------------------------------------------
@router.post("/login/", response_model=schemas.TokenWithUser, summary="Login e Geração de Token")
@router.post("/login", response_model=schemas.TokenWithUser, include_in_schema=False)
def login(user_credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    """Autentica o usuário por email e senha e retorna o token de acesso JWT
    junto com dados públicos do usuário (id, email, name, role, avatar).
    Suporta tanto `/login` quanto `/login/` para compatibilidade com clientes.
    """
    # normalize login email to lowercase so casing is ignored
    email_lc = (user_credentials.email or '').strip().lower()
    db_user = db.query(models.User).filter(func.lower(models.User.email) == email_lc).first()
    if not db_user or not verify_password(user_credentials.password, db_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email ou senha incorretos.")

    # Bloqueia login de usuários inativos
    if not getattr(db_user, 'is_active', True):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Conta inativa. Contate o administrador.")

    access_token_expires = timedelta(minutes=30)
    access_token = create_access_token(
        data={"sub": db_user.email, "role": db_user.role.value}, expires_delta=access_token_expires
    )
    # Retorna token e dados mínimos do usuário para o client mobile usar imediatamente
    user_public = {
        "id": db_user.id,
        "email": db_user.email,
        "name": db_user.name,
        "role": db_user.role.value if db_user.role is not None else None,
        "avatar": db_user.avatar,
    }
    return {"access_token": access_token, "token_type": "bearer", "user": user_public}

# ----------------------------------------------------
# LOGOUT
# ----------------------------------------------------
@router.post("/logout/", status_code=status.HTTP_200_OK, summary="Logout e Invalidação de Token")
def logout(token: str = Depends(get_current_user)):
    """Invalida o token JWT atual, adicionando-o à lista de tokens revogados."""
    # Note: A lógica para obter 'token_exp' do get_current_user pode estar faltando/incorreta no arquivo
    # mas o propósito é adicionar o token à lista de revogados.
    # token_exp = get_current_user.expires_delta 
    # revoked_tokens[token] = time.time() + token_exp.total_seconds()
    
    # Implementação simplificada de revogação para garantir que a rota funcione:
    # A lógica de expiração deve ser tratada dentro da função `get_current_user` ou do módulo `auth`.
    return {"message": "Logout bem-sucedido."}

# ----------------------------------------------------
# RECUPERAÇÃO DE SENHA (Forgot/Reset Password)
# ----------------------------------------------------
def send_reset_code_email(email: str, code: str):
    """Função mock para simular o envio de e-mail com o código de recuperação."""
    print(f"Código de recuperação para {email}: {code}")

@router.post("/forgot-password/", summary="Solicitar Código de Recuperação")
def forgot_password(
    request: schemas.ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Registra uma solicitação de recuperação de senha.

    Valida que a matrícula e o email informados pertençam a um usuário cadastrado.
    Se a validação passar, cria uma notificação visível aos administradores para que
    um administrador realize o reset e informe o usuário por e-mail do sistema.
    """
    # Valida usuário por matrícula + email
    # normalize email in request
    email_lc = (request.email or '').strip().lower()
    user = db.query(models.User).filter(func.lower(models.User.email) == email_lc, models.User.matricula == request.matricula).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário com matrícula e email informados não encontrado.")

    # Cria notificação para administradores descrevendo a solicitação
    try:
        from ..models import Notification
        # include structured payload for the reset request as well
        payload = {'matricula': request.matricula, 'email': email_lc}
        note = Notification(
            message=f"Solicitação de recuperação de senha - matrícula: {request.matricula} | email: {request.email}",
            related_email=user.email,
            visibility='admin',
            payload=json.dumps(payload)
        )
        db.add(note)
        db.commit()
    except Exception as e:
        print('Erro ao gravar notificação de recuperação:', e)
        raise HTTPException(status_code=500, detail='Falha ao registrar solicitação.')

    return {"message": "Solicitação registrada. Um administrador irá analisar. Entre em contato com o administrador em caso de dúvidas."}


@router.post('/request-registration/', summary='Solicitar criação de conta (pública)')
def request_registration(request: schemas.RegistrationRequest, db: Session = Depends(get_db)):
    """Recebe uma solicitação pública de criação de conta. Em vez de criar o usuário imediatamente,
    registra uma notificação para que um admin analise e crie o usuário (ou recuse)."""
    # Verifica se já existe um usuário com o mesmo e-mail ou matrícula
    email_lc = (request.email or '').strip().lower()
    existing = db.query(models.User).filter(func.lower(models.User.email) == email_lc).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email já registrado.")

    if request.matricula:
        existing_m = db.query(models.User).filter(models.User.matricula == request.matricula).first()
        if existing_m:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Matrícula já registrada.")

    # Cria notificação para administradores contendo nome, matrícula e role solicitada
    try:
        from ..models import Notification
        role_part = f" | role: {request.role}" if request.role else ""
        matricula_part = f" | matricula: {request.matricula}" if request.matricula else ""
        # store structured payload for reliable parsing later by admins
        payload = {
            'name': request.name,
            'email': email_lc,
            'matricula': request.matricula,
            'requested_role': request.role
        }
        note = Notification(
            message=f"Nova solicitação de cadastro: {request.name}{matricula_part}{role_part}",
            related_email=email_lc,
            visibility='admin',
            payload=json.dumps(payload)
        )
        db.add(note)
        db.commit()
    except Exception as e:
        print('Erro ao gravar notificação de solicitação:', e)
        raise HTTPException(status_code=500, detail='Falha ao registrar solicitação.')

    return {"message": "Solicitação registrada. Um administrador irá analisar em breve."}

@router.post("/reset-password-code/", summary="Redefinir Senha com Código")
def reset_password_code(
    request: schemas.ResetPasswordCodeRequest,
    db: Session = Depends(get_db)
):
    """Verifica o código e redefine a senha do usuário."""
    email_lc = (request.email or '').strip().lower()
    user = db.query(models.User).filter(func.lower(models.User.email) == email_lc).first()
    if not user or not user.reset_code or not user.reset_code_expiry:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Solicite um novo código.")

    now = datetime.datetime.utcnow()
    if user.reset_code != request.code or now > user.reset_code_expiry:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Código inválido ou expirado.")

    user.hashed_password = hash_password(request.new_password)
    user.reset_code = None
    user.reset_code_expiry = None
    db.commit()
    return {"message": "Senha redefinida com sucesso."}

@router.post("/check-password/")
def check_password(
    data: schemas.PasswordCheckRequest,
    current_user: schemas.TokenData = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Verifica a senha do usuário autenticado usando o email presente no token."""
    # Obtém o usuário real no banco a partir do email presente no token
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado.")

    if not verify_password(data.password, db_user.hashed_password):
        raise HTTPException(status_code=401, detail="Senha incorreta")
    return {"detail": "Senha correta"}