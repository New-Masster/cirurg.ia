from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from typing import Any, Optional

# Tenta importar o SDK do Roboflow (opcional). Se não instalado, continuamos usando requests.
try:
    from inference_sdk import InferenceHTTPClient  # type: ignore
    _ROBOFLOW_SDK_AVAILABLE = True
except Exception:
    InferenceHTTPClient = None  # type: ignore
    _ROBOFLOW_SDK_AVAILABLE = False
import tempfile
import os
import requests
from typing import Any
from ..auth import get_current_user, get_current_user_optional
from .. import schemas

router = APIRouter(tags=["Inferência"])


def _parse_predictions(raw: Any) -> list[dict]:
    """Normaliza o formato de predições do Roboflow para uma lista de dicts {label, confidence, class_id}."""
    preds: list[dict] = []
    if raw is None:
        return preds
    # Roboflow pode retornar um objeto (dict) onde chaves são labels
    if isinstance(raw, dict):
        for label, info in raw.items():
            # info pode ser {confidence, class_id} ou similar
            conf = info.get('confidence') if isinstance(info, dict) else None
            class_id = info.get('class_id') if isinstance(info, dict) else None
            try:
                conf = float(conf) if conf is not None else 0.0
            except Exception:
                conf = 0.0
            preds.append({"label": label, "confidence": conf, "class_id": class_id})
        return preds

    # Ou pode já ser uma lista de boxes
    if isinstance(raw, list):
        for item in raw:
            label = item.get('label') or item.get('class') or item.get('class_name')
            conf = item.get('confidence') or item.get('score') or 0.0
            class_id = item.get('class_id') or item.get('id')
            try:
                conf = float(conf)
            except Exception:
                conf = 0.0
            preds.append({"label": label, "confidence": conf, "class_id": class_id})
        return preds

    return preds


@router.post('/infer', summary='Inferir imagem via Roboflow')
async def infer_image(file: UploadFile = File(...), current_user: Optional[schemas.TokenData] = Depends(get_current_user_optional)):
    """Recebe upload multipart (campo 'file'), valida, envia ao Roboflow e retorna JSON amigável.

    Retorno simplificado:
    {
      "best_label": "Bisturi",
      "best_confidence": 0.78,
      "predictions": [ {label, confidence, class_id}, ... ],
      "raw": {...}  # resposta completa do Roboflow
    }
    """
    # Carrega configuração via env (melhor prática)
    API_KEY = os.getenv('ROBOFLOW_API_KEY')
    MODEL_ID = os.getenv('ROBOFLOW_MODEL_ID')
    try:
        THRESHOLD = float(os.getenv('ROBOFLOW_THRESHOLD', '0.2'))
    except Exception:
        THRESHOLD = 0.2

    if not API_KEY or not MODEL_ID:
        raise HTTPException(status_code=500, detail='Roboflow API key or model id not configured on server')

    # basic validations
    allowed_types = ('image/jpeg', 'image/png')
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail='Invalid file type. Only JPEG and PNG supported.')

    # limit size (8MB)
    contents = await file.read()
    max_size = 8 * 1024 * 1024
    if len(contents) > max_size:
        raise HTTPException(status_code=400, detail='File too large (max 8MB)')

    tmp_path = None
    try:
        suffix = os.path.splitext(file.filename)[1] or '.jpg'
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(contents)
            tmp.flush()
            tmp_path = tmp.name

        # call Roboflow detect: prefer SDK when available, else fallback to HTTP
        raw = None
        if _ROBOFLOW_SDK_AVAILABLE:
            try:
                client = InferenceHTTPClient(api_url="https://serverless.roboflow.com", api_key=API_KEY)
                # SDK accepts a local file path
                result = client.infer(tmp_path, model_id=MODEL_ID)
                # assume SDK returns a JSON-serializable object
                raw = result
            except Exception as e:
                # if SDK fails, fall back to HTTP approach
                raw = None
                # log via raising a temporary HTTPException to be caught below
                raise HTTPException(status_code=502, detail=f'Roboflow SDK error: {str(e)}')
        else:
            # fallback HTTP POST to detect endpoint
            url = f"https://detect.roboflow.com/{MODEL_ID}?api_key={API_KEY}"
            with open(tmp_path, 'rb') as f:
                files = {'file': (file.filename, f, file.content_type or 'application/octet-stream')}
                resp = requests.post(url, files=files, timeout=30)

            try:
                raw = resp.json()
            except Exception:
                raise HTTPException(status_code=502, detail='Invalid response from Roboflow')

        preds = _parse_predictions(raw.get('predictions') if isinstance(raw, dict) else raw.get('predictions') if isinstance(raw, dict) else raw.get('predictions') if isinstance(raw, dict) else raw.get('predictions'))
        # if above yields empty, try raw directly
        if not preds:
            # try if raw itself is list/dict
            preds = _parse_predictions(raw)

        # filter by threshold and sort
        filtered = [p for p in preds if p['confidence'] >= THRESHOLD]
        filtered.sort(key=lambda x: x['confidence'], reverse=True)

        best = filtered[0] if filtered else (preds[0] if preds else None)

        return {
            'best_label': best['label'] if best else None,
            'best_confidence': best['confidence'] if best else None,
            'predictions': filtered if filtered else preds,
            'raw': raw
        }

    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=502, detail=str(e))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass
