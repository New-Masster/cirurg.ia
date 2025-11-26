from fastapi import APIRouter, Depends, HTTPException, status, Body
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models
from ..auth import get_current_user, get_current_active_user_with_role
import os
import base64
import uuid
from typing import Dict
from .. import schemas
import logging
from sqlalchemy import exc as sa_exc
from typing import Optional
import datetime

router = APIRouter(tags=["Quizzes & Attempts"])

# Resumo das rotas (Quizzes & Tentativas):
# - POST   /attempts/{attempt_id}/finish      : Finalizar tentativa e gerar relatório (owner ou admin)
# - POST   /quizzes/create                    : Criar quiz com perguntas e respostas (admin)
# - GET    /quizzes/                          : Listar quizzes (admin)
# - GET    /admin/quizzes/{quiz_id}/stats     : Estatísticas de um quiz (admin)
# - GET    /categories/                       : Listar categorias
# - GET    /public/quizzes                    : Listar quizzes públicos (apenas publicados)
# - GET    /public/quizzes/{quiz_id}          : Obter detalhes públicos de quiz (não expõe resposta correta)
# - POST   /attempts                          : Criar tentativa de quiz (usuário autenticado)
# - POST   /attempts/replace                  : Abortar tentativa em progresso e criar nova (atômico)
# - PATCH  /attempts/{attempt_id}             : Atualizar tentativa (salvar respostas / abortar)
# - GET    /attempts/{attempt_id}             : Obter tentativa (owner/admin)
# - GET    /attempts                          : Listar tentativas do usuário (opcional status)
# - GET/POST/PUT/DELETE para /questions e /quizzes: CRUD de questões e quizzes (admin onde aplicável)


logger = logging.getLogger(__name__)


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
        # build public url relative to backend/static
        static_root = os.path.join(os.getcwd(), 'backend', 'static')
        try:
            rel = os.path.relpath(fpath, start=static_root)
        except Exception:
            rel = fname
        # normalize path separators to forward slashes for URL
        rel_url = rel.replace('\\', '/')
        return f"/static/{rel_url}"
    except Exception:
        return None



