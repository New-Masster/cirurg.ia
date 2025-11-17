# Instruções Gerais — Visão Rápida para Desenvolvedores

Resumo curto: este arquivo é um guia prático para desenvolvedores novos no projeto. Apresenta a organização do repositório, tópicos principais a serem expandidos e explicações objetivas sobre conceitos essenciais: como as questões se relacionam com quizzes e como o token de autenticação funciona no backend/frontend.

## Instruções Iniciais

Siga estes passos para criar o banco de dados localmente e aplicar as migrações iniciais (tabelas + triggers).

1. Crie o banco de dados (como usuário do sistema que tenha permissão de superuser no Postgres):

```bash
# Exemplo: criar banco e usuário localmente (ajuste nomes/senhas conforme necessário)
createdb cirurgia_db
# ou, se precisar criar o usuário/role e senha:
# createuser -P admin
```

2. Configure a variável de ambiente `DB_URL` apontando para sua instância Postgres:

```bash
export DB_URL="postgresql://admin:admin@localhost:5432/cirurgia_db"
```

3. Rode o script de criação de tabelas (este script cria tabelas, índices e constraints e insere um usuário `super_admin`):

```bash
psql "$DB_URL" -v ON_ERROR_STOP=1 -f backend/migrations/001_create_tables.sql
```

4. Rode o script de triggers (recomenda-se executar como superuser ou como owner das tabelas,
   caso contrário alguns triggers poderão ser ignorados com NOTICE — isso é intencional e não
   falha a execução):

```bash
psql "$DB_URL" -v ON_ERROR_STOP=1 -f backend/migrations/002_create_triggers.sql
```

5. Verificações rápidas pós-migração:

```sql
-- listar tabelas
\dt

-- verificar se o super_admin foi criado
SELECT id, email, matricula, role FROM users WHERE email = 'admin@cirurgia.com';

-- listar triggers associados (ex.: tabela trials)
SELECT tgname FROM pg_trigger WHERE tgrelid = 'trials'::regclass;
```

Observações:
- A criação dos triggers pode precisar de privilégios (ser owner da tabela ou superuser). Se os triggers forem ignorados por falta de privilégios, execute somente o `002_create_triggers.sql` como um usuário com privilégios adequados.
- Os scripts são idempotentes e seguros para reexecução: objetos já existentes são ignorados e triggers/funções são criadas apenas se não existirem.

1) Organização de diretórios (onde procurar o código)

- `backend/` — API FastAPI
  - `backend/models.py` → modelos SQLAlchemy (User, Quiz, Question, QuizQuestion, Answer, etc.).
  - `backend/routers/` → endpoints (ex.: `router_quiz.py` trata criação/edição/listagem de quizzes e questions).
  - `backend/auth.py` → geração/validação de tokens (JWT) e lógica de revogação simples.
  - `backend/static/` → arquivos servidos (imagens de avatares, fotos de questões/quizzes).
  - `backend/migrations/` → scripts SQL para schema e migrações.

- `frontend-web/` — aplicação web (React)
  - `frontend-web/src/sections/` → páginas/visões administrativas (QuizzesSection, QuestionsSection, etc.).
  - `frontend-web/src/components/` → componentes reutilizáveis (modais, tabelas).
  - `frontend-web/src/config.js` → base URL da API (`API_BASE_URL`).

- `frontend-mobile/` — app móvel (Expo/React Native)
  - telas em `frontend-mobile/app/` e lógica em `frontend-mobile/src/` (autenticação, telas de quiz, etc.).

- `tests/`, `slides/`, docs e arquivos auxiliares estão na raiz e ajudam em validação e apresentação.

2) Tópicos principais (estrutura deste documento)

- Quizzes
  - Questões (subtópico: relação many-to-many com quizzes, payloads e comportamento de edição)
- Informações gerais
  - Autenticação e tokens (tempo de vida, criação e validação)
  - Arquivos estáticos
  - Convenções e campos importantes (ex.: `created_by`)

