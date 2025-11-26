from fastapi import APIRouter, HTTPException, Query, Depends, Response, Request, UploadFile, File, Form, status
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

# Resumo das rotas (Instruments):
# - POST /instruments            : Criar instrumento (multipart/form-data ou campos textuais). Retorna InstrumentOut.
# - PUT /instruments/{id}        : Atualizar instrumento (aceita multipart/form-data). Retorna InstrumentOut.
# - DELETE /instruments/{id}     : Excluir instrumento (204 No Content).
# - GET /instruments             : Listar instrumentos com histórico resumido (recent_scans).
# - GET /instruments/by-name/{n} : Buscar instrumento por nome (substring, case-insensitive).
# - GET /instruments/{id}        : Obter instrumento por id.
# - GET /instruments/{id}/photo  : Servir foto do instrumento (Large Object, redirect para URL ou caminho relativo).
#


@router.post("/instruments", response_model=schemas.InstrumentOut, status_code=status.HTTP_201_CREATED)
@router.post("/instruments/", response_model=schemas.InstrumentOut, status_code=status.HTTP_201_CREATED)
# Detalhes: protegido (admin) dependendo do esquema de autenticação do app; aceita multipart/form-data
# com campos textuais (name, types, resume, ...) e `photo_file` para upload. Se `photo_file` for enviado,
# o arquivo é gravado como Large Object (OID) no Postgres; se `photo` for enviado como string, é usado tal valor.
# Retorno: InstrumentOut com `photo` normalizado em URL absoluta sempre que possível.
async def create_instrument(
    name: str = Form(...),
    types: Optional[str] = Form(None),
    resume: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    application: Optional[str] = Form(None),
    main_functions: Optional[str] = Form(None),
    blade_and_usage: Optional[str] = Form(None),
    similars: Optional[str] = Form(None),
    photo_file: Optional[UploadFile] = File(None),
    photo: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    request: Request = None,
):
    """Cria um novo instrumento. Aceita `photo_file` (upload multipart) ou `photo` como string/URL/path.

    Se `photo_file` for enviado, o backend grava como Large Object no Postgres e armazena o OID no campo `photo`.
    """
    try:
        inst = models.Instrument()
        inst.name = name
        inst.types = types
        inst.resume = resume
        inst.description = description
        inst.application = application
        inst.main_functions = main_functions
        inst.blade_and_usage = blade_and_usage
        inst.similars = similars

        # handle uploaded file (Large Object)
        if photo_file is not None:
            contents = await photo_file.read()
            conn = engine.raw_connection()
            try:
                lo = conn.lobject(0, mode='wb')
                lo.write(contents)
                oid = lo.oid
                lo.close()
                conn.commit()
            finally:
                try:
                    conn.close()
                except Exception:
                    pass
            inst.photo = str(oid)
        elif photo:
            inst.photo = photo

        db.add(inst)
        db.commit()
        db.refresh(inst)

        # normalize photo URL for response
        try:
            base = str(request.base_url).rstrip('/') if request is not None else ''
            if inst.photo and str(inst.photo).isdigit():
                inst.photo = f"{base}/instruments/{inst.id}/photo"
            elif inst.photo and not (str(inst.photo).startswith('http://') or str(inst.photo).startswith('https://')):
                inst.photo = f"{base}/{str(inst.photo).lstrip('/')}"
        except Exception:
            pass

        return inst
    except Exception:
        logging.exception('Erro ao criar instrumento')
        raise HTTPException(status_code=500, detail='Erro ao criar instrumento')


