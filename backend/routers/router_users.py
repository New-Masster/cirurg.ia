from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
# Ajuste nos imports para subir um nível no diretório
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user, get_current_active_user_with_role, hash_password, verify_password

# Dependência de autorização (pode ser importada do auth.py)
required_admin = get_current_active_user_with_role(["admin", "super_admin"])

# Cria uma instância de APIRouter para as rotas de usuários
router = APIRouter(tags=["Usuários"])

@router.get("/users/", response_model=list[schemas.User])
def read_users(db: Session = Depends(get_db), current_user: schemas.TokenData = Depends(get_current_user)):
    # ... sua lógica de leitura de usuários permanece a mesma ...
    users = db.query(models.User).all()
    return users

@router.get("/users/me/", response_model=schemas.UserBase)
def read_users_me(current_user: schemas.TokenData = Depends(get_current_user)):
    # ... sua lógica de leitura do usuário logado permanece a mesma ...
    return current_user

@router.post("/change-password/", status_code=status.HTTP_200_OK)
def change_password(
    passwords: schemas.ChangePassword,
    current_user: schemas.TokenData = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # ... sua lógica de alteração de senha permanece a mesma ...
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not verify_password(passwords.old_password, db_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Senha antiga incorreta.")

    db_user.hashed_password = hash_password(passwords.new_password)
    db.commit()
    return {"message": "Senha alterada com sucesso."}

@router.post("/admin/register-admin", response_model=schemas.User)
def register_admin(user: schemas.UserCreate, current_user: schemas.TokenData = Depends(required_admin), db: Session = Depends(get_db)):
    # ... sua lógica de criação de admin permanece a mesma ...
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email já registrado.")

    hashed_password = hash_password(user.password)
    new_admin = models.User(
        email=user.email,
        name=user.name,
        hashed_password=hashed_password,
        role=models.RoleEnum.admin
    )

    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)
    return new_admin

@router.delete("/admin/users/{user_id}", status_code=status.HTTP_200_OK)
def delete_user(
    user_id: int,
    current_user: schemas.TokenData = Depends(required_admin),
    db: Session = Depends(get_db)
):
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