3) Quizzes — Questões (explicação técnica)

- Relacionamento: Questions ↔ Quizzes é many-to-many.
  - Implementação: tabela associativa `quiz_questions` (modelo `QuizQuestion`) armazena `quiz_id`, `question_id` e campos por-associação como `display_order` e `shuffle_answers`.
  - Isso permite reutilizar uma mesma `Question` em vários `Quiz` sem duplicar conteúdo.

- Onde ver: `backend/models.py` (procure `Quiz`, `Question`, `QuizQuestion`) e `backend/routers/router_quiz.py` para endpoints de listagem/criação/edição.

- Payloads comuns usados pelo frontend ao criar/editar quizzes:
  - Reusar questão existente: { "question_id": 123 }
  - Criar questão nova inline: { "text": "...", "options": [{"text":"..."}, ...], "correctIndex": 0 }

- Comportamento de edição no editor de quiz (ponto importante):
  - Se uma questão foi adicionada ao quiz por `question_id` (ou seja, veio do catálogo), e o usuário a edita dentro do editor de quiz, o frontend NÃO altera a `Question` original no catálogo.
  - Ao salvar, se a questão original foi alterada, o fluxo cria uma nova `Question` com as alterações e associa essa nova instância ao `Quiz` (mantendo a questão original inalterada para outros quizzes).
  - Motivo: evitar efeitos colaterais — uma edição feita num quiz não deve alterar todas as outras instâncias que usam a mesma questão sem intenção explícita.

4) Informações Gerais — Token de autenticação (breve explicação técnica)

- Onde está a lógica:
  - `backend/auth.py` contém a criação (`create_access_token`) e validação (`get_current_user`) de tokens JWT.

- Geração do token:
  - `create_access_token(data, expires_delta=None)` adiciona o claim `exp` e codifica o JWT usando `SECRET_KEY` e `ALGORITHM` (variáveis de ambiente).
  - Valor padrão no código: `ACCESS_TOKEN_EXPIRE_MINUTES = 30` → tokens de acesso expiram em 30 minutos por padrão.

- Validação do token:
  - Dependência `get_current_user` (usada nas rotas protegidas) decodifica o JWT, verifica `sub` (email) e `role` e retorna um objeto com esses dados para uso nas rotas.
  - Se o token estiver expirado, inválido ou revogado, a dependência gera 401 Unauthorized.

- Revogação: existe um dicionário em memória `revoked_tokens` que guarda tokens revogados e seus timestamps de expiração; quando um token está nesse conjunto, o backend rejeita seu uso.

- Onde o frontend usa o token:
  - O frontend (web e mobile) lê o token e o envia no cabeçalho `Authorization: Bearer <token>` (o web usa `localStorage.getItem('userToken')`).

5) Convenções e campos importantes (resumo rápido)

- `created_by` em `Question`, `Quiz`, `Answer` armazena `users.id` (quando disponível).
- Em listagens, o backend pode expor o `creator_name` (campo montado) para facilitar exibição no frontend.
- Relações importantes: `Question.creator`, `Quiz.creator` (ver `models.py`) e normalmente usam `lazy='joined'` para evitar N+1 em listagens.

6) Próximos tópicos a serem adicionados (esqueleto para expansão)

- Exemplos de payloads (create/update) para quizzes e questions.
- Diagrama ER simplificado mostrando `users`, `quizzes`, `questions`, `quiz_questions`, `answers`.
- Processo de deploy / variáveis de ambiente essenciais (ex.: SECRET_KEY, ALGORITHM, ENABLE_SQL_CREATE_ALL).

---

Arquivo: `INSTRUCTIONS_GENERAL.md` — ponto de partida conciso para desenvolvedores. Posso expandir as próximas seções com exemplos, payloads e diagramas conforme desejar.
# Instruções Gerais

Este arquivo reúne informações gerais sobre o funcionamento do sistema de quizzes e pequenas convenções úteis para desenvolvedores e mantenedores do projeto.

