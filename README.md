# 📌 Cirurg.IA

**Cirurg.IA** é uma aplicação multiplataforma (Android, iOS e Web) que utiliza **Visão Computacional** e **Inteligência Artificial** para identificar instrumentos cirúrgicos a partir de imagens capturadas ou anexadas. A solução exibe **nome científico, nome popular e função**, além de oferecer **quizzes pedagógicos**, apoiando estudantes e profissionais da saúde.

---

## 🎯 Objetivo

Facilitar o ensino e aprendizado em saúde por meio de uma ferramenta digital inovadora, que combina **IA, usabilidade pedagógica e metodologias ativas** para promover a prática segura e interativa no reconhecimento de instrumentais cirúrgicos.

---

## ⚙️ Funcionalidades

- 📷 Upload de imagens via câmera ou galeria
- 🔍 Identificação automática de instrumentos cirúrgicas
- 🧾 Exibição de nome científico, popular e função do instrumento
- 📝 Quizzes interativos para fixação do conteúdo
- 📊 Histórico de desempenho e estatísticas de aprendizado
- 👤 Perfis de usuário (Aluno, Professor, Administrador)
- 🛡️ Controle de acesso com autenticação segura

---

## 🖥️ Tecnologias Utilizadas

- **Frontend Mobile:** React Native + Expo
- **Frontend Web:** React.js
- **Backend:** FastAPI
- **Banco de Dados:** PostgreSQL
- **Visão Computacional:** TensorFlow / PyTorch + OpenCV
- **Algoritmo utilizado:**
- **Autenticação:** JWT + Criptografia de Senhas
- **Infraestrutura:** Docker

---

## 🚀 Como Configurar o Ambiente Local

Siga os passos abaixo para clonar o projeto e configurar o ambiente de desenvolvimento em sua máquina.

### 📋 Pré-requisitos

Certifique-se de que os seguintes programas estão instalados em seu sistema:

- **Git**
- **Node.js (versão 14 ou superior)** e **npm**
- **PostgreSQL**
- **Python 3.9 — 3.11 (recomendado 3.11)**

Observação sobre o SDK de inferência:

- O pacote `inference-sdk` usado para comunicação direta com Roboflow tem compatibilidade limitada com versões recentes do Python (as versões atuais suportam até Python 3.11).
- O `backend/requirements.txt` já inclui um marcador que evita instalar o SDK em Python >= 3.13. Em ambientes com Python mais novo, o backend utiliza automaticamente o fallback HTTP (não requer o SDK).
- Se você deseja usar o SDK localmente, crie um ambiente virtual com Python 3.11 antes de instalar as dependências (veja exemplos abaixo).

### 💻 Configuração em Linux (Pop!\_OS)

1.  **Clone o repositório:**
    ```bash
    git clone https://github.com/New-Masster/cirurg.ia.git
    cd cirurgia-ia
    ```

2.  **Configure o banco de dados:**
    ```bash
    # Acesse o shell do PostgreSQL
    sudo -u postgres psql

    # Crie o usuário e o banco de dados (substitua 'sua_senha_segura')
    CREATE USER cirurgia_ia WITH PASSWORD 'sua_senha_segura';
    CREATE DATABASE cirurgia_db OWNER cirurgia_ia;

    # Saia do shell
    \q
    ```

3.  **Configure e rode o Backend (API):**
    ```bash
    # Crie e ative um ambiente virtual
    python -m venv venv
    source venv/bin/activate

    # Navegue para a pasta do backend
    cd backend

    # Instale as dependências
    pip install -r requirements.txt
    ```
    * No arquivo `.env`, ajuste a URL de conexão para o seu banco de dados: `DB_URL=postgresql://cirurgia_ia:sua_senha_segura@localhost:5432/cirurgia_db`
    * Copie `backend/.env.example` para `backend/.env` e preencha as variáveis sensíveis (não as commitando).
    * Rode o servidor em um terminal separado:
        ```bash
        uvicorn main:app --reload
        ```

