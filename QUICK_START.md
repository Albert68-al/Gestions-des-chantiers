# 🚀 GUIDE DE DÉMARRAGE RAPIDE

## ⚡ Installation en 5 minutes

### Étape 1: Base de données (1 min)
1. Lancez **XAMPP** (Apache & MySQL).
2. Ouvrez [phpMyAdmin](http://localhost/phpmyadmin).
3. Créez la base `gestion_chantiers`.

### Étape 2: Backend (2 min)
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python -m app.seed
uvicorn app.main:app --reload
```

### Étape 3: Frontend (2 min)
```bash
# Nouvelle fenêtre terminal
cd frontend
npm install
npm run dev
```

## ✅ C'est prêt!

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Documentation: http://localhost:8000/docs

### Se connecter
- Email: `admin@admin.com`
- Mot de passe: `admin123`

---


## 📚 Documentation complète

Voir `README.md` pour plus de détails.
