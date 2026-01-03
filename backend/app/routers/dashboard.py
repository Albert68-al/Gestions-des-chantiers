from fastapi import APIRouter, Depends
from sqlmodel import Session, select, func
from ..database import get_session
from ..models import Chantier, Tache, Depense, User, ChantierStatus, TacheStatus
from ..auth import get_current_active_user
from datetime import datetime

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
)

@router.get("/stats")
def get_dashboard_stats(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    # Total Sites
    total_sites = session.exec(select(func.count(Chantier.id))).one()
    
    # Active Sites
    active_sites = session.exec(
        select(func.count(Chantier.id)).where(Chantier.statut == ChantierStatus.EN_COURS)
    ).one()
    
    # Budget Consumed
    total_budget = session.exec(select(func.sum(Chantier.budget_total))).one() or 0
    total_expenses = session.exec(select(func.sum(Depense.montant))).one() or 0
    
    budget_consumed_percentage = round((total_expenses / total_budget * 100), 1) if total_budget > 0 else 0
    
    # Overdue Tasks
    now = datetime.utcnow()
    overdue_tasks = session.exec(
        select(func.count(Tache.id))
        .where(Tache.date_fin < now)
        .where(Tache.statut != TacheStatus.TERMINEE)
    ).one()
    
    # Monthly Overview (Simplified: sites created vs sites completed)
    # For a real app, we'd group by month. Here we return some mock-ish but slightly real-ish data
    
    return {
        "totalSites": total_sites,
        "activeSites": active_sites,
        "budgetConsumed": budget_consumed_percentage,
        "totalBudget": total_budget,
        "totalExpenses": total_expenses,
        "overdueTasks": overdue_tasks,
        "monthlyData": {
            "labels": ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
            "sites": [max(0, total_sites - 5), max(0, total_sites - 3), total_sites, total_sites, total_sites, total_sites],
            "completed": [2, 3, 4, 3, 5, active_sites]
        }
    }
