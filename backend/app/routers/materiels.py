from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from ..database import get_session
from ..models import Materiel, User, UserRole
from ..auth import get_current_active_user
from pydantic import BaseModel

# Schemas
class MaterielCreate(BaseModel):
    nom: str
    type: str
    chantier_id: int

class MaterielRead(MaterielCreate):
    id: int
    etat: str

class MaterielUpdate(BaseModel):
    nom: str | None = None
    type: str | None = None
    etat: str | None = None

router = APIRouter(
    prefix="/materiels",
    tags=["Materiels"],
)

@router.post("/", response_model=MaterielRead)
def create_materiel(
    materiel: MaterielCreate,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_materiel = Materiel.model_validate(materiel)
    session.add(db_materiel)
    session.commit()
    session.refresh(db_materiel)
    return db_materiel

@router.get("/chantier/{chantier_id}", response_model=List[MaterielRead])
def read_materiels_by_chantier(
    chantier_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    materiels = session.exec(
        select(Materiel).where(Materiel.chantier_id == chantier_id)
    ).all()
    return materiels

@router.patch("/{materiel_id}", response_model=MaterielRead)
def update_materiel(
    materiel_id: int,
    materiel_update: MaterielUpdate,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_materiel = session.get(Materiel, materiel_id)
    if not db_materiel:
        raise HTTPException(status_code=404, detail="Materiel not found")
    
    materiel_data = materiel_update.model_dump(exclude_unset=True)
    for key, value in materiel_data.items():
        setattr(db_materiel, key, value)
    
    session.add(db_materiel)
    session.commit()
    session.refresh(db_materiel)
    return db_materiel

@router.delete("/{materiel_id}")
def delete_materiel(
    materiel_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_materiel = session.get(Materiel, materiel_id)
    if not db_materiel:
        raise HTTPException(status_code=404, detail="Materiel not found")
    
    session.delete(db_materiel)
    session.commit()
    return {"message": "Materiel deleted successfully"}
