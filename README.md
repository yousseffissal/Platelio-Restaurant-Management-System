# Platelio
Complete Java application for modern restaurant operations: orders, kitchen workflow, table booking, delivery tracking, stock &amp; billing.
# Demarage
tu peux demarer le projet avec 
creation de la base de donnees "restaurant_db"
mvn clean verify
mvn clean verify

## Configuration locale

Le fichier `application.properties` est spécifique à chaque environnement de développement et ne doit pas être versionné.

Avant de lancer le projet :

1. Copier le fichier `demo/src/main/resources/application.properties.example`.
2. Renommer la copie en `application.properties`.
3. Configurer les paramètres de connexion à la base de données.
4. Définir une clé secrète JWT personnelle et sécurisée.
5. Démarrer le serveur MySQL.
6. Exécuter les commandes suivantes :

```bash
cd demo
mvn clean compile exec:java
```

Le dossier `target/` est généré automatiquement par Maven et ne doit pas être ajouté au dépôt Git.

# Platelio — Gestion des sessions

Patch construit à partir de Platelio-source.zip. Seuls les fichiers nouveaux ou modifiés sont fournis, avec leur chemin relatif à la racine du dépôt. Aucun fichier .env ni application.properties n'est fourni.

## Installation

1. Arrêter le backend, sauvegarder la base et conserver une copie de vos changements locaux.
2. Extraire le ZIP à la racine de Platelio en remplaçant les fichiers concernés.
3. Démarrer MySQL dans XAMPP. Dans phpMyAdmin, importer uniquement :
   `backend/demo/src/main/resources/migrations/001_session_employe.sql`.
   Cette migration crée la table session_employe dans restaurant_db sans supprimer les données.
   **Ne pas réimporter schemas.sql sur une base existante** : il recrée la base entière.
   Le fichier schemas.sql mis à jour sert uniquement à installer une base neuve.
4. Conserver vos fichiers de configuration actuels, dont JWT_SECRET et la durée du JWT.
5. Dans PowerShell :

   ```powershell
   cd backend/demo
   mvn clean compile exec:java
   ```

   Dans un autre terminal :

   ```powershell
   cd frontend
   npm run build
   npm run dev
   ```

   Si node_modules est absent, exécuter npm ci en premier. Les commandes de lancement VS Code existantes restent utilisables.

6. Se reconnecter : les anciens JWT ne contiennent pas les données de session requises et seront refusés (401).

## Fonctionnement

- Chaque connexion réussie crée une session indépendante en base ainsi qu'un JWT signé avec un jti unique. Le JWT complet reste côté client, dans sessionStorage ; il n'est pas stocké en base.
- AuthFilter vérifie la signature et l'expiration du JWT, la session correspondant au jti, le compte actif, le rôle actuel et l'autorisation de la route.
- Une déconnexion révoque la session courante. Les autres connexions du même compte restent valides.
- Une session révoquée ou expirée ne peut plus authentifier une nouvelle requête (401). Une requête déjà autorisée avant la révocation peut se terminer.
- Un changement de mot de passe ou de rôle via EmployeService, ou une désactivation, révoque toutes les sessions du compte. Réactiver un compte ne restaure pas ses anciennes sessions.
- La durée de vie reste celle de jwt.duree.minutes. Le scheduler purge les sessions terminées depuis plus de 30 jours, toutes les heures. Les actions explicites sont consignées dans le journal existant.
- Aucun refresh token, « remember me » ou nouvelle dépendance n'a été ajouté. Fermer l'onglet sans logout ne révoque pas automatiquement la session ; elle reste valable jusqu'à expiration/révocation.
- Le navigateur peut afficher des informations déclarées dans User-Agent ; ce n'est pas une preuve de l'identité physique de l'appareil.

## API

Toutes les routes ci-dessous nécessitent Authorization: Bearer <token>.

| Méthode | Route | Accès | Succès |
|---|---|---|---|
| POST | /api/auth/logout | Tout employé authentifié | 204 |
| GET | /api/auth/sessions | Ses propres sessions actives | 200 |
| DELETE | /api/auth/sessions/{id} | Une de ses propres sessions | 204 |
| GET | /api/employes/{id}/sessions | RESPONSABLE | 200 |
| DELETE | /api/employes/{id}/sessions/{sessionId} | RESPONSABLE | 204 |

Un identifiant de session appartenant à un autre compte ne permet pas à un employé de le révoquer (404). Une route d'administration appelée par un employé non responsable donne 403. Les réponses de liste ne contiennent ni JWT ni jti.

## Postman

Importer `postman/Platelio_Sessions.postman_collection.json`.

Dans les variables de la collection, compléter adminMotDePasse, employeMotDePasse et employeIdentifiant avec un **compte de test actif non responsable**. L'identifiant ADMIN et localhost:8080 sont les valeurs initiales ; les changer si nécessaire. Ne jamais partager les valeurs locales des mots de passe ou des tokens.

Exécuter d'abord le dossier principal dans l'ordre, via Collection Runner : il crée plusieurs sessions pour un même compte, vérifie l'isolation, les droits admin, les révocations admin et personnelles ainsi que le logout. Les tests sauvegardent les JWT et IDs dans des variables ; aucun token à recopier manuellement.

Le dossier optionnel désactive puis réactive le compte de test. Ne pas l'exécuter sur un compte réel. Si l'exécution est interrompue, réactiver le compte avec l'admin. Après les tests, révoquer la session Postman de l'admin via le dashboard (ou appeler POST /api/auth/logout avec adminToken).

Vérification dans le navigateur : connecter le même compte dans deux navigateurs distincts (ou normal + privé). Ouvrir Sessions (/admin/sessions) ou Mes sessions (employé). Terminer l'autre session, puis recharger sa page : retour à la connexion. Terminer la session courante : déconnexion immédiate.

## Notes

Les modules Client, Salle et les autres écrans ne sont pas réécrits. Les endpoints restent centralisés dans frontend/src/tools/Endpoints.js. Le core dépend d'une interface AuthSessionValidator, non de PersonnelModule directement.

Le MVP conserve sessionStorage. Un éventuel passage aux cookies HttpOnly nécessiterait une stratégie CSRF et des changements supplémentaires ; il n'est pas inclus. Le script de seed antérieur qui vérifie strictement le nombre de tables devra être adapté si vous décidez de le réutiliser (32 tables après migration au lieu de 31).

Validation réalisée ici : analyse syntaxique des sources JS/JSX et ESLint sur les fichiers frontend modifiés ; vérification statique des connexions entre modules. Maven/JDK de compilation et MySQL de test ne sont pas disponibles ici. Le build Vite a été tenté mais bloqué par l'absence du binaire Rolldown Linux (les dépendances disponibles venaient d'une installation Windows). Exécuter les tests JUnit fournis, le build Vite et Postman sur votre machine avant de valider le commit.