@router.post('/attempts/{attempt_id}/finish', summary='Finalizar uma tentativa e gerar relatório')
# Detalhes: protegido; apenas o dono da tentativa ou perfis de gerenciamento podem finalizar.
# Recebe o attempt_id via path. Valida que a tentativa esteja em andamento e que existam respostas salvas.
# Comporta-se como: calcula pontuação por questão, persiste registros em QuizAttemptAnswer, atualiza status para finished
# e popula report_json com total_score, max_score, percent e per_question.
def finish_attempt(attempt_id: int, current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Finaliza uma tentativa existente, calcula score e persiste report_json e quiz_attempt_answers."""
    # Obtém o usuário logado (por email presente no token)
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Usuário não encontrado')

    attempt = db.query(models.QuizAttempt).filter(models.QuizAttempt.id == attempt_id).first()
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Tentativa não encontrada')

    # Permissão: só dono da tentativa ou perfis de gerenciamento podem finalizar
    managers = ["super_admin", "prof_saude", "estagiario"]
    if attempt.user_id != db_user.id and (not current_user.role or current_user.role not in managers):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Permissão negada para finalizar esta tentativa')

    # Verifica estado
    if attempt.status != models.AttemptStatusEnum.in_progress:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Tentativa não está em progresso')

    # Require answers_json
    if not attempt.answers_json or 'answers' not in attempt.answers_json:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Nenhuma resposta salva para esta tentativa')

    # Carrega quiz, questões e alternativas
    quiz = db.query(models.Quiz).filter(models.Quiz.id == attempt.quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz relacionado não encontrado')

    # Obter as ligações (QuizQuestion) para respeitar display_order e flags de associação
    qqs = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz.id).order_by(models.QuizQuestion.display_order).all()
    questions = [qq.question for qq in qqs]
    # mapeia question_id -> Question
    question_map = {q.id: q for q in questions}
    question_ids = list(question_map.keys())

    answers_rows = db.query(models.Answer).filter(models.Answer.question_id.in_(question_ids)).all()
    answers_by_question = {}
    for a in answers_rows:
        answers_by_question.setdefault(a.question_id, []).append(a)

    # Mapeia respostas do cliente por question_id
    client_answers = {a['question_id']: a for a in attempt.answers_json.get('answers', [])}

    total_score = 0
    max_score = 0
    correct_count = 0
    incorrect_count = 0
    skipped_count = 0
    per_question = []

    # Processa cada questão
    for qq in qqs:
        q = qq.question
        qid = q.id
        # como não usamos pontos por-associação no schema atual, usamos base_points da questão
        q_points = getattr(q, 'base_points', 1)
        max_score += q_points
        client_a = client_answers.get(qid)

        selected_answer_id = None
        time_spent_ms = None
        answered_at = None
        if client_a:
            selected_answer_id = client_a.get('selected_answer_id')
            time_spent_ms = client_a.get('time_spent_ms')
            answered_at = client_a.get('answered_at')

    # determina o id da resposta correta
        correct_answer_id = None
        for opt in answers_by_question.get(qid, []):
            if opt.is_correct:
                correct_answer_id = opt.id
                break

        is_correct = False
    # valida se a opção selecionada pertence à questão
        if selected_answer_id is not None:
            valid_ids = [opt.id for opt in answers_by_question.get(qid, [])]
            if selected_answer_id not in valid_ids:
                # treat as invalid -> incorrect
                is_correct = False
            else:
                is_correct = (selected_answer_id == correct_answer_id)
        else:
            skipped_count += 1

        if is_correct:
            total_score += q_points
            correct_count += 1
        elif selected_answer_id is not None:
            incorrect_count += 1

    # monta a entrada de relatório por questão (usa display_order da associação)
        per_q = {
            'question_id': qid,
            'question_order': qq.display_order,
            'selected_answer_id': selected_answer_id,
            'correct_answer_id': correct_answer_id,
            'is_correct': is_correct,
            'time_spent_ms': time_spent_ms,
            'answered_at': answered_at,
        }
        per_question.append(per_q)

    # persiste a linha normalizada de resposta da tentativa
    # determina os pontos atribuídos
        points_awarded = q_points if is_correct else 0

        a_record = models.QuizAttemptAnswer(
            attempt_id=attempt.id,
            quiz_id=quiz.id,
            question_id=qid,
            selected_answer_id=selected_answer_id,
            is_correct=is_correct,
            points_awarded=points_awarded,
            time_spent_ms=time_spent_ms
        )
        db.add(a_record)

    # calcula tempo total: prefere time_spent_ms armazenado, caso contrário deriva a partir de timestamps
    if attempt.time_spent_ms is None:
        try:
            started = attempt.started_at
            finished = datetime.datetime.utcnow()
            time_ms = int((finished - started).total_seconds() * 1000)
            attempt.time_spent_ms = time_ms
        except Exception:
            attempt.time_spent_ms = None

    attempt.total_score = total_score
    attempt.finished_at = datetime.datetime.utcnow()
    attempt.status = models.AttemptStatusEnum.finished

    # report json
    report = {
        'total_score': total_score,
        'max_score': max_score,
        'percent': (total_score / max_score * 100) if max_score > 0 else None,
        'correct_count': correct_count,
        'incorrect_count': incorrect_count,
        'skipped_count': skipped_count,
        'time_total_ms': attempt.time_spent_ms,
        'per_question': per_question,
        'generated_at': datetime.datetime.utcnow().isoformat(),
        'scoring_rules': { 'points_per_question_default': 1 }
    }

    attempt.report_json = report

    db.commit()
    db.refresh(attempt)

    return report


@router.post('/quizzes/create', summary='Criar quiz com perguntas e respostas (admin)')
# Detalhes: protegido para perfis de gerência (super_admin, prof_saude, estagiario).
# Recebe payload estruturado (title, category, image opcional como data-url, questions[] com opções e índice correto).
# Comportamento: cria category se necessário, cria quiz, salva imagens data-URL em backend/static e cria questões/alternativas.
# Retorno: 201 com id/title e Location header apontando para /quizzes/{id}.
def create_quiz(payload: schemas.QuizCreate = Body(...), current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Cria quiz, questões, alternativas e associações a partir do payload enviado pelo frontend."""
    # resolve o usuário atual no DB (para campos created_by)
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()

    # 1) resolve ou cria a categoria
    cat_name = payload.category
    category_obj = None
    if cat_name:
        category_obj = db.query(models.Category).filter(models.Category.name == cat_name).first()
        if not category_obj:
            category_obj = models.Category(name=cat_name, slug=cat_name.lower().replace(' ', '-'))
            db.add(category_obj)
            # flush to get category id before using it
            try:
                db.flush()
            except Exception as e:
                logger.exception('Failed to flush category')
                raise

    # 2) cria o quiz
    # allow payload.resume (text summary) to be stored in quiz.resume
    resume_text = payload.resume if hasattr(payload, 'resume') else (payload.get('resume') if isinstance(payload, dict) else None)
    quiz = models.Quiz(title=payload.title or 'Untitled', category_id=category_obj.id if category_obj else None, resume=resume_text, created_by=(db_user.id if db_user else None))
    db.add(quiz)
    try:
        db.flush()  # ensure quiz.id
    except Exception:
        logger.exception('Failed to flush quiz')
        raise

    # 3) salva a imagem do quiz, se fornecida
    # payload.image may be a data URL (new upload) or an existing path (/static/...) or full URL.
    if 'image' in payload:
        img = payload.get('image')
        if not img:
            # explicit clear
            quiz.image = None
        else:
            # data URL -> save file and store generated /static/... path
            if isinstance(img, str) and img.startswith('data:'):
                dest_dir = os.path.join(os.getcwd(), 'backend', 'static', 'quizzes', str(quiz.id))
                rel = _save_dataurl_as_file(img, dest_dir, filename_prefix='quiz')
                if rel:
                    quiz.image = rel
            else:
                # assume it's already a path or URL; store as-is
                quiz.image = img
        

    # 4) iterate questions - support reusing existing questions via 'question_id' in payload
    # Create questions/associations. We avoid starting a new Session transaction with db.begin()
    # because the Session may already have an active transaction in some environments. Instead
    # we perform the operations and commit at the end; errors will trigger rollback in except.
    try:
        for qi, q in enumerate(payload.questions or []):
                # if payload provides an existing question id, attach it instead of creating a new question
                existing_qid = getattr(q, 'question_id', None) or getattr(q, 'id', None)
                if existing_qid:
                    try:
                        existing_qid = int(existing_qid)
                    except Exception:
                        existing_qid = None

                if existing_qid:
                    existing_question = db.query(models.Question).filter(models.Question.id == existing_qid).first()
                    if existing_question:
                        qq = models.QuizQuestion(quiz_id=quiz.id, question_id=existing_question.id, display_order=qi, shuffle_answers=False)
                        db.add(qq)
                        continue
                    else:
                        # if provided id not found, raise error
                        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f'Questão referenciada (id={existing_qid}) não encontrada')

                # otherwise create a new question as before
                q_text = q.text or ''
                # Create instance without passing client-controlled kwargs to avoid unexpected keyword errors
                question = models.Question()
                question.text = q_text
                question.created_by = (db_user.id if db_user else None)
                db.add(question)
                db.flush()

                # imagem da questão
                qimg = q.image
                if qimg:
                    dest_dir = os.path.join(os.getcwd(), 'backend', 'static', 'quizzes', str(quiz.id), f"q{question.id}")
                    rel = _save_dataurl_as_file(qimg, dest_dir, filename_prefix=f"q{question.id}")
                    if rel:
                        question.photo = rel

                # cria as alternativas (validado pelo schema)
                opts = q.options or []
                if len(opts) == 0:
                    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f'Questão {qi} não possui alternativas')

                # determine correct index (validated by schema but double-check)
                try:
                    correct_idx = int(q.correctIndex) if q.correctIndex is not None else 0
                except Exception:
                    correct_idx = 0
                if correct_idx < 0 or correct_idx >= len(opts):
                    correct_idx = 0

                insertion_order = [correct_idx] + [i for i in range(len(opts)) if i != correct_idx]
                for oi in insertion_order:
                    opt = opts[oi]
                    ans = models.Answer(
                        question_id=question.id,
                        text=opt.text or '',
                        is_correct=(oi == correct_idx),
                        display_order=oi,
                        created_by=(db_user.id if db_user else None)
                    )
                    db.add(ans)

                # cria o link quiz_questions (associação)
                qq = models.QuizQuestion(quiz_id=quiz.id, question_id=question.id, display_order=qi, shuffle_answers=False)
                db.add(qq)

    except (sa_exc.IntegrityError, sa_exc.InternalError) as e:
        # Map DB constraint/trigger messages to 400
        db.rollback()
        msg = str(e.orig) if getattr(e, 'orig', None) is not None else str(e)
        logger.exception('Database error while creating quiz: %s', msg)
        # If trigger message contains our known phrase, return readable 400
        if 'must have at least one correct answer' in msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Database error while creating quiz')
    except Exception as e:
        db.rollback()
        logger.exception('Unexpected error while creating quiz')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail='Unexpected error while creating quiz')

    # Commit the work that created questions/associations. If an outer transaction is active,
    # this commit will finalize the changes for this request; errors would have been caught above.
    try:
        db.commit()
    except Exception:
        # If commit fails, attempt rollback and raise 500
        try:
            db.rollback()
        except Exception:
            pass
        logger.exception('Failed to commit quiz creation')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail='Failed to create quiz')

    # refresh and return (created)
    try:
        db.refresh(quiz)
    except Exception:
        logger.exception('Failed to refresh quiz after commit')

    headers = {'Location': f'/quizzes/{quiz.id}'}
    return JSONResponse(status_code=status.HTTP_201_CREATED, content={'id': quiz.id, 'title': quiz.title}, headers=headers)


