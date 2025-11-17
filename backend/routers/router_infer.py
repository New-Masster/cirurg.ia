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
import logging
import re
from ..auth import get_current_user, get_current_user_optional
from .. import schemas

router = APIRouter(tags=["Inferência"])

logger = logging.getLogger(__name__)


def _parse_predictions(raw: Any) -> list[dict]:
    """Normaliza diferentes formatos de resposta do Roboflow para uma lista de dicts com 'label' e 'confidence'."""
    if raw is None:
        return []

    preds = []
    # Se já é uma lista de predições
    if isinstance(raw, list):
        candidates = raw
    elif isinstance(raw, dict):
        # Caso comum: estrutura {'predictions': [...]}
        if 'predictions' in raw:
            candidates = raw.get('predictions') or []
        else:
            # Roboflow também pode retornar um dict mapeando label -> {confidence, class_id}
            # Convertemos esse mapping para uma lista de items compatível com o restante do parser
            candidates = []
            for label, obj in raw.items():
                if isinstance(obj, dict):
                    item = dict(obj)
                    # assegura que o rótulo esteja presente como 'label'
                    if 'label' not in item:
                        item['label'] = label
                    candidates.append(item)
                else:
                    # se o valor não for dict, ignoramos
                    continue
    else:
        # tentativa de interpretar estruturas comuns
        candidates = []

    for item in candidates:
        if not isinstance(item, dict):
            continue
        # Roboflow object detection: {'x':..., 'y':..., 'width':..., 'height':..., 'confidence':0.9, 'class': 'name'}
        confidence = item.get('confidence') or item.get('score') or item.get('probability') or 0.0
        label = item.get('label') or item.get('class') or item.get('name') or str(item.get('class_id', ''))
        try:
            confidence = float(confidence)
        except Exception:
            confidence = 0.0
        preds.append({
            'label': label,
            'confidence': confidence,
            'raw': item
        })
    return preds


@router.post('/infer', summary='Inferência de Imagem')
async def infer_image(file: UploadFile = File(...), current_user: Optional[schemas.TokenData] = Depends(get_current_user_optional)):
    """Recebe um arquivo de imagem e encaminha para o Roboflow (SDK ou HTTP fallback).
    Retorna o melhor rótulo, confiança e todas as predições normalizadas.
    """
    API_KEY = os.getenv('ROBOFLOW_API_KEY')
    MODEL_ID = os.getenv('ROBOFLOW_MODEL_ID')
    try:
        THRESHOLD = float(os.getenv('ROBOFLOW_THRESHOLD', '0.2'))
    except Exception:
        THRESHOLD = 0.2

    if not API_KEY or not MODEL_ID:
        # Allow a developer mock mode to ease local testing without real Roboflow credentials.
        # If DEV_MOCK_ROBOFLOW is set (1/true/yes) we return a deterministic mock prediction.
        if os.getenv('DEV_MOCK_ROBOFLOW', '').lower() in ('1', 'true', 'yes'):
            mock_pred = {'label': 'MockInstrument', 'confidence': 0.85, 'raw': {}}
            return {
                'best_label': mock_pred['label'],
                'best_confidence': mock_pred['confidence'],
                'predictions': [mock_pred],
                'raw': {}
            }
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
        if _ROBOFLOW_SDK_AVAILABLE and InferenceHTTPClient is not None:
            try:
                client = InferenceHTTPClient(api_url="https://serverless.roboflow.com", api_key=API_KEY)
                result = client.infer(tmp_path, model_id=MODEL_ID)
                raw = result
            except Exception as e:
                raise HTTPException(status_code=502, detail=f'Roboflow SDK error: {str(e)}')
        else:
            # Fallback HTTP: try a configurable base URL, else try common Roboflow domains
            base_url_env = os.getenv('ROBOFLOW_BASE_URL')
            domains_to_try = []
            if base_url_env:
                domains_to_try.append(base_url_env.rstrip('/'))
            else:
                # order: detect (object detection), classify (classification), segment (segmentation)
                domains_to_try = [
                    'https://detect.roboflow.com',
                    'https://classify.roboflow.com',
                    'https://segment.roboflow.com',
                ]

            last_resp = None
            last_url = None
            for base in domains_to_try:
                last_url = None
                # Try three auth formats: query param, form field, Authorization header
                auth_methods = ['query', 'form', 'header']
                for method in auth_methods:
                    if method == 'query':
                        url = f"{base}/{MODEL_ID}?api_key={API_KEY}"
                        data = None
                        headers = None
                    elif method == 'form':
                        url = f"{base}/{MODEL_ID}"
                        data = {'api_key': API_KEY}
                        headers = None
                    else:  # header
                        url = f"{base}/{MODEL_ID}"
                        data = None
                        headers = {'Authorization': f'Bearer {API_KEY}'}

                    last_url = url
                    try:
                        masked_url = re.sub(r'api_key=[^&]+', 'api_key=***', url)
                    except Exception:
                        masked_url = url
                    logger.info(f"Calling Roboflow URL ({method}): {masked_url}")

                    with open(tmp_path, 'rb') as f:
                        files = {'file': (file.filename, f, file.content_type or 'application/octet-stream')}
                        try:
                            resp = requests.post(url, files=files, data=data, headers=headers, timeout=30)
                        except requests.exceptions.RequestException as e:
                            logger.info(f"Request to {masked_url} failed: {e}")
                            last_resp = None
                            continue

                    # log status and response snippet for debug
                    try:
                        body_snippet = resp.text[:1000]
                    except Exception:
                        body_snippet = '<unreadable response>'
                    logger.info(f"Roboflow response status={resp.status_code} body={body_snippet}")

                    last_resp = resp

                    # If 200, accept and parse
                    if resp.status_code == 200:
                        try:
                            raw = resp.json()
                        except Exception:
                            raise HTTPException(status_code=502, detail='Invalid response from Roboflow')
                        break

                    # If authentication/permission errors or bad request, stop and surface error
                    if resp.status_code in (400, 401, 403):
                        text = resp.text or f'Status {resp.status_code}'
                        raise HTTPException(status_code=502, detail=f"Roboflow returned {resp.status_code}: {text}")

                    # If Method Not Allowed or Not Found, try next auth method or next domain
                    if resp.status_code in (404, 405):
                        # continue to next auth method
                        continue

                    # For any other status, surface the response
                    text = resp.text or f'Status {resp.status_code}'
                    raise HTTPException(status_code=502, detail=f"Roboflow returned {resp.status_code}: {text}")

                # break outer loop if raw obtained
                if raw is not None:
                    break

            # After trying all domains, if none returned 200, raise a descriptive error
            if last_resp is None or last_resp.status_code != 200:
                detail_text = last_resp.text if last_resp is not None else 'no response'
                raise HTTPException(status_code=502, detail=f"No Roboflow endpoint accepted the request. Last URL: {last_url} Last response: {detail_text}")

        # Normalize predictions: Roboflow usually returns {'predictions': [...]}
        if isinstance(raw, dict) and 'predictions' in raw:
            preds = _parse_predictions(raw['predictions'])
        else:
            preds = _parse_predictions(raw)

        # filter by threshold and sort
        filtered = [p for p in preds if p.get('confidence', 0.0) >= THRESHOLD]
        filtered.sort(key=lambda x: x.get('confidence', 0.0), reverse=True)

        best = filtered[0] if filtered else (preds[0] if preds else None)

        # Log normalized results to aid debugging from client requests
        try:
            logger.info(f"Normalized preds={preds} filtered={filtered} best={best}")
        except Exception:
            pass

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
