from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models
from ..auth import get_current_user, get_current_active_user_with_role
from .. import schemas
import os
import base64
import uuid
from typing import Dict, List, Optional
from .. import models as models_module
from sqlalchemy import exc as sa_exc
import datetime

router = APIRouter(tags=["Trials"])


# Auxiliar: salva uma data-url (base64) em backend/static e retorna o caminho público /static/
def _save_dataurl_as_file(dataurl: str, dest_dir: str, filename_prefix: str = None) -> str | None:
    if not dataurl or not dataurl.startswith('data:'):
        return None
    try:
        header, b64 = dataurl.split(',', 1)
        mime = header.split(';')[0][5:]
        ext = mime.split('/')[-1] if '/' in mime else 'bin'
        os.makedirs(dest_dir, exist_ok=True)
        fname = f"{(filename_prefix or uuid.uuid4().hex)}.{ext}"
        fpath = os.path.join(dest_dir, fname)
        with open(fpath, 'wb') as f:
            f.write(base64.b64decode(b64))
        static_root = os.path.join(os.getcwd(), 'backend', 'static')
        try:
            rel = os.path.relpath(fpath, start=static_root)
        except Exception:
            rel = fname
        rel_url = rel.replace('\\', '/')
        return f"/static/{rel_url}"
    except Exception:
        return None


