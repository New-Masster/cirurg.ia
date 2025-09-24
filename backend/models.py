import enum
from sqlalchemy import Column, Integer, String, Enum, DateTime
import datetime
from .database import Base

# Cria um tipo Enum para as roles (papéis) dos usuários
class RoleEnum(enum.Enum):
    common = "common"
    admin = "admin"
    super_admin = "super_admin"

# Define o modelo da tabela de usuários no banco de dados
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), nullable=False, default=RoleEnum.common)
    reset_code = Column(String, nullable=True)
    reset_code_expiry = Column(DateTime, nullable=True)