from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel
from .models import UserRole, ChantierStatus, TacheStatus, MaterielEtat

# --- Token ---
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# --- User ---
class UserCreate(BaseModel):
    email: str
    nom: str
    password: str
    role: UserRole = UserRole.OUVRIER

class UserRead(BaseModel):
    id: int
    email: str
    nom: str
    role: UserRole
    photo_profil: Optional[str] = None
    is_active: bool

class UserUpdate(BaseModel):
    nom: Optional[str] = None
    email: Optional[str] = None
    role: Optional[UserRole] = None
    password: Optional[str] = None

# --- Chantier ---
class ChantierCreate(BaseModel):
    nom: str
    localisation: str
    date_debut: datetime
    date_fin: Optional[datetime] = None
    budget_total: float
    statut: ChantierStatus = ChantierStatus.PLANIFIE

class ChantierRead(ChantierCreate):
    id: int
    progression: int
    # Relations could be added here if needed, e.g. list of tasks

class ChantierUpdate(BaseModel):
    nom: Optional[str] = None
    localisation: Optional[str] = None
    statut: Optional[ChantierStatus] = None
    progression: Optional[int] = None
    budget_total: Optional[float] = None

# --- Tache ---
class TacheCreate(BaseModel):
    titre: str
    description: Optional[str] = None
    date_debut: Optional[datetime] = None
    date_fin: Optional[datetime] = None
    chantier_id: int
    utilisateur_id: Optional[int] = None

class TacheRead(TacheCreate):
    id: int
    statut: TacheStatus

class TacheUpdate(BaseModel):
    titre: Optional[str] = None
    statut: Optional[TacheStatus] = None
    utilisateur_id: Optional[int] = None

# --- Rapport ---
class RapportUpdate(BaseModel):
    contenu: Optional[str] = None

# --- Password Change ---
class PasswordChange(BaseModel):
    current_password: str
    new_password: str

# --- User Profile Update ---
class UserProfileUpdate(BaseModel):
    nom: Optional[str] = None
    email: Optional[str] = None
    photo_profil: Optional[str] = None

# --- Activity Log ---
class ActivityLogRead(BaseModel):
    id: int
    action: str
    entity_type: str
    entity_id: int
    timestamp: datetime
    user_id: int