@router.post('/trials/create', summary='Criar uma trilha (trial) com quizzes (admin)')
def create_trial(payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Cria uma trilha e associa quizzes a ela. Trilhas não podem ser editadas após criadas.

    Payload example:
    {
      "name": "Trilha 1",
      "image": "data:image/png;base64,...",
      "resume": "Resumo da trilha",
      "category": "Avaliacoes",
      "is_active": true,
      "quizzes": [1,2,3]
    }
    """
    # resolve DB user
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()

    # resolve or create category
    cat_name = payload.get('category')
    category_obj = None
    if cat_name:
        category_obj = db.query(models.Category).filter(models.Category.name == cat_name).first()
        if not category_obj:
            category_obj = models.Category(name=cat_name, slug=cat_name.lower().replace(' ', '-'))
            db.add(category_obj)
            db.flush()

    # prepare image (save to disk) before creating the DB record so the image
    # path can be inserted on the initial INSERT and avoid a subsequent UPDATE
    img = payload.get('image')
    rel = None
    if img:
        # save into a unique filename inside static/trials (no trial id yet)
        dest_dir = os.path.join(os.getcwd(), 'backend', 'static', 'trials')
        rel = _save_dataurl_as_file(img, dest_dir, filename_prefix=f'trial-{uuid.uuid4().hex}')

    # create trial (include image path if saved above so INSERT contains it)
    trial = models.Trial(
        name=payload.get('name') or 'Untitled',
        category_id=category_obj.id if category_obj else None,
        resume=None,
        image=rel,
        is_active=payload.get('is_active', False),
        created_by=(db_user.id if db_user else None)
    )
    db.add(trial)
    db.flush()

    # associate quizzes
    quizzes = payload.get('quizzes') or []
    for idx, qid in enumerate(quizzes):
        try:
            qid_int = int(qid)
        except Exception:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f'Invalid quiz id: {qid}')
        quiz_obj = db.query(models.Quiz).filter(models.Quiz.id == qid_int).first()
        if not quiz_obj:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f'Quiz id={qid_int} not found')
        link = models.TrialQuiz(trial_id=trial.id, quiz_id=quiz_obj.id, display_order=idx)
        db.add(link)

    db.commit()
    db.refresh(trial)

    return { 'id': trial.id, 'name': trial.name }


@router.get('/trials/', summary='Listar trilhas (admin)')
def list_trials(current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    trials = db.query(models.Trial).order_by(models.Trial.id.desc()).all()
    out = []
    for t in trials:
        try:
            created_by_id = t.created_by if getattr(t, 'created_by', None) is not None else (t.creator.id if getattr(t, 'creator', None) is not None and getattr(t.creator, 'id', None) is not None else None)
        except Exception:
            created_by_id = None
        num_quizzes = len(t.trial_quizzes) if getattr(t, 'trial_quizzes', None) is not None else db.query(models.TrialQuiz).filter(models.TrialQuiz.trial_id == t.id).count()
        out.append({
            'id': t.id,
            'name': t.name,
                'category': t.category.name if getattr(t, 'category', None) else None,
                'num_quizzes': num_quizzes,
                'is_active': t.is_active,
                'status': t.status.value if getattr(t, 'status', None) and hasattr(t.status, 'value') else (str(t.status) if getattr(t, 'status', None) is not None else None),
                'created_by': created_by_id
        })
    return out



@router.get('/trials/active', summary='Listar trilhas ativas (usuários autenticados)')
def list_active_trials(current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Lista trilhas ativas (público autenticado) retornando id, name, resume, image, category."""
    # prefer only trials that are published and active; if status column not present, fallback to is_active filter
    try:
        trials = db.query(models.Trial).filter(models.Trial.status == models.QuizStatusEnum.published, models.Trial.is_active == True).order_by(models.Trial.id.desc()).all()
    except Exception:
        trials = db.query(models.Trial).filter(models.Trial.is_active == True).order_by(models.Trial.id.desc()).all()
    out = []
    for t in trials:
        try:
            num_quizzes = len(t.trial_quizzes) if getattr(t, 'trial_quizzes', None) is not None else db.query(models.TrialQuiz).filter(models.TrialQuiz.trial_id == t.id).count()
        except Exception:
            num_quizzes = None
        out.append({
            'id': t.id,
            'name': t.name,
            'resume': t.resume,
            'image': t.image,
            'category': t.category.name if getattr(t, 'category', None) else None,
            'num_quizzes': num_quizzes,
            'created_at': t.created_at.isoformat() if getattr(t, 'created_at', None) else None
        })
    return out



@router.get('/public/trials', summary='Listar trilhas públicas (apenas published)')
def list_public_trials(db: Session = Depends(get_db)):
    """Retorna trilhas com status 'published'. Se a coluna não existir (migração pendente), tenta retornar todas as trilhas."""
    try:
        trials = db.query(models.Trial).filter(models.Trial.status == models.QuizStatusEnum.published).order_by(models.Trial.id.desc()).all()
    except Exception:
        trials = db.query(models.Trial).order_by(models.Trial.id.desc()).all()

    out = []
    for t in trials:
        try:
            num_quizzes = len(t.trial_quizzes) if getattr(t, 'trial_quizzes', None) is not None else db.query(models.TrialQuiz).filter(models.TrialQuiz.trial_id == t.id).count()
        except Exception:
            num_quizzes = None
        out.append({
            'id': t.id,
            'name': t.name,
            'resume': t.resume,
            'image': t.image,
            'category': t.category.name if getattr(t, 'category', None) else None,
            'is_active': t.is_active,
            'num_quizzes': num_quizzes,
            'created_at': t.created_at.isoformat() if getattr(t, 'created_at', None) else None
        })
    return out


@router.post('/trials/{trial_id}/publish', summary='Publicar trilha (admin)')
def publish_trial(trial_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    trial = db.query(models.Trial).filter(models.Trial.id == trial_id).first()
    if not trial:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Trilha não encontrada')
    try:
        trial.status = models.QuizStatusEnum.published
    except Exception:
        try:
            trial.status = 'published'
        except Exception:
            pass
    db.commit()
    db.refresh(trial)
    return { 'id': trial.id, 'status': trial.status.value if hasattr(trial.status, 'value') else str(trial.status) }


@router.post('/trials/{trial_id}/archive', summary='Arquivar trilha (admin)')
def archive_trial(trial_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    trial = db.query(models.Trial).filter(models.Trial.id == trial_id).first()
    if not trial:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Trilha não encontrada')
    try:
        trial.status = models.QuizStatusEnum.archived
    except Exception:
        try:
            trial.status = 'archived'
        except Exception:
            pass
    db.commit()
    db.refresh(trial)
    return { 'id': trial.id, 'status': trial.status.value if hasattr(trial.status, 'value') else str(trial.status) }


@router.get('/trials/{trial_id}', summary='Detalhes de uma trilha (admin)')
def get_trial_detail(trial_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Retorna detalhes de uma trilha, incluindo a lista de quizzes na ordem definida."""
    trial = db.query(models.Trial).filter(models.Trial.id == trial_id).first()
    if not trial:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Trilha não encontrada')

    # obtém as ligações ordenadas
    links = db.query(models.TrialQuiz).filter(models.TrialQuiz.trial_id == trial.id).order_by(models.TrialQuiz.display_order).all()
    quizzes = []
    for l in links:
        q = l.quiz
        try:
            num_q = len(q.quiz_questions) if getattr(q, 'quiz_questions', None) is not None else db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == q.id).count()
        except Exception:
            num_q = None
        quizzes.append({
            'id': q.id,
            'title': q.title,
            'category': q.category.name if getattr(q, 'category', None) else None,
            'num_questions': num_q,
            'order': l.display_order
        })

    result = {
        'id': trial.id,
        'name': trial.name,
        'resume': trial.resume,
        'image': trial.image,
        'category': trial.category.name if getattr(trial, 'category', None) else None,
        'is_active': trial.is_active,
        'created_by': trial.created_by,
        'created_at': trial.created_at.isoformat() if getattr(trial, 'created_at', None) else None,
        'quizzes': quizzes
    }
    return result


@router.post('/trials/{trial_id}/start', summary='Iniciar tentativa de trilha (usuário autenticado)')
def start_trial(trial_id: int, current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Cria uma tentativa atômica de trilha e retorna o id da tentativa e a lista ordenada de quizzes."""
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Usuário não encontrado')

    trial = db.query(models.Trial).filter(models.Trial.id == trial_id).first()
    if not trial:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Trilha não encontrada')

    # create trial_attempt
    ta = models.TrialAttempt(user_id=db_user.id, trial_id=trial.id, status=models.AttemptStatusEnum.in_progress)
    db.add(ta)
    db.flush()

    # populate per-quiz entries in order
    links = db.query(models.TrialQuiz).filter(models.TrialQuiz.trial_id == trial.id).order_by(models.TrialQuiz.display_order).all()
    for l in links:
        taq = models.TrialAttemptQuiz(trial_attempt_id=ta.id, quiz_id=l.quiz_id, display_order=l.display_order)
        db.add(taq)

    db.commit()
    db.refresh(ta)

    # return minimal info
    quizzes = [ { 'id': l.quiz_id, 'order': l.display_order } for l in links ]
    return { 'trial_attempt_id': ta.id, 'trial_id': trial.id, 'quizzes': quizzes }


@router.get('/trials/attempts/{attempt_id}', summary='Obter tentativa de trilha')
def get_trial_attempt(attempt_id: int, current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    ta = db.query(models.TrialAttempt).filter(models.TrialAttempt.id == attempt_id).first()
    if not ta:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Tentativa não encontrada')
    # permission: owner or managers
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    managers = ['super_admin','prof_saude','estagiario']
    if ta.user_id != db_user.id and (not current_user.role or current_user.role not in managers):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Permissão negada')

    # return attempt with per-quiz rows
    items = db.query(models.TrialAttemptQuiz).filter(models.TrialAttemptQuiz.trial_attempt_id == ta.id).order_by(models.TrialAttemptQuiz.display_order).all()
    quizzes = [ { 'quiz_id': i.quiz_id, 'order': i.display_order, 'score': i.score, 'report': i.report_json } for i in items ]
    return { 'id': ta.id, 'trial_id': ta.trial_id, 'status': ta.status.value if hasattr(ta.status, 'value') else str(ta.status), 'started_at': ta.started_at.isoformat() if ta.started_at else None, 'finished_at': ta.finished_at.isoformat() if ta.finished_at else None, 'total_score': ta.total_score, 'quizzes': quizzes, 'report': ta.report_json }


@router.post('/trials/attempts/{attempt_id}/finish', summary='Finalizar tentativa de trilha (recebe per-quiz reports)')
def finish_trial_attempt(attempt_id: int, payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Finalize uma tentativa de trilha. Payload deve conter 'per_quiz_reports': [ { quiz_id, score, report_json } ]
    A chamada é atômica: a trilha só pode ser finalizada ou abortada; não há pause.
    """
    ta = db.query(models.TrialAttempt).filter(models.TrialAttempt.id == attempt_id).first()
    if not ta:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Tentativa não encontrada')
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if ta.user_id != db_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Permissão negada')

    if ta.status != models.AttemptStatusEnum.in_progress:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Tentativa não está em progresso')

    per_reports = payload.get('per_quiz_reports') or []
    if not isinstance(per_reports, list) or len(per_reports) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='per_quiz_reports obrigatório')

    total_score = 0
    max_score = 0
    # store per-quiz reports
    for pr in per_reports:
        try:
            qid = int(pr.get('quiz_id'))
        except Exception:
            continue
        score = pr.get('score') or 0
        report_json = pr.get('report_json')
        # update the trial_attempt_quizzes row
        taq = db.query(models.TrialAttemptQuiz).filter(models.TrialAttemptQuiz.trial_attempt_id == ta.id, models.TrialAttemptQuiz.quiz_id == qid).first()
        if not taq:
            continue
        taq.score = int(score) if score is not None else None
        taq.report_json = report_json
        total_score += int(score) if score is not None else 0
        # derive max from report if provided
        try:
            max_q = int((report_json.get('max_score') if isinstance(report_json, dict) and report_json.get('max_score') is not None else 0))
        except Exception:
            max_q = 0
        max_score += max_q

    ta.total_score = total_score
    ta.finished_at = datetime.datetime.utcnow()
    ta.time_spent_ms = payload.get('time_spent_ms') or ta.time_spent_ms
    ta.status = models.AttemptStatusEnum.finished
    # aggregate report
    ta.report_json = {
        'total_score': total_score,
        'max_score': max_score,
        'percent': (total_score / max_score * 100) if max_score > 0 else None,
        'per_quiz': per_reports,
        'generated_at': datetime.datetime.utcnow().isoformat()
    }
    db.commit()
    db.refresh(ta)
    return ta.report_json


@router.post('/trials/attempts/{attempt_id}/quiz/{quiz_id}/save', summary='Salvar relatório de um quiz dentro da tentativa de trilha')
def save_trial_quiz_report(attempt_id: int, quiz_id: int, payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Salva o report_json e score para a linha trial_attempt_quizzes correspondente sem finalizar a tentativa inteira.

    Payload: { "score": <number>, "report_json": { ... } }
    """
    ta = db.query(models.TrialAttempt).filter(models.TrialAttempt.id == attempt_id).first()
    if not ta:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Tentativa não encontrada')
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if ta.user_id != db_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Permissão negada')

    if ta.status != models.AttemptStatusEnum.in_progress:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Tentativa não está em progresso')

    try:
        score = int(payload.get('score')) if payload.get('score') is not None else None
    except Exception:
        score = None
    report_json = payload.get('report_json')

    taq = db.query(models.TrialAttemptQuiz).filter(models.TrialAttemptQuiz.trial_attempt_id == ta.id, models.TrialAttemptQuiz.quiz_id == quiz_id).first()
    if not taq:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não encontrado nesta tentativa')

    if score is not None:
        taq.score = score
    if report_json is not None:
        taq.report_json = report_json

    db.commit()
    db.refresh(taq)

    return { 'quiz_id': taq.quiz_id, 'score': taq.score, 'report': taq.report_json }


@router.patch('/trials/attempts/{attempt_id}', summary='Atualizar tentativa de trilha (ex: abortar)')
def update_trial_attempt(attempt_id: int, payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Atualiza status/time_spent_ms/report_json de uma tentativa de trilha. Permite abortar a tentativa."""
    ta = db.query(models.TrialAttempt).filter(models.TrialAttempt.id == attempt_id).first()
    if not ta:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Tentativa não encontrada')
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Usuário não encontrado')

    # only owner or managers
    managers = ['super_admin','prof_saude','estagiario']
    if ta.user_id != db_user.id and (not current_user.role or current_user.role not in managers):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Permissão negada')

    # allow updating status
    if 'status' in payload:
        st = payload.get('status')
        try:
            if st == 'aborted':
                ta.status = models.AttemptStatusEnum.aborted
            elif st == 'in_progress':
                ta.status = models.AttemptStatusEnum.in_progress
            elif st == 'finished':
                ta.status = models.AttemptStatusEnum.finished
        except Exception:
            pass

    if 'time_spent_ms' in payload:
        try:
            ta.time_spent_ms = int(payload.get('time_spent_ms'))
        except Exception:
            pass

    if 'report_json' in payload:
        ta.report_json = payload.get('report_json')

    if 'finished_at' in payload and payload.get('finished_at') is not None:
        try:
            # Expect ISO timestamp string
            import dateutil.parser as dp
            ta.finished_at = dp.parse(payload.get('finished_at'))
        except Exception:
            pass

    db.commit()
    db.refresh(ta)
    return { 'id': ta.id, 'status': ta.status.value if hasattr(ta.status, 'value') else str(ta.status), 'report': ta.report_json }



@router.patch('/trials/{trial_id}/active', summary='Ativar / Desativar trilha (admin)')
def set_trial_active(trial_id: int, payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Permite alterar apenas o campo is_active de uma trilha.

    Payload: { "is_active": true|false }
    """
    trial = db.query(models.Trial).filter(models.Trial.id == trial_id).first()
    if not trial:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Trilha não encontrada')

    if 'is_active' not in payload:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Campo is_active obrigatório')

    is_active = bool(payload.get('is_active'))
    trial.is_active = is_active
    db.commit()
    db.refresh(trial)

    return { 'id': trial.id, 'is_active': trial.is_active }
