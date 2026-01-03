@echo off
echo Démarrage de Gestion de Chantiers...

:: Démarrage du Backend
start "Backend API" cmd /k "cd backend && venv\Scripts\activate && python -m uvicorn app.main:app --reload"

:: Démarrage du Frontend
start "Frontend App" cmd /k "cd frontend && npm run dev"

echo.
echo ========================================================
echo  L'application démarre !
echo.
echo  Backend: http://localhost:8000
echo  Frontend: http://localhost:5173
echo ========================================================
echo.
pause
