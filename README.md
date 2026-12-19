# Platelio — État d'avancement de ma branche `youssef`

**Youssef Fissal — 19 décembre 2026**

Salut à tous,

Je fais ce point pour vous expliquer où j'en suis sur ma branche et pour qu'on ait tous une idée de ce qui a été ajouté, de ce qui est déjà exploitable et de ce qu'il reste à faire.

Au début, je me suis surtout concentré sur le Core du backend et la gestion du personnel. Ensuite, j'ai travaillé sur l'authentification, le dashboard administrateur et la gestion des sessions. J'ai aussi intégré les modules développés dans les autres branches afin de préparer la suite du frontend.

Actuellement, je suis à l'étape de l'authentification des clients : le backend de cette partie est préparé et il reste à finaliser les tests locaux avant de passer au catalogue et aux interfaces.

## 1. Ce que j'ai réalisé sur ma branche

### Core et organisation du backend

J'ai travaillé sur une base commune en Java, sans framework, pour que chacun puisse développer son module sans avoir à réécrire la connexion à la base de données, la sécurité, le routage ou la gestion des erreurs.

Le principe est de garder un Core indépendant des modules métier. Chaque module crée ses services et enregistre ses propres routes ; le `Main.java` ne fait que les charger.

```text
Requête HTTP
    -> Router / AuthFilter
    -> Handler
    -> Service
    -> DAO / Repository
    -> MySQL
```

Le Core fournit notamment :

- La configuration du serveur et de la base de données.
- La connexion MySQL et la gestion des transactions.
- Le routeur HTTP, les réponses JSON et la gestion des exceptions.
- L'authentification par JWT, le contrôle des rôles et la gestion des sessions.
- L'EventBus pour les échanges entre modules et le Scheduler pour les tâches périodiques.

J'ai également séparé les fichiers de configuration propres à chaque développeur des fichiers versionnés. Les secrets, les fichiers `application.properties` et `.env`, ainsi que les dossiers générés comme `target/` et `node_modules/`, ne doivent pas être poussés sur GitHub.

### Module Personnel

C'est le premier module métier sur lequel je me suis concentré. J'ai gardé tous les employés dans un seul module, car ils partagent les mêmes informations et les mêmes opérations de gestion. Leur rôle permet ensuite de distinguer leurs droits et leur interface.

Les principales fonctionnalités sont :

- Gestion des employés : consultation, création, modification et activation/désactivation.
- Authentification et contrôle des accès selon les rôles.
- Gestion des affectations horaires et prévention des chevauchements.
- Consultation des activités des employés.
- Journal des actions avec filtres et pagination, y compris les opérations de gestion du planning.

Les rôles employés existants sont `RESPONSABLE` (administrateur), `SERVEUR`, `CUISINIER`, `CAISSIER` et `LIVREUR`.

### Frontend et dashboard Responsable

J'ai mis en place le frontend avec React, React Router et Tailwind CSS 3. Le but est d'avoir une structure commune tout en gardant un espace séparé pour chaque rôle.

Après connexion, l'utilisateur est redirigé vers le dashboard correspondant au rôle renvoyé par le backend. Les routes privées et le contrôle des rôles empêchent l'accès aux autres espaces.

L'interface administrateur comprend déjà :

- Vue d'ensemble.
- Gestion des employés.
- Planning.
- Journal des actions avec recherche, filtres et pagination.
- Gestion des sessions.
- Fenêtres de confirmation et notifications de connexion/déconnexion.

J'ai ajouté les logos et une identité visuelle commune. Les couleurs et la configuration Tailwind sont centralisées pour faciliter les changements de design.

Pour l'organisation du code, j'ai séparé les dashboards, les composants réutilisables, le contexte d'authentification et les appels API. Toutes les URLs du backend sont regroupées dans `frontend/src/tools/Endpoints.js`, ce qui évite de les écrire directement dans les composants.

