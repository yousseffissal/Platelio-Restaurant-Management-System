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

# Platelio — Intégration des modules et préparation des interfaces

## Installation, sans remplacer votre travail

Base de fusion : Platelio-source-youssef.zip ; source des trois nouveaux modules : Platelio-source(1).zip.

1. Sur la branche youssef, sauvegarder le travail local et la base avant la copie. Ne pas remplacer le projet entier par l'archive du collègue.
2. Extraire le patch à la racine de Platelio en conservant les chemins. Arrêter/recompiler le serveur.
3. **Ne pas réimporter schemas.sql : ce fichier contient DROP DATABASE.** Les tables nécessaires (commande, ligne_commande, historique_commande, poste_cuisine, incident_cuisine, livraison, produit, client, etc.) existent déjà dans le schéma de youssef. La table session_employe et la migration 001 restent intactes. Aucun nouveau script de migration n'est requis pour ce patch si la base suit ce schéma.
4. Dans phpMyAdmin, vérifier le schéma réellement installé, notamment :

```sql
USE restaurant_db;
SHOW TABLES;
SHOW COLUMNS FROM client;
SHOW CREATE TABLE commande;
SHOW CREATE TABLE ligne_commande;
SHOW CREATE TABLE livraison;
SHOW CREATE TABLE incident_cuisine;
```

Le DAO client est aligné sur la colonne adresse_livraison du schéma fourni. Le nom du champ JSON demeure adresse. Si votre base locale contient uniquement une colonne adresse suite à une modification manuelle antérieure, faire vérifier cette différence avant toute migration.

5. Dans le terminal :

```powershell
cd backend/demo
mvn clean test
mvn clean compile exec:java
```

Le Frontend ne change pas visuellement. Endpoints.js centralise les URLs, sans ajouter de dépendance. Exécuter npm run dev comme auparavant.

## Ce que le patch intègre

- CommandeModule (19 fichiers), CuisineModule (10), LivraisonModule (10) : importés depuis le collègue avec adaptations listées ci-dessous.
- Main.java : 7 modules actifs — Demo, Personnel, Client, Salle, Commande, Cuisine, Livraison. Le Main du collègue omettait Client et Salle ; ils sont donc conservés.
- ClientDao.java et ClientRequest.java : cohérence entre DAO/validation et le schéma client.
- Endpoints.js : URLs des modules Client, Salle et des 3 modules intégrés ; les URLs Auth, Sessions, Planning et Journal existantes restent inchangées.
- Aucun remplacement du core, de Personnel, de la configuration, de schemas.sql, ni du design/dashboards de youssef.

### Adaptations explicites (à partager avec le collègue)

| Contrat du collègue | Contrat retenu (schéma SQL actuel) |
|---|---|
| Commande PAYEE | TERMINEE (fin du traitement, ne constitue pas un paiement) |
| LigneCommande EN_COURS | EN_PREPARATION |
| Incident RUPTURE_INGREDIENT / MATERIEL_PANNE | INGREDIENT_MANQUANT / PANNE_MATERIEL |
| Livraison EN_COURS | RECUPEREE puis EN_ROUTE |
| Livraison ANNULEE | Non exposée, car absente dans la contrainte SQL actuelle ; ECHOUEE nécessite un motif |
| Client adresse en SQL | adresse_livraison ; champ API adresse inchangé |

Les permissions ont été resserrées : les changements de statut de commande dépendent du rôle ; les informations de livraison d'un livreur sont limitées à ses affectations. L'assignation est réservée au responsable ; le compte choisi doit être actif et avoir le rôle LIVREUR. Une livraison doit correspondre à une commande de mode LIVRAISON. La date de récupération est enregistrée sur RECUPEREE, pas lors de l'assignation. Le prix d'une ligne doit correspondre à celui du produit en base ; un produit manuellement indisponible est refusé. Les frais de livraison sont encore saisis par l'opérateur, car aucune politique de tarif n'a été fournie.

## API — 18 nouvelles routes

Toutes nécessitent un Bearer JWT valide. R = RESPONSABLE, S = SERVEUR, C = CAISSIER, K = CUISINIER, L = LIVREUR.

### Commande (5)

| Méthode | Route | Rôles | Corps / paramètres | Succès |
|---|---|---|---|---|
| GET | /api/commandes | R,S,C,K | statut, mode, page, taille | 200 |
| GET | /api/commandes/{id} | R,S,C,K | — | 200 |
| POST | /api/commandes | R,S,C | CommandeRequest | 201 |
| PATCH | /api/commandes/{id}/statut | R,S,C,K | statut, descriptionChangement | 200 |
| POST | /api/commandes/{id}/annuler | R,S,C | motif | 200 |