4.  **Configure e rode o Frontend Web:**
    ```bash
    cd ../frontend-web
    npm install
    npm start
    ```

5.  **Configure e rode o Frontend Mobile:**
    ```bash
    cd ../frontend-mobile
    npm install
    npx expo start
    ```

### 💻 Configuração em Windows

1.  **Clone o repositório:**
    ```bash
    git clone https://github.com/New-Masster/cirurg.ia.git
    cd cirurgia-ia
    ```

2.  **Configure o banco de dados:**
    * Use o **`pgAdmin`** (instalado com o PostgreSQL) para criar o usuário `cirurgia_ia` e o banco de dados `cirurgia_db`.

3.  **Configure e rode o Backend (API):**
    * Abra o **Prompt de Comando** ou **PowerShell**.
    ```bash
    # Crie e ative um ambiente virtual
    python -m venv venv
    .\venv\Scripts\activate

    # Navegue para a pasta do backend
    cd backend

    # Instale as dependências
    pip install -r requirements.txt
    ```
    * No arquivo `.env`, ajuste a URL de conexão para o seu banco de dados: `DB_URL=postgresql://cirurgia_ia:sua_senha_segura@localhost:5432/cirurgia_db`
    * Rode o servidor em um terminal separado:
        ```bash
        uvicorn main:app --reload
        ```

4.  **Configure e rode o Frontend Web:**
    ```bash
    cd frontend-web
    npm install
    npm start
    ```

5.  **Configure e rode o Frontend Mobile:**
    ```bash
    cd frontend-mobile
    npm install
    npx expo start
    ```

# 📱 Execução em Dispositivos Móveis  
Para rodar em dispositivos móveis, utilize o **Expo Go**.  

---

# 📚 Público-Alvo  
- Estudantes de Medicina e Enfermagem  
- Professores da área da saúde  
- Profissionais interessados em treinamento contínuo  

---

# 🔒 Segurança  
- Autenticação com criptografia de credenciais  
- Controle de acesso por perfil (Aluno, Admin, SuperAdmin)  
- Conformidade com a **LGPD**  
- Armazenamento seguro de dados e imagens  

---

# 📈 Resultados Esperados  
- Acurácia superior a **90%** na identificação dos instrumentos 
- Aprendizado mais interativo e acessível  
- Redução de erros em práticas clínicas  
- Integração entre **saúde, tecnologia e educação**  

---

# 👨‍💻 Autores  

<table>
  <tr>
    <td align="center">
      <a >
        <img src="https://github.com/lessaconstant.png" width="100px;" alt="Lucas Lessa"/><br>
        <span style="font-size:18px; font-weight:bold;">Lucas Lessa</span>
      </a>
      <br/>
      <a href="https://github.com/lessaconstant">
        <img src="https://cdn-icons-png.flaticon.com/16/25/25231.png" width="16px" alt="GitHub"/> GitHub
      </a> | 
      <a href="https://www.linkedin.com/in/constant-lucas/">
        <img src="https://cdn-icons-png.flaticon.com/16/174/174857.png" width="16px" alt="LinkedIn"/> LinkedIn
      </a>
    </td>
    <td align="center">
      <a >
        <img src="https://github.com/New-Masster.png" width="100px;" alt="Rogério Oliveira"/><br>
        <span style="font-size:18px; font-weight:bold;">Rogério Oliveira</b></span>
      </a>
      <br/>
      <a href="https://github.com/New-Masster">
        <img src="https://cdn-icons-png.flaticon.com/16/25/25231.png" width="16px" alt="GitHub"/> GitHub
      </a> | 
      <a href="https://www.linkedin.com/in/rogério-oliveira-0b656339/">
        <img src="https://cdn-icons-png.flaticon.com/16/174/174857.png" width="16px" alt="LinkedIn"/> LinkedIn
      </a>
    </td>
  </tr>
</table>