@router.put('/instruments/{instrument_id}', response_model=schemas.InstrumentOut)
@router.put('/instruments/{instrument_id}/', response_model=schemas.InstrumentOut)
# Detalhes: atualiza campos do instrumento. Funciona também com multipart/form-data para atualizar foto.
# Se `photo_file` enviado, grava LO e atualiza `photo` para OID; se `photo` texto for enviado, sobrescreve.
async def update_instrument(
    instrument_id: str,
    name: Optional[str] = Form(None),
    types: Optional[str] = Form(None),
    resume: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    application: Optional[str] = Form(None),
    main_functions: Optional[str] = Form(None),
    blade_and_usage: Optional[str] = Form(None),
    similars: Optional[str] = Form(None),
    photo_file: Optional[UploadFile] = File(None),
    photo: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    request: Request = None,
):
    try:
        inst = db.query(models.Instrument).filter(models.Instrument.id == instrument_id).first()
        if not inst:
            raise HTTPException(status_code=404, detail='Instrumento não encontrado')

        # update provided fields
        if name is not None:
            inst.name = name
        if types is not None:
            inst.types = types
        if resume is not None:
            inst.resume = resume
        if description is not None:
            inst.description = description
        if application is not None:
            inst.application = application
        if main_functions is not None:
            inst.main_functions = main_functions
        if blade_and_usage is not None:
            inst.blade_and_usage = blade_and_usage
        if similars is not None:
            inst.similars = similars

        if photo_file is not None:
            contents = await photo_file.read()
            conn = engine.raw_connection()
            try:
                lo = conn.lobject(0, mode='wb')
                lo.write(contents)
                oid = lo.oid
                lo.close()
                conn.commit()
            finally:
                try:
                    conn.close()
                except Exception:
                    pass
            inst.photo = str(oid)
        elif photo is not None:
            inst.photo = photo

        db.add(inst)
        db.commit()
        db.refresh(inst)

        # normalize response photo
        try:
            base = str(request.base_url).rstrip('/') if request is not None else ''
            if inst.photo and str(inst.photo).isdigit():
                inst.photo = f"{base}/instruments/{inst.id}/photo"
            elif inst.photo and not (str(inst.photo).startswith('http://') or str(inst.photo).startswith('https://')):
                inst.photo = f"{base}/{str(inst.photo).lstrip('/')}"
        except Exception:
            pass

        return inst
    except HTTPException:
        raise
    except Exception:
        logging.exception('Erro ao atualizar instrumento')
        raise HTTPException(status_code=500, detail='Erro ao atualizar instrumento')


@router.delete('/instruments/{instrument_id}', status_code=status.HTTP_204_NO_CONTENT)
@router.delete('/instruments/{instrument_id}/', status_code=status.HTTP_204_NO_CONTENT)
# Detalhes: exclui instrumento por id. Retorna 204 se sucesso; 404 se não encontrado.
def delete_instrument(instrument_id: str, db: Session = Depends(get_db)):
    try:
        inst = db.query(models.Instrument).filter(models.Instrument.id == instrument_id).first()
        if not inst:
            raise HTTPException(status_code=404, detail='Instrumento não encontrado')
        db.delete(inst)
        db.commit()
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except HTTPException:
        raise
    except Exception:
        logging.exception('Erro ao excluir instrumento')
        raise HTTPException(status_code=500, detail='Erro ao excluir instrumento')


@router.get("/instruments", response_model=List[schemas.InstrumentWithHistory])
@router.get("/instruments/", response_model=List[schemas.InstrumentWithHistory])
# Detalhes: lista instrumentos ordenados por nome e inclui `recent_scans` (limit param).
# Cada item possui `photo` normalizado para URL absoluta quando aplicável e `recent_scans` com metadados.
def list_instruments(limit_scans: int = 3, db: Session = Depends(get_db), request: Request = None):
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
@router.get("/instruments/by-name/{name}/", response_model=schemas.InstrumentOut)
def get_instrument_by_name(name: str, db: Session = Depends(get_db), request: Request = None):
    """Detalhes: busca por nome (substring, case-insensitive). Retorna InstrumentOut ou 404."""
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
@router.get("/instruments/{instrument_id}/", response_model=schemas.InstrumentOut)
def get_instrument_by_id(instrument_id: str, db: Session = Depends(get_db), request: Request = None):
    """Detalhes: busca por ID (UUID/string). Normaliza campo `photo` para URL quando apropriado."""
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
    """Detalhes: serve a foto do instrumento.

    Comportamento:
    - Se `photo` for um OID numérico, lê Large Object do Postgres e retorna bytes com media_type detectado.
    - Se `photo` for URL (http/https), redireciona para ela.
    - Se for caminho relativo, constrói URL absoluto a partir de `request.base_url` e redireciona.
    Retorna 404 quando foto/instrumento não encontrados.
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
