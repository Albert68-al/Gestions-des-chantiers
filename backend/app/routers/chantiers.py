from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select
from ..database import get_session
from ..models import Chantier, User, UserRole
from ..schemas import ChantierCreate, ChantierRead, ChantierUpdate
from ..auth import get_current_active_user

router = APIRouter(
    prefix="/chantiers",
    tags=["Chantiers"],
    responses={404: {"detail": "Not found"}},
)

@router.post("/", response_model=ChantierRead)
def create_chantier(
    chantier: ChantierCreate, 
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    db_chantier = Chantier.model_validate(chantier)
    session.add(db_chantier)
    session.commit()
    session.refresh(db_chantier)
    return db_chantier

@router.get("/", response_model=List[ChantierRead])
def read_chantiers(
    skip: int = 0, 
    limit: int = 100, 
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    chantiers = session.exec(select(Chantier).offset(skip).limit(limit)).all()
    return chantiers

@router.get("/{chantier_id}", response_model=ChantierRead)
def read_chantier(
    chantier_id: int, 
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    chantier = session.get(Chantier, chantier_id)
    if not chantier:
        raise HTTPException(status_code=404, detail="Chantier not found")
    return chantier

@router.patch("/{chantier_id}", response_model=ChantierRead)
def update_chantier(
    chantier_id: int,
    chantier_update: ChantierUpdate,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")

    db_chantier = session.get(Chantier, chantier_id)
    if not db_chantier:
        raise HTTPException(status_code=404, detail="Chantier not found")
        
    chantier_data = chantier_update.model_dump(exclude_unset=True)
    for key, value in chantier_data.items():
        setattr(db_chantier, key, value)
        
    session.add(db_chantier)
    session.commit()
    session.refresh(db_chantier)
    return db_chantier

@router.delete("/{chantier_id}")
def delete_chantier(
    chantier_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_chantier = session.get(Chantier, chantier_id)
    if not db_chantier:
        raise HTTPException(status_code=404, detail="Chantier not found")
    
    session.delete(db_chantier)
    session.commit()
    return {"message": "Chantier deleted successfully"}
