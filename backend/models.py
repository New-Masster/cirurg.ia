import enum
from sqlalchemy import Column, Integer, String, Enum, DateTime
from sqlalchemy import Text
import datetime
from .database import Base

# Cria um tipo Enum para as roles (papéis) dos usuários
class RoleEnum(enum.Enum):
    super_admin = "super_admin"
    prof_saude = "prof_saude"  # Profissional da Saúde
    estagiario = "estagiario"
    estudante = "estudante"

# Define o modelo da tabela de usuários no banco de dados
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    # Matrícula/identificador do usuário (opcional). Se a aplicação usar matrícula como identificador
    # podemos armazená-la aqui para validação em fluxos como recuperação de senha.
    matricula = Column(String, unique=True, index=True, nullable=True)
    name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), nullable=False, default=RoleEnum.estudante)
    reset_code = Column(String, nullable=True)
    reset_code_expiry = Column(DateTime, nullable=True)
    avatar = Column(Text, nullable=True)  # armazena o storage_key (s3 path) ou URL pública
    # Armazena o email do usuário que criou este usuário (opcional)
    created_by = Column(String, nullable=True, index=False)


 # Modelo para armazenar notificações internas do sistema
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    # Mensagem textual que descreve a notificação (curta)
    message = Column(Text, nullable=False)
    # Opcional: e-mail relacionado ao evento (não expor indiscriminadamente)
    related_email = Column(String, nullable=True)
    # Quem pode ver: 'admin' significa apenas quem tem acesso ao gerenciador (exceto estudante); 'all' poderia ser público
    visibility = Column(String, nullable=False, default='admin')  # 'admin' aqui representa todos exceto estudante
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    read_by = Column(Text, nullable=True)  # armazenar lista simples de emails que leram (csv) — simplificação
    # estado da solicitação: 'open' ou 'completed'
    status = Column(String, nullable=False, default='open')
    completed_by = Column(String, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    # payload para armazenar dados estruturados relacionados à notificação (JSON string)
    payload = Column(Text, nullable=True)