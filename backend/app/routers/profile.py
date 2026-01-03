from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from ..database import get_session
from ..models import User, UserRole, ActivityLog
from ..auth import get_current_active_user, get_password_hash, verify_password
from ..schemas import UserProfileUpdate, PasswordChange, ActivityLogRead
from datetime import datetime

router = APIRouter(
    prefix="/profile",
    tags=["Profile"],
)

@router.get("/me")
def get_my_profile(current_user: User = Depends(get_current_active_user)):
    """Get current user's profile information"""
    return {
        "id": current_user.id,
        "email": current_user.email,
        "nom": current_user.nom,
        "role": current_user.role,
        "photo_profil": current_user.photo_profil,
        "is_active": current_user.is_active
    }

@router.patch("/me")
def update_my_profile(
    profile_data: UserProfileUpdate,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """Update current user's profile information"""
    db_user = session.get(User, current_user.id)
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    update_data = profile_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_user, key, value)
    
    session.add(db_user)
    session.commit()
    session.refresh(db_user)
    
    # Log activity
    log_activity(session, current_user.id, "updated", "profile", current_user.id, "Updated profile")
    
    return {
        "id": db_user.id,
        "email": db_user.email,
        "nom": db_user.nom,
        "role": db_user.role,
        "photo_profil": db_user.photo_profil,
        "is_active": db_user.is_active
    }

@router.post("/change-password")
def change_password(
    password_data: PasswordChange,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """Change current user's password"""
    db_user = session.get(User, current_user.id)
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Verify current password
    if not verify_password(password_data.current_password, db_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    
    # Update to new password
    db_user.hashed_password = get_password_hash(password_data.new_password)
    session.add(db_user)
    session.commit()
    
    # Log activity
    log_activity(session, current_user.id, "updated", "password", current_user.id, "Changed password")
    
    return {"message": "Password changed successfully"}

@router.get("/activity", response_model=List[ActivityLogRead])
def get_my_activity(
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """Get current user's activity history"""
    statement = select(ActivityLog).where(
        ActivityLog.user_id == current_user.id
    ).order_by(ActivityLog.timestamp.desc()).offset(skip).limit(limit)
    
    activities = session.exec(statement).all()
    return activities

@router.post("/activity")
def log_user_activity(
    action: str,
    entity_type: str,
    entity_id: int,
    details: str = None,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """Log a user activity (navigation, view, etc.)"""
    log_activity(session, current_user.id, action, entity_type, entity_id, details)
    return {"message": "Activity logged"}

def log_activity(
    session: Session, 
    user_id: int, 
    action: str, 
    entity_type: str, 
    entity_id: int, 
    details: str = None
):
    """Helper function to log activity"""
    activity = ActivityLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
        timestamp=datetime.utcnow()
    )
    session.add(activity)
    session.commit()
