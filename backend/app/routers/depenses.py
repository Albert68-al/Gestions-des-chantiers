from typing import List
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlmodel import Session, select
from ..database import get_session
from ..models import Depense, User, UserRole, Chantier, DepenseCategorie
from ..auth import get_current_active_user
from pydantic import BaseModel
from datetime import datetime, timedelta
from sqlalchemy import func
import pandas as pd
import io

# Schemas
class DepenseCreate(BaseModel):
    montant: float
    description: str
    categorie: DepenseCategorie = DepenseCategorie.AUTRES
    chantier_id: int

class DepenseRead(DepenseCreate):
    id: int
    date: datetime

class DepenseUpdate(BaseModel):
    montant: float | None = None
    description: str | None = None
    categorie: DepenseCategorie | None = None

router = APIRouter(
    prefix="/depenses",
    tags=["Depenses"],
)

@router.post("/", response_model=DepenseRead)
def create_depense(
    depense: DepenseCreate,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_depense = Depense.model_validate(depense)
    session.add(db_depense)
    session.commit()
    session.refresh(db_depense)
    return db_depense

@router.get("/chantier/{chantier_id}", response_model=List[DepenseRead])
def read_depenses_by_chantier(
    chantier_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    depenses = session.exec(
        select(Depense).where(Depense.chantier_id == chantier_id)
    ).all()
    return depenses

@router.get("/chantier/{chantier_id}/total")
def get_total_depenses(
    chantier_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    depenses = session.exec(
        select(Depense).where(Depense.chantier_id == chantier_id)
    ).all()
    total = sum(d.montant for d in depenses)
    return {"total": total, "count": len(depenses)}

@router.get("/chantier/{chantier_id}/stats")
def get_chantier_stats(
    chantier_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    chantier = session.get(Chantier, chantier_id)
    if not chantier:
        raise HTTPException(status_code=404, detail="Chantier not found")
        
    depenses = session.exec(
        select(Depense).where(Depense.chantier_id == chantier_id)
    ).all()
    
    total_spent = sum(d.montant for d in depenses)
    
    # Distribution by category
    distribution = {cat.value: 0.0 for cat in DepenseCategorie}
    for d in depenses:
        distribution[d.categorie.value] += d.montant
        
    # Monthly data (last 6 months)
    current_date = datetime.now()
    months = []
    for i in range(5, -1, -1):
        month_date = current_date - timedelta(days=i*30)
        months.append(month_date.strftime("%b"))
        
    monthly_budget = [chantier.budget_total / 12] * 6 # Simple assumption: monthly budget is 1/12 of total
    monthly_expenses = [0.0] * 6
    
    for d in depenses:
        for i in range(6):
            target_month = (current_date - timedelta(days=(5-i)*30)).strftime("%Y-%m")
            if d.date.strftime("%Y-%m") == target_month:
                monthly_expenses[i] += d.montant
                
    return {
        "budget_total": chantier.budget_total,
        "total_spent": total_spent,
        "remaining": chantier.budget_total - total_spent,
        "percentage_spent": round((total_spent / chantier.budget_total * 100), 1) if chantier.budget_total > 0 else 0,
        "percentage_remaining": round(((chantier.budget_total - total_spent) / chantier.budget_total * 100), 1) if chantier.budget_total > 0 else 0,
        "distribution": distribution,
        "monthly_comparison": {
            "labels": months,
            "budget": monthly_budget,
            "expenses": monthly_expenses
        },
        "trend": {
            "labels": months,
            "data": monthly_expenses
        }
    }

@router.patch("/{depense_id}", response_model=DepenseRead)
def update_depense(
    depense_id: int,
    depense_update: DepenseUpdate,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_depense = session.get(Depense, depense_id)
    if not db_depense:
        raise HTTPException(status_code=404, detail="Depense not found")
        
    depense_data = depense_update.model_dump(exclude_unset=True)
    for key, value in depense_data.items():
        setattr(db_depense, key, value)
        
    session.add(db_depense)
    session.commit()
    session.refresh(db_depense)
    return db_depense

@router.delete("/{depense_id}")
def delete_depense(
    depense_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.CHEF]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_depense = session.get(Depense, depense_id)
    if not db_depense:
        raise HTTPException(status_code=404, detail="Depense not found")
    
    session.delete(db_depense)
    session.commit()
    return {"message": "Depense deleted successfully"}

@router.get("/chantier/{chantier_id}/export/csv")
def export_depenses_csv(
    chantier_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """Export expenses to CSV format"""
    # Get chantier info
    chantier = session.get(Chantier, chantier_id)
    if not chantier:
        raise HTTPException(status_code=404, detail="Chantier not found")
    
    # Get expenses
    depenses = session.exec(
        select(Depense).where(Depense.chantier_id == chantier_id)
    ).all()
    
    # Convert to DataFrame
    data = []
    for d in depenses:
        data.append({
            "ID": d.id,
            "Description": d.description,
            "Montant (€)": d.montant,
            "Date": d.date.strftime("%Y-%m-%d %H:%M") if d.date else ""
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
            "Content-Disposition": f"attachment; filename=depenses_{chantier.nom}_{datetime.now().strftime('%Y%m%d')}.csv"
        }
    )

@router.get("/chantier/{chantier_id}/export/excel")
def export_depenses_excel(
    chantier_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """Export expenses to Excel format"""
    # Get chantier info
    chantier = session.get(Chantier, chantier_id)
    if not chantier:
        raise HTTPException(status_code=404, detail="Chantier not found")
    
    # Get expenses
    depenses = session.exec(
        select(Depense).where(Depense.chantier_id == chantier_id)
    ).all()
    
    # Convert to DataFrame
    data = []
    total = 0
    for d in depenses:
        data.append({
            "ID": d.id,
            "Description": d.description,
            "Montant (€)": d.montant,
            "Date": d.date.strftime("%Y-%m-%d %H:%M") if d.date else ""
        })
        total += d.montant
    
    df = pd.DataFrame(data)
    
    # Create Excel in memory
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, sheet_name='Dépenses', index=False)
        
        # Add summary sheet
        summary_data = {
            "Chantier": [chantier.nom],
            "Budget Total (€)": [chantier.budget_total],
            "Total Dépenses (€)": [total],
            "Reste (€)": [chantier.budget_total - total],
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
            "Content-Disposition": f"attachment; filename=depenses_{chantier.nom}_{datetime.now().strftime('%Y%m%d')}.xlsx"
        }
    )