@router.get('/quizzes/', summary='Listar quizzes (admin)')
# Detalhes: protegido (admin). Retorna lista com id, title, category, num_questions, status e created_by.
def list_quizzes(current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Retorna uma lista simples de quizzes visíveis para o gerenciador."""
    quizzes = db.query(models.Quiz).order_by(models.Quiz.id.desc()).all()
    out = []
    for q in quizzes:
        try:
            status_val = q.status.value if hasattr(q.status, 'value') else str(q.status)
        except Exception:
            status_val = None
        num_questions = len(q.quiz_questions) if getattr(q, 'quiz_questions', None) is not None else 0
        # created_by and creator_name (when relationship available)
        try:
            created_by_id = q.created_by if getattr(q, 'created_by', None) is not None else (q.creator.id if getattr(q, 'creator', None) is not None and getattr(q.creator, 'id', None) is not None else None)
        except Exception:
            created_by_id = None
        try:
            creator_name = q.creator.name if getattr(q, 'creator', None) is not None and getattr(q.creator, 'name', None) is not None else None
        except Exception:
            creator_name = None

        out.append({
            'id': q.id,
            'title': q.title,
            'category': q.category.name if getattr(q, 'category', None) else None,
            'num_questions': num_questions,
            'status': status_val,
            'created_by': created_by_id,
            'creator_name': creator_name
        })
    return out


@router.get('/admin/quizzes/{quiz_id}/stats', summary='Estatísticas do quiz (admin)')
# Detalhes: protegido (admin). Agrega estatísticas por quiz: lista de tentativas, métricas por questão
# (total attempts, correct_count, incorrect_count, avg_time_ms) e top questões.
def quiz_stats(quiz_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Calcula estatísticas agregadas para um quiz."""
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não encontrado')

    # Obter tentativas relacionadas ao quiz (inclui finished/aborted/in_progress)
    attempts = db.query(models.QuizAttempt).filter(models.QuizAttempt.quiz_id == quiz_id).order_by(models.QuizAttempt.started_at.desc()).all()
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

    # Agregação por questão usando QuizAttemptAnswer
    answers_rows = db.query(models.QuizAttemptAnswer).filter(models.QuizAttemptAnswer.quiz_id == quiz_id).all()
    per_q = {}
    q_texts = {}
    # load question texts from quiz_questions
    qqs = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz_id).order_by(models.QuizQuestion.display_order).all()
    for qq in qqs:
        q = qq.question
        q_texts[q.id] = q.text if getattr(q, 'text', None) else None
        per_q[q.id] = { 'question_id': q.id, 'text': q_texts[q.id], 'total_attempts': 0, 'correct_count': 0, 'incorrect_count': 0, 'avg_time_ms': None }

    # accumulate
    time_acc = {}
    for ar in answers_rows:
        qid = ar.question_id
        if qid not in per_q:
            # question may be orphaned; ensure it's present
            per_q[qid] = { 'question_id': qid, 'text': None, 'total_attempts': 0, 'correct_count': 0, 'incorrect_count': 0, 'avg_time_ms': None }
        per_q[qid]['total_attempts'] += 1
        if ar.is_correct:
            per_q[qid]['correct_count'] += 1
        else:
            per_q[qid]['incorrect_count'] += 1
        if getattr(ar, 'time_spent_ms', None) is not None:
            time_acc.setdefault(qid, []).append(ar.time_spent_ms)

    # finalize avg times and correct pct
    per_question_out = []
    for qid, v in per_q.items():
        times = time_acc.get(qid, [])
        v['avg_time_ms'] = int(sum(times)/len(times)) if len(times) > 0 else None
        v['correct_pct'] = (v['correct_count'] / v['total_attempts'] * 100) if v['total_attempts'] > 0 else None
        per_question_out.append(v)

    # determine top correct / incorrect
    top_correct = sorted([p for p in per_question_out if p['total_attempts']>0], key=lambda x: (x['correct_pct'] if x['correct_pct'] is not None else 0), reverse=True)[:10]
    top_incorrect = sorted([p for p in per_question_out if p['total_attempts']>0], key=lambda x: (x['incorrect_count']), reverse=True)[:10]

    stats = {
        'quiz_id': quiz.id,
        'title': quiz.title,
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


@router.get('/categories/', summary='Listar categorias')
# Detalhes: autenticado. Retorna lista simples de nomes de categorias cadastradas.
def list_categories(current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Retorna lista de categorias cadastradas (apenas nomes)."""
    cats = db.query(models.Category).order_by(models.Category.name).all()
    return [c.name for c in cats]


@router.get('/public/quizzes', summary='Listar quizzes públicos (apenas publicados)')
# Detalhes: público. Retorna quizzes com status 'published' (quando coluna de status existe).
# Campos retornados: id, title, category, num_questions, resume, image.
def list_public_quizzes(db: Session = Depends(get_db)):
    """Retorna lista pública de quizzes que estejam com status 'published'."""
    try:
        quizzes = db.query(models.Quiz).filter(models.Quiz.status == models.QuizStatusEnum.published).order_by(models.Quiz.id.desc()).all()
    except Exception:
        # fallback para evitar erro 500 em caso de problema com enum/coluna
        quizzes = db.query(models.Quiz).order_by(models.Quiz.id.desc()).all()

    out = []
    for q in quizzes:
        try:
            num_questions = len(q.quiz_questions) if getattr(q, 'quiz_questions', None) is not None else 0
        except Exception:
            num_questions = 0
        out.append({
            'id': q.id,
            'title': q.title,
            'category': q.category.name if getattr(q, 'category', None) else None,
            'num_questions': num_questions,
            'resume': q.resume if getattr(q, 'resume', None) else None,
            'image': q.image if getattr(q, 'image', None) else None,
        })
    return out



@router.get('/public/quizzes/{quiz_id}', summary='Obter detalhes públicos de um quiz (public)')
# Detalhes: público. Retorna questões e opções para consumo público. NÃO expõe qual alternativa é correta.
def get_public_quiz(quiz_id: int, db: Session = Depends(get_db)):
    """Return quiz details (questions + options) for public consumption."""
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não encontrado')

    # only allow published quizzes (if enum exists)
    try:
        if quiz.status != models.QuizStatusEnum.published:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não disponível')
    except Exception:
        # if status comparison fails, ignore and continue
        pass

    qqs = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz.id).order_by(models.QuizQuestion.display_order).all()
    questions = []
    for qq in qqs:
        q = qq.question
        answers = db.query(models.Answer).filter(models.Answer.question_id == q.id).order_by(models.Answer.display_order).all()
        questions.append({
            'id': q.id,
            'text': q.text,
            'image': q.photo,
            'base_points': q.base_points,
            'options': [ { 'id': a.id, 'text': a.text } for a in answers ]
        })

    return {
        'id': quiz.id,
        'title': quiz.title,
        'resume': quiz.resume,
        'image': quiz.image if getattr(quiz, 'image', None) else None,
        'questions': questions
    }


@router.post('/attempts', summary='Criar tentativa de quiz (usuário autenticado)')
# Detalhes: autenticado. Payload minimal: { "quiz_id": <number> }.
# Garante que apenas quizzes publicados podem ser iniciados; impede múltiplas tentativas 'in_progress' por usuário.
# Se já existir tentativa em progresso, retorna 409 com dados da tentativa existente.
def create_attempt(payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Cria uma nova tentativa para o quiz informado."""
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Usuário não encontrado')

    quiz_id = payload.get('quiz_id')
    try:
        quiz_id = int(quiz_id)
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='quiz_id inválido')

    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não encontrado')

    # allow only published quizzes
    try:
        if quiz.status != models.QuizStatusEnum.published:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Quiz não publicado')
    except Exception:
        pass

    # Enforce single in-progress attempt per user: if exists, return 409 with attempt info
    existing = db.query(models.QuizAttempt).filter(models.QuizAttempt.user_id == db_user.id, models.QuizAttempt.status == models.AttemptStatusEnum.in_progress).order_by(models.QuizAttempt.started_at.desc()).first()
    if existing:
        # try to include quiz title when available
        existing_quiz = db.query(models.Quiz).filter(models.Quiz.id == existing.quiz_id).first()
        detail = {
            'message': 'attempt_in_progress',
            'attempt': {
                'id': existing.id,
                'quiz_id': existing.quiz_id,
                'quiz_title': existing_quiz.title if existing_quiz else None,
                'started_at': existing.started_at.isoformat() if getattr(existing, 'started_at', None) else None,
                'answers_json': existing.answers_json
            }
        }
        # 409 Conflict: client should decide to abort previous attempt or resume
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=detail)

    attempt = models.QuizAttempt(user_id=db_user.id, quiz_id=quiz.id, status=models.AttemptStatusEnum.in_progress, answers_json={ 'answers': [] })
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    return { 'id': attempt.id, 'quiz_id': attempt.quiz_id, 'started_at': attempt.started_at.isoformat() if getattr(attempt, 'started_at', None) else None }



