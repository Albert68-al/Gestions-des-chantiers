from sqlmodel import Session, select
from .database import engine, create_db_and_tables
from .models import User, UserRole
from .auth import get_password_hash

def init_db():
    create_db_and_tables()
    
    with Session(engine) as session:
        # Check if admin exists
        user = session.exec(select(User).where(User.email == "admin@constructpro.com")).first()
        if not user:
            print("Creating Admin User...")
            admin_user = User(
                email="admin@constructpro.com",
                nom="Administrateur",
                hashed_password=get_password_hash("Password123!"),
                role=UserRole.ADMIN,
                is_active=True
            )
            session.add(admin_user)
            session.commit()
            print("Admin user created: admin@constructpro.com / Password123!")
        else:
            print("Admin user already exists.")

if __name__ == "__main__":
    init_db()