Modes : SUR_PLACE (tableId obligatoire), A_EMPORTER, LIVRAISON. Lignes non vides, chaque produit doit exister, être disponible et son prix doit correspondre au catalogue.

```json
{
  "modeConsommation": "LIVRAISON",
  "fraisLivraison": 10,
  "estimationPreparationMin": 15,
  "lignes": [
    {"produitId": 1, "posteCuisineId": 1, "quantite": 2,
     "prixUnitaireApplique": 35, "instructionsParticulieres": "Test"}
  ]
}
```

Les IDs/prix ci-dessus sont uniquement des exemples ; utiliser les valeurs réelles. clientId, tableId, reservationId sont facultatifs sauf tableId pour SUR_PLACE. Le détail renvoie { commande, lignes, historique }. La liste renvoie { elements, page, taille, total }.

Workflow type : EN_ATTENTE → CONFIRMEE → EN_PREPARATION → PRETE → SERVIE → TERMINEE (sur place / à emporter), ou PRETE → EN_LIVRAISON → LIVREE → TERMINEE (livraison).
R traite les transitions autorisées par le modèle ; S confirme/sert/annule, C confirme/sert/termine/annule, K démarre/termine la préparation. Le livreur n'a pas accès aux commandes globales. ANNULÉE est possible uniquement selon le modèle. TERMINEE ne crée aucune facture ni aucun paiement.

### Cuisine (7)

| Méthode | Route | Rôles | Corps / paramètres | Succès |
|---|---|---|---|---|
| GET | /api/cuisine/postes | R,S,C,K | — | 200 |
| POST | /api/cuisine/postes | R | nom, categorieAssociee | 201 |
| PUT | /api/cuisine/postes/{id} | R | nom, categorieAssociee | 200 |
| DELETE | /api/cuisine/postes/{id} | R | poste non référencé | 204 |
| GET | /api/cuisine/incidents | R,K | resolu, page, taille | 200 |
| POST | /api/cuisine/incidents | R,K | commandeId, type, description | 201 |
| PATCH | /api/cuisine/incidents/{id}/resolution | R,K | {"resolu":true} | 200 |

Catégories : ENTREE, PLAT, DESSERT, BOISSON, ACCOMPAGNEMENT, AUTRE. Types d'incident : INGREDIENT_MANQUANT, ERREUR_PREPARATION, PANNE_MATERIEL, RETARD, AUTRE. La liste des postes est un tableau, celle des incidents est paginée.

### Livraison (6)

| Méthode | Route | Rôles | Corps / paramètres | Succès |
|---|---|---|---|---|
| GET | /api/livraisons | R,S,C | statut, employeId, page, taille | 200 |
| GET | /api/livraisons/mes-livraisons | L | statut, page, taille | 200 |
| GET | /api/livraisons/{id} | R,S,C,L (L: affectation propre) | — | 200 |
| POST | /api/livraisons | R,S,C | commandeId, adresseLivraison, telephoneContact, instructionsClient facultatif, employeId facultatif (R uniquement) | 201 |
| PATCH | /api/livraisons/{id}/assigner | R | {"employeId":idLivreur} | 200 |
| PATCH | /api/livraisons/{id}/statut | R,L (L: affectation propre) | statut, motifEchec (obligatoire pour ECHOUEE) | 200 |

EN_ATTENTE → ASSIGNEE (via assigner) → RECUPEREE → EN_ROUTE → LIVREE, ou ECHOUEE aux étapes ASSIGNEE/RECUPEREE/EN_ROUTE. Les deux listes sont paginées. Après livraison, le statut de la commande peut être modifié séparément par R, car la synchronisation automatique n'existe pas encore.

## Routes déjà disponibles mais pas encore connectées au Frontend (16)

| Méthodes | Routes |
|---|---|
| GET, POST | /api/clients |
| GET, PUT | /api/clients/{id} |
| GET | /api/clients/{id}/notifications |
| GET, POST | /api/tables |
| GET | /api/tables/disponibles?debut=...&fin=...&personnes=... |
| PATCH | /api/tables/{id}/statut |
| GET, POST | /api/reservations |
| PATCH | /api/reservations/{id}/confirmer |
| PATCH | /api/reservations/{id}/annuler |
| PATCH | /api/reservations/{id}/honorer |
| PATCH | /api/reservations/{id}/non-honoree |
| PATCH | /api/reservations/{id}/table |

Client : R,S,C (notifications R uniquement). Tables et réservations : lecture R,S,C,K ; écritures R,S. Les listes sont des tableaux; GET clients accepte q (recherche), GET réservations accepte date et statut. Les dates de réservation doivent être futures.

## Postman — ordre et données de test

