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

# Resumo das rotas (Trials / Trilhas):
# - POST   /trials/create                       : Criar uma trilha com quizzes (admin)
# - GET    /trials/                              : Listar trilhas (admin)
# - GET    /trials/active                        : Listar trilhas ativas (usuários autenticados)
# - GET    /public/trials                        : Listar trilhas públicas
# - GET    /public/trials/{trial_id}             : Detalhes públicos de trilha (com quizzes)
# - POST   /trials/{trial_id}/publish            : Publicar trilha (admin)
# - POST   /trials/{trial_id}/archive            : Arquivar trilha (admin)
# - GET    /trials/{trial_id}                    : Detalhes de trilha (admin)
# - GET    /admin/trials/{trial_id}/stats        : Estatísticas da trilha (admin)
# - POST   /trials/{trial_id}/start              : Iniciar tentativa de trilha (usuário autenticado)
# - GET    /trials/attempts                      : Listar tentativas do usuário (opcional status)
# - GET    /trials/attempts/{attempt_id}         : Obter tentativa de trilha (owner/admin)
# - POST   /trials/attempts/{attempt_id}/finish  : Finalizar tentativa de trilha
# - POST   /trials/attempts/{attempt_id}/quiz/{quiz_id}/save : Salvar relatório de quiz dentro da tentativa
# - PATCH  /trials/attempts/{attempt_id}         : Atualizar tentativa (ex: abortar)
# - PATCH  /trials/{trial_id}/active             : Ativar / desativar trilha (admin)
#
# Observações:
# - Rotas administrativas exigem role: super_admin, prof_saude ou estagiario.
# - Os endpoints de leitura pública tentam respeitar campos `status` e `is_active` quando disponíveis.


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


@router.get('/public/trials/{trial_id}', summary='Detalhes públicos de uma trilha')
def get_public_trial_detail(trial_id: int, db: Session = Depends(get_db)):
    """Retorna detalhes públicos de uma trilha incluindo quizzes (sem exigir autenticação).

    Tenta aplicar o filtro `published` e `is_active` quando possível; se a coluna
    não existir, cai de volta para retornar a trilha se ela existir.
    """
    # try to respect published/is_active flags if available
    try:
        trial = db.query(models.Trial).filter(models.Trial.id == trial_id, models.Trial.status == models.QuizStatusEnum.published, models.Trial.is_active == True).first()
    except Exception:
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
        'created_at': trial.created_at.isoformat() if getattr(trial, 'created_at', None) else None,
        'quizzes': quizzes
    }
    return result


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