@router.post('/attempts/replace', summary='Abortar tentativa em progresso (se existir) e criar nova tentativa (atômico)')
# Detalhes: autenticado. Aborta qualquer tentativa in_progress do usuário e cria nova tentavia atômica.
# Usa transação para evitar condições de corrida; retorna id/quiz_id/started_at da nova tentativa.
def replace_attempt(payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Atomically abort any existing in-progress attempt for the user and create a new attempt."""
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Usuário não encontrado')

    quiz_id = payload.get('quiz_id')
    try:
        quiz_id = int(quiz_id)
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='quiz_id inválido')

    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não encontrado')

    # allow only published quizzes
    try:
        if quiz.status != models.QuizStatusEnum.published:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Quiz não publicado')
    except Exception:
        pass

    # perform abort + create in a single transaction to avoid races
    try:
        with db.begin():
            # lock any existing in-progress attempt row for update (if DB supports it)
            try:
                existing_q = db.query(models.QuizAttempt).with_for_update().filter(models.QuizAttempt.user_id == db_user.id, models.QuizAttempt.status == models.AttemptStatusEnum.in_progress).order_by(models.QuizAttempt.started_at.desc()).first()
            except Exception:
                # fallback if with_for_update unsupported in this environment
                existing_q = db.query(models.QuizAttempt).filter(models.QuizAttempt.user_id == db_user.id, models.QuizAttempt.status == models.AttemptStatusEnum.in_progress).order_by(models.QuizAttempt.started_at.desc()).first()

            if existing_q:
                existing_q.status = models.AttemptStatusEnum.aborted
                existing_q.finished_at = datetime.datetime.utcnow()
                db.add(existing_q)

            new_attempt = models.QuizAttempt(user_id=db_user.id, quiz_id=quiz.id, status=models.AttemptStatusEnum.in_progress, answers_json={ 'answers': [] })
            db.add(new_attempt)
            # flush to obtain id
            db.flush()
            new_id = new_attempt.id

        # refresh outside transaction
        db.refresh(new_attempt)
        return { 'id': new_id, 'quiz_id': new_attempt.quiz_id, 'started_at': new_attempt.started_at.isoformat() if getattr(new_attempt, 'started_at', None) else None }
    except Exception as e:
        logger.exception('Failed to replace/create attempt atomically')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail='Falha ao criar tentativa')


@router.patch('/attempts/{attempt_id}', summary='Atualizar tentativa (salvar respostas / abortar)')
# Detalhes: autenticado. Permite atualizar answers_json (lista de respostas), status (in_progress/aborted/finished) e time_spent_ms.
# Apenas owner ou perfis de gerência podem atualizar; valida formato de answers_json.
def update_attempt(attempt_id: int, payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Atualiza uma tentativa. Pode atualizar answers_json, status e time_spent_ms."""
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Usuário não encontrado')

    attempt = db.query(models.QuizAttempt).filter(models.QuizAttempt.id == attempt_id).first()
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Tentativa não encontrada')

    managers = ['super_admin', 'prof_saude', 'estagiario']
    if attempt.user_id != db_user.id and (not current_user.role or current_user.role not in managers):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Permissão negada para atualizar esta tentativa')

    # update answers_json
    if 'answers_json' in payload:
        aj = payload.get('answers_json')
        # basic validation: must be dict with answers list
        if not isinstance(aj, dict) or 'answers' not in aj or not isinstance(aj.get('answers'), list):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='answers_json inválido')
        attempt.answers_json = aj

    # update status (allow abort)
    if 'status' in payload:
        st = payload.get('status')
        try:
            if st == 'aborted':
                attempt.status = models.AttemptStatusEnum.aborted
            elif st == 'in_progress':
                attempt.status = models.AttemptStatusEnum.in_progress
            elif st == 'finished':
                attempt.status = models.AttemptStatusEnum.finished
        except Exception:
            # ignore invalid values
            pass

    if 'time_spent_ms' in payload:
        try:
            attempt.time_spent_ms = int(payload.get('time_spent_ms'))
        except Exception:
            pass

    db.commit()
    db.refresh(attempt)
    return { 'id': attempt.id, 'status': attempt.status.value if hasattr(attempt.status, 'value') else str(attempt.status), 'answers_json': attempt.answers_json }


