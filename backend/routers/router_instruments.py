from fastapi import APIRouter, HTTPException, Query, Depends, Response, Request
from fastapi.responses import RedirectResponse
import logging
from sqlalchemy.orm import Session
from typing import Optional, List
from ..database import get_db
from ..database import engine
from .. import models, schemas
import re


def _detect_image_mime(data: bytes) -> str:
    """Detect simple image mime types by magic bytes (PNG/JPEG/GIF)."""
    if not data:
        return 'application/octet-stream'
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return 'image/png'
    if data.startswith(b"\xff\xd8\xff"):
        return 'image/jpeg'
    if data[:6] in (b'GIF87a', b'GIF89a'):
        return 'image/gif'
    return 'application/octet-stream'

router = APIRouter(tags=["Instruments"])


@router.get("/instruments/", response_model=List[schemas.InstrumentWithHistory])
def list_instruments(limit_scans: int = 3, db: Session = Depends(get_db), request: Request = None):
    """Lista instrumentos e inclui `recent_scans` (últimos `limit_scans`) relacionados.

    A foto exposta em `instrument_photo` aponta para o endpoint `/instruments/{id}/photo` (URL absoluta),
    assim o frontend pode renderizar a mesma imagem usada na lista de instrumentos.
    """
    try:
        items = db.query(models.Instrument).order_by(models.Instrument.name).all()
        out_list = []
        base = str(request.base_url).rstrip('/') if request is not None else ''
        for inst in items:
            # Ensure `photo` is a string for Pydantic validation (DB may store OID as int)
            try:
                pv_raw = getattr(inst, 'photo', None)
                if pv_raw is not None and isinstance(pv_raw, (int,)):
                    try:
                        inst.photo = str(pv_raw)
                    except Exception:
                        # fallback: leave as-is, will be handled below
                        pass
            except Exception:
                pass

            inst_obj = schemas.InstrumentWithHistory.from_orm(inst).dict()
            # build instrument photo URL (same as used elsewhere)
            try:
                if inst.photo is None:
                    inst_obj['photo'] = None
                    inst_photo_url = None
                else:
                    pv = str(inst.photo)
                    if pv.isdigit():
                        inst_photo_url = f"{base}/instruments/{inst.id}/photo"
                        inst_obj['photo'] = inst_photo_url
                    elif pv.startswith('http://') or pv.startswith('https://'):
                        inst_photo_url = pv
                        inst_obj['photo'] = pv
                    else:
                        inst_photo_url = f"{base}/{pv.lstrip('/')}"
                        inst_obj['photo'] = inst_photo_url
            except Exception:
                inst_obj['photo'] = None
                inst_photo_url = None

            # fetch recent scans related to this instrument (by instrument_id or label match)
            try:
                pattern = f"%{inst.name}%"
                scans_q = db.query(models.Scan).filter(
                    (models.Scan.instrument_id == inst.id) | (models.Scan.result_label.ilike(pattern))
                ).order_by(models.Scan.created_at.desc()).limit(limit_scans).all()
                brief_list = []
                for s in scans_q:
                    b = {
                        'id': s.id,
                        'photo': s.photo,
                        'result_label': s.result_label,
                        'result_confidence': s.result_confidence,
                        'created_at': s.created_at,
                        # use the instrument thumbnail URL so images match the instruments list
                        'instrument_photo': inst_photo_url,
                    }
                    brief_list.append(b)
                inst_obj['recent_scans'] = brief_list
            except Exception:
                inst_obj['recent_scans'] = []

            out_list.append(inst_obj)

        return out_list
    except Exception:
        logging.exception('Erro ao listar instrumentos com histórico')
        raise HTTPException(status_code=500, detail='Erro ao listar instrumentos')


