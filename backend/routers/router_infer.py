from fastapi import APIRouter, UploadFile, File, HTTPException
import os
import requests
import logging
import time
import certifi

logger = logging.getLogger("router_infer")
router = APIRouter()

# Resumo das rotas (inferência de imagens):
# - POST /infer : Recebe imagem multipart (campo 'file'), envia para Roboflow e retorna predições normalizadas.
#


@router.post("/infer")
# Detalhes: público. Recebe multipart/form-data com campo 'file' (UploadFile).
# Valida tamanho do upload (máx ~10MB). Envia para Roboflow usando variáveis de ambiente
# `ROBOFLOW_API_KEY` e `ROBOFLOW_MODEL_ID`. Normaliza diferentes formatos de resposta do Roboflow
# em uma lista uniforme de objetos {label, confidence, raw} e escolhe a melhor predição por confidence.
# Retorno: JSON com { best_label, best_confidence, predictions, raw }.
async def infer(file: UploadFile = File(...)):
    """Recebe imagem via multipart/form-data (campo 'file'), envia para Roboflow
    e devolve a predição mais provável juntamente com a lista de predições.
    Depende das variáveis de ambiente `ROBOFLOW_API_KEY` e `ROBOFLOW_MODEL_ID`.
    """
    api_key = os.getenv("ROBOFLOW_API_KEY")
    model_id = os.getenv("ROBOFLOW_MODEL_ID")
    if not api_key or not model_id:
        logger.error("Roboflow não configurado: ROBOFLOW_API_KEY/ROBOFLOW_MODEL_ID ausentes")
        raise HTTPException(status_code=500, detail="Roboflow não configurado (ROBOFLOW_API_KEY/ROBOFLOW_MODEL_ID)")

    try:
        content = await file.read()
        max_size = 10 * 1024 * 1024
        if len(content) > max_size:
            logger.warning(f"Upload muito grande: {len(content)} bytes")
            raise HTTPException(status_code=413, detail="Arquivo muito grande")

        url = f"https://detect.roboflow.com/{model_id}"
        params = {"api_key": api_key}
        files = {"file": (file.filename or 'upload.jpg', content, file.content_type or 'application/octet-stream')}

        # Force using certifi bundle to avoid system env vars pointing to invalid CA bundles
        verify_path = certifi.where()
        start = time.time()
        try:
            resp = requests.post(url, params=params, files=files, timeout=120, verify=verify_path)
        except requests.exceptions.SSLError as se:
            logger.exception("Erro TLS ao contactar Roboflow (SSLError)")
            raise HTTPException(status_code=502, detail=f"TLS error when contacting Roboflow: {str(se)}")
        except requests.exceptions.RequestException as re:
            logger.exception("Erro de requisição ao contactar Roboflow")
            raise HTTPException(status_code=502, detail=f"Request error when contacting Roboflow: {str(re)}")
        duration = time.time() - start
        logger.info(f"Roboflow request duration: {duration:.2f}s, status_code={getattr(resp, 'status_code', None)}")
        if resp.status_code != 200:
            raise HTTPException(status_code=resp.status_code, detail=f"Roboflow error: {resp.text}")

        data = resp.json()

        # Roboflow pode retornar diferentes formatos em `predictions`.
        raw_preds = data.get("predictions") or data.get("preds") or []

        if len(content) > max_size:
            logger.warning(f"Upload muito grande: {len(content)} bytes")
            raise HTTPException(status_code=413, detail="Arquivo muito grande")

        normalized = []

        # caso 1: mapping label -> details (ex.: {"Bisturi": {"confidence": 0.9, ...}, ...})
        if isinstance(raw_preds, dict):
            for label, detail in raw_preds.items():
                conf = None
                if isinstance(detail, dict):
                    conf = detail.get("confidence") or detail.get("score")
                conf_num = None
                if conf is not None:
                    try:
                        conf_num = float(conf)
                    except Exception:
                        conf_num = None
                if conf_num is not None and conf_num > 1:
                    conf_num = conf_num / 100.0
                normalized.append({"label": label, "confidence": conf_num, "raw": detail})
        else:
            # caso 2: lista de itens (cada item pode ser dict, string ou [label, score])
            for p in raw_preds:
                if isinstance(p, dict):
                    conf = p.get("confidence") or p.get("score") or p.get("confidence_score")
                    label = p.get("class") or p.get("label") or p.get("name")
                elif isinstance(p, str):
                    label = p
                    conf = None
                elif isinstance(p, (list, tuple)) and len(p) >= 1:
                    label = p[0]
                    conf = p[1] if len(p) > 1 else None
                else:
                    logger.debug(f"Ignorando predição em formato inesperado: {type(p)} -> {p}")
                    continue

                conf_num = None
                if conf is not None:
                    try:
                        conf_num = float(conf)
                    except Exception:
                        conf_num = None
                if conf_num is not None and conf_num > 1:
                    conf_num = conf_num / 100.0
                normalized.append({"label": label, "confidence": conf_num, "raw": p})

        # escolha a melhor predição pelo campo confidence (None -> 0.0)
        best_label = None
        best_conf = None
        for item in normalized:
            score = item.get("confidence") if item.get("confidence") is not None else 0.0
            if best_conf is None or score > best_conf:
                best_conf = score
                best_label = item.get("label")

        preds = normalized

        return {"best_label": best_label, "best_confidence": best_conf, "predictions": preds, "raw": data}

    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Erro ao processar inferência")
        raise HTTPException(status_code=500, detail=str(e))
