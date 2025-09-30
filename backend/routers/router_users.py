from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user, get_current_active_user_with_role, hash_password, verify_password

required_admin = get_current_active_user_with_role(["admin", "super_admin"])

router = APIRouter(tags=["Usuários"])

@router.get("/users/", response_model=list[schemas.User])
def read_users(db: Session = Depends(get_db), current_user: schemas.TokenData = Depends(get_current_user)):
    users = db.query(models.User).all()
    return users

@router.get("/users/me/", response_model=schemas.UserBase)
def read_users_me(current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado.")
    return {
        "email": db_user.email,
        "name": db_user.name,
        "role": db_user.role.value
    }

@router.post("/change-password/", status_code=status.HTTP_200_OK)
def change_password(
    passwords: schemas.ChangePassword,
    current_user: schemas.TokenData = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not verify_password(passwords.old_password, db_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Senha antiga incorreta.")
    db_user.hashed_password = hash_password(passwords.new_password)
    db.commit()
    return {"message": "Senha alterada com sucesso."}

@router.post("/admin/register-admin", response_model=schemas.User)
def register_admin(user: schemas.UserCreate, current_user: schemas.TokenData = Depends(required_admin), db: Session = Depends(get_db)):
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
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não encontrado."
        )
    if db_user.role == models.RoleEnum.super_admin and current_user.role != models.RoleEnum.super_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Você não tem permissão para excluir um super admin."
        )
    db.delete(db_user)
    db.commit()
    return {"message": f"Usuário com ID {user_id} excluído com sucesso."}

def required_super_admin(current_user=Depends(get_current_user)):
    if current_user.role != "super_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso permitido apenas para super admin."
        )
    return current_user

@router.get("/super-admin-only/")
def super_admin_route(current_user=Depends(required_super_admin)):
    return {"message": "Bem-vindo, super admin!"}

@router.post("/create-super-admin/", response_model=schemas.User)
def create_super_admin(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email já registrado.")
    hashed_password = hash_password(user.password)
    super_admin = models.User(
        email=user.email,
        name=user.name,
        hashed_password=hashed_password,
        role=models.RoleEnum.super_admin
    )
    db.add(super_admin)
    db.commit()
    db.refresh(super_admin)
    return super_admin