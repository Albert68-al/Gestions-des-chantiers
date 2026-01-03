from datetime import datetime
from typing import Optional, List
from sqlmodel import SQLModel, Field, Relationship
from enum import Enum

# --- Enums ---
class UserRole(str, Enum):
    ADMIN = "admin"
    CHEF = "chef_chantier"
    OUVRIER = "ouvrier"

class ChantierStatus(str, Enum):
    PLANIFIE = "planifie"
    EN_COURS = "en_cours"
    TERMINE = "termine"
    SUSPENDU = "suspendu"

class TacheStatus(str, Enum):
    A_FAIRE = "a_faire"
    EN_COURS = "en_cours"
    TERMINEE = "terminee"
    BLOQUEE = "bloquee"

class MaterielEtat(str, Enum):
    NEUF = "neuf"
    BON = "bon"
    USAGE = "usage"
    EN_PANNE = "en_panne"

# --- Models ---

class UserBase(SQLModel):
    email: str = Field(unique=True, index=True)
    nom: str
    role: UserRole = Field(default=UserRole.OUVRIER)
    photo_profil: Optional[str] = None
    is_active: bool = True

class User(UserBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    hashed_password: str

    taches: List["Tache"] = Relationship(back_populates="assignee")

class ChantierBase(SQLModel):
    nom: str
    localisation: str
    date_debut: datetime
    date_fin: Optional[datetime] = None
    statut: ChantierStatus = Field(default=ChantierStatus.PLANIFIE)
    budget_total: float
    progression: int = Field(default=0, ge=0, le=100)

class Chantier(ChantierBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    taches: List["Tache"] = Relationship(back_populates="chantier")
    materiels: List["Materiel"] = Relationship(back_populates="chantier")
    depenses: List["Depense"] = Relationship(back_populates="chantier")
    rapports: List["Rapport"] = Relationship(back_populates="chantier")

class TacheBase(SQLModel):
    titre: str
    description: Optional[str] = None
    statut: TacheStatus = Field(default=TacheStatus.A_FAIRE)
    date_debut: Optional[datetime] = None
    date_fin: Optional[datetime] = None
    chantier_id: Optional[int] = Field(default=None, foreign_key="chantier.id")
    utilisateur_id: Optional[int] = Field(default=None, foreign_key="user.id")

class Tache(TacheBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    chantier: Optional[Chantier] = Relationship(back_populates="taches")
    assignee: Optional[User] = Relationship(back_populates="taches")

class MaterielBase(SQLModel):
    nom: str
    type: str
    etat: MaterielEtat = Field(default=MaterielEtat.BON)
    chantier_id: Optional[int] = Field(default=None, foreign_key="chantier.id")

class Materiel(MaterielBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    chantier: Optional[Chantier] = Relationship(back_populates="materiels")

import enum

class DepenseCategorie(str, enum.Enum):
    MATERIAUX = "Matériaux"
    MAIN_OEUVRE = "Main d'œuvre"
    EQUIPEMENT = "Équipement"
    PERMIS = "Permis"
    AUTRES = "Autres"

class DepenseBase(SQLModel):
    montant: float
    description: str
    categorie: DepenseCategorie = Field(default=DepenseCategorie.AUTRES)
    date: datetime = Field(default_factory=datetime.utcnow)
    chantier_id: Optional[int] = Field(default=None, foreign_key="chantier.id")

class Depense(DepenseBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    chantier: Optional[Chantier] = Relationship(back_populates="depenses")

class RapportBase(SQLModel):
    contenu: str
    date: datetime = Field(default_factory=datetime.utcnow)
    chantier_id: Optional[int] = Field(default=None, foreign_key="chantier.id")

class Rapport(RapportBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    chantier: Optional[Chantier] = Relationship(back_populates="rapports")
    photos: List["Photo"] = Relationship(back_populates="rapport")

class PhotoBase(SQLModel):
    url: str
    date: datetime = Field(default_factory=datetime.utcnow)
    rapport_id: Optional[int] = Field(default=None, foreign_key="rapport.id")

class Photo(PhotoBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    rapport: Optional[Rapport] = Relationship(back_populates="photos")

# Activity Log - Track user navigation and actions
class ActivityLogBase(SQLModel):
    action: str  # "viewed", "created", "updated", "deleted"
    entity_type: str  # "chantier", "tache", "materiel", "depense", "rapport"
    entity_id: int
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    user_id: int = Field(foreign_key="user.id")
    details: Optional[str] = None  # Additional context

class ActivityLog(ActivityLogBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