Les espaces Serveur, Cuisinier, Caissier et Livreur sont déjà prévus dans le routeur, mais leurs fonctionnalités métier restent à développer.

### Gestion des sessions

J'ai amélioré le système JWT pour pouvoir contrôler les connexions depuis le serveur au lieu de dépendre uniquement de la date d'expiration du token.

À chaque connexion, une session est créée dans la table `session_employe`. Le JWT contient un identifiant unique (`jti`) qui permet au backend de retrouver cette session. Le token complet n'est pas stocké dans la base ; côté frontend employé, il est conservé dans `sessionStorage`.

L'AuthFilter vérifie le JWT, la session, l'état du compte et le rôle actuel avant d'autoriser une requête.

Un employé peut consulter et terminer ses propres sessions. Le responsable peut aussi gérer celles des employés depuis le dashboard. La déconnexion révoque la session courante sans fermer automatiquement les autres connexions du même compte. Un changement de mot de passe, un changement de rôle ou une désactivation révoque toutes les sessions concernées.

Les actions explicites de gestion des sessions sont enregistrées dans le journal. La durée des JWT reste définie par `jwt.duree.minutes`, et les sessions terminées depuis plus de 30 jours sont nettoyées périodiquement.

**Routes ajoutées pour les sessions :**

| Méthode | Route | Accès |
|---|---|---|
| POST | `/api/auth/logout` | Employé connecté |
| GET | `/api/auth/sessions` | Ses propres sessions |
| DELETE | `/api/auth/sessions/{id}` | Une session de son compte |
| GET | `/api/employes/{id}/sessions` | Responsable |
| DELETE | `/api/employes/{id}/sessions/{sessionId}` | Responsable |

À noter : fermer un onglet sans se déconnecter ne révoque pas immédiatement la session côté serveur. Pour le moment, il n'y a pas de refresh token ni de fonctionnalité « remember me ».

## 2. Intégration du travail des autres branches

Pour préparer les prochaines interfaces, j'ai récupéré le travail de mes coéquipiers sur les modules Commande, Cuisine et Livraison, en conservant les modifications que j'avais déjà apportées au Core, au Personnel et au frontend.

Les modules Client et Salle, déjà présents dans ma version, sont également conservés. Il ne s'agit donc pas d'une réécriture des modules du reste de l'équipe, mais de leur intégration dans la structure commune.

Dans la version de travail actuelle, le `Main.java` charge sept modules :

| Module | Fonction |
|---|---|
| Demo | Vérification du fonctionnement du serveur |
| Personnel | Employés, authentification, planning, journal et sessions |
| Client | Fiches clients, notifications et nouvelle authentification client |
| Salle | Tables et réservations |
| Commande | Création, suivi et historique des commandes |
| Cuisine | Postes de cuisine et incidents |
| Livraison | Création, affectation et suivi des livraisons |

### Adaptations que j'ai apportées pendant l'intégration

J'ai harmonisé certains contrats avec les contraintes du schéma SQL commun. Il est important de conserver ces valeurs pour éviter que les modules et la base utilisent des statuts différents.

| Valeur utilisée initialement | Valeur retenue |
|---|---|
| Commande : `PAYEE` | `TERMINEE` (fin du traitement, pas un paiement) |
| Ligne de commande : `EN_COURS` | `EN_PREPARATION` |
| Incident : `RUPTURE_INGREDIENT` | `INGREDIENT_MANQUANT` |
| Incident : `MATERIEL_PANNE` | `PANNE_MATERIEL` |
| Livraison : `EN_COURS` | `RECUPEREE`, puis `EN_ROUTE` |
| Livraison : `ANNULEE` | Pas de transition exposée pour le moment ; `ECHOUEE` nécessite un motif |
| Client : colonne SQL `adresse` | `adresse_livraison` ; le champ JSON reste `adresse` |

