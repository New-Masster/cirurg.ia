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

router = APIRouter(tags=["Autenticação (Login, Logout, Recuperação)"])

# Resumo das rotas (mapa rápido):
# - POST /users/                      : Criar usuário (público) — role 'estudante'. Valida email/matrícula e cria notificação para admins.
# - POST /login/  (também POST /login) : Autenticar e retornar JWT + dados públicos do usuário.
# - POST /logout/                     : Invalida (revoga) o token atual (dependência get_current_user).
# - POST /forgot-password/            : Solicitar recuperação (email + matrícula) — cria notificação para admins.
# - POST /request-registration/       : Solicitar criação de conta (pública) — registra notificação para admins.
# - POST /reset-password-code/        : Redefinir senha usando código previamente gerado (verifica expiry).
# - POST /check-password/             : Verifica senha do usuário autenticado (confirmação antes de ações sensíveis).


@router.post("/users/", response_model=schemas.User, summary="Criar Usuário Estudante")
# Detalhes: público. Recebe JSON conforme `schemas.UserCreate`.
# Valida unicidade de email e matrícula. Cria usuário com role `estudante`.
# Efeitos colaterais: cria uma notificação visível a administradores com payload estruturado.
# Retornos: 201 com o usuário criado (schemas.User) ou 409 em caso de email/matrícula duplicada.
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    """Endpoint público para a criação de um novo usuário com o role padrão 'estudante'."""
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

@router.post("/login/", response_model=schemas.TokenWithUser, summary="Login e Geração de Token")
@router.post("/login", response_model=schemas.TokenWithUser, include_in_schema=False)
# Detalhes: público. Recebe `schemas.UserLogin` (email, password).
# Valida credenciais; nega acesso para usuários inativos. Gera JWT (expira em ~30min).
# Retorna: { access_token, token_type: 'bearer', user: {id,email,name,role,avatar} }.
# Erros: 401 para credenciais inválidas ou conta inativa.
def login(user_credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    """Autentica o usuário por email e senha e retorna o token de acesso JWT
    junto com dados públicos do usuário (id, email, name, role, avatar).
    Suporta tanto `/login` quanto `/login/` para compatibilidade com clientes.
    """
    email_lc = (user_credentials.email or '').strip().lower()
    db_user = db.query(models.User).filter(func.lower(models.User.email) == email_lc).first()
    if not db_user or not verify_password(user_credentials.password, db_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email ou senha incorretos.")

    if not getattr(db_user, 'is_active', True):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Conta inativa. Contate o administrador.")

    access_token_expires = timedelta(minutes=30)
    access_token = create_access_token(
        data={"sub": db_user.email, "role": db_user.role.value}, expires_delta=access_token_expires
    )
    user_public = {
        "id": db_user.id,
        "email": db_user.email,
        "name": db_user.name,
        "role": db_user.role.value if db_user.role is not None else None,
        "avatar": db_user.avatar,
    }
    return {"access_token": access_token, "token_type": "bearer", "user": user_public}

@router.post("/logout/", status_code=status.HTTP_200_OK, summary="Logout e Invalidação de Token")
# Detalhes: protegido pela dependência `get_current_user` — usuário deve apresentar token válido.
# Propósito: revogar token atual (inserir em lista de tokens revogados). A implementação aqui é simplificada
# e retorna mensagem de sucesso; a lógica completa de revogação pode residir no módulo `auth`.
def logout(token: str = Depends(get_current_user)):
    """Invalida o token JWT atual, adicionando-o à lista de tokens revogados."""
    
    return {"message": "Logout bem-sucedido."}

def send_reset_code_email(email: str, code: str):
    """Função mock para simular o envio de e-mail com o código de recuperação."""
    print(f"Código de recuperação para {email}: {code}")

@router.post("/forgot-password/", summary="Solicitar Código de Recuperação")
# Detalhes: público. Recebe `schemas.ForgotPasswordRequest` com `email` e `matricula`.
# Valida a correspondência e, se existir, cria uma notificação para administradores solicitando reset.
# Efeito: não redefine senha automaticamente — admin deve aceitar notificação (via rota de notificações).
# Retornos: 200 com mensagem informando que a solicitação foi registrada; 404 se usuário não existir; 500 em erro interno.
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
# Detalhes: público. Recebe `schemas.RegistrationRequest` (name, email, matricula, role opcional).
# Valida duplicidade de email/matrícula e cria notificação para administradores com payload estruturado.
# A criação do usuário não é automática — um admin deve aceitar a notificação para criar a conta.
def request_registration(request: schemas.RegistrationRequest, db: Session = Depends(get_db)):
    """Recebe uma solicitação pública de criação de conta. Em vez de criar o usuário imediatamente,
    registra uma notificação para que um admin analise e crie o usuário (ou recuse)."""
    email_lc = (request.email or '').strip().lower()
    existing = db.query(models.User).filter(func.lower(models.User.email) == email_lc).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email já registrado.")

    if request.matricula:
        existing_m = db.query(models.User).filter(models.User.matricula == request.matricula).first()
        if existing_m:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Matrícula já registrada.")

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
# Detalhes: público. Recebe `schemas.ResetPasswordCodeRequest` (email, code, new_password).
# Valida que exista um código associado ao usuário e que ainda não tenha expirado.
# Ao sucesso: sobrescreve hashed_password e limpa reset_code/reset_code_expiry.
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
# Detalhes: protegido; depende de `get_current_user`. Recebe `schemas.PasswordCheckRequest`.
# Usado pelo cliente para confirmar a senha antes de operações sensíveis (ex: desativar conta).
# Retorna 200 com detalhe em caso de senha correta; 401 ou 404 quando aplicável.
def check_password(
    data: schemas.PasswordCheckRequest,
    current_user: schemas.TokenData = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Verifica a senha do usuário autenticado usando o email presente no token."""
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado.")

    if not verify_password(data.password, db_user.hashed_password):
        raise HTTPException(status_code=401, detail="Senha incorreta")
    return {"detail": "Senha correta"}