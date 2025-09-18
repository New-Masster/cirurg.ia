# --- Inicialização da Aplicação ---

# Carrega as variáveis de ambiente do arquivo .env.
# Esta deve ser a primeira instrução para garantir que as configurações
# estejam disponíveis para os módulos subsequentes.
from dotenv import load_dotenv
load_dotenv(dotenv_path="backend/.env")


import os
from fastapi import FastAPI, Depends, HTTPException, status
from sqlalchemy.orm import Session
from .database import engine, SessionLocal
from . import models, schemas
from .auth import hash_password, verify_password, create_access_token, get_current_user, get_current_active_user_with_role, revoked_tokens
from datetime import time, timedelta


# Cria todas as tabelas no banco de dados com base nos modelos definidos.
# Isso garante que as tabelas existem quando a aplicação é iniciada.
models.Base.metadata.create_all(bind=engine)

# Cria a instância principal da aplicação FastAPI.
app = FastAPI()

# --- Funções de Dependência ---

# Dependência para gerenciar a sessão do banco de dados.
# Ela cria uma nova sessão para cada requisição e a fecha ao final,
# garantindo o gerenciamento correto dos recursos.
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Dependência de autorização que verifica se o usuário tem a role de 'admin' ou 'super_admin'.
# É uma forma reutilizável de proteger rotas de administração.
required_admin = get_current_active_user_with_role(["admin", "super_admin"])

# --- Endpoints Públicos (Sem Autenticação) ---

@app.get("/")
def read_root():
    """Endpoint de teste para verificar se a API está online."""
    return {"message": "Bem-vindo à API de Cirurgia!"}

@app.post("/users/", response_model=schemas.User)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    """Cria um novo usuário com a role padrão 'common'."""
    # Garante que o email não seja duplicado.
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email já registrado."
        )

    # Hasheia a senha antes de salvar no banco de dados por segurança.
    hashed_password = hash_password(user.password)
    db_user = models.User(
        email=user.email,
        name=user.name,
        hashed_password=hashed_password,
        role=models.RoleEnum.common  # Força a role para 'common'
    )
    
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.post("/login/", response_model=schemas.Token)
def login(user_credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    """Endpoint para autenticar um usuário e retornar um token JWT."""
    # Busca o usuário pelo email.
    db_user = db.query(models.User).filter(models.User.email == user_credentials.email).first()

    # Verifica se o usuário existe e se a senha está correta.
    if not db_user or not verify_password(user_credentials.password, db_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou senha incorretos."
        )
    
    # Gera o token JWT com o email e a role do usuário no payload.
    access_token_expires = timedelta(minutes=30)
    access_token = create_access_token(
        data={"sub": db_user.email, "role": db_user.role.value}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/logout/", status_code=status.HTTP_200_OK)
def logout(token: str = Depends(get_current_user)):
    """Invalida o token JWT do usuário."""
    # O `get_current_user` já validou o token e sua expiração.
    # Agora, o token é adicionado à lista negra.
    token_exp = get_current_user.expires_delta
    revoked_tokens[token] = time.time() + token_exp.total_seconds()
    return {"message": "Logout bem-sucedido."}

# --- Endpoints Protegidos (Requerem Autenticação) ---

@app.get("/users/", response_model=list[schemas.User])
def read_users(db: Session = Depends(get_db), current_user: schemas.TokenData = Depends(get_current_user)):
    """Lista todos os usuários. Requer que o usuário esteja autenticado."""
    users = db.query(models.User).all()
    return users

@app.get("/users/me/", response_model=schemas.UserBase)
def read_users_me(current_user: schemas.TokenData = Depends(get_current_user)):
    """Retorna os dados do usuário autenticado a partir do token."""
    return current_user

@app.post("/change-password/", status_code=status.HTTP_200_OK)
def change_password(
    passwords: schemas.ChangePassword,
    current_user: schemas.TokenData = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Permite que o usuário autenticado altere sua senha."""
    # 1. Busca o usuário logado no banco de dados.
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()

    # 2. Verifica se a senha antiga fornecida é a correta.
    if not verify_password(passwords.old_password, db_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Senha antiga incorreta."
        )

    # 3. Hasheia a nova senha.
    hashed_new_password = hash_password(passwords.new_password)

    # 4. Atualiza o registro do usuário no banco de dados.
    db_user.hashed_password = hashed_new_password
    db.commit()

    return {"message": "Senha alterada com sucesso."}

# --- Endpoints de Administração (Requerem Autorização) ---

@app.post("/admin/register-admin", response_model=schemas.User)
def register_admin(user: schemas.UserCreate, current_user: schemas.TokenData = Depends(required_admin), db: Session = Depends(get_db)):
    """
    Cria um novo usuário com a role 'admin'.
    Apenas usuários com a role 'admin' ou 'super_admin' podem acessar este endpoint.
    """
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email já registrado."
        )

    hashed_password = hash_password(user.password)
    new_admin = models.User(
        email=user.email,
        name=user.name,
        hashed_password=hashed_password,
        role=models.RoleEnum.admin  # Força a role para 'admin'
    )

    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)
    return new_admin

@app.delete("/admin/users/{user_id}", status_code=status.HTTP_200_OK)
def delete_user(
    user_id: int,
    current_user: schemas.TokenData = Depends(required_admin),
    db: Session = Depends(get_db)
):
    """
    Exclui um usuário. Apenas usuários com a role 'admin' ou 'super_admin'
    podem acessar este endpoint.
    """
    # 1. Busca o usuário a ser excluído no banco de dados.
    db_user = db.query(models.User).filter(models.User.id == user_id).first()

    # 2. Verifica se o usuário a ser excluído existe.
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não encontrado."
        )

    # 3. VERIFICA A REGRA DE NEGÓCIO: Impede que um admin exclua um super admin.
    if db_user.role == models.RoleEnum.super_admin and current_user.role != models.RoleEnum.super_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Você não tem permissão para excluir um super admin."
        )

    # 4. Exclui o usuário do banco de dados.
    db.delete(db_user)
    db.commit()

    return {"message": f"Usuário com ID {user_id} excluído com sucesso."}