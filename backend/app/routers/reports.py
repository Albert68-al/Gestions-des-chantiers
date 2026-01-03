from typing import List
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlmodel import Session, select
from ..database import get_session
from ..models import Rapport, Photo, User, UserRole, Chantier
from ..auth import get_current_active_user
from pydantic import BaseModel
from datetime import datetime
import pandas as pd
import io

# Schemas locally for now, or could be in schemas.py
class PhotoCreate(BaseModel):
    url: str

class RapportCreate(BaseModel):
    contenu: str
    chantier_id: int
    photos: List[str] = [] # List of URLs

class RapportRead(BaseModel):
    id: int
    contenu: str
    date: datetime
    photos: List[dict] # Simplified

router = APIRouter(
    prefix="/rapports",
    tags=["Rapports"],
)

@router.post("/", response_model=RapportRead)
def create_rapport(
    rapport: RapportCreate,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    # Create Rapport
    db_rapport = Rapport(
        contenu=rapport.contenu,
        chantier_id=rapport.chantier_id,
        date=datetime.utcnow()
    )
    session.add(db_rapport)
    session.commit()
    session.refresh(db_rapport)
    
    # Add Photos
    created_photos = []
    for url in rapport.photos:
        db_photo = Photo(url=url, rapport_id=db_rapport.id)
        session.add(db_photo)
        session.commit()
        session.refresh(db_photo)
        created_photos.append({"id": db_photo.id, "url": db_photo.url})
        
    return {
        "id": db_rapport.id,
        "contenu": db_rapport.contenu,
        "date": db_rapport.date,
        "photos": created_photos
    }

@router.get("/chantier/{chantier_id}", response_model=List[RapportRead])
def read_rapports_by_chantier(
    chantier_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    rapports = session.exec(select(Rapport).where(Rapport.chantier_id == chantier_id)).all()
    result = []
    for r in rapports:
        photos = [{"id": p.id, "url": p.url} for p in r.photos]
        result.append({
            "id": r.id,
            "contenu": r.contenu,
            "date": r.date,
            "photos": photos
        })
    return result

@router.get("/chantier/{chantier_id}/export/csv")
def export_rapports_csv(
    chantier_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """Export reports to CSV format"""
    # Get chantier info
    chantier = session.get(Chantier, chantier_id)
    if not chantier:
        raise HTTPException(status_code=404, detail="Chantier not found")
    
    # Get reports
    rapports = session.exec(
        select(Rapport).where(Rapport.chantier_id == chantier_id)
    ).all()
    
    # Convert to DataFrame
    data = []
    for r in rapports:
        photos_count = len(r.photos)
        photos_urls = ", ".join([p.url for p in r.photos])
        data.append({
            "ID": r.id,
            "Contenu": r.contenu,
            "Date": r.date.strftime("%Y-%m-%d %H:%M") if r.date else "",
            "Nombre de Photos": photos_count,
            "URLs Photos": photos_urls
        })
    
    df = pd.DataFrame(data)
    
    # Create CSV in memory
    output = io.StringIO()
    df.to_csv(output, index=False, encoding='utf-8-sig')
    output.seek(0)
    
    # Return as streaming response
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=rapports_{chantier.nom}_{datetime.now().strftime('%Y%m%d')}.csv"
        }
    )

@router.get("/chantier/{chantier_id}/export/excel")
def export_rapports_excel(
    chantier_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """Export reports to Excel format"""
    # Get chantier info
    chantier = session.get(Chantier, chantier_id)
    if not chantier:
        raise HTTPException(status_code=404, detail="Chantier not found")
    
    # Get reports
    rapports = session.exec(
        select(Rapport).where(Rapport.chantier_id == chantier_id)
    ).all()
    
    # Convert to DataFrame
    data = []
    for r in rapports:
        photos_count = len(r.photos)
        photos_urls = ", ".join([p.url for p in r.photos])
        data.append({
            "ID": r.id,
            "Contenu": r.contenu,
            "Date": r.date.strftime("%Y-%m-%d %H:%M") if r.date else "",
            "Nombre de Photos": photos_count,
            "URLs Photos": photos_urls
        })
    
    df = pd.DataFrame(data)
    
    # Create Excel in memory
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, sheet_name='Rapports', index=False)
        
        # Add summary sheet
        summary_data = {
            "Chantier": [chantier.nom],
            "Nombre de Rapports": [len(rapports)],
            "Total Photos": [sum(len(r.photos) for r in rapports)],
            "Date Export": [datetime.now().strftime("%Y-%m-%d %H:%M")]
        }
        summary_df = pd.DataFrame(summary_data)
        summary_df.to_excel(writer, sheet_name='Résumé', index=False)
    
    output.seek(0)
    
    # Return as streaming response
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": f"attachment; filename=rapports_{chantier.nom}_{datetime.now().strftime('%Y%m%d')}.xlsx"
        }
    )

@router.patch("/{rapport_id}", response_model=RapportRead)
def update_rapport(
    rapport_id: int,
    payload: dict,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_rapport = session.get(Rapport, rapport_id)
    if not db_rapport:
        raise HTTPException(status_code=404, detail="Rapport not found")
    
    # Update only contenu for now
    if "contenu" in payload:
        db_rapport.contenu = payload["contenu"]
    
    session.add(db_rapport)
    session.commit()
    session.refresh(db_rapport)
    
    photos_data = [{"id": p.id, "url": p.url} for p in db_rapport.photos]
    return {
        "id": db_rapport.id,
        "contenu": db_rapport.contenu,
        "date": db_rapport.date,
        "photos": photos_data
    }

@router.delete("/{rapport_id}")
def delete_rapport(
    rapport_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    db_rapport = session.get(Rapport, rapport_id)
    if not db_rapport:
        raise HTTPException(status_code=404, detail="Rapport not found")
        
    # Delete associated photos (DB records)
    for photo in db_rapport.photos:
        session.delete(photo)
        
    session.delete(db_rapport)
    session.commit()
    return {"message": "Rapport deleted successfully"}
