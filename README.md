# Gestion de Chantiers

Application professionnelle et complète de gestion de chantiers de construction.

## 🏗️ Fonctionnalités

- **Authentification & Autorisation** : Système JWT avec 3 rôles (Admin, Chef de chantier, Ouvrier)
- **Gestion des chantiers** : CRUD complet avec statuts et progression
- **Gestion des tâches** : Attribution et suivi des tâches
- **Gestion des matériels** : Inventaire et état des équipements
- **Gestion des dépenses** : Suivi budgétaire avec totaux et graphiques
- **Rapports avec photos** : Upload d'images et génération de rapports (CSV/Excel)
- **Dashboard interactif** : Statistiques et graphiques en temps réel
- **Profil utilisateur** : Édition du profil, changement de mot de passe, historique d'activités
- **Notifications toast** : Retour utilisateur élégant et non intrusif
- **Mode sombre** : Thème clair/sombre avec persistance
- **Export de données** : Export CSV/Excel pour dépenses et rapports
- **Pagination** : Navigation efficace dans les grandes listes

## 📋 Prérequis

- **Python 3.10+**
- **Node.js 18+** et npm
- **XAMPP** (ou un serveur MySQL local)

## 🚀 Installation

### 1. Base de données (MySQL)

1. Lancez **XAMPP** et démarrez **Apache** et **MySQL**.
2. Allez sur [phpMyAdmin](http://localhost/phpmyadmin).
3. Créez une nouvelle base de données nommée `gestion_chantiers`.

### 2. Backend (FastAPI)

```bash
cd backend

# Créer un environnement virtuel
python -m venv venv

# Activer l'environnement virtuel
# Windows:
.\venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Installer les dépendances
pip install -r requirements.txt

# Configuration
# Vérifiez le fichier .env : DATABASE_URL=mysql+pymysql://root:@localhost/gestion_chantiers

# Créer les tables et l'utilisateur admin par défaut
python -m app.seed

# Lancer le serveur
uvicorn app.main:app --reload
```

**Compte admin par défaut:**
- Email: `admin@admin.com`
- Mot de passe: `admin123`

Le backend sera accessible sur `http://localhost:8000`
Documentation API : `http://localhost:8000/docs`

### 3. Frontend (React + Vite)

```bash
cd frontend

# Installer les dépendances
npm install

# Lancer le serveur de développement
npm run dev
```

Le frontend sera accessible sur `http://localhost:5173`

## 📁 Structure du Projet

```
gestion-de-chantiers/
├── backend/
│   ├── app/
│   │   ├── routers/        # Endpoints API
│   │   │   ├── auth.py     # Authentification
│   │   │   ├── chantiers.py
│   │   │   ├── tasks.py
│   │   │   ├── materiels.py
│   │   │   ├── depenses.py
│   │   │   ├── reports.py
│   │   │   └── uploads.py
│   │   ├── models.py       # Modèles SQLModel
│   │   ├── schemas.py      # Schémas Pydantic
│   │   ├── database.py     # Configuration DB
│   │   ├── auth.py         # Utils d'authentification
│   │   ├── main.py         # Point d'entrée
│   │   └── seed.py         # Script d'initialisation
│   ├── uploads/            # Fichiers uploadés
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/            # Configuration Axios
│   │   ├── components/     # Composants réutilisables
│   │   ├── pages/          # Pages de l'application
│   │   ├── context/        # Contexte React (Auth)
│   │   └── lib/            # Utilitaires
│   ├── package.json
│   └── vite.config.ts
└── start_app.bat           # Script de lancement rapide
```

## 🔧 Configuration

### Backend

Modifiez `backend/.env` pour changer les paramètres de connexion :
 
 ```python
DATABASE_URL = "mysql+pymysql://user:password@localhost/dbname"
```

### Frontend

L'URL de l'API est définie dans `frontend/src/api/axios.ts` :

```typescript
baseURL: 'http://localhost:8000'
```

## 🧪 Tests

### Tester l'API

1. Accédez à `http://localhost:8000/docs`
2. Utilisez Swagger UI pour tester les endpoints
3. Authentifiez-vous avec le compte admin
4. Testez les différentes routes

## 📝 Guide d'utilisation

### Connexion

1. Accédez à `http://localhost:5173`
2. Connectez-vous avec admin@admin.com / admin123
3. Vous serez redirigé vers le dashboard

### Créer un chantier

1. Depuis le menu, allez dans "Chantiers"
2. Cliquez sur "+ Nouveau Chantier"
3. Remplissez le formulaire
4. Validez

### Gérer les tâches

1. Accédez à un chantier
2. Créez des tâches
3. Assignez-les aux ouvriers
4. Suivez la progression

## 🐛 Dépannage

### Erreur de connexion à la base de données
 
 Vérifiez que :
- XAMPP (MySQL) est démarré
- Les identifiants dans `.env` sont corrects
- La base de données existe
 

### Erreur CORS

Vérifiez que l'URL du frontend est dans la liste `origins` dans `main.py`

### Modules non trouvés (Frontend)

Exécutez `npm install` dans le dossier frontend

## 🔐 Sécurité

⚠️ **Important pour la production** :
- Changez la `SECRET_KEY` dans `auth.py`
- Utilisez des variables d'environnement
- Activez HTTPS
- Changez le mot de passe admin

## 📦 Technologies Utilisées

**Backend:**
- FastAPI
- SQLModel (ORM)
- MySQL (XAMPP)
- Pydantic
- Python-Jose (JWT)
- Passlib (Hashing)

**Frontend:**
- React 18
- TypeScript
- Vite
- TailwindCSS
- Axios
- React Router
- Lucide Icons
- Chart.js

## 👥 Rôles et Permissions

- **Admin** : Accès complet
- **Chef de chantier** : Gestion des chantiers, tâches, matériels, dépenses
- **Ouvrier** : Visualisation et mise à jour de ses tâches

## 📄 Licence

Ce projet est à usage éducatif.
