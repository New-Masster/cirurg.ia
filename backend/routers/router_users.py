from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user, get_current_active_user_with_role, hash_password, verify_password
import os
import shutil
import uuid
from fastapi import UploadFile, File

# Dependência para garantir que apenas usuários com acesso ao gerenciador (exceto estudante) acessem as rotas de gestão
required_admin = get_current_active_user_with_role(["super_admin", "prof_saude", "estagiario"])

# --- Definição do Router ---
router = APIRouter(tags=["Usuários (Gestão de Admin)"])

# Resumo das rotas (Usuários / Gestão):
# - GET    /users/me/                : Obter dados do usuário logado
# - PATCH  /users/me/                : Atualizar dados do próprio usuário (name, matricula)
# - POST   /users/me/                : Compat POST para atualizar dados do próprio usuário
# - GET    /users/                   : Listar todos os usuários (admin)
# - POST   /change-password/         : Alterar senha do próprio usuário
# - POST   /admin/register-user      : Cadastrar novo usuário (admin)
# - PUT    /admin/users/{user_id}    : Editar usuário por ID (admin)
# - DELETE /admin/users/{user_id}    : Excluir usuário (soft-delete) (admin)
# - PATCH  /admin/users/{user_id}/deactivate : Inativar usuário (admin)
# - POST   /users/me/deactivate      : Usuário desativa própria conta
# - POST   /users/me/avatar-upload   : Fazer upload do avatar (multipart)
# - GET    /users/me/avatar          : Obter URL pública do avatar do usuário autenticado
#
# Observações:
# - Rotas administrativas usam a dependência `required_admin` que exige roles de gerenciamento.
# - Comentários detalhados por rota podem ser encontrados imediatamente acima de cada função.