Importer Platelio_Interfaces.postman_collection.json dans Postman. Variables de collection : compléter les identifiants et mots de passe des cinq comptes de test. Les requêtes de login remplissent les variables token et le livreurId à partir des réponses. Les JWT doivent rester locaux, ne pas exporter leurs valeurs.

1. Dossiers 01 puis 02 : se connecter et tester les lectures; un 200 même avec liste vide indique que la route fonctionne. Si nécessaire, exécuter simplement Login RESPONSABLE puis le dossier 02.
2. Dossier 03 facultatif : client/table/réservation de test. Renseigner un tableNumero libre et debut/fin au format local ISO (par exemple AAAA-MM-JJTHH:mm:ss, date future, fin > debut). Les opérations utilisent les IDs renvoyés.
3. Dossier 04 : créer le poste de test.
4. Dossier 05 : renseigner un produitId et prixProduit existants. Pour les trouver, exécuter une lecture :

```sql
SELECT id, nom, prix_unitaire, categorie, disponible_manuellement
FROM produit WHERE disponible_manuellement = TRUE;
```

Si la table est vide, uniquement dans une base de test, vous pouvez ajouter un produit fictif, sans supprimer les autres données :

```sql
INSERT INTO produit
    (nom, description, prix_unitaire, categorie, disponible_manuellement, temps_preparation_estime_min)
SELECT 'Produit test Platelio', 'Donnée fictive', 35.00, 'PLAT', TRUE, 15
WHERE NOT EXISTS (SELECT 1 FROM produit WHERE nom = 'Produit test Platelio');
```

Récupérer ensuite son ID et prix avec SELECT. Exécuter le scénario dans l'ordre. Il teste la création, préparation, incident, livraison, puis finalisation de commande.
5. Dossier 06 : refus de certaines opérations (403), définir autreLivraisonId seulement s'il appartient à un autre livreur.
6. Dossier 07 : opérations facultatives, à lancer individuellement en utilisant des enregistrements de test dans les états appropriés. Ne pas utiliser les IDs de production. Ne pas lancer la collection entière d'un seul clic sans configuration.

Vérifier également le login, logout et la page /admin/sessions. Les sessions Postman peuvent être terminées depuis l'interface après les tests.

## Ordre conseillé pour construire les interfaces React

1. **Serveur : Clients / Salle / Réservations** (pas de dépendance au catalogue). Ajouter des pages sous dashboards/serveur, Router + Sidebar/Navigation dédiés, composants de formulaires et API réutilisant Endpoints.js.
2. **Responsable : configuration des postes cuisine et suivi/assignation des livraisons**, accès aux opérations d'administration uniquement. Ne pas fusionner les 5 dashboards.
3. **Catalogue/Produits** : attendre ou intégrer le module du coéquipier responsable. Le schéma produit existe, mais les deux archives n'ont pas d'API catalogue. Avant l'écran de prise de commande complet, il faut un endpoint de liste des produits, leur disponibilité et prix côté serveur.
4. **Serveur / Caissier (prise de commande)** : panier, choix du mode, détail, historique et suivi. Réutiliser les composants métier via un dossier partagé, sans importer le dashboard complet d'un autre rôle.
5. **Cuisinier** : file des commandes, préparation globale, postes et incidents. L'API actuelle ne permet pas encore de changer individuellement le statut d'une ligne ; ne pas afficher un bouton factice.
6. **Livreur** : seulement ses livraisons, détail, récupération, départ, remise/échec. Le responsable assigne les livraisons. La synchronisation des statuts commande/livraison et les notifications restent à brancher.
7. **Caissier (encaissement)** : factures, paiements et reçus lorsque les endpoints Facturation/Paiement sont disponibles. Les tables existent mais pas les handlers. TERMINEE ne prouve pas l'encaissement.
8. **Intégration transversale** : liaisons EventBus, stock, factures, journal métier, tests des rôles, scénarios end-to-end.

Validation faite dans l'environnement de préparation : contrôle de compilation Java (niveau source/target 17, JDK 21, signatures de dépendances externes simulées), enregistrement de 34 routes (18 nouvelles + 16 existantes, sans collisions) et vérification des 5 enums contre les CHECK SQL. Le test Maven/MySQL réel reste à exécuter localement ; les tests Postman fournis n'ont pas été envoyés à votre serveur.

# Platelio — étape 1 du portail client

## Installation (branche youssef après intégration des modules)

1. Copier les fichiers de cette archive à la racine de `Platelio`, en conservant leur arborescence.
2. Démarrer MySQL dans XAMPP. Dans phpMyAdmin, importer uniquement
   `backend/demo/src/main/resources/migrations/002_client_auth.sql`.
   **Ne pas importer `schemas.sql` dans une base existante : il contient DROP DATABASE.**
   Si la migration 001 des sessions employé n'a pas encore été appliquée, l'appliquer avant la 002.