## Informações gerais

- Estrutura dos dados: existe um catálogo de `questions` (questões reutilizáveis) e entidades `quizzes` que podem referenciar essas questões via associações (`quiz_questions`).
- Ao editar um quiz e alterar uma questão que veio do catálogo (adicionada por `question_id`), o frontend cria uma cópia da questão e associa a cópia ao quiz — a questão original no catálogo não é alterada. Se quiser alterar a questão original para refletir em todos os quizzes, use o fluxo de edição de questões (endpoints de `questions`).
- Arquivos estáticos (imagens de avatares/questões/quizzes) são servidos via `/static` (o backend monta o diretório `backend/static`).

## Autenticação e tokens (tempo de vida e funcionamento)

Este tópico descreve como o token de autenticação é utilizado pelo frontend/backend e informações importantes sobre seu tempo de validade e comportamento.

- Local de armazenamento (frontend): o token JWT é armazenado no localStorage do navegador com a chave `userToken`. O frontend recupera o token usando `localStorage.getItem('userToken')` e o inclui no cabeçalho `Authorization: Bearer <token>` nas requisições protegidas.

- Fluxo básico de autenticação:
  1. O usuário faz login enviando credenciais para o endpoint de autenticação (ex.: `/auth/login`), que retorna um token JWT (e possivelmente dados do usuário).
  2. O frontend guarda o token em `localStorage` e o usa em chamadas subsequentes adicionando o cabeçalho `Authorization: Bearer <token>`.
  3. No backend, as dependências (FastAPI) validam o token em cada rota protegida, extraem os dados do token (email, role, etc.) e resolvem o usuário correspondente no banco quando necessário.


# Instruções de Uso

Este arquivo documenta como utilizar e entender os principais tópicos do sistema. Está organizado em tópicos principais; cada tópico contém subtópicos com detalhes operacionais e links para onde procurar a lógica no código.

## 1 Quizzes

Este tópico descreve como funcionam os quizzes e inclui um subtópico com informações sobre questões.

### 1.1 Questões

- As questões são armazenadas no catálogo (`questions`) e podem ser reutilizadas por vários quizzes.
- Ao criar ou editar um quiz, o payload de `questions` aceita dois formatos por item:
  - `{ "question_id": <id> }` — refere-se a uma questão já existente no catálogo; o backend criará apenas a associação (`quiz_questions`) e NÃO criará uma nova `Question`.
  - `{ "text": ..., "options": [...], "correctIndex": ... }` — define uma nova questão que será criada e associada ao quiz.

#### Importante: comportamento ao editar questões dentro do fluxo de edição de quiz

- Quando você edita um quiz no editor de quizzes e modifica o conteúdo de uma questão que veio do catálogo (ou seja, a questão foi adicionada ao quiz via `question_id`), o frontend NÃO atualiza a questão original no catálogo. Em vez disso, ao salvar, o sistema irá criar uma nova `Question` com as alterações e associá-la ao quiz. A questão original permanecerá inalterada e continuará vinculada a outros quizzes que a utilizem.

- Racional: manter a separação entre catálogo e instâncias de quiz evita efeitos colaterais indesejados — uma edição feita durante a edição de um quiz não deve alterar automaticamente todas as outras instâncias onde a questão é usada.

- Se a intenção for editar a questão original para que a mudança seja refletida em todos os quizzes que a utilizam, edite a questão diretamente usando o endpoint/fluxo de edição de questões (`PUT /questions/{id}`) ou a interface de gerenciamento de perguntas.

#### Recomendações para o frontend

- Ao exibir uma questão proveniente do catálogo no editor de quiz, mostre um aviso claro ao usuário informando que editar esta questão criará uma cópia.
- Se o usuário não quiser criar uma cópia, ele deve usar o editor de questões para alterar a questão original.

## 2) Informações Gerais

Este tópico reúne informações transversais ao sistema: autenticação, tokens, arquivos estáticos e convenções rápidas.