J'ai aussi adapté les droits d'accès : un livreur ne peut consulter que les livraisons qui lui sont affectées, seul le responsable peut attribuer une livraison, et les changements de statut d'une commande sont contrôlés selon le rôle. Le prix et la disponibilité des produits sont vérifiés côté serveur lors de la création d'une commande.

Le module de facturation n'est pas encore connecté. Une commande `TERMINEE` ne signifie donc pas qu'elle a été payée. Les frais de livraison sont encore saisis par l'opérateur et la synchronisation automatique entre commande et livraison reste à terminer.

### Routes des modules intégrés

Les 18 routes de Commande, Cuisine et Livraison sont ajoutées à la version de travail, avec leurs URLs centralisées côté frontend. Elles nécessitent un JWT employé valide et les permissions correspondantes.

R = Responsable, S = Serveur, C = Caissier, K = Cuisinier, L = Livreur.

| Méthode | Route | Accès |
|---|---|---|
| GET | `/api/commandes` | R, S, C, K |
| GET | `/api/commandes/{id}` | R, S, C, K |
| POST | `/api/commandes` | R, S, C |
| PATCH | `/api/commandes/{id}/statut` | R, S, C, K (selon la transition) |
| POST | `/api/commandes/{id}/annuler` | R, S, C |
| GET | `/api/cuisine/postes` | R, S, C, K |
| POST | `/api/cuisine/postes` | R |
| PUT | `/api/cuisine/postes/{id}` | R |
| DELETE | `/api/cuisine/postes/{id}` | R |
| GET | `/api/cuisine/incidents` | R, K |
| POST | `/api/cuisine/incidents` | R, K |
| PATCH | `/api/cuisine/incidents/{id}/resolution` | R, K |
| GET | `/api/livraisons` | R, S, C |
| GET | `/api/livraisons/mes-livraisons` | L |
| GET | `/api/livraisons/{id}` | R, S, C, L (affectation propre pour L) |
| POST | `/api/livraisons` | R, S, C |
| PATCH | `/api/livraisons/{id}/assigner` | R |
| PATCH | `/api/livraisons/{id}/statut` | R, L (affectation propre pour L) |

Les listes de commandes, livraisons et incidents sont paginées. Le détail d'une commande contient la commande, ses lignes et son historique.

Le déroulement normal d'une commande est :

```text
EN_ATTENTE -> CONFIRMEE -> EN_PREPARATION -> PRETE
    -> SERVIE -> TERMINEE (sur place / à emporter)
    -> EN_LIVRAISON -> LIVREE -> TERMINEE (livraison)
```

Pour une livraison :

```text
EN_ATTENTE -> ASSIGNEE -> RECUPEREE -> EN_ROUTE -> LIVREE
```

Un échec peut être déclaré aux étapes autorisées, avec un motif. Les changements de statut de la livraison et de la commande ne sont pas encore synchronisés automatiquement.

### Routes Client et Salle déjà disponibles

Ces routes existaient avant la dernière intégration et doivent servir aux interfaces métier des employés.

| Méthode(s) | Route |
|---|---|
| GET, POST | `/api/clients` |
| GET, PUT | `/api/clients/{id}` |
| GET | `/api/clients/{id}/notifications` |
| GET, POST | `/api/tables` |
| GET | `/api/tables/disponibles` |
| PATCH | `/api/tables/{id}/statut` |
| GET, POST | `/api/reservations` |
| PATCH | `/api/reservations/{id}/confirmer` |
| PATCH | `/api/reservations/{id}/annuler` |
| PATCH | `/api/reservations/{id}/honorer` |
| PATCH | `/api/reservations/{id}/non-honoree` |
| PATCH | `/api/reservations/{id}/table` |

Les fiches clients sont gérées par le responsable, le serveur et le caissier ; les notifications de cette API sont réservées au responsable. Les opérations d'écriture sur les tables et réservations sont réservées au responsable et au serveur.

## 3. Étape actuelle : authentification des clients

En regardant le module Client, je me suis rendu compte qu'il servait surtout à gérer les fiches clients depuis les interfaces du personnel. Or, un client doit aussi pouvoir se connecter à son propre espace, consulter les produits, passer une commande et suivre son état.