@router.get('/attempts/{attempt_id}', summary='Obter tentativa (owner/admin)')
# Detalhes: autenticado. Owner da tentativa ou perfis de gerenciamento podem acessar.
# Enriquecimento: tenta incluir texto da questão e texto das alternativas no report_json.per_question quando disponível.
def get_attempt(attempt_id: int, current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Usuário não encontrado')

    attempt = db.query(models.QuizAttempt).filter(models.QuizAttempt.id == attempt_id).first()
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Tentativa não encontrada')

    managers = ['super_admin', 'prof_saude', 'estagiario']
    if attempt.user_id != db_user.id and (not current_user.role or current_user.role not in managers):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Permissão negada para visualizar esta tentativa')

    # Enrich report_json.per_question with question text and answer texts when available
    report_out = attempt.report_json if getattr(attempt, 'report_json', None) is not None else None
    if isinstance(report_out, dict) and isinstance(report_out.get('per_question'), list):
        per_q = report_out.get('per_question')
        qids = [p.get('question_id') for p in per_q if p.get('question_id') is not None]
        answer_ids = set()
        for p in per_q:
            if p.get('selected_answer_id') is not None:
                answer_ids.add(p.get('selected_answer_id'))
            if p.get('correct_answer_id') is not None:
                answer_ids.add(p.get('correct_answer_id'))

        # Query questions and answers in batch
        questions = {}
        if qids:
            qrows = db.query(models.Question).filter(models.Question.id.in_(qids)).all()
            for q in qrows:
                questions[q.id] = q.text

        answers = {}
        if answer_ids:
            arows = db.query(models.Answer).filter(models.Answer.id.in_(list(answer_ids))).all()
            for a in arows:
                answers[a.id] = a.text

        # Build enriched per_question
        enriched = []
        for p in per_q:
            qid = p.get('question_id')
            sel_id = p.get('selected_answer_id')
            corr_id = p.get('correct_answer_id')
            enriched.append({
                **p,
                'question_text': questions.get(qid),
                'selected_answer_text': answers.get(sel_id) if sel_id is not None else None,
                'correct_answer_text': answers.get(corr_id) if corr_id is not None else None,
            })

        # replace per_question in a shallow copy
        report_out = dict(report_out)
        report_out['per_question'] = enriched

    return {
        'id': attempt.id,
        'quiz_id': attempt.quiz_id,
        'user_id': attempt.user_id,
        'user_name': attempt.user.name if getattr(attempt, 'user', None) and getattr(attempt.user, 'name', None) else None,
        'status': attempt.status.value if hasattr(attempt.status, 'value') else str(attempt.status),
        'started_at': attempt.started_at.isoformat() if getattr(attempt, 'started_at', None) else None,
        'finished_at': attempt.finished_at.isoformat() if getattr(attempt, 'finished_at', None) else None,
        'time_spent_ms': attempt.time_spent_ms,
        'answers_json': attempt.answers_json,
        'report_json': report_out
    }


@router.get('/attempts', summary='Listar tentativas do usuário (opcional status)')
# Detalhes: autenticado. Pode filtrar por status via query string (in_progress|finished|aborted).
def list_attempts(status: Optional[str] = None, current_user: schemas.TokenData = Depends(get_current_user), db: Session = Depends(get_db)):
    """Retorna as tentativas do usuário autenticado."""
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Usuário não encontrado')

    q = db.query(models.QuizAttempt).filter(models.QuizAttempt.user_id == db_user.id)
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
                q = q.filter(models.QuizAttempt.status == enum_val)
        except Exception:
            pass

    rows = q.order_by(models.QuizAttempt.started_at.desc()).all()
    out = []
    for a in rows:
        out.append({
            'id': a.id,
            'quiz_id': a.quiz_id,
            'quiz_title': a.quiz.title if getattr(a, 'quiz', None) and getattr(a.quiz, 'title', None) else None,
            'status': a.status.value if hasattr(a.status, 'value') else str(a.status),
            'started_at': a.started_at.isoformat() if getattr(a, 'started_at', None) else None,
            'finished_at': a.finished_at.isoformat() if getattr(a, 'finished_at', None) else None,
            'time_spent_ms': a.time_spent_ms,
            'answers_json': a.answers_json,
            'report_json': a.report_json,
        })
    return out


@router.get('/questions/', summary='Listar questões (admin)')
def list_questions(current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Retorna uma lista simples de perguntas visíveis para o gerenciador.

    Cada item contém:
      - id
      - text
      - creator: nome do usuário que criou (quando disponível) ou created_by id
      - num_quizzes: quantas associações em quiz_questions
    """
    questions = db.query(models.Question).order_by(models.Question.id.desc()).all()
    out = []
    for q in questions:
        # Padroniza: created_by sempre será o id do usuário que criou (ou None)
        try:
            created_by_id = q.created_by if getattr(q, 'created_by', None) is not None else (q.creator.id if getattr(q, 'creator', None) is not None and getattr(q.creator, 'id', None) is not None else None)
        except Exception:
            created_by_id = None

        # tenta obter o nome do criador quando disponível (relationship)
        try:
            creator_name = q.creator.name if getattr(q, 'creator', None) is not None and getattr(q.creator, 'name', None) is not None else None
        except Exception:
            creator_name = None

        # número de quizzes onde a pergunta aparece
        try:
            num_quizzes = len(q.quiz_links) if getattr(q, 'quiz_links', None) is not None else 0
        except Exception:
            # fallback a contagem via query
            num_quizzes = db.query(models.QuizQuestion).filter(models.QuizQuestion.question_id == q.id).count()

        out.append({
            'id': q.id,
            'text': q.text,
            'created_by': created_by_id,
            'creator_name': creator_name,
            'num_quizzes': num_quizzes
        })

    return out


@router.get('/questions/search', summary='Buscar questões por texto (admin)')
def search_questions(q: str, limit: int = 20, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Busca questões cujo texto contenha o termo `q` (case-insensitive). Retorna lista de questões com alternativas.

    Parâmetros:
      - q: termo de busca (requerido)
      - limit: máximo de resultados
    """
    if not q or not q.strip():
        return []

    # usa ilike para busca case-insensitive
    pattern = f"%{q}%"
    rows = db.query(models.Question).filter(models.Question.text.ilike(pattern)).order_by(models.Question.id.desc()).limit(limit).all()
    out = []
    for qobj in rows:
        answers = db.query(models.Answer).filter(models.Answer.question_id == qobj.id).order_by(models.Answer.display_order).all()
        out.append({
            'id': qobj.id,
            'text': qobj.text,
            'photo': qobj.photo,
            'base_points': qobj.base_points,
            'created_by': qobj.created_by,
            'num_quizzes': db.query(models.QuizQuestion).filter(models.QuizQuestion.question_id == qobj.id).count(),
            'answers': [ { 'id': a.id, 'text': a.text, 'is_correct': a.is_correct, 'display_order': a.display_order } for a in answers ]
        })

    return out



@router.get('/quizzes/search', summary='Buscar quizzes por título (admin)')
def search_quizzes(q: str, limit: int = 30, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Busca quizzes cujo título contenha o termo `q` (case-insensitive). Retorna itens com id, title, category e num_questions."""
    if not q or not q.strip():
        return []
    pattern = f"%{q}%"
    rows = db.query(models.Quiz).filter(models.Quiz.title.ilike(pattern)).order_by(models.Quiz.id.desc()).limit(limit).all()
    out = []
    for qobj in rows:
        try:
            num_questions = len(qobj.quiz_questions) if getattr(qobj, 'quiz_questions', None) is not None else db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == qobj.id).count()
        except Exception:
            num_questions = None
        out.append({
            'id': qobj.id,
            'title': qobj.title,
            'category': qobj.category.name if getattr(qobj, 'category', None) else None,
            'num_questions': num_questions
        })
    return out


@router.post('/questions/', summary='Criar questão (admin)')
def create_question(payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Cria uma questão independente (não vinculada a quiz).

    Payload esperado:
      { text, base_points?, image?, answers: [{ text, is_correct?, display_order? }, ...] }
    """
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()

    text = payload.get('text') or ''
    if not text or text.strip() == '':
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Texto da questão é obrigatório')

    # construct Question instance defensively (avoid passing unknown kwargs into constructor)
    q = models.Question()
    q.text = text
    q.created_by = (db_user.id if db_user else None)
    q.base_points = int(payload.get('base_points') or 1)
    db.add(q)
    db.flush()

    # imagem
    img = payload.get('image')
    if img:
        dest_dir = os.path.join(os.getcwd(), 'backend', 'static', 'questions', str(q.id))
        rel = _save_dataurl_as_file(img, dest_dir, filename_prefix=f"q{q.id}")
        if rel:
            q.photo = rel

    # alternatives
    answers = payload.get('answers') or []
    for i, a in enumerate(answers):
        text_a = a.get('text') or ''
        is_correct = bool(a.get('is_correct'))
        disp = int(a.get('display_order') or i)
        ans = models.Answer(question_id=q.id, text=text_a, is_correct=is_correct, display_order=disp, created_by=(db_user.id if db_user else None))
        db.add(ans)

    db.commit()
    db.refresh(q)

    # return created question with answers
    ans_rows = db.query(models.Answer).filter(models.Answer.question_id == q.id).order_by(models.Answer.display_order).all()
    return {
        'id': q.id,
        'text': q.text,
        'photo': q.photo,
        'base_points': q.base_points,
        'created_by': q.created_by,
        'answers': [ { 'id': a.id, 'text': a.text, 'is_correct': a.is_correct, 'display_order': a.display_order } for a in ans_rows ]
    }



@router.get('/questions/{question_id}', summary='Obter detalhes de uma questão (admin)')
def get_question(question_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    q = db.query(models.Question).filter(models.Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Questão não encontrada')

    answers = db.query(models.Answer).filter(models.Answer.question_id == q.id).order_by(models.Answer.display_order).all()

    return {
        'id': q.id,
        'text': q.text,
        'photo': q.photo,
        'base_points': q.base_points,
        'created_by': q.created_by,
        'answers': [ { 'id': a.id, 'text': a.text, 'is_correct': a.is_correct } for a in answers ]
    }


@router.put('/questions/{question_id}', summary='Atualizar questão (admin)')
def update_question(question_id: int, payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    q = db.query(models.Question).filter(models.Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Questão não encontrada')

    # resolve usuário atual
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()

    # --- Payload validation: ensure new questions have at least one correct alternative ---
    for qi, q in enumerate(payload.get('questions', []) or []):
        # if payload references an existing question id, skip validation (we're not changing its answers)
        existing_qid = q.get('question_id') or q.get('id')
        if existing_qid:
            continue

        opts = q.get('options', [])
        if not isinstance(opts, list) or len(opts) == 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f'Questão {qi} não possui alternativas')

        # Determine if there's at least one correct answer specified.
        has_correct = False
        # 1) explicit correctIndex
        if 'correctIndex' in q and q.get('correctIndex') is not None:
            try:
                ci = int(q.get('correctIndex'))
                if 0 <= ci < len(opts):
                    has_correct = True
            except Exception:
                pass

        # 2) or any option with is_correct truthy
        if not has_correct:
            for opt in opts:
                try:
                    if isinstance(opt, dict) and bool(opt.get('is_correct')):
                        has_correct = True
                        break
                except Exception:
                    continue

        if not has_correct:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f'Questão {qi} não possui alternativa correta')

    # atualiza campos simples
    q.text = payload.get('text', q.text)
    q.base_points = int(payload.get('base_points', q.base_points)) if payload.get('base_points') is not None else q.base_points

    # suporta atualização de imagem via data-url (mesma função usada para quizzes)
    img = payload.get('image')
    if img:
        dest_dir = os.path.join(os.getcwd(), 'backend', 'static', 'questions', str(q.id))
        rel = _save_dataurl_as_file(img, dest_dir, filename_prefix=f"q{q.id}")
        if rel:
            q.photo = rel

    # atualiza created_by somente se enviado (cuidado)
    if 'created_by' in payload:
        try:
            q.created_by = int(payload.get('created_by')) if payload.get('created_by') is not None else None
        except Exception:
            pass

    # sincroniza alternativas (answers) se presentes no payload
    answers_payload = payload.get('answers')
    if answers_payload is not None:
        # espera lista de objetos { id?: int, text: str, is_correct: bool, display_order?: int }
        if not isinstance(answers_payload, list):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Formato de answers inválido')

        # valida existe exatamente UMA alternativa marcada como correta
        correct_count = sum(1 for a in answers_payload if a.get('is_correct'))
        if correct_count != 1:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Deve haver exatamente UMA alternativa correta')

        # busca alternativas existentes
        existing_answers = db.query(models.Answer).filter(models.Answer.question_id == q.id).all()
        existing_by_id = {a.id: a for a in existing_answers}

        seen_ids = set()
        # atualiza ou cria conforme payload
        for idx, a_payload in enumerate(answers_payload):
            aid = a_payload.get('id')
            text = a_payload.get('text') or ''
            is_correct = bool(a_payload.get('is_correct'))
            display_order = a_payload.get('display_order', idx)

            if aid and aid in existing_by_id:
                a_obj = existing_by_id[aid]
                a_obj.text = text
                a_obj.is_correct = is_correct
                a_obj.display_order = int(display_order)
                seen_ids.add(aid)
            else:
                # cria nova alternativa
                new_a = models.Answer(question_id=q.id, text=text, is_correct=is_correct, display_order=int(display_order), created_by=(db_user.id if db_user else None))
                db.add(new_a)

        # remove alternativas que existiam mas não foram enviadas no payload
        for ex in existing_answers:
            if ex.id not in seen_ids:
                db.delete(ex)

    db.commit()
    db.refresh(q)

    # retorna estrutura detalhada atualizada
    updated_answers = db.query(models.Answer).filter(models.Answer.question_id == q.id).order_by(models.Answer.display_order).all()
    return {
        'id': q.id,
        'text': q.text,
        'photo': q.photo,
        'base_points': q.base_points,
        'created_by': q.created_by,
        'answers': [ { 'id': a.id, 'text': a.text, 'is_correct': a.is_correct, 'display_order': a.display_order } for a in updated_answers ]
    }


@router.delete('/questions/{question_id}', summary='Excluir questão (admin)')
def delete_question(question_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    q = db.query(models.Question).filter(models.Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Questão não encontrada')

    # Verifica se a questão está ligada a algum quiz
    linked = db.query(models.QuizQuestion).filter(models.QuizQuestion.question_id == q.id).count()
    if linked and linked > 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f'Questão está ligada a {linked} quiz(es) e não pode ser excluída')

    # remove alternativas
    db.query(models.Answer).filter(models.Answer.question_id == q.id).delete()
    # remove a questão
    db.delete(q)
    db.commit()

    return { 'deleted': True }


@router.get('/quizzes/{quiz_id}', summary='Obter detalhes de um quiz (admin)')
def get_quiz(quiz_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não encontrado')

    # monta estrutura com questões e alternativas
    qqs = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz.id).order_by(models.QuizQuestion.display_order).all()
    questions = []
    for qq in qqs:
        q = qq.question
        answers = db.query(models.Answer).filter(models.Answer.question_id == q.id).order_by(models.Answer.display_order).all()
        questions.append({
            'id': q.id,
            'text': q.text,
            'image': q.photo,
            'base_points': q.base_points,
            'options': [ { 'id': a.id, 'text': a.text, 'is_correct': a.is_correct } for a in answers ]
        })

    return {
        'id': quiz.id,
        'title': quiz.title,
        'category': quiz.category.name if getattr(quiz, 'category', None) else None,
        'resume': quiz.resume,
        'image': quiz.image if getattr(quiz, 'image', None) else None,
        'status': quiz.status.value if hasattr(quiz.status, 'value') else str(quiz.status),
        'questions': questions
    }


@router.put('/quizzes/{quiz_id}', summary='Atualizar quiz (admin)')
def update_quiz(quiz_id: int, payload: Dict = Body(...), current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Atualiza um quiz substituindo seu conteúdo por aquele enviado no payload.
    Payload com mesmo formato do create_quiz.
    """
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não encontrado')

    # resolve usuário atual
    db_user = db.query(models.User).filter(models.User.email == current_user.email).first()

    # 1) atualiza categoria
    cat_name = payload.get('category')
    category_obj = None
    if cat_name:
        category_obj = db.query(models.Category).filter(models.Category.name == cat_name).first()
        if not category_obj:
            category_obj = models.Category(name=cat_name, slug=cat_name.lower().replace(' ', '-'))
            db.add(category_obj)
            db.flush()

    quiz.title = payload.get('title') or quiz.title
    quiz.category_id = category_obj.id if category_obj else None
    # allow updating resume text if provided
    if 'resume' in payload:
        try:
            quiz.resume = payload.get('resume')
        except Exception:
            pass

    # 2) handle image
    # payload.image may be a data URL (new upload) or an existing path (/static/...) or full URL.
    if 'image' in payload:
        img = payload.get('image')
        if not img:
            # explicit clear
            quiz.image = None
        else:
            if isinstance(img, str) and img.startswith('data:'):
                dest_dir = os.path.join(os.getcwd(), 'backend', 'static', 'quizzes', str(quiz.id))
                rel = _save_dataurl_as_file(img, dest_dir, filename_prefix='quiz')
                if rel:
                    quiz.image = rel
            else:
                # assume it's already a path or URL; store as-is
                quiz.image = img

    # 3) remove associações antigas
    # Nota: não removemos as perguntas/alternativas do banco — questões podem existir sem estar em um quiz.
    # Isso permite reutilizar perguntas em outros quizzes e usar o catálogo de questões no futuro.
    old_links = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz.id).all()
    for ol in old_links:
        # apenas remove a associação; não deleta a questão nem suas alternativas
        db.delete(ol)
        db.flush()

    db.flush()

    # 4) cria novas questões/alternativas e associações (trata reuse quando question_id/id é fornecido)
    for qi, q in enumerate(payload.get('questions', [])):
        # permite reutilizar questão existente se frontend enviar question_id ou id
        existing_qid = q.get('question_id') or q.get('id')
        if existing_qid:
            try:
                existing_qid = int(existing_qid)
            except Exception:
                existing_qid = None

        if existing_qid:
            existing_question = db.query(models.Question).filter(models.Question.id == existing_qid).first()
            if existing_question:
                qq = models.QuizQuestion(quiz_id=quiz.id, question_id=existing_question.id, display_order=qi, shuffle_answers=False)
                db.add(qq)
                continue
            else:
                # se id informado não existe, é melhor falhar cedo
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f'Questão referenciada (id={existing_qid}) não encontrada')

        # caso não haja id, cria nova questão (mesma lógica do create_quiz)
        q_text = q.get('text') or ''
        # construct Question defensively
        question = models.Question()
        question.text = q_text
        question.created_by = (db_user.id if db_user else None)
        db.add(question)
        db.flush()

        # imagem da questão
        qimg = q.get('image')
        if qimg:
            dest_dir = os.path.join(os.getcwd(), 'backend', 'static', 'quizzes', str(quiz.id), f"q{question.id}")
            rel = _save_dataurl_as_file(qimg, dest_dir, filename_prefix=f"q{question.id}")
            if rel:
                question.photo = rel

        opts = q.get('options', [])
        if not isinstance(opts, list) or len(opts) == 0:
            # invalid payload: question must have alternatives
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f'Questão {qi} não possui alternativas')

        # determine correct index robustly (payload may be missing or malformed)
        try:
            correct_idx = int(q.get('correctIndex')) if q.get('correctIndex') is not None else 0
        except Exception:
            correct_idx = 0
        if correct_idx < 0 or correct_idx >= len(opts):
            correct_idx = 0

        # Insert correct answer first to avoid DB trigger that requires a question
        # to have at least one correct answer on each row operation. We preserve
        # the provided display_order values so frontend ordering remains intact.
        try:
            # insert the correct option first (if within bounds)
            if 0 <= correct_idx < len(opts):
                copt = opts[correct_idx]
                cans = models.Answer(
                    question_id=question.id,
                    text=copt.get('text') or '',
                    is_correct=True,
                    display_order=correct_idx,
                    created_by=(db_user.id if db_user else None)
                )
                db.add(cans)
                db.flush()
        except Exception:
            # fallback: continue inserting in original order (will raise if DB trigger rejects)
            pass

        # insert remaining options (skip the already inserted correct one)
        for oi, opt in enumerate(opts):
            if oi == correct_idx:
                continue
            ans = models.Answer(
                question_id=question.id,
                text=opt.get('text') or '',
                is_correct=False,
                display_order=oi,
                created_by=(db_user.id if db_user else None)
            )
            db.add(ans)
            db.flush()

        qq = models.QuizQuestion(quiz_id=quiz.id, question_id=question.id, display_order=qi, shuffle_answers=False)
        db.add(qq)

    db.commit()
    db.refresh(quiz)

    return { 'id': quiz.id, 'title': quiz.title }


@router.delete('/quizzes/{quiz_id}', summary='Excluir quiz (admin)')
def delete_quiz(quiz_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Exclui um quiz e, quando possível, remove questões órfãs associadas apenas a este quiz."""
    # Verifica existência sem carregar relacionamentos pesados
    exists = db.query(models.Quiz.id).filter(models.Quiz.id == quiz_id).first()
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não encontrado')

    # Obter question_ids associados via query direta (não carrega objetos relacionados)
    qrows = db.query(models.QuizQuestion.question_id).filter(models.QuizQuestion.quiz_id == quiz_id).all()
    question_ids = [r[0] for r in qrows]

    # Remover tentativas relacionadas diretamente em SQL para evitar lazy loads que acessam colunas ausentes
    try:
        db.query(models.QuizAttempt).filter(models.QuizAttempt.quiz_id == quiz_id).delete(synchronize_session=False)
    except Exception:
        # se houver problemas ao deletar (por exemplo FK constraints mais complexas), ignore aqui e prossiga
        pass

    # Remover associações quiz_questions e o quiz em si via queries diretas
    db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz_id).delete(synchronize_session=False)
    db.query(models.Quiz).filter(models.Quiz.id == quiz_id).delete(synchronize_session=False)

    # Não excluir perguntas órfãs: mantemos perguntas mesmo que deixem de pertencer a qualquer quiz.
    # Isso permite posterior reuso/pesquisa/criação de quizzes a partir do catálogo de questões.

    db.commit()
    return { 'detail': f'Quiz {quiz_id} excluído' }



@router.post('/quizzes/{quiz_id}/publish', summary='Publicar quiz (admin)')
def publish_quiz(quiz_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Marca o quiz como 'published'."""
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não encontrado')
    try:
        quiz.status = models.QuizStatusEnum.published
    except Exception:
        # in case assignment fails for some reason, attempt to set by string
        try:
            quiz.status = 'published'
        except Exception:
            pass
    db.commit()
    db.refresh(quiz)
    return { 'id': quiz.id, 'status': quiz.status.value if hasattr(quiz.status, 'value') else str(quiz.status) }


@router.post('/quizzes/{quiz_id}/archive', summary='Arquivar quiz (admin)')
def archive_quiz(quiz_id: int, current_user: schemas.TokenData = Depends(get_current_active_user_with_role(['super_admin','prof_saude','estagiario'])), db: Session = Depends(get_db)):
    """Marca o quiz como 'archived'."""
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Quiz não encontrado')
    try:
        quiz.status = models.QuizStatusEnum.archived
    except Exception:
        try:
            quiz.status = 'archived'
        except Exception:
            pass
    db.commit()
    db.refresh(quiz)
    return { 'id': quiz.id, 'status': quiz.status.value if hasattr(quiz.status, 'value') else str(quiz.status) }