@router.get("/instruments/by-name/{name}", response_model=schemas.InstrumentOut)
def get_instrument_by_name(name: str, db: Session = Depends(get_db), request: Request = None):
    # Busca instrumento por nome (case-insensitive, substring)
    try:
        pattern = f"%{name}%"
        inst = db.query(models.Instrument).filter(models.Instrument.name.ilike(pattern)).first()
        if not inst:
            raise HTTPException(status_code=404, detail="Instrumento não encontrado")
        # Normalize photo into an absolute URL (or string) so clients receive a usable URI.
        try:
            pv_raw = getattr(inst, 'photo', None)
            base = str(request.base_url).rstrip('/') if request is not None else ''
            if pv_raw is None:
                inst.photo = None
            else:
                pv = str(pv_raw)
                if pv.isdigit():
                    inst.photo = f"{base}/instruments/{inst.id}/photo"
                elif pv.startswith('http://') or pv.startswith('https://'):
                    inst.photo = pv
                else:
                    inst.photo = f"{base}/{pv.lstrip('/')}"
        except Exception:
            pass
        return inst
    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Erro ao buscar instrumento por nome")
        raise HTTPException(status_code=500, detail=f"Erro interno ao buscar instrumento: {str(e)}")


@router.get("/instruments/{instrument_id}", response_model=schemas.InstrumentOut)
def get_instrument_by_id(instrument_id: str, db: Session = Depends(get_db), request: Request = None):
    """Busca instrumento por ID (UUID/string)."""
    try:
        inst = db.query(models.Instrument).filter(models.Instrument.id == instrument_id).first()
        if not inst:
            raise HTTPException(status_code=404, detail="Instrumento não encontrado")
        # Normalize photo into an absolute URL (or string) so clients receive a usable URI.
        try:
            pv_raw = getattr(inst, 'photo', None)
            base = str(request.base_url).rstrip('/') if request is not None else ''
            if pv_raw is None:
                inst.photo = None
            else:
                pv = str(pv_raw)
                if pv.isdigit():
                    inst.photo = f"{base}/instruments/{inst.id}/photo"
                elif pv.startswith('http://') or pv.startswith('https://'):
                    inst.photo = pv
                else:
                    inst.photo = f"{base}/{pv.lstrip('/')}"
        except Exception:
            pass

        return inst
    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Erro ao buscar instrumento por id")
        raise HTTPException(status_code=500, detail=f"Erro interno ao buscar instrumento: {str(e)}")


@router.get("/instruments/{instrument_id}/photo")
def get_instrument_photo(instrument_id: str, request: Request, db: Session = Depends(get_db)):
    """Serve a foto do instrumento.

    - Se `photo` for um OID numérico (somente dígitos), lê o Large Object do Postgres e retorna bytes de imagem.
    - Se `photo` for uma URL (começa com http), redireciona para essa URL.
    - Se `photo` for um caminho relativo, converte em URL absoluto baseado em `request.base_url`.
    """
    try:
        inst = db.query(models.Instrument).filter(models.Instrument.id == instrument_id).first()
        if not inst or not inst.photo:
            raise HTTPException(status_code=404, detail="Foto não encontrada")

        photo_val = str(inst.photo)
        # numeric OID -> read large object
        if re.fullmatch(r"\d+", photo_val):
            oid = int(photo_val)
            # use engine.raw_connection() to access psycopg2 lobject API
            conn = engine.raw_connection()
            try:
                lo = conn.lobject(oid=oid, mode='rb')
                data = lo.read()
                lo.close()
            finally:
                try:
                    conn.close()
                except Exception:
                    pass

            # detect image type using magic bytes
            media = _detect_image_mime(data)
            return Response(content=data, media_type=media)

        # if it's an absolute URL, redirect
        if photo_val.startswith('http://') or photo_val.startswith('https://'):
            return RedirectResponse(photo_val)

        # otherwise assume relative path and build absolute URL
        base = str(request.base_url).rstrip('/')
        path = '/' + photo_val.lstrip('/')
        return RedirectResponse(base + path)
    except HTTPException:
        raise
    except Exception:
        logging.exception('Erro ao servir foto do instrumento')
        raise HTTPException(status_code=500, detail='Erro ao obter foto do instrumento')