J'ai donc commencé par préparer son authentification dans le backend, avant de créer son interface React.

Pour ne pas mélanger les comptes des clients et ceux des employés, j'ai ajouté :

- `compte_client` : compte d'accès au portail, associé à une fiche dans la table `client`.
- `session_client` : sessions du client, séparées de celles du personnel.
- Le rôle `CLIENT` et un mécanisme d'authentification distinct dans le Core.
- Les traitements d'inscription, de connexion, de consultation du profil et de déconnexion.

L'inscription crée la fiche client et son compte dans une seule transaction. Le mot de passe est haché avec BCrypt. L'adresse email de connexion est distincte de l'email de contact modifiable par le personnel. Une fiche existante n'est pas automatiquement reliée à un nouveau compte sur la seule base de son email.

Le client utilise le même principe JWT/session que le personnel, mais avec son propre domaine d'identité. Même si un client et un employé ont le même ID numérique, leurs comptes et sessions ne sont pas confondus. Le rôle `TOUS` reste réservé aux employés.

**Nouvelles routes :**

| Méthode | Route | Accès | Succès |
|---|---|---|---|
| POST | `/api/client/auth/register` | Public | 201 |
| POST | `/api/client/auth/login` | Public | 200 |
| GET | `/api/client/auth/me` | CLIENT | 200 |
| POST | `/api/client/auth/logout` | CLIENT | 204 |

Exemple d'inscription (données fictives pour une base de test) :

```json
{
  "nom": "Test",
  "prenom": "Client",
  "telephone": "0600000000",
  "email": "client@example.test",
  "adresse": "Casablanca",
  "motDePasse": "UnMotDePasseTest2026"
}
```

L'inscription renvoie le profil ; la connexion renvoie le token et le profil. Les routes privées utilisent `Authorization: Bearer <token>`. Un client ne doit pas pouvoir accéder aux routes internes du personnel, et inversement.

Le code de cette étape est préparé, mais je dois encore valider l'ensemble du scénario avec Maven, MySQL et Postman avant de considérer cette partie terminée. L'interface client React n'est pas encore développée. La vérification de l'email, la récupération du mot de passe, l'activation des anciennes fiches et la limitation des tentatives de connexion restent à ajouter avant une ouverture au public.

## 4. Comment lancer ma version du projet

Pour ceux qui veulent tester mon avancement en local, il faut partir de la branche `youssef` à jour avec les changements concernés, sans écraser vos modifications non enregistrées. Je précise que les dernières modifications préparées doivent encore être validées et intégrées au dépôt si elles ne sont pas déjà présentes.

### Configuration

- Java (le projet Maven cible Java 17), Maven, MySQL/XAMPP et Node.js/npm.
- Copier `backend/demo/src/main/resources/application.example.properties` vers `application.properties` dans le même dossier et adapter les paramètres MySQL et JWT. Utiliser une clé JWT personnelle.
- Copier `frontend/.env.example` vers `frontend/.env`.
- Démarrer MySQL dans XAMPP.

Sur une base neuve uniquement, importer `backend/demo/src/main/resources/schemas.sql` pour créer `restaurant_db`.

Si vous avez déjà une base de données avec vos informations, il ne faut surtout pas réimporter ce fichier : il contient un `DROP DATABASE`. Sauvegardez la base, puis appliquez uniquement les migrations manquantes, dans l'ordre :

| Migration | Modification |
|---|---|
| `001_session_employe.sql` | Ajout des sessions employés |
| `002_client_auth.sql` | Ajout des comptes et sessions clients |

Les migrations se trouvent dans `backend/demo/src/main/resources/migrations/`. Elles ne sont pas destinées à effacer vos données. Les modules Commande, Cuisine et Livraison utilisent les tables déjà prévues dans le schéma commun ; vérifier le schéma local avant de les tester, notamment la colonne `client.adresse_livraison`.

