# Checklist de Produção - Backend CirurgIA

Este documento lista todas as verificações necessárias antes de colocar a aplicação em produção.

## ✅ Checklist de Segurança

### 🔐 Autenticação e Credenciais

- [ ] **Nova SECRET_KEY gerada**
  ```python
  # Gerar nova chave:
  python -c "import secrets; print(secrets.token_urlsafe(32))"
  ```
  - Nunca reutilizar chave de desenvolvimento
  - Mínimo 32 caracteres
  - Armazenar como variável de ambiente do servidor

- [ ] **Variáveis de ambiente configuradas no servidor**
  - DB_URL com credenciais seguras
  - SECRET_KEY única e forte
  - ROBOFLOW_API_KEY
  - ROBOFLOW_MODEL_ID
  - Arquivo `.env` NÃO deve estar no servidor (usar env vars do sistema)

- [ ] **Credenciais do banco atualizadas**
  - Usuário diferente do desenvolvimento
  - Senha forte e única
  - Acesso restrito apenas ao servidor da aplicação

### 🌐 CORS e Rede

- [ ] **CORS configurado com domínios específicos**
  ```python
  # Em main.py, alterar:
  allow_origins=[
      "https://cirurgia.seudominio.com",
      "https://www.cirurgia.seudominio.com"
  ]
  ```
  - NUNCA usar `allow_origins=["*"]` em produção

- [ ] **HTTPS/TLS configurado**
  - Certificado SSL válido
  - Redirecionamento HTTP → HTTPS
  - HSTS headers configurados

### 🗄️ Banco de Dados

- [ ] **Migrations aplicadas**
  - Todas as migrations SQL executadas na ordem
  - Backup do banco antes de migrations
  - Testar em ambiente de staging primeiro

- [ ] **ENABLE_SQL_CREATE_ALL=false**
  - Desabilitar create_all() automático
  - Usar apenas migrations SQL em produção

- [ ] **Backup configurado**
  - Backup automático diário
  - Teste de restore
  - Backup offsite/região diferente

### 📁 Arquivos Estáticos

- [ ] **Storage externo configurado**
  - AWS S3, Azure Blob, Google Cloud Storage, etc.
  - Não usar disco local para uploads
  - CDN configurada (opcional, recomendado)

- [ ] **Diretórios static/ vazios**
  - Apenas arquivos .gitkeep
  - Uploads redirecionados para storage externo

## ⚙️ Configuração da Aplicação

### 🚀 Servidor e Deploy

- [ ] **Workers configurados**
  ```bash
  # Usar múltiplos workers (recomendado: 2-4 x núcleos CPU)
  uvicorn backend.main:app --workers 4 --host 0.0.0.0 --port 8000
  ```

- [ ] **Process manager configurado**
  - Systemd, Supervisor, PM2, ou Docker
  - Auto-restart em caso de falha
  - Logs centralizados

- [ ] **Reverse proxy configurado**
  - Nginx ou Traefik
  - Rate limiting
  - Request size limits
  - Timeout adequados

### 📊 Monitoramento e Logs

- [ ] **Logging configurado**
  - Logs estruturados (JSON)
  - Rotação de logs
  - Nível INFO ou WARNING (não DEBUG)

- [ ] **Monitoramento de saúde**
  - Health check endpoint funcional (`GET /`)
  - Alertas de indisponibilidade
  - Monitoramento de recursos (CPU, RAM, disco)

- [ ] **APM configurado** (opcional, recomendado)
  - Sentry, DataDog, New Relic, etc.
  - Tracking de erros
  - Performance monitoring

### 🛡️ Proteções Adicionais

- [ ] **Rate limiting implementado**
  ```python
  # Adicionar ao requirements.txt:
  # slowapi ou fastapi-limiter
  ```
  - Proteção contra brute force
  - Limite de requisições por IP/usuário

- [ ] **Validação de entrada reforçada**
  - Schemas Pydantic configurados (✅ já implementado)
  - Sanitização de uploads
  - Validação de tipos de arquivo

- [ ] **Headers de segurança**
  - X-Frame-Options
  - X-Content-Type-Options
  - X-XSS-Protection
  - Content-Security-Policy

## 🧹 Limpeza e Otimização

### 📦 Código

- [ ] **Código de debug removido**
  - print() statements removidos
  - Comentários de debug removidos
  - Código não utilizado removido

- [ ] **__pycache__/ não versionado**
  - Verificar .gitignore
  - Limpar do repositório

- [ ] **Dependências atualizadas**
  ```bash
  pip list --outdated
  pip install --upgrade [package]
  ```

### 📚 Documentação

- [ ] **README.md atualizado**
  - Instruções de instalação
  - Variáveis de ambiente documentadas
  - Troubleshooting básico

- [ ] **API documentada**
  - Swagger/ReDoc acessível
  - Exemplos de requisições
  - Códigos de erro documentados

## 🧪 Testes

- [ ] **Testes executados**
  ```bash
  pytest backend/tests/
  ```
  - Todos os testes passando
  - Cobertura adequada (mínimo 70%)

- [ ] **Teste de carga realizado**
  - Ferramentas: locust, k6, Apache Bench
  - Identificar gargalos
  - Ajustar workers/recursos

- [ ] **Teste em staging**
  - Ambiente idêntico à produção
  - Dados de teste realistas
  - Fluxos críticos testados

## 📋 Pós-Deploy

- [ ] **Monitoramento ativo**
  - Primeiras 24h: monitoramento constante
  - Verificar logs de erro
  - Validar métricas de performance

- [ ] **Rollback preparado**
  - Plano de rollback documentado
  - Backup pré-deploy disponível
  - Capacidade de reverter rapidamente

- [ ] **Documentação de incidentes**
  - Runbook para problemas comuns
  - Contatos de emergência
  - Procedimentos de escalação

## 🎯 Checklist Rápido (Mínimo Essencial)

```
┌─────────────────────────────────────────┐
│ ANTES DE FAZER DEPLOY EM PRODUÇÃO:     │
├─────────────────────────────────────────┤
│ ✅ Nova SECRET_KEY gerada               │
│ ✅ CORS com domínios específicos        │
│ ✅ HTTPS configurado                    │
│ ✅ Migrations aplicadas                 │
│ ✅ ENABLE_SQL_CREATE_ALL=false          │
│ ✅ Storage externo configurado          │
│ ✅ .env não está no servidor            │
│ ✅ Backup configurado                   │
│ ✅ Rate limiting implementado           │
│ ✅ Monitoramento ativo                  │
└─────────────────────────────────────────┘
```

## 📞 Suporte

- Documentação completa: `/backend/README.md`
- API Docs: `https://seudominio.com/docs`
- Contato técnico: [adicionar contato]

---

**Última atualização**: 26 de novembro de 2025
