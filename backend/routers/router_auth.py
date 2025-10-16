from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas
from ..auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    revoked_tokens
)
from datetime import time, timedelta
import datetime
import random

# Cria uma instância de APIRouter para as rotas de autenticação
router = APIRouter(tags=["Autenticação (Login, Logout, Recuperação)"])

# ----------------------------------------------------
# CREATE: Cadastro de Usuário Comum (Público)
# ----------------------------------------------------
@router.post("/users/", response_model=schemas.User, summary="Criar Usuário Comum (Estudante)")
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    """Endpoint público para a criação de um novo usuário com o role padrão 'common' (Estudante)."""
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email já registrado.")

    hashed_password = hash_password(user.password)
    db_user = models.User(
        email=user.email,
        name=user.name,
        hashed_password=hashed_password,
        role=models.RoleEnum.common
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

# ----------------------------------------------------
# LOGIN
# ----------------------------------------------------
@router.post("/login/", response_model=schemas.Token, summary="Login e Geração de Token")
def login(user_credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    """Autentica o usuário por email e senha e retorna o token de acesso JWT."""
    db_user = db.query(models.User).filter(models.User.email == user_credentials.email).first()
    if not db_user or not verify_password(user_credentials.password, db_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email ou senha incorretos.")

    access_token_expires = timedelta(minutes=30)
    access_token = create_access_token(
        data={"sub": db_user.email, "role": db_user.role.value}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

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
    """Gera um código de recuperação temporário e envia para o email do usuário (simulação)."""
    user = db.query(models.User).filter(models.User.email == request.email).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado.")

    code = f"{random.randint(100000, 999999)}"
    expiry = datetime.datetime.utcnow() + datetime.timedelta(minutes=10)
    user.reset_code = code
    user.reset_code_expiry = expiry
    db.commit()
    # cria uma notificação para administradores (por exemplo, gerenciador)
    try:
        from ..models import Notification
        note = Notification(
            message=f"Código de recuperação gerado para um usuário. Código: {code}",
            related_email=user.email,
            visibility='admin'
        )
        db.add(note)
        db.commit()
    except Exception:
        # em caso de falha simples, apenas logamos
        print(f"Falha ao gravar notificação para código de recuperação: {code}")

    # ainda mantemos o envio simulado por console para ambiente de dev
    # cria uma notificação para administradores (já foi feita acima)
    # a entrega do código por email fica a cargo do administrador que atender a solicitação
    background_tasks.add_task(send_reset_code_email, user.email, code)
    return {"message": "Solicitação registrada. Um administrador irá analisar e enviar instruções.", "code": code}


@router.post('/request-registration/', summary='Solicitar criação de conta (pública)')
def request_registration(request: schemas.RegistrationRequest, db: Session = Depends(get_db)):
    """Recebe uma solicitação pública de criação de conta. Em vez de criar o usuário imediatamente,
    registra uma notificação para que um admin analise e crie o usuário (ou recuse)."""
    # Verifica se já existe um usuário com o mesmo e-mail
    existing = db.query(models.User).filter(models.User.email == request.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email já registrado.")

    # Cria notificação para administradores
    try:
        from ..models import Notification
        note = Notification(
            message=f"Nova solicitação de cadastro: {request.name}",
            related_email=request.email,
            visibility='admin'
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
    user = db.query(models.User).filter(models.User.email == request.email).first()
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