### Backend

Depuis la racine du projet :

```powershell
cd backend/demo
mvn clean test
mvn compile exec:java
```

API : `http://localhost:8080`.

### Frontend

Dans un deuxième terminal, depuis la racine :

```powershell
cd frontend
npm ci
npm run dev
```

Interface : `http://localhost:5173`.

J'ai également ajouté la tâche VS Code **Platelio: Start Full Stack** dans `.vscode/tasks.json` pour lancer simultanément les deux parties après configuration et installation des dépendances.

### Tests Postman

Les collections de test préparées pour partager et vérifier le comportement des différentes parties sont :

- `Platelio_Sessions.postman_collection.json` : authentification, sessions multiples, droits et révocation.
- `Platelio_Interfaces.postman_collection.json` : modules Client, Salle, Commande, Cuisine et Livraison.
- `Platelio_Client_Auth.postman_collection.json` : 19 requêtes pour l'inscription du client, les connexions, l'isolation des rôles et la révocation des sessions.

Utiliser les identifiants de vos comptes de test dans les variables de collection sans partager les mots de passe ni les tokens. Pour les modules métier, vérifiez les IDs de produits, tables et postes de cuisine avant les opérations d'écriture. Certains scénarios créent des données ou désactivent un compte de test : ne les lancez pas sur une base de production.

Les principaux résultats attendus sont : `200/201` pour les opérations réussies, `204` pour une déconnexion, `401` pour une session absente ou révoquée, `403` pour un accès interdit et `409` pour une inscription en double.

La gestion du personnel et le dashboard ont déjà été testés au cours du développement. Pour les dernières intégrations et l'authentification client, les contrôles de code et des tests unitaires de logique ont été effectués ; le scénario d'intégration complet sur une vraie base MySQL reste à valider.

## 5. Où j'en suis et ce que je compte faire ensuite

| Partie | État actuel |
|---|---|
| Core et structure commune | En place |
| Personnel, planning et journal | En place |
| Login et dashboard Responsable | En place |
| Gestion des sessions employés | En place |
| Client et Salle (gestion interne) | Backend présent ; interfaces à faire |
| Commande, Cuisine et Livraison | Modules de l'équipe intégrés et adaptés ; tests d'intégration à terminer |
| Authentification du client | Étape actuelle : code préparé, validation locale à finaliser |
| Catalogue et produits | API à développer ou à intégrer avec le module de l'équipe |
| Portail client, panier et commande en ligne | À faire |
| Dashboards Serveur, Cuisinier, Caissier et Livreur | Routes et structures prévues ; fonctionnalités à compléter |
| Facturation, paiements et stock | À intégrer et à relier aux autres modules |

Pour la suite, mon objectif est de travailler dans cet ordre :

1. Terminer les tests de l'authentification client.
2. Développer ou intégrer le module Catalogue/Produits avec le coéquipier responsable de cette partie.
3. Créer l'interface client (connexion, inscription, catalogue et panier), puis relier la réservation, la commande et son suivi au backend.
4. Compléter les interfaces du personnel selon les responsabilités de chaque rôle : serveur (salle et commandes), cuisinier (préparation), caissier (encaissement) et livreur (livraisons).
5. Relier les modules aux événements, au journal, au stock et à la facturation, puis tester le parcours complet.

L'idée est de faire avancer les interfaces à partir d'APIs réellement disponibles plutôt que de construire des écrans avec des données fictives ou des actions qui ne fonctionnent pas encore. De votre côté, vous pouvez continuer à développer vos modules avec le Core commun. Quand on doit modifier un modèle partagé, un rôle, un statut SQL ou le format d'une réponse API, il vaut mieux se mettre d'accord avant de faire la fusion pour éviter de casser le travail des autres.

Voilà où j'en suis pour le moment sur `youssef`. Je vais maintenant me concentrer sur la validation du portail client côté backend, puis passer au catalogue.
