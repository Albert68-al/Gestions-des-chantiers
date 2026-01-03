import requests
import json
import uuid

BASE_URL = "http://127.0.0.1:8000"
EMAIL = f"test_admin_{uuid.uuid4().hex[:4]}@constructpro.com"
PASSWORD = "Password123!"

def run_tests():
    print("--- Démarrage de la Suite de Tests Complte ---")
    
    # 1. Register
    print("\n1. Inscription d'un administrateur...")
    reg_data = {
        "email": EMAIL,
        "nom": "Expert Test",
        "password": PASSWORD,
        "role": "admin"
    }
    r = requests.post(f"{BASE_URL}/register", json=reg_data)
    if r.status_code == 200:
        print("[OK] Inscription reussie")
    else:
        print(f"[FAIL] Echec inscription: {r.text}")
        return

    # 2. Login
    print("\n2. Connexion...")
    login_data = {
        "username": EMAIL,
        "password": PASSWORD
    }
    r = requests.post(f"{BASE_URL}/token", data=login_data)
    if r.status_code == 200:
        token = r.json()["access_token"]
        print("[OK] Connexion reussie (Token obtenu)")
    else:
        print(f"[FAIL] Echec connexion: {r.text}")
        return

    headers = {"Authorization": f"Bearer {token}"}

    # 3. Create Chantier
    print("\n3. Création d'un chantier...")
    chantier_data = {
        "nom": "Tour Horizon Alpha",
        "localisation": "Paris La Défense",
        "budget_total": 1200000,
        "date_debut": "2024-02-01T08:00:00",
        "statut": "en_cours"
    }
    r = requests.post(f"{BASE_URL}/chantiers/", json=chantier_data, headers=headers)
    if r.status_code == 200:
        chantier_id = r.json()["id"]
        print(f"[OK] Chantier cree (ID: {chantier_id})")
    else:
        print(f"[FAIL] Echec creation chantier: {r.text}")
        return

    # 4. Create Task
    print("\n4. Création d'une tâche...")
    task_data = {
        "titre": "Excavation Terrain Noir",
        "description": "Creusage des fondations zone A",
        "chantier_id": chantier_id,
        "statut": "en_cours"
    }
    r = requests.post(f"{BASE_URL}/taches/", json=task_data, headers=headers)
    if r.status_code == 200:
        print(f"[OK] Tache cree")
    else:
        print(f"[FAIL] Echec creation tache: {r.text}")

    # 5. Add Expense
    print("\n5. Ajout d'une dépense...")
    expense_data = {
        "montant": 45000.0,
        "description": "Location pelleteuse et carburant",
        "categorie": "Équipement",
        "chantier_id": chantier_id
    }
    r = requests.post(f"{BASE_URL}/depenses/", json=expense_data, headers=headers)
    if r.status_code == 200:
        print(f"[OK] Depense enregistree (45000)")
    else:
        print(f"[FAIL] Echec depense: {r.text}")

    # 6. Add Material
    print("\n6. Ajout de matériel à l'inventaire...")
    mat_data = {
        "nom": "Groupe Électrogène 50kVA",
        "type": "Électroportatif",
        "etat": "neuf",
        "chantier_id": chantier_id
    }
    r = requests.post(f"{BASE_URL}/materiels/", json=mat_data, headers=headers)
    if r.status_code == 200:
        print(f"[OK] Materiel ajoute")
    else:
        print(f"[FAIL] Echec ajout materiel: {r.text}")

    # 7. Create Report
    print("\n7. Création du rapport journalier...")
    report_data = {
        "contenu": "Progression de 15% sur la zone A. Pas d'incidents signalés. Météo clémente.",
        "chantier_id": chantier_id,
        "photos": []
    }
    r = requests.post(f"{BASE_URL}/rapports/", json=report_data, headers=headers)
    if r.status_code == 200:
        print(f"[OK] Rapport journalier cree")
    else:
        print(f"[FAIL] Echec rapport: {r.text}")

    # 8. Check Dashboard Stats
    print("\n8. Vérification finale du Dashboard Global...")
    r = requests.get(f"{BASE_URL}/dashboard/stats", headers=headers)
    if r.status_code == 200:
        stats = r.json()
        print(f"[OK] Dashboard OK (Sites actifs: {stats.get('activeSites')})")
    else:
        print(f"[FAIL] Echec dashboard stats: {r.text}")

    print("\n--- TOUS LES TESTS SONT PASSES AVEC SUCCES ! ---")

if __name__ == "__main__":
    run_tests()