@router.get('/admin/trials/{trial_id}/stats', summary='Estatísticas da trilha (admin)')
def trial_stats(trial_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Agrega estatísticas para uma trilha:
      - lista de tentativas
      - estatísticas por questão (aggregando todos os reports por-quiz)
      - top questões mais acertadas / mais erradas
    """
    trial = db.query(models.Trial).filter(models.Trial.id == trial_id).first()
    if not trial:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Trilha não encontrada')

    # obter tentativas relacionadas à trilha
    attempts = db.query(models.TrialAttempt).filter(models.TrialAttempt.trial_id == trial_id).order_by(models.TrialAttempt.started_at.desc()).all()
    attempts_out = []
    total_scores = []
    total_percents = []
    total_time = []
    for a in attempts:
        attempts_out.append({
            'id': a.id,
            'user_id': a.user_id,
            'user_name': a.user.name if getattr(a, 'user', None) and getattr(a.user, 'name', None) else None,
            'status': a.status.value if hasattr(a.status, 'value') else str(a.status),
            'started_at': a.started_at.isoformat() if getattr(a, 'started_at', None) else None,
            'finished_at': a.finished_at.isoformat() if getattr(a, 'finished_at', None) else None,
            'time_spent_ms': a.time_spent_ms,
            'total_score': a.total_score,
            'report_json': a.report_json
        })
        if getattr(a, 'total_score', None) is not None:
            total_scores.append(a.total_score)
        if getattr(a, 'report_json', None) and isinstance(a.report_json, dict) and a.report_json.get('percent') is not None:
            try:
                total_percents.append(float(a.report_json.get('percent')))
            except Exception:
                pass
        if getattr(a, 'time_spent_ms', None) is not None:
            total_time.append(a.time_spent_ms)

    # Agregação por questão: percorre todos os TrialAttemptQuiz.report_json.per_question
    # coletando stats por question_id
    per_q = {}
    time_acc = {}
    # collect all TrialAttemptQuiz rows for these attempts
    attempt_ids = [a.id for a in attempts]
    if attempt_ids:
        taq_rows = db.query(models.TrialAttemptQuiz).filter(models.TrialAttemptQuiz.trial_attempt_id.in_(attempt_ids)).all()
    else:
        taq_rows = []

    for taq in taq_rows:
        r = taq.report_json
        if not r or not isinstance(r, dict):
            continue
        per_quiz = r.get('per_question') or r.get('per_question', [])
        # support older payloads where key may be 'per_question' under different naming
        if not isinstance(per_quiz, list):
            continue
        for p in per_quiz:
            try:
                qid = p.get('question_id')
            except Exception:
                qid = None
            if not qid:
                continue
            if qid not in per_q:
                # record quiz association (first seen) so UI can show which quiz the question belongs to
                per_q[qid] = { 'question_id': qid, 'text': None, 'quiz_id': taq.quiz_id if getattr(taq, 'quiz_id', None) is not None else None, 'quiz_title': None, 'total_attempts': 0, 'correct_count': 0, 'incorrect_count': 0, 'avg_time_ms': None }
            per_q[qid]['total_attempts'] += 1
            if p.get('is_correct'):
                per_q[qid]['correct_count'] += 1
            else:
                # if explicit selected_answer_id exists and is_correct is False, count as incorrect
                if p.get('selected_answer_id') is not None:
                    per_q[qid]['incorrect_count'] += 1
            if p.get('time_spent_ms') is not None:
                time_acc.setdefault(qid, []).append(p.get('time_spent_ms'))

    # resolve question texts and quiz titles in batch
    qids = list(per_q.keys())
    if qids:
        qrows = db.query(models.Question).filter(models.Question.id.in_(qids)).all()
        for q in qrows:
            if q.id in per_q:
                per_q[q.id]['text'] = q.text if getattr(q, 'text', None) else None

    # resolve quiz titles for quiz_ids we recorded
    quiz_ids = list({v.get('quiz_id') for v in per_q.values() if v.get('quiz_id') is not None})
    if quiz_ids:
        qz_rows = db.query(models.Quiz).filter(models.Quiz.id.in_(quiz_ids)).all()
        quiz_by_id = {qz.id: qz.title for qz in qz_rows}
        for v in per_q.values():
            qid_quiz = v.get('quiz_id')
            if qid_quiz is not None:
                v['quiz_title'] = quiz_by_id.get(qid_quiz)

    per_question_out = []
    for qid, v in per_q.items():
        times = time_acc.get(qid, [])
        v['avg_time_ms'] = int(sum(times)/len(times)) if len(times) > 0 else None
        v['correct_pct'] = (v['correct_count'] / v['total_attempts'] * 100) if v['total_attempts'] > 0 else None
        per_question_out.append(v)

    top_correct = sorted([p for p in per_question_out if p['total_attempts']>0], key=lambda x: (x['correct_pct'] if x['correct_pct'] is not None else 0), reverse=True)[:3]
    top_incorrect = sorted([p for p in per_question_out if p['total_attempts']>0], key=lambda x: (x['incorrect_count']), reverse=True)[:3]

    stats = {
        'trial_id': trial.id,
        'title': trial.name,
        'name': trial.name,
        'attempts_count': len(attempts),
        'avg_score': (sum(total_scores)/len(total_scores)) if len(total_scores)>0 else None,
        'avg_percent': (sum(total_percents)/len(total_percents)) if len(total_percents)>0 else None,
        'avg_time_ms': (int(sum(total_time)/len(total_time)) if len(total_time)>0 else None),
        'attempts': attempts_out,
        'per_question': per_question_out,
        'top_correct_questions': top_correct,
        'top_incorrect_questions': top_incorrect
    }

    return stats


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


@router.get('/trials/attempts', summary='Listar tentativas de trilha do usuário (opcional status)')
def list_trial_attempts(status: Optional[str] = None, current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Retorna as tentativas de trilha do usuário autenticado. Opcionalmente filtra por status (in_progress, finished, aborted)."""
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Usuário não encontrado')

    q = db.query(models.TrialAttempt).filter(models.TrialAttempt.user_id == db_user.id)
    if status:
        try:
            enum_val = None
            if status == 'in_progress':
                enum_val = models.AttemptStatusEnum.in_progress
            elif status == 'finished':
                enum_val = models.AttemptStatusEnum.finished
            elif status == 'aborted':
                enum_val = models.AttemptStatusEnum.aborted
            if enum_val is not None:
                q = q.filter(models.TrialAttempt.status == enum_val)
        except Exception:
            pass

    rows = q.order_by(models.TrialAttempt.started_at.desc()).all()
    out = []
    for a in rows:
        # collect per-quiz rows
        quizzes_out = []
        try:
            for taq in a.trial_quiz_attempts:
                quizzes_out.append({
                    'quiz_id': taq.quiz_id,
                    'score': taq.score,
                    'report': taq.report_json
                })
        except Exception:
            quizzes_out = []

        out.append({
            'id': a.id,
            'trial_id': a.trial_id,
            'trial_title': a.trial.title if getattr(a, 'trial', None) and getattr(a.trial, 'title', None) else None,
            'status': a.status.value if hasattr(a.status, 'value') else str(a.status),
            'started_at': a.started_at.isoformat() if getattr(a, 'started_at', None) else None,
            'finished_at': a.finished_at.isoformat() if getattr(a, 'finished_at', None) else None,
            'time_spent_ms': a.time_spent_ms,
            'quizzes': quizzes_out,
            'report': a.report_json
        })

    return out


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
    # resolve quiz titles in batch for nicer UI display
    quiz_ids = [i.quiz_id for i in items if getattr(i, 'quiz_id', None) is not None]
    quiz_by_id = {}
    if quiz_ids:
        qrows = db.query(models.Quiz).filter(models.Quiz.id.in_(quiz_ids)).all()
        quiz_by_id = {q.id: q.title for q in qrows}

    quizzes = []
    for i in items:
        qid = i.quiz_id
        quizzes.append({
            'quiz_id': qid,
            'title': quiz_by_id.get(qid) if qid is not None else None,
            'order': i.display_order,
            'score': i.score,
            'report': i.report_json
        })
    # Enrich per-question entries inside each quiz report with question/answer texts
    # Collect all question_ids and answer_ids across quizzes
    qids_all = set()
    answer_ids_all = set()
    for q in quizzes:
        rep = q.get('report') or {}
        per_q = rep.get('per_question') if isinstance(rep, dict) else None
        if isinstance(per_q, list):
            for p in per_q:
                try:
                    pqid = p.get('question_id')
                except Exception:
                    pqid = None
                if pqid:
                    qids_all.add(pqid)
                sel = p.get('selected_answer_id') if isinstance(p, dict) else None
                corr = p.get('correct_answer_id') if isinstance(p, dict) else None
                if sel is not None:
                    answer_ids_all.add(sel)
                if corr is not None:
                    answer_ids_all.add(corr)

    # Query questions and answers in batch
    questions_map = {}
    if qids_all:
        qrows = db.query(models.Question).filter(models.Question.id.in_(list(qids_all))).all()
        for qq in qrows:
            questions_map[qq.id] = qq.text

    answers_map = {}
    if answer_ids_all:
        arows = db.query(models.Answer).filter(models.Answer.id.in_(list(answer_ids_all))).all()
        for aa in arows:
            answers_map[aa.id] = aa.text

    # Apply enrichment
    for q in quizzes:
        rep = q.get('report') or {}
        if isinstance(rep, dict) and isinstance(rep.get('per_question'), list):
            enriched = []
            for p in rep.get('per_question'):
                qid_p = p.get('question_id')
                sel_id = p.get('selected_answer_id')
                corr_id = p.get('correct_answer_id')
                enriched.append({
                    **p,
                    'question_text': questions_map.get(qid_p),
                    'selected_answer_text': answers_map.get(sel_id) if sel_id is not None else None,
                    'correct_answer_text': answers_map.get(corr_id) if corr_id is not None else None,
                })
            # replace report.per_question with enriched version
            rep2 = dict(rep)
            rep2['per_question'] = enriched
            q['report'] = rep2

    return {
        'id': ta.id,
        'trial_id': ta.trial_id,
        'status': ta.status.value if hasattr(ta.status, 'value') else str(ta.status),
        'started_at': ta.started_at.isoformat() if ta.started_at else None,
        'finished_at': ta.finished_at.isoformat() if ta.finished_at else None,
        'total_score': ta.total_score,
        'quizzes': quizzes,
        'report': ta.report_json
    }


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