### 2.1) Autenticação e tokens (tempo de vida e funcionamento)

Segue uma explicação mais detalhada e técnica sobre o tempo de vida do token e seu funcionamento no backend atual.

- Onde o token é armazenado (frontend):
  - O frontend persiste o token JWT no `localStorage` do navegador sob a chave `userToken` e, antes de cada chamada protegida, anexa o cabeçalho `Authorization: Bearer <token>` (veja uso em `frontend-web/src/*`).

- Como o token é gerado (backend):
  - A emissão do token ocorre via função `create_access_token` em `backend/auth.py`.
  - Por padrão, o tempo de expiração do token de acesso está definido em `ACCESS_TOKEN_EXPIRE_MINUTES = 30` (30 minutos).
  - A função `create_access_token` adiciona o claim padrão `exp` com a data/hora de expiração.
  - O token carrega, além do `exp`, informações importantes como `sub` (usado para o email do usuário) e `role`.

Exemplo (resumo do comportamento):

```python
# backend/auth.py
ACCESS_TOKEN_EXPIRE_MINUTES = 30  # minutos

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta if expires_delta else timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt
```

- Como o token é validado (backend):
  - A dependência `get_current_user` (em `backend/auth.py`) decodifica o token com `jose.jwt.decode(...)` usando `SECRET_KEY` e `ALGORITHM` (ambos fornecidos via variáveis de ambiente).
  - A função valida a presença de `sub` e `role` no payload e retorna um objeto `TokenData` (com email e role) para uso nas rotas.
  - Se o token estiver expirado, inválido ou for revogado, a função levanta 401 Unauthorized.

- Token revogado / logout:
  - Existe um dicionário em memória `revoked_tokens` que armazena tokens revogados e seus timestamps de expiração.
  - Quando um token está nessa lista, qualquer tentativa de usá-lo resultará em 401 (token revogado).
  - Observação: esse armazenamento em memória é volátil e não é adequado para ambientes com múltiplas instâncias; recomendamos usar Redis ou outro armazenamento compartilhado para gerenciar tokens revogados em produção.

- Boas práticas e recomendações:
  - Se a segurança for crítica, considere ter um par de tokens: `access_token` (curta duração, ex.: 15–30min) e `refresh_token` (longa duração, renovável via endpoint seguro). O refresh token pode ser armazenado em cookie HttpOnly para reduzir exposição a XSS.
  - Garanta que `SECRET_KEY` seja forte e esteja definida via variável de ambiente em produção.
  - Use HTTPS em produção sempre que trocar tokens.
  - Centralize o tratamento de respostas 401/403 no frontend (axios interceptors) para forçar logout/refresh quando apropriado.

### 2.2) Arquivos estáticos

- O backend monta `backend/static` em `/static` para servir arquivos como imagens de avatares, fotos de questões/quizzes, etc. Garanta permissões corretas no diretório e backups quando necessário.

### 2.3) Convenções rápidas

- Campos `created_by` nas tabelas de `questions`, `quizzes`, `answers` armazenam o `users.id` (Integer) quando disponível. O backend pode expor um campo adicional `creator_name` (string) nas listagens para facilitar a exibição.
- Relações no ORM: `Question.creator` e `Quiz.creator` usam `lazy='joined'` no projeto atual para evitar N+1 nas listagens.

## Onde procurar a lógica no código

- Endpoints e lógica de quizzes/questões: `backend/routers/router_quiz.py`
- Modelos e relações: `backend/models.py`
- Autenticação e geração de tokens: `backend/auth.py`
- Frontend: `frontend-web/src/sections/*` e outros arquivos que usam `localStorage.getItem('userToken')`

---

Arquivo atualizado conforme sua solicitação: mantive o conteúdo das instruções de quizzes (incluindo subtópicos sobre questões) e adicionei um tópico separado “Informações Gerais” com detalhes sobre o token, expiração e recomendações.
