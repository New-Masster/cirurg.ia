---
# Cirurg.IA — Status do Projeto

**Objetivo:** Ferramenta multimodal (mobile + web + backend) para identificação de instrumentos cirúrgicos usando visão computacional e IA.

---
# Agenda

- Objetivos
- Progresso
- Principais arquivos alterados
- Bloqueadores e riscos
- Próximos passos
- Como rodar localmente
- Referências

---
## INTRODUÇÃO

- Apresente o problema
- Um pouco de dados
- A possível solução
- Seja claro, demonstrando a importância do seu trabalho

> [Dica] Ao criar, pode adicionar textos, mas sempre dê preferência por tópicos.

> [Dica] Evite criar textos com mais de 3 linhas.

---
## Objetivos

- Identificar instrumentos cirúrgicos por imagem
- Exibir nome científico/popular e função
- Oferecer quizzes pedagógicos
- Permitir autenticação e perfis de usuário

---
## Progresso

- Estrutura do monorepo organizada (frontend-mobile, frontend-web, backend)
- Tela de Quiz implementada com UI e animação
- Tipagem do store (Zustand) melhorada exportando `AuthState`
- Dependência `react-native-svg` alinhada com versão esperada pelo Expo
- Correção de bugs de rota e remoção de wrapper obsoleto

---
## Principais arquivos alterados

- `app/_layout.tsx` — Stack navigator e keys de rota
- `app/screens/QuizScreen.tsx` — implementação UI + animação
- `app/screens/InstrumentsScreen.tsx` — UI: busca e filtro
- `src/store/authStore.ts` — export `AuthState`, tipagem das callbacks
- `frontend-mobile/package.json` — pin de `react-native-svg: 15.12.1`

---
## Bloqueadores e riscos

- Resíduos de instalações podem criar pastas aninhadas (ex: `frontend-mobile/frontend-mobile`) e causar ConfigError no Expo
- Strings de rota antigas (PT) podem gerar warnings de navegação em tempo de execução
- Diferenças de versão entre dependências do Expo e pacotes nativos

---
## Próximos passos

- Limpar artefatos de instalação e reinstalar dependências
- Rodar Expo com cache limpo e validar navegação completa
- Centralizar `RootStackParamList` em arquivo de types compartilhado
- Escrever testes unitários básicos para store e páginas críticas

---
## Como rodar localmente (Windows - PowerShell)

```powershell
# frontend-mobile
cd frontend-mobile
npm install
npx expo start -c

# backend (em outro terminal)
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
 
---
## Metodologia e Desenvolvimento

### Visão geral

- Arquitetura modular: app móvel (Expo/React Native) + backend (FastAPI) + modelo de visão computacional (TensorFlow/PyTorch) + banco (Postgres).
- Desenvolvimento incremental: prototipação rápida no mobile, integração contínua com backend e validação do modelo com dados anotados.

### Stack por componente

- Frontend Mobile: Expo, React Native, TypeScript, expo-router
- Frontend Web: React, JavaScript
- Backend: Python, FastAPI, Uvicorn
- ML / CV: TensorFlow ou PyTorch, OpenCV para pré-processamento
- State Management: Zustand
- Persistência: PostgreSQL (imagens/metadados/usuários)
- Infra / DevOps: Docker (recomendado), CI (GitHub Actions sugerido)

### Diagrama de fluxo (simplificado)

```
[Mobile (Expo)] --(imagem)--> [Backend API - FastAPI] --(chamada inferência)--> [Modelo CV (TF/PyTorch)]
                                 |                                         |
                                 v                                         v
                        [Banco de Dados - Postgres]                  [Feedback / Quiz Module]
