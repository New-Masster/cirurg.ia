from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user, get_current_active_user_with_role
import datetime
from ..auth import hash_password
import uuid
import random
from fastapi import Body
from .. import models as _models
from typing import List
import json
from sqlalchemy import func

router = APIRouter(tags=["Notificações"])

# Resumo das rotas (Notificações):
# - GET  /notifications/                       : Listar notificações visíveis ao gerenciador (admins/managers)
# - POST /notifications/internal               : Criar notificação interna (apenas admin)
# - POST /notifications/{note_id}/mark-read    : Marcar notificação como lida (admin)
# - POST /notifications/{note_id}/complete     : Marcar notificação como concluída (admin)
# - POST /notifications/{note_id}/accept       : Aceitar solicitação (criar usuário ou resetar senha), admin
#
required_admin = get_current_active_user_with_role([
    "super_admin", "prof_saude", "estagiario"
])

@router.get("/notifications/", response_model=List[dict], summary="Listar notificações (Gerenciador)")
def list_notifications(db: Session = Depends(get_db), current_user: schemas.TokenData = Depends(required_admin)):
    """Detalhes: protegido (apenas perfis de gerência). Retorna lista de notificações de visibilidade 'admin'.

    Cada item contém: id, message, related_email, visibility, created_at (ISO), read_by (CSV), status, completed_by, payload (parsed JSON quando possível).
    """
    notes = db.query(models.Notification).filter(models.Notification.visibility == 'admin').order_by(models.Notification.created_at.desc()).all()
    result = []
    for n in notes:
        # attempt to include structured payload if present
        payload = None
        try:
            if n.payload:
                payload = json.loads(n.payload)
        except Exception:
            payload = None
        result.append({
            "id": n.id,
            "message": n.message,
            "related_email": n.related_email,
            "visibility": n.visibility,
            "created_at": n.created_at.isoformat() if n.created_at else None,
            "read_by": n.read_by or '',
            "status": n.status,
            "completed_by": n.completed_by,
            "payload": payload
        })
    return result

@router.post("/notifications/internal", status_code=status.HTTP_201_CREATED, summary="Criar notificação interna (uso do servidor)")
def create_notification(message: str, related_email: str | None = None, visibility: str = 'admin', db: Session = Depends(get_db), current_user: schemas.TokenData = Depends(required_admin)):
    """Detalhes: cria notificação com message, optional related_email e visibility.

    Autorização: apenas admins/managers. Retorna id e message da notificação criada.
    """
    n = models.Notification(message=message, related_email=related_email, visibility=visibility)
    db.add(n)
    db.commit()
    db.refresh(n)
    return {"id": n.id, "message": n.message}

@router.post("/notifications/{note_id}/mark-read", status_code=status.HTTP_200_OK, summary="Marcar notificação como lida")
def mark_read(note_id: int, db: Session = Depends(get_db), current_user: schemas.TokenData = Depends(required_admin)):
    """Detalhes: marca notificação como lida adicionando o email do usuário ao campo `read_by` (CSV).

    Retorna 200 com mensagem de confirmação. 404 se nota não existir.
    """
    n = db.query(models.Notification).filter(models.Notification.id == note_id).first()
    if not n:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notificação não encontrada")
    existing = (n.read_by or '').split(',') if n.read_by else []
    if current_user.email not in existing:
        existing.append(current_user.email)
        n.read_by = ','.join(existing)
        db.commit()
    return {"message": "Marked read"}


@router.post('/notifications/{note_id}/complete', summary='Marcar notificação como concluída (admin)')
def complete_notification(note_id: int, db: Session = Depends(get_db), current_user: schemas.TokenData = Depends(required_admin)):
    """Detalhes: marca notificação como `completed`, registra `completed_by` e timestamp.

    Autorização: admin/manager. Retorna 400 se já concluída ou 404 se inexistente.
    """
    n = db.query(models.Notification).filter(models.Notification.id == note_id).first()
    if not n:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notificação não encontrada")
    if n.status == 'completed':
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Notificação já concluída')
    n.status = 'completed'
    n.completed_by = current_user.email
    n.completed_at = datetime.datetime.utcnow()
    db.commit()
    return {"message": "Notificação marcada como concluída", "completed_by": n.completed_by}


@router.post('/notifications/{note_id}/accept', summary='Aceitar solicitação: criar usuário ou resetar senha')
def accept_notification(note_id: int, data: dict | None = Body(None), db: Session = Depends(get_db), current_user: schemas.TokenData = Depends(required_admin)):
    """Detalhes: aceita a solicitação descrita na notificação.

    Comportamentos:
    - Se a notificação indicar solicitação de cadastro, cria o usuário (gera senha temporária) e marca notificação como concluída.
    - Se indicar recuperação de senha, redefine senha do usuário e marca notificação como concluída.
    - Pode aceitar via payload opcional {'role': ...} para definir role no momento da criação.
    Retornos: JSON com informações da ação (ex: email, temp_password) ou erros 400/404/409 conforme o caso.
    """
    n = db.query(_models.Notification).filter(_models.Notification.id == note_id).first()
    if not n:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notificação não encontrada")
    if n.status == 'completed':
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Notificação já concluída')

    # Prefer structured payload when available
    payload = None
    try:
        if n.payload:
            payload = json.loads(n.payload)
    except Exception:
        payload = None

    msg = (n.message or '').lower()
    related_email = n.related_email or (payload.get('email') if payload else None)
    if related_email:
        related_email = str(related_email).strip().lower()

    if 'nova solicitação de cadastro' in msg or 'solicitação de cadastro' in msg:
        # criar usuário
        if not related_email:
            raise HTTPException(status_code=400, detail='E-mail relacionado ausente')
        existing = db.query(_models.User).filter(func.lower(_models.User.email) == related_email).first()
        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail='Usuário já existe')

        # prefer payload values if present
        name = None
        matricula = None
        requested_role = None
        if payload:
            name = payload.get('name')
            matricula = payload.get('matricula')
            requested_role = payload.get('requested_role') or payload.get('role')
        else:
            # fallback to parsing message text (backwards compatibility)
            if ':' in n.message:
                try:
                    # mensagem esperada: "Nova solicitação de cadastro: NAME | matricula: X | role: Y"
                    rest = n.message.split(':',1)[1].strip()
                    parts = [p.strip() for p in rest.split('|')]
                    name = parts[0] if parts else None
                    # tenta extrair matricula e role se presentes
                    for p in parts[1:]:
                        if p.lower().startswith('matricula'):
                            try:
                                matricula = p.split(':',1)[1].strip()
                            except Exception:
                                matricula = None
                        if p.lower().startswith('role'):
                            try:
                                requested_role = p.split(':',1)[1].strip()
                            except Exception:
                                requested_role = None
                except Exception:
                    name = None

        # Gera senha no formato pedido: 'cesmac' + últimos 3 dígitos da matrícula, se disponível.
        # Se matrícula não estiver disponível ou não contiver dígitos, cai para o comportamento aleatório antigo.
        def _suffix_from_matricula(mat):
            if not mat:
                return f"{random.randint(0,999):03d}"
            s = str(mat)
            # extrai apenas dígitos
            digits = ''.join(ch for ch in s if ch.isdigit())
            if digits:
                return digits[-3:].zfill(3)
            # se não houver dígitos, tenta usar os últimos 3 caracteres (pad left se necessário)
            trimmed = s[-3:]
            return trimmed.rjust(3, '0')

        temp_pass = f"cesmac{_suffix_from_matricula(matricula)}"
        hashed = hash_password(temp_pass)

        # role opcional: prioriza role enviada pelo admin no body,
        # caso contrário usa role presente no payload/ mensagem (requested_role), ou estudante por padrão
        role_str = (data or {}).get('role') or requested_role
        try:
            role_enum = _models.RoleEnum(role_str) if role_str else _models.RoleEnum.estudante
        except Exception:
            role_enum = _models.RoleEnum.estudante

        new_user = _models.User(
            email=related_email,
            name=name or related_email,
            matricula=matricula,
            hashed_password=hashed,
            role=role_enum,
            created_by=current_user.email
        )
        db.add(new_user)
        n.status = 'completed'
        n.completed_by = current_user.email
        n.completed_at = datetime.datetime.utcnow()
        db.commit()
        db.refresh(new_user)

        return {"message": "Usuário criado", "email": new_user.email, "temp_password": temp_pass, "id": new_user.id}

    elif 'código de recuperação' in msg or 'recuperação' in msg or 'recuperar' in msg:
        # reset de senha
        if not related_email:
            raise HTTPException(status_code=400, detail='E-mail relacionado ausente')
        user = db.query(_models.User).filter(func.lower(_models.User.email) == related_email).first()
        if not user:
            raise HTTPException(status_code=404, detail='Usuário não encontrado')
        # Gera senha temporária no formato 'cesmac' + últimos 3 dígitos da matrícula do usuário, se disponível
        def _suffix_from_user_mat(u):
            mat = getattr(u, 'matricula', None)
            if not mat:
                return f"{random.randint(0,999):03d}"
            s = str(mat)
            digits = ''.join(ch for ch in s if ch.isdigit())
            if digits:
                return digits[-3:].zfill(3)
            return s[-3:].rjust(3, '0')

        temp_pass = f"cesmac{_suffix_from_user_mat(user)}"
        user.hashed_password = hash_password(temp_pass)
        user.reset_code = None
        user.reset_code_expiry = None

        n.status = 'completed'
        n.completed_by = current_user.email
        n.completed_at = datetime.datetime.utcnow()
        db.commit()
        return {"message": "Senha redefinida", "email": user.email, "temp_password": temp_pass}

    else:
        # fallback: apenas marca como concluída
        n.status = 'completed'
        n.completed_by = current_user.email
        n.completed_at = datetime.datetime.utcnow()
        db.commit()
        return {"message": "Notificação marcada como concluída (fallback)", "completed_by": n.completed_by}
