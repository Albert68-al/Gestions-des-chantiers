from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from ..database import get_session
from ..models import Tache, User, UserRole
from ..schemas import TacheCreate, TacheRead, TacheUpdate
from ..auth import get_current_active_user

router = APIRouter(
    prefix="/taches",
    tags=["Taches"],
    responses={404: {"detail": "Not found"}},
)

@router.post("/", response_model=TacheRead)
def create_tache(
    tache: TacheCreate, 
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
         # Or maybe Ouvrier can create tasks? Depends on rules. Keeping strict for now.
        raise HTTPException(status_code=403, detail="Not authorized")
        
    db_tache = Tache.model_validate(tache)
    session.add(db_tache)
    session.commit()
    session.refresh(db_tache)
    return db_tache

@router.get("/", response_model=List[TacheRead])
def read_taches(
    skip: int = 0, 
    limit: int = 100, 
    chantier_id: int = None,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    query = select(Tache)
    if chantier_id:
        query = query.where(Tache.chantier_id == chantier_id)
        
    taches = session.exec(query.offset(skip).limit(limit)).all()
    return taches

@router.patch("/{tache_id}", response_model=TacheRead)
def update_tache(
    tache_id: int,
    tache_update: TacheUpdate,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    db_tache = session.get(Tache, tache_id)
    if not db_tache:
        raise HTTPException(status_code=404, detail="Task not found")

    # Determine permissions
    # Admin/Chef can update everything
    # Ouvrier can only update status if assigned? (Simplifying to allow any update for now if logged in, or restrict)
    if current_user.role == UserRole.OUVRIER and db_tache.utilisateur_id != current_user.id:
         raise HTTPException(status_code=403, detail="Not authorized to modify this task")

    tache_data = tache_update.model_dump(exclude_unset=True)
    for key, value in tache_data.items():
        setattr(db_tache, key, value)
        
    session.add(db_tache)
    session.commit()
    session.refresh(db_tache)
    return db_tache

@router.delete("/{tache_id}")
def delete_tache(
    tache_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    db_tache = session.get(Tache, tache_id)
    if not db_tache:
        raise HTTPException(status_code=404, detail="Task not found")
        
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF] and db_tache.utilisateur_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    session.delete(db_tache)
    session.commit()
    return {"message": "Task deleted successfully"}
