from fastapi import APIRouter, Depends, HTTPException, Request
import logging
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user
from datetime import datetime

router = APIRouter(tags=["Scans"])
logger = logging.getLogger("router_scans")

# Resumo das rotas (Scans):
# - POST   /scans/        : Criar um scan (histórico) — autenticado
# - GET    /scans/        : Listar scans do usuário autenticado
#
# Observações:
# - Endpoints dependem de token quando aplicável (get_current_user).
# - As funções retornam objetos modelados por schemas.ScanOut (quando especificado).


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

    # Parse optional timestamps: accept either datetime instances or ISO 8601 strings
    photo_taken = None
    requested = None
    try:
        if data.photo_taken_at:
            # If Pydantic already parsed to datetime, use it directly
            if isinstance(data.photo_taken_at, datetime):
                photo_taken = data.photo_taken_at
            else:
                # handle string forms like '2025-11-20T10:00:00Z'
                photo_taken = datetime.fromisoformat(str(data.photo_taken_at).replace('Z', '+00:00'))
    except Exception:
        photo_taken = None
    try:
        if data.requested_at:
            if isinstance(data.requested_at, datetime):
                requested = data.requested_at
            else:
                requested = datetime.fromisoformat(str(data.requested_at).replace('Z', '+00:00'))
    except Exception:
        requested = None

    try:
        # Extract best label/confidence from incoming statistics if present
        best_label = None
        best_conf = None
        try:
            stats_in = data.statistics or {}
            if isinstance(stats_in, dict):
                best_label = stats_in.get('best_label')
                best_conf = stats_in.get('best_confidence')
        except Exception:
            best_label = None
            best_conf = None

        # Allow clients to omit `photo` (legacy clients). Store empty string when not provided
        # to avoid violating NOT NULL DB constraints while keeping the API permissive.
        scan = models.Scan(
            photo=(data.photo or ""),
            was_detected=data.was_detected,
            statistics=data.statistics,
            result_label=best_label,
            result_confidence=float(best_conf) if isinstance(best_conf, (int, float)) else None,
            user_id=db_user.id,
            photo_taken_at=photo_taken,
            requested_at=requested,
        )
        db.add(scan)
        db.commit()
        db.refresh(scan)
        logger.info(f"scan created id={scan.id} user_id={db_user.id}")
        # Build response dict and extract convenience fields from statistics
        out = schemas.ScanOut.from_orm(scan).dict()
        try:
            stats = scan.statistics or {}
            best_label = stats.get('best_label') if isinstance(stats, dict) else None
            best_conf = stats.get('best_confidence') if isinstance(stats, dict) else None
            if best_label:
                out['result_label'] = best_label
            if isinstance(best_conf, (int, float)):
                out['result_confidence'] = float(best_conf)
                out['result_confidence_percent'] = f"{best_conf * 100:.1f}%"
        except Exception:
            pass
        return out
    except Exception:
        logger.exception("Erro ao inserir scan no DB")
        try:
            db.rollback()
        except Exception:
            pass
        raise HTTPException(status_code=500, detail="Erro ao salvar scan")


@router.get("/scans/", response_model=List[schemas.ScanOut], summary="Listar scans do usuário autenticado")
def list_scans(current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db), request: Request = None):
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
        out_list = []
        for scan in items:
            try:
                item = schemas.ScanOut.from_orm(scan).dict()
                stats = scan.statistics or {}
                best_label = stats.get('best_label') if isinstance(stats, dict) else None
                best_conf = stats.get('best_confidence') if isinstance(stats, dict) else None
                if best_label:
                    item['result_label'] = best_label
                if isinstance(best_conf, (int, float)):
                    item['result_confidence'] = float(best_conf)
                    item['result_confidence_percent'] = f"{best_conf * 100:.1f}%"

                # Lookup instrument by name (case-insensitive) and include brief info
                try:
                    if item.get('result_label'):
                        # Normalize label and try exact (case-insensitive) match first,
                        # then fall back to partial ilike match.
                        lbl = str(item['result_label']).strip()
                        if lbl:
                            try:
                                # exact case-insensitive match
                                inst = db.query(models.Instrument).filter(func.lower(models.Instrument.name) == lbl.lower()).first()
                                if not inst:
                                    pattern = f"%{lbl}%"
                                    inst = db.query(models.Instrument).filter(models.Instrument.name.ilike(pattern)).first()
                                if inst:
                                    item['instrument_id'] = inst.id
                                    item['instrument_name'] = inst.name
                                    item['instrument_resume'] = inst.resume or inst.description
                                    # Build an absolute URL to serve the photo. If the DB stores an OID (numeric),
                                    # our `/instruments/{id}/photo` endpoint will stream the large object.
                                    try:
                                        photo_val = inst.photo
                                        if photo_val is None:
                                            item['instrument_photo'] = None
                                        else:
                                            pv = str(photo_val)
                                            # if numeric, point to our photo endpoint which reads LO
                                            if pv.isdigit():
                                                base = str(request.base_url).rstrip('/') if request is not None else ''
                                                item['instrument_photo'] = f"{base}/instruments/{inst.id}/photo"
                                            elif pv.startswith('http://') or pv.startswith('https://'):
                                                item['instrument_photo'] = pv
                                            else:
                                                base = str(request.base_url).rstrip('/') if request is not None else ''
                                                item['instrument_photo'] = f"{base}/{pv.lstrip('/')}"
                                    except Exception:
                                        item['instrument_photo'] = None
                                    logger.debug(f"Matched instrument for label '{lbl}' -> {inst.name} (id={inst.id})")
                                else:
                                    logger.debug(f"No instrument match for label '{lbl}'")
                            except Exception:
                                logger.exception('Erro ao buscar instrumento por label')
                except Exception:
                    # ignore instrument lookup errors
                    pass
            except Exception:
                # fallback: skip enrichment
                item = schemas.ScanOut.from_orm(scan).dict()
            out_list.append(item)
        return out_list
    except Exception:
        logger.exception("Erro ao listar scans do usuário")
        raise HTTPException(status_code=500, detail="Erro ao listar scans")
