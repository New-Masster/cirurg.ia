from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
# Os imports do diretório raiz agora precisam de `..` para voltar um nível.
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
router = APIRouter(tags=["Autenticação"])

@router.post("/users/", response_model=schemas.User)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    # ... sua lógica de criação de usuário permanece a mesma ...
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

@router.post("/login/", response_model=schemas.Token)
def login(user_credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    # ... sua lógica de login permanece a mesma ...
    db_user = db.query(models.User).filter(models.User.email == user_credentials.email).first()
    if not db_user or not verify_password(user_credentials.password, db_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email ou senha incorretos.")

    access_token_expires = timedelta(minutes=30)
    access_token = create_access_token(
        data={"sub": db_user.email, "role": db_user.role.value}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/logout/", status_code=status.HTTP_200_OK)
def logout(token: str = Depends(get_current_user)):
    # ... sua lógica de logout permanece a mesma ...
    token_exp = get_current_user.expires_delta
    revoked_tokens[token] = time.time() + token_exp.total_seconds()
    return {"message": "Logout bem-sucedido."}

def send_reset_code_email(email: str, code: str):
    # Implemente o envio de e-mail real aqui
    print(f"Código de recuperação para {email}: {code}")

@router.post("/forgot-password/")
def forgot_password(
    request: schemas.ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(models.User.email == request.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado.")

    # Gera código de 6 dígitos
    code = f"{random.randint(100000, 999999)}"
    expiry = datetime.datetime.utcnow() + datetime.timedelta(minutes=10)
    user.reset_code = code
    user.reset_code_expiry = expiry
    db.commit()

    background_tasks.add_task(send_reset_code_email, user.email, code)
    # Retorna o código no JSON para facilitar o teste
    return {"message": "Código de recuperação enviado para o e-mail.", "code": code}

@router.post("/reset-password-code/")
def reset_password_code(
    request: schemas.ResetPasswordCodeRequest,
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(models.User.email == request.email).first()
    if not user or not user.reset_code or not user.reset_code_expiry:
        raise HTTPException(status_code=400, detail="Solicite um novo código.")

    now = datetime.datetime.utcnow()
    if user.reset_code != request.code or now > user.reset_code_expiry:
        raise HTTPException(status_code=400, detail="Código inválido ou expirado.")

    user.hashed_password = hash_password(request.new_password)
    user.reset_code = None
    user.reset_code_expiry = None
    db.commit()
    return {"message": "Senha redefinida com sucesso."}