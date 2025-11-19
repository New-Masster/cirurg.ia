from fastapi import APIRouter, Depends, HTTPException
import logging
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user
from datetime import datetime

router = APIRouter(tags=["Scans"])
logger = logging.getLogger("router_scans")


@router.post("/scans/", response_model=schemas.ScanOut, summary="Criar um scan (histórico)")
def create_scan(data: schemas.ScanCreate, current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    logger.info(f"create_scan called by {getattr(current_user,'email',None)} payload={{'was_detected': {data.was_detected}, 'photo_len': {len(data.photo) if data.photo else 0}}}")
    # Resolve usuário real a partir do email no token
    try:
        db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    except Exception as e:
        logger.exception("Erro ao buscar usuário no DB ao criar scan")
        raise HTTPException(status_code=500, detail="Erro interno ao resolver usuário")
    if not db_user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    # Parse optional timestamps (expect ISO 8601 strings)
    photo_taken = None
    requested = None
    try:
        if data.photo_taken_at:
            photo_taken = datetime.fromisoformat(data.photo_taken_at.replace('Z', '+00:00'))
    except Exception:
        photo_taken = None
    try:
        if data.requested_at:
            requested = datetime.fromisoformat(data.requested_at.replace('Z', '+00:00'))
    except Exception:
        requested = None

    try:
        scan = models.Scan(
            photo=data.photo,
            was_detected=data.was_detected,
            statistics=data.statistics,
            user_id=db_user.id,
            photo_taken_at=photo_taken,
            requested_at=requested,
        )
        db.add(scan)
        db.commit()
        db.refresh(scan)
        logger.info(f"scan created id={scan.id} user_id={db_user.id}")
        return scan
    except Exception:
        logger.exception("Erro ao inserir scan no DB")
        try:
            db.rollback()
        except Exception:
            pass
        raise HTTPException(status_code=500, detail="Erro ao salvar scan")


@router.get("/scans/", response_model=List[schemas.ScanOut], summary="Listar scans do usuário autenticado")
def list_scans(current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    logger.info(f"list_scans called by {getattr(current_user,'email',None)}")
    try:
        db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    except Exception:
        logger.exception("Erro ao buscar usuário no DB ao listar scans")
        raise HTTPException(status_code=500, detail="Erro interno ao buscar usuário")
    if not db_user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    try:
        items = db.query(models.Scan).filter(models.Scan.user_id == db_user.id).order_by(models.Scan.created_at.desc()).all()
        return items
    except Exception:
        logger.exception("Erro ao listar scans do usuário")
        raise HTTPException(status_code=500, detail="Erro ao listar scans")
