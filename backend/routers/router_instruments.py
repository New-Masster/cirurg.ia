from fastapi import APIRouter, HTTPException, Query, Depends
import logging
from sqlalchemy.orm import Session
from typing import Optional
from ..database import get_db
from .. import models, schemas

router = APIRouter(tags=["Instruments"])


@router.get("/instruments/by-name/{name}", response_model=schemas.InstrumentOut)
def get_instrument_by_name(name: str, db: Session = Depends(get_db)):
    # Busca instrumento por nome (case-insensitive, substring)
    try:
        pattern = f"%{name}%"
        inst = db.query(models.Instrument).filter(models.Instrument.name.ilike(pattern)).first()
        if not inst:
            raise HTTPException(status_code=404, detail="Instrumento não encontrado")
        return inst
    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Erro ao buscar instrumento por nome")
        raise HTTPException(status_code=500, detail=f"Erro interno ao buscar instrumento: {str(e)}")


@router.get("/instruments/{instrument_id}", response_model=schemas.InstrumentOut)
def get_instrument_by_id(instrument_id: str, db: Session = Depends(get_db)):
    """Busca instrumento por ID (UUID/string)."""
    try:
        inst = db.query(models.Instrument).filter(models.Instrument.id == instrument_id).first()
        if not inst:
            raise HTTPException(status_code=404, detail="Instrumento não encontrado")
        return inst
    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Erro ao buscar instrumento por id")
        raise HTTPException(status_code=500, detail=f"Erro interno ao buscar instrumento: {str(e)}")