```

### Requisitos

- Requisitos de desenvolvimento:
  - Node.js 14+ e npm
  - Python 3.9+
  - Expo CLI
  - PostgreSQL local ou remoto
- Requisitos de hardware (treinamento/inferência):
  - Treinamento: GPU (NVIDIA) recomendado para acelerar treinamento de modelos
  - Inferência: pode ser on-device (modelos quantizados) ou via servidor com CPU/GPU

### Como integrar imagens, diagramas e vídeos

- Recomendo usar imagens: captura de tela do app (camera / resultado), amostra do dataset anotado e gráfico de acurácia/curva ROC.
- Vídeos: gravação curta (10–20s) mostrando captura no app e resultado instantâneo — converte bem para demo em slides.
- Ferramentas para gerar diagramas: draw.io, Lucidchart, Mermaid (para incluir no Markdown com renderizador apropriado).

### Observações de desenvolvimento

- Versionar datasets e modelos separadamente (ex.: DVC ou repositório de artefatos).
- Automatizar testes básicos (linters, tsc, execução mínima do backend) em CI.
- Planejar avaliação do modelo com conjunto de validação separado e métricas (precision/recall, F1, accuracy).


EXPO. Expo Documentation. Disponível em: <https://docs.expo.dev/>. Acesso em: 19 out. 2025.

REACT NATIVE. React Native documentation. Disponível em: <https://reactnative.dev/>. Acesso em: 19 out. 2025.

EXPO. Expo Router documentation. Disponível em: <https://expo.github.io/router/docs>. Acesso em: 19 out. 2025.

REACT NAVIGATION. React Navigation documentation. Disponível em: <https://reactnavigation.org/>. Acesso em: 19 out. 2025.

PMNDRS. Zustand. Disponível em: <https://github.com/pmndrs/zustand>. Acesso em: 19 out. 2025.

TIANGOLO, Sebastián. FastAPI. Disponível em: <https://fastapi.tiangolo.com/>. Acesso em: 19 out. 2025.

TENSORFLOW. TensorFlow. Disponível em: <https://www.tensorflow.org/>. Acesso em: 19 out. 2025.

PYTORCH. PyTorch. Disponível em: <https://pytorch.org/>. Acesso em: 19 out. 2025.

OPENCV. OpenCV. Disponível em: <https://opencv.org/>. Acesso em: 19 out. 2025.

AUTOR DESCONHECIDO. "Surgical Tool Detection in Robotic Assistance". Disponível em: <inserir URL>. Acesso em: 19 out. 2025.

AUTOR DESCONHECIDO. "Deep learning for instrument detection in surgical videos". Disponível em: <inserir URL>. Acesso em: 19 out. 2025.

NEW-MASSTER. Cirurg.IA. Repositório GitHub. Disponível em: <https://github.com/New-Masster/cirurg.ia>. Acesso em: 19 out. 2025.

CONSULTE: `LICENSE` e `README.md` no repositório para informações sobre licença e diretrizes.

---

*Slide gerado automaticamente — ajuste as referências específicas de artigos/papers conforme necessário.*

---
## Resultados Parciais

### Demonstrações (telas e vídeos)

- Screenshots sugeridas (colocar imagens em `slides/images/` e referenciar aqui):
  - `slides/images/home.png` — tela inicial / busca

![Home screenshot](slides/images/home.png)

  - `slides/images/camera.png` — captura via câmera e resultado da inferência

![Camera screenshot](slides/images/camera.png)

  - `slides/images/quiz.png` — tela do quiz

![Quiz screenshot](slides/images/quiz.png)
- Vídeo demo (recomendado): `slides/videos/demo_app.mp4` — gravação de 10–20s mostrando captura e resposta em tempo real.

### Recursos já desenvolvidos

- Fluxo de autenticação (login, cadastro)
- Tela de identificação por imagem (camera + upload)
- Tela de Quiz com UI e animação (animação do anel)
- Padronização de nomes de screens e correção de rota
- Tipagem do store (export `AuthState`) e ajustes TypeScript
- Dependência `react-native-svg` alinhada com Expo

### Recursos pendentes

- Ajustes finais na navegação e remoção de strings antigas (checagem completa)
- Integração definitiva do modelo treinado (deploy do endpoint de inferência)
- Validação do modelo com conjunto de teste e métricas públicas
- Versionamento de datasets (DVC) e automação de CI/CD
- Testes automatizados (unitários e integração)

### Observações para a demo

- Para incluir as telas na apresentação, coloque os arquivos em `slides/images/` e use a sintaxe `![alt](slides/images/home.png)`.
- Para vídeo, prefira MP4 otimizado (H.264) e inclua no HTML do reveal.js ou link local.