3. Dans PowerShell, à la racine du projet :

   ```powershell
   cd backend/demo
   mvn clean test
   mvn compile exec:java
   ```

   Les propriétés de connexion et JWT existantes sont conservées. Le fichier
   `Main.java` n'est pas modifié : le module `ClientModule` y est déjà enregistré.

## API

| Méthode | Route | Accès | Résultat |
|---|---|---|---|
| POST | /api/client/auth/register | Public | 201, profil |
| POST | /api/client/auth/login | Public | 200, token + profil |
| GET | /api/client/auth/me | CLIENT | 200, profil |
| POST | /api/client/auth/logout | CLIENT | 204 |

Inscription : JSON avec `nom`, `prenom`, `telephone`, `email`, `adresse`, `motDePasse`.
Le téléphone et l'adresse sont facultatifs. L'email est normalisé et obligatoire.
Mot de passe : 15 caractères minimum à l'inscription, 72 octets UTF-8 maximum (BCrypt).

Connexion : JSON `{"email":"...","motDePasse":"..."}`.
Le JSON de retour contient `token` et `profil`. Pour les routes privées,
envoyer `Authorization: Bearer <token>`.
Les routes historiques `/api/auth/*` et `/api/clients` restent réservées aux employés
(sauf le login employé, public).

## Données et flux

- `client` : fiche métier, utilisée aussi par Salle, Commande et Livraison.
- `compte_client` : compte web. Sa clé primaire `id` référence `client.id`.
  L'inscription crée la fiche et son compte dans une même transaction ; l'email
  de connexion est indépendant de l'email de contact modifiable par le personnel.
  Une fiche client existante n'est jamais activée automatiquement via son email :
  une procédure de vérification d'identité sera nécessaire.
- `session_client` : sessions JWT de chaque compte client, avec JTI, dates UTC
  d'émission, expiration et révocation. Aucun JWT complet ni mot de passe en clair
  n'est stocké dans les nouvelles tables. Les sessions employé restent distinctes.
- Le Core vérifie le JWT, la session et le compte dans le domaine d'identité
  approprié ; `Role.TOUS` reste limité aux employés. Un compte client doit
  avoir le rôle explicitement autorisé `CLIENT` pour accéder à une route privée.
- La durée du JWT utilise la configuration existante `jwt.duree.minutes`.
  Deux connexions créent deux sessions ; une déconnexion révoque uniquement
  la session du jeton présenté. Les sessions expirées ou révoquées de plus de
  30 jours sont purgées périodiquement.

## Postman

Importer `postman/Platelio_Client_Auth.postman_collection.json`.
Dans les variables de la collection, renseigner `adminMotDePasse` avec le mot de
passe de test local (ajuster `adminIdentifiant` si nécessaire). Ne pas partager
ni exporter les valeurs des secrets ou des jetons. Tester les 19 requêtes dans
l'ordre sur une base de développement : le scénario crée une fiche client de
test (aucun effacement). L'email et le mot de passe du test sont générés par
la requête d'inscription ; les tokens sont enregistrés automatiquement.

Contrôler notamment : 409 pour inscription en double, 401 pour absence de jeton
ou session révoquée, 403 pour accès croisé client/employé, et 200 pour la
deuxième session restée active après la déconnexion de la première.

## Limites et suite

Le portail React n'est pas encore créé. Les URLs sont centralisées dans
`frontend/src/tools/Endpoints.js` (`CLIENT_AUTH`). Aucun rôle CLIENT n'est
ajouté au personnel. Le futur portail utilisera son propre contexte d'authentification
et des routes client ne prenant pas un identifiant client fourni par le navigateur.

Étape de développement locale : pas encore de confirmation d'email, activation
sécurisée des anciennes fiches, récupération de mot de passe, ni protection
anti-abus complète (limitation des tentatives et des inscriptions).
Ces fonctions et HTTPS seront nécessaires avant une mise en ligne publique.
Le choix de conserver BCrypt reprend le PasswordHasher du projet, sans changement
de la sécurité des employés. Cette étape ne crée pas encore le catalogue ou
la commande en ligne.

Références de sécurité :
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html

## Commit

```powershell
git add backend/demo/src/main/java/com/restaurant/core backend/demo/src/main/java/com/restaurant/client backend/demo/src/main/resources/schemas.sql backend/demo/src/main/resources/migrations/002_client_auth.sql backend/demo/src/test/java/com/restaurant frontend/src/tools/Endpoints.js postman/Platelio_Client_Auth.postman_collection.json README_CLIENT_AUTH.md
git commit -m "feat(client): add customer authentication and isolated JWT sessions"
```