# ----------------------------------------------------
# READ: Obter Dados do Próprio Usuário (CORRIGIDA - ESTAVA FALTANDO!)
# ----------------------------------------------------
@router.get("/users/me/", response_model=schemas.UserBase, summary="Obter Dados do Usuário Logado")
def read_users_me(current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Retorna os dados (email, nome, role) do usuário autenticado atualmente, usando o token."""
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado.")
    return {
        "email": db_user.email,
        "name": db_user.name,
        "role": db_user.role.value,
        "avatar": db_user.avatar,
        "matricula": db_user.matricula,
        "created_by": db_user.created_by,
        "is_active": getattr(db_user, 'is_active', True),
        "statistics": db_user.statistics
    }


# ----------------------------------------------------
# UPDATE: Atualizar dados do próprio usuário (nome)
# ----------------------------------------------------
@router.patch("/users/me/", response_model=schemas.UserBase, summary="Atualizar dados do próprio usuário")
def update_users_me(
    user_data: schemas.UserUpdate,
    current_user: schemas.TokenData = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Permite que o usuário autenticado atualize seu próprio perfil (apenas campos permitidos, como 'name').
    Não permite alteração de email/role por este endpoint (use rota admin quando aplicável).
    """
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado.")

    # Apenas permitimos alteração do nome por aqui. Emails/roles devem ser geridos por admin.
    if user_data.name is not None:
        db_user.name = user_data.name

    if user_data.matricula is not None:
        # Checa duplicação de matrícula
        existing_m = db.query(models.User).filter(models.User.matricula == user_data.matricula).first()
        if existing_m and existing_m.id != db_user.id:
            raise HTTPException(status_code=400, detail='Matrícula já está em uso por outro usuário.')
        db_user.matricula = user_data.matricula

    # Se o cliente tentar enviar email/role, ignoramos ou retornamos erro.
    if user_data.email is not None and user_data.email != db_user.email:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Alteração de email não permitida por este endpoint.")
    if user_data.role is not None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Alteração de role não permitida por este endpoint.")

    db.commit()
    db.refresh(db_user)
    # include avatar and related metadata so clients don't accidentally wipe it
    return {
        "email": db_user.email,
        "name": db_user.name,
        "role": db_user.role.value,
        "avatar": db_user.avatar,
        "matricula": db_user.matricula,
        "created_by": db_user.created_by,
        "is_active": getattr(db_user, 'is_active', True),
        "statistics": db_user.statistics
    }


# Compatibilidade: alguns clientes ou proxies podem enviar POST em vez de PATCH.
# Registramos um endpoint POST que delega para a mesma lógica.
@router.post("/users/me/", response_model=schemas.UserBase, summary="Atualizar dados do próprio usuário (compat POST)")
def update_users_me_post(
    user_data: schemas.UserUpdate,
    current_user: schemas.TokenData = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return update_users_me(user_data=user_data, current_user=current_user, db=db)

# ----------------------------------------------------
# READ: Listar Todos os Usuários
# ----------------------------------------------------
@router.get("/users/", response_model=list[schemas.User], summary="Listar Todos os Usuários (Apenas Admin)")
def read_users(db: Session = Depends(get_db), current_user: schemas.TokenData = Depends(required_admin)):
    """Retorna a lista de todos os usuários cadastrados. Requer permissão de Administrador."""
    users = db.query(models.User).all()
    return users

# ----------------------------------------------------
# AÇÃO: Alterar Senha do Próprio Usuário
# ----------------------------------------------------
@router.post("/change-password/", status_code=status.HTTP_200_OK, summary="Alterar Senha do Próprio Usuário")
def change_password(
    passwords: schemas.ChangePassword,
    current_user: schemas.TokenData = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Permite que o usuário logado altere sua própria senha, exigindo a senha antiga para validação."""
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not verify_password(passwords.old_password, db_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Senha antiga incorreta.")
    db_user.hashed_password = hash_password(passwords.new_password)
    db.commit()
    return {"message": "Senha alterada com sucesso."}

# ----------------------------------------------------
# CREATE: Cadastro de Usuário por Admin
# ----------------------------------------------------
@router.post("/admin/register-user", response_model=schemas.User, summary="Cadastrar Novo Usuário (Admin)")
def register_user_by_admin(
    user: schemas.UserCreate, 
    current_user: schemas.TokenData = Depends(required_admin),
    db: Session = Depends(get_db)
):
    """Permite que um usuário com acesso ao gerenciador crie novos usuários.
    Roles aceitos: 'estudante', 'prof_saude', 'estagiario'. A criação de 'super_admin' só é permitida por um super_admin.
    Protegido contra duplicação de email.
    """
    # normalize email for uniqueness checks and storage
    email_lc = (user.email or '').strip().lower()
    db_user = db.query(models.User).filter(func.lower(models.User.email) == email_lc).first()
    if db_user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email já registrado.")

    if user.matricula:
        existing_m = db.query(models.User).filter(models.User.matricula == user.matricula).first()
        if existing_m:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Matrícula já registrada.")
    
    try:
        user_role = models.RoleEnum(user.role)
    except ValueError:
        raise HTTPException(status_code=400, detail="Role de usuário inválido. Deve ser um dos: 'super_admin','prof_saude','estagiario','estudante'.")
        
    # Proteção: Admins não podem criar Super Admins
    if user_role == models.RoleEnum.super_admin and current_user.role != models.RoleEnum.super_admin.value:
         raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Apenas Super Admins podem criar Super Admins.")
    
    hashed_password = hash_password(user.password)
    
    new_user = models.User(
        email=email_lc,
        matricula=user.matricula,
        name=user.name,
        hashed_password=hashed_password,
        role=user_role 
    )
    # registra o email do usuário autenticado que realizou o cadastro
    try:
        new_user.created_by = current_user.email
    except Exception:
        # se por algum motivo o current_user não tiver email, deixamos como None
        new_user.created_by = None
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    # Cria automaticamente a linha de estatísticas para o novo usuário (se ainda não existir)
    try:
        # Usa o modelo UserStatistics definido em models.py
        if not getattr(new_user, 'statistics', None):
            stats = models.UserStatistics(user_id=new_user.id)
            db.add(stats)
            db.commit()
            # refresh para popular o relationship 'statistics' no objeto new_user
            db.refresh(new_user)
    except Exception:
        # Não falhar o cadastro por conta de problemas secundários com estatísticas.
        db.rollback()

    return new_user

# ----------------------------------------------------
# UPDATE: Edição de Usuário (PUT)
# ----------------------------------------------------
@router.put("/admin/users/{user_id}", response_model=schemas.User, summary="Editar Usuário por ID (Admin)")
def update_user(
    user_id: int,
    user_data: schemas.UserUpdate, # Recebe o Schema com campos opcionais
    current_user: schemas.TokenData = Depends(required_admin),
    db: Session = Depends(get_db)
):
    """Atualiza nome, email, role ou senha de um usuário. Protegido contra edição de Super Admins por Admin comum."""
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado.")

    # Se o usuário já está inativo, não permitimos edição nem reativação via esta rota
    if not getattr(db_user, 'is_active', True):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Usuário inativo. Edição ou reativação não permitida.")

    # 1. Proteção: Não permite que Admins editem Super Admins
    # db_user.role é um RoleEnum (objeto Enum do SQLAlchemy). Comparar com .value (string) causa
    # resultados incorretos; por isso comparamos enums entre si, e comparamos o role do token
    # (current_user.role) com o .value quando necessário.
    if db_user.role == models.RoleEnum.super_admin and current_user.role != models.RoleEnum.super_admin.value:
         raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permissão negada para editar Super Admin.")

    # 2. Atualiza os campos se eles não forem None
    if user_data.name is not None:
        db_user.name = user_data.name
        
    if user_data.email is not None and user_data.email != db_user.email:
        # normalize incoming email for comparison
        email_lc = (user_data.email or '').strip().lower()
        existing_email = db.query(models.User).filter(func.lower(models.User.email) == email_lc).first()
        if existing_email and existing_email.id != db_user.id: # Checagem de duplicação
             raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Este email já está em uso.")
        db_user.email = email_lc
        
    if user_data.role is not None:
        try:
            new_role = models.RoleEnum(user_data.role)
            if new_role == models.RoleEnum.super_admin and current_user.role != models.RoleEnum.super_admin.value:
                 raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permissão negada para atribuir este role.")
            db_user.role = new_role
        except ValueError:
            raise HTTPException(status_code=400, detail="Role de usuário inválido.")

    if user_data.password is not None and user_data.password != "":
        db_user.hashed_password = hash_password(user_data.password)

    db.commit()
    db.refresh(db_user)
    return db_user

# ----------------------------------------------------
# DELETE: Exclusão de Usuário
# ----------------------------------------------------
@router.delete("/admin/users/{user_id}", status_code=status.HTTP_200_OK, summary="Excluir Usuário por ID (Admin)")
def delete_user(
    user_id: int,
    current_user: schemas.TokenData = Depends(required_admin),
    db: Session = Depends(get_db)
):
    """Exclui um usuário do sistema. Protegido contra exclusão de Super Admins por Admin comum."""
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado.")

    # 1. Proteção: Não permite que Admins excluam Super Admins
    # Comparação correta: enum (db_user.role) contra enum, e current_user.role contra .value
    if db_user.role == models.RoleEnum.super_admin and current_user.role != models.RoleEnum.super_admin.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Você não tem permissão para excluir um super admin."
        )
    
    # 2. Soft-delete: marca o usuário como inativo em vez de remover do banco.
    # Após inativação, o usuário não poderá acessar o sistema nem ser editado/reativado.
    db_user.is_active = False
    db.commit()
    return {"message": f"Usuário com ID {user_id} marcado como inativo (soft-delete)."}


@router.patch("/admin/users/{user_id}/deactivate", status_code=status.HTTP_200_OK, summary="Inativar Usuário por ID (Admin)")
def deactivate_user(
    user_id: int,
    current_user: schemas.TokenData = Depends(required_admin),
    db: Session = Depends(get_db)
):
    """Marca um usuário como inativo (soft-delete). Mantém proteções contra exclusão de super_admins.

    Este endpoint é semanticamente mais claro que DELETE e deve ser usado pelo frontend para inativação.
    """
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado.")

    if db_user.role == models.RoleEnum.super_admin and current_user.role != models.RoleEnum.super_admin.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Você não tem permissão para inativar um super admin."
        )

    if not getattr(db_user, 'is_active', True):
        # Não permitimos re-inativação ou operação sobre usuários já inativos — trata como não permitida
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Usuário já está inativo.")

    db_user.is_active = False
    db.commit()
    return {"message": f"Usuário com ID {user_id} inativado com sucesso."}


# ----------------------------------------------------
# SELF: Usuario autenticado desativa sua própria conta
# ----------------------------------------------------
@router.post('/users/me/deactivate', status_code=status.HTTP_200_OK, summary='Desativar própria conta')
def deactivate_own_account(payload: schemas.PasswordCheckRequest, current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Permite que o usuário autenticado desative sua própria conta fornecendo a senha atual.
    Após desativação, o campo `is_active` será marcado como False.
    Este endpoint exige confirmação da senha para evitar ações acidentais.
    """
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=404, detail='Usuário não encontrado')

    # Verifica senha atual
    if not verify_password(payload.password, db_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Senha incorreta')

    # Marca como inativo (soft-delete)
    db_user.is_active = False
    db.commit()
    return {"message": "Conta desativada com sucesso."}


# ----------------------------------------------------
# AVATAR: Gerar presigned URL para upload de avatar
# ----------------------------------------------------
@router.post('/users/me/avatar-upload', summary='Fazer upload do avatar (multipart)')
def upload_avatar(file: UploadFile = File(...), current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Recebe multipart file e salva no diretório estático do servidor. Retorna URL pública relativa (/static/...)."""
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=404, detail='Usuário não encontrado')

    # cria pasta para avatares
    base_dir = os.path.join(os.getcwd(), 'backend', 'static', 'avatars', str(db_user.id))
    os.makedirs(base_dir, exist_ok=True)

    # salva com nome único
    ext = os.path.splitext(file.filename)[1] or '.jpg'
    filename = f"{uuid.uuid4().hex}{ext}"
    dest_path = os.path.join(base_dir, filename)
    try:
        with open(dest_path, 'wb') as buffer:
            shutil.copyfileobj(file.file, buffer)
    finally:
        file.file.close()

    # URL pública relativa
    public_url = f"/static/avatars/{db_user.id}/{filename}"
    db_user.avatar = public_url
    db.commit()
    db.refresh(db_user)
    return {'avatar_url': public_url}


# ----------------------------------------------------
# ----------------------------------------------------
# AVATAR: Atualizar avatar path para o usuário autenticado
# ----------------------------------------------------
@router.get('/users/me/avatar', summary='Obter URL pública do avatar do usuário autenticado')
def get_avatar_url(current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        # Usuário não encontrado: manter 404
        raise HTTPException(status_code=404, detail='Usuário não encontrado')

    # Se o usuário existe mas não tem avatar definido, retornamos 200 com
    # um campo `avatar_url` vazio em vez de 404. Isso evita que o frontend
    # receba erro quando o usuário ainda não enviou avatar e permite que o
    # cliente escolha um fallback local (ex: `/logo192.png`).
    return {'avatar_url': db_user.avatar or ''}