# Platelio — État d'avancement de ma branche `youssef`

**Youssef Fissal — 19 décembre 2026**

Salut à tous,

Je fais ce point pour vous expliquer où j'en suis sur ma branche et pour qu'on ait tous une idée de ce qui a été ajouté, de ce qui est déjà exploitable et de ce qu'il reste à faire.

Au début, je me suis surtout concentré sur le Core du backend et la gestion du personnel. Ensuite, j'ai travaillé sur l'authentification, le dashboard administrateur et la gestion des sessions. J'ai aussi intégré les modules développés dans les autres branches afin de préparer la suite du frontend.

Depuis ce premier travail, j'ai préparé l'authentification des clients, développé le module Catalogue et ajouté la gestion des produits, des catégories et des photos dans le dashboard Responsable. Je suis maintenant à la fin de cette partie : il reste à vérifier le parcours complet sur notre environnement local avant de passer à l'interface client.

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
- Gestion des produits (prix, disponibilité, temps de préparation et photos).
- Gestion des catégories du menu.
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

Dans la version de travail actuelle, le `Main.java` charge huit modules :

| Module | Fonction |
|---|---|
| Demo | Vérification du fonctionnement du serveur |
| Personnel | Employés, authentification, planning, journal et sessions |
| Client | Fiches clients, notifications et nouvelle authentification client |
| Salle | Tables et réservations |
| Catalogue | Produits, catégories, disponibilité et images |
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

## 3. Authentification des clients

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

## 4. Module Catalogue et gestion des produits dans le dashboard

Après avoir préparé l'authentification du client, j'ai travaillé sur le catalogue. Je voulais que le client et les employés consultent les mêmes produits, et que le responsable puisse gérer le menu sans modifier le code ou la base de données à la main.

### Organisation du backend

J'ai ajouté le module `catalogue` en gardant l'organisation des autres modules (`model`, `dto`, `dao`, `service`, `handler`, avec un dossier `media` pour le traitement des images). Il utilise le Core commun pour les requêtes, les transactions, la pagination et le contrôle des accès.

Le module réutilise la table `produit` déjà présente dans le schéma. Il n'y a donc pas de deuxième catalogue indépendant. Le `CatalogueModule` est chargé dans `Main.java` avant le module Commande. Celui-ci récupère le `CatalogueService` dans l'AppContext au lieu de dupliquer les règles du catalogue.

J'ai ajouté :

- La consultation publique des produits disponibles, même pour un visiteur non connecté.
- La consultation et la gestion de tous les produits par le responsable.
- La recherche par nom ou description, les filtres par type ou catégorie et la pagination côté serveur.
- La création et la modification du nom, de la description, du prix, de la catégorie, du temps de préparation et de la disponibilité d'un produit.
- Des contrôles côté serveur sur les champs, notamment le prix, le temps de préparation et la catégorie.

La suppression physique d'un produit n'est pas proposée : on le retire de la vente pour préserver ses liens avec les anciennes commandes. Lors de la création d'une commande, le `CommandeService` appelle le catalogue dans sa transaction pour vérifier le prix et la disponibilité des produits. Si le prix a changé depuis la sélection du client ou si le produit n'est plus disponible, la commande est refusée. Les anciennes lignes de commande conservent leurs prix historiques.

### Catégories dynamiques et types métier

Au début, le produit était classé seulement selon six types fixes :

`ENTREE`, `PLAT`, `DESSERT`, `BOISSON`, `ACCOMPAGNEMENT`, `AUTRE`.

J'ai gardé ces types pour préserver le contrat entre les modules, notamment avec la cuisine. En revanche, j'ai ajouté une table `categorie_produit` pour permettre au responsable de créer de nouvelles catégories sans changer le code Java.

Par exemple, on peut créer « Pizzas », « Burgers » et « Tajines », toutes rattachées au type `PLAT`. Le type d'une catégorie existante reste fixe, mais on peut changer son nom et son état. Chaque ancien produit est rattaché à la catégorie de base correspondant à son type lors de la migration.

Un produit possède maintenant deux niveaux de disponibilité :

```text
Disponibilité effective = disponibleManuellement ET categorieActive
```

Désactiver une catégorie masque tous ses produits du catalogue public, sans changer les réglages individuels. Si on la réactive, seuls les produits dont la vente était autorisée redeviennent disponibles. Le responsable voit toujours les produits indisponibles et les catégories inactives.

Le lien entre la table produit et la catégorie garantit aussi que le type historique du produit correspond à celui de sa catégorie. Cela évite d'introduire de nouvelles valeurs incompatibles avec le reste du projet. Le stock et les recettes ne calculent pas encore automatiquement la disponibilité.

### Stockage et gestion des images

Pour les photos, j'ai finalement choisi un stockage de fichiers côté backend plutôt que d'enregistrer les images elles-mêmes dans MySQL. La colonne `produit.image_url` conserve uniquement le chemin de l'image.

Le dossier par défaut est `backend/uploads/produits/` lorsqu'on lance Maven depuis `backend/demo`. Il est configurable avec `catalogue.images.dir` dans `application.properties` ou avec la variable `CATALOGUE_IMAGES_DIR`. Le dossier d'uploads doit rester hors du code source versionné ; il faut le sauvegarder avec la base pour conserver les photos.

Le fonctionnement est le suivant :

```text
Dashboard Responsable
    -> POST /api/produits/{id}/image (multipart/form-data, champ image)
    -> ProduitImageHandler
    -> ImageProduitService
    -> ProduitImageStorage : validation, décodage et stockage avec un nom unique
    -> Mise à jour de produit.image_url dans MySQL et du journal
    -> Retour du produit avec son chemin d'image
    -> GET /uploads/produits/{nom} pour afficher la photo
```

Les fichiers acceptés pour l'upload sont JPEG et PNG, dans la limite de 5 Mio, de 4 000 pixels par dimension et de 12 millions de pixels au total. Le serveur vérifie le contenu réel de l'image, ne réutilise pas le nom fourni par le navigateur et ne permet pas l'accès à un dossier arbitraire. L'ajout, le remplacement et la suppression passent par des routes dédiées ; en cas de remplacement réussi, l'ancien fichier géré est supprimé après la mise à jour en base. Les références externes HTTPS ou les anciens chemins statiques restent compatibles.

La photo peut être changée ou retirée sans supprimer le produit. Ce stockage est adapté à notre environnement de développement ; il faudra prévoir des sauvegardes et éventuellement un stockage partagé si on déploie plusieurs instances du serveur.

### Journal et échanges entre modules

Les opérations administratives sur les produits, les catégories et les photos sont enregistrées avec le `JournalService` du module Personnel. J'ai ajouté les libellés correspondants dans le journal du dashboard et le filtre Catalogue.

Pour vérifier un produit avant de créer une commande, je passe directement par `CatalogueService`, et non par l'EventBus, car la réponse doit être immédiate et faire partie de la même transaction. L'EventBus reste utile pour notifier les autres modules d'un changement métier (création, changement de statut ou annulation de commande). Les événements catalogue nécessaires au stock, aux notifications ou à d'autres automatisations pourront être ajoutés quand ces modules seront reliés ; ils ne sont pas nécessaires pour afficher et gérer le menu aujourd'hui.

### Routes du catalogue

Les URLs sont centralisées dans `frontend/src/tools/Endpoints.js`, comme pour les autres modules.

| Méthode | Route | Accès |
|---|---|---|
| GET | `/api/catalogue/types` | Public |
| GET | `/api/catalogue/categories` | Public — catégories actives |
| GET | `/api/catalogue/produits` | Public — produits disponibles |
| GET | `/api/catalogue/produits/{id}` | Public — produit disponible |
| GET | `/api/categories` | Responsable — toutes les catégories |
| GET | `/api/categories/{id}` | Responsable |
| POST | `/api/categories` | Responsable |
| PUT | `/api/categories/{id}` | Responsable |
| PATCH | `/api/categories/{id}/activation` | Responsable |
| GET | `/api/produits` | Responsable — tous les produits |
| GET | `/api/produits/{id}` | Responsable |
| POST | `/api/produits` | Responsable |
| PUT | `/api/produits/{id}` | Responsable |
| PATCH | `/api/produits/{id}/disponibilite` | Responsable |
| POST | `/api/produits/{id}/image` | Responsable |
| DELETE | `/api/produits/{id}/image` | Responsable |
| GET | `/uploads/produits/{nom}` | Public — image gérée |

Les listes de produits renvoient `elements`, `page`, `taille` et `total`. Les paramètres de recherche sont `q`, `categorie` (type fixe), `categorieId`, `page` et `taille`. Le responsable peut en plus filtrer avec `disponible=true/false`. Les catégories de gestion sont renvoyées sous forme de liste.

Exemple de création d'un produit après avoir créé sa catégorie (adapter l'ID à la base locale) :

```json
{
  "nom": "Pizza Margherita",
  "description": "Tomate et mozzarella",
  "prixUnitaire": 49.90,
  "categorieId": 3,
  "disponibleManuellement": true,
  "tempsPreparationEstimeMin": 15
}
```

Le type est déduit de la catégorie par le serveur. Une fois le produit créé, on utilise son ID pour envoyer sa photo.

### Extension du dashboard Responsable

J'ai ensuite relié le catalogue à deux nouvelles pages React, en gardant les layouts, les couleurs, les composants et les popups du dashboard existant :

| Page | Route frontend | Fonctionnalités |
|---|---|---|
| Produits | `/admin/produits` | Cartes avec photos, prix en MAD, catégories, temps de préparation, statuts, recherche, filtres et pagination ; création, modification et activation/désactivation de la vente |
| Catégories | `/admin/categories` | Liste des catégories et types, recherche, filtres et compteurs ; création, modification et activation/désactivation |

J'ai séparé la page Produits, les cartes, le formulaire produit et la fenêtre de gestion des photos. Après la création d'un produit, cette dernière s'ouvre pour permettre d'ajouter une photo, mais le produit peut aussi être créé sans image. On peut remplacer ou supprimer une image directement depuis cette fenêtre.

J'ai conservé les composants communs de confirmation, de chargement et de gestion des erreurs. Les appels administratifs du catalogue sont regroupés dans `frontend/src/dashboards/admin/api/catalogueApi.js` ; la gestion multipart et la résolution des URLs d'image restent dans `frontend/src/api/productImages.js`. Les deux pages sont intégrées au routeur et à la sidebar de l'administration. Le `RoleGuard` continue de protéger l'espace Responsable et le backend vérifie également les droits.

J'ai aussi corrigé la configuration de l'URL Axios pour éviter le double préfixe `/api/api` lorsqu'une ancienne variable `VITE_API_URL` se termine par `/api`.

Le code des deux pages est préparé. Les appels API (dont le multipart), le rendu des composants et ESLint ont été vérifiés avec des tests isolés. L'essai complet de l'interface avec notre serveur Java et MySQL reste à faire localement ; le build Vite n'a pas pu être vérifié dans l'environnement de test Linux à cause d'une dépendance native manquante de Rolldown.

## 5. Comment lancer ma version du projet

Pour ceux qui veulent tester mon avancement en local, il faut partir de la branche `youssef` à jour avec les changements concernés, sans écraser vos modifications non enregistrées. Je précise que les dernières modifications préparées doivent encore être validées et intégrées au dépôt si elles ne sont pas déjà présentes.

### Configuration

- Java (le projet Maven cible Java 17), Maven, MySQL/XAMPP et Node.js/npm.
- Copier `backend/demo/src/main/resources/application.example.properties` vers `application.properties` dans le même dossier et adapter les paramètres MySQL et JWT. Utiliser une clé JWT personnelle.
- Copier `frontend/.env.example` vers `frontend/.env` et utiliser `VITE_API_URL=http://localhost:8080` (les endpoints contiennent déjà `/api`).
- Vérifier que le backend peut écrire dans le dossier configuré pour les images (`catalogue.images.dir`). Ne pas inclure les uploads locaux dans Git.
- Démarrer MySQL dans XAMPP.

Sur une base neuve uniquement, importer `backend/demo/src/main/resources/schemas.sql` pour créer `restaurant_db`.

Si vous avez déjà une base de données avec vos informations, il ne faut surtout pas réimporter ce fichier : il contient un `DROP DATABASE`. Sauvegardez la base, puis appliquez uniquement les migrations manquantes, dans l'ordre :

| Migration | Modification |
|---|---|
| `001_session_employe.sql` | Ajout des sessions employés |
| `002_client_auth.sql` | Ajout des comptes et sessions clients |
| `003_catalogue_image.sql` | Ajout de la colonne `produit.image_url` sur l'ancien schéma |
| `004_catalogue_categories.sql` | Création des catégories dynamiques, catégories de base, rattachement des produits existants et contrainte de cohérence type/catégorie |

Les migrations se trouvent dans `backend/demo/src/main/resources/migrations/`. Elles ne sont pas destinées à effacer vos données. Le schéma complet de la version actuelle contient déjà ces ajouts ; sur une base existante, sauvegarder les données et arrêter le backend avant d'appliquer les migrations manquantes. Après la migration 004, le fichier facultatif `backend/demo/src/main/resources/seeds/003_catalogue_demo.sql` permet d'ajouter 20 produits fictifs de démonstration sans effacer les produits existants. Les modules Commande, Cuisine et Livraison utilisent les tables déjà prévues dans le schéma commun ; vérifier le schéma local avant de les tester, notamment la colonne `client.adresse_livraison`.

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
- `Platelio_Catalogue.postman_collection.json` : consultation publique, gestion des produits et vérification des prix et de la disponibilité avant commande.
- `Platelio_Categories.postman_collection.json` : catégories dynamiques, validation, activation et disponibilité effective.
- `Platelio_Product_Images.postman_collection.json` : ajout, consultation, remplacement et suppression des images, et contrôle des permissions.

Utiliser les identifiants de vos comptes de test dans les variables de collection sans partager les mots de passe ni les tokens. Pour les modules métier, vérifiez les IDs de produits, tables et postes de cuisine avant les opérations d'écriture. Certains scénarios créent des données ou désactivent un compte de test : ne les lancez pas sur une base de production.

Les principaux résultats attendus sont : `200/201` pour les opérations réussies, `204` pour une déconnexion, `401` pour une session absente ou révoquée, `403` pour un accès interdit et `409` pour une inscription en double.

La gestion du personnel et le dashboard initial ont déjà été testés au cours du développement. Pour les dernières intégrations, l'authentification client et le catalogue, les contrôles de code et des tests isolés de logique ont été effectués ; le scénario d'intégration complet sur une vraie base MySQL reste à valider.

### Test des nouvelles pages administrateur

1. Se connecter en tant que Responsable et ouvrir Catégories.
2. Créer une catégorie « Pizzas » du type `PLAT`.
3. Depuis Produits, créer un produit avec cette catégorie, un prix et un temps de préparation.
4. Ajouter une photo JPEG ou PNG, puis tester son remplacement et sa suppression.
5. Tester la recherche, les filtres et la modification du prix.
6. Désactiver la catégorie et vérifier que ses produits n'apparaissent plus dans le catalogue public ; la réactiver et vérifier la disponibilité individuelle.
7. Vérifier les actions dans le journal.
8. Se connecter comme Serveur et essayer d'accéder à `/admin/produits` et `/admin/categories` : l'accès doit être refusé (403).

Ces étapes doivent permettre à chacun de vérifier les nouvelles fonctionnalités avec ses propres données de test.

## 6. Où j'en suis et ce que je compte faire ensuite

| Partie | État actuel |
|---|---|
| Core et structure commune | En place |
| Personnel, planning et journal | En place |
| Login et dashboard Responsable | En place |
| Gestion des sessions employés | En place |
| Client et Salle (gestion interne) | Backend présent ; interfaces à faire |
| Commande, Cuisine et Livraison | Modules de l'équipe intégrés et adaptés ; tests d'intégration à terminer |
| Authentification du client | Backend préparé ; validation locale à finaliser |
| Catalogue et produits | Backend préparé ; connecté au module Commande et au journal |
| Catégories dynamiques et images | Backend préparé ; migrations et tests locaux à vérifier |
| Dashboard Responsable — catalogue | Dernière étape réalisée : pages Produits et Catégories reliées aux APIs ; test complet à finaliser |
| Portail client, panier et commande en ligne | À faire |
| Dashboards Serveur, Cuisinier, Caissier et Livreur | Routes et structures prévues ; fonctionnalités à compléter |
| Facturation, paiements et stock | À intégrer et à relier aux autres modules |

Pour la suite, mon objectif est de travailler dans cet ordre :

1. Valider localement l'authentification client, les APIs catalogue et la gestion des produits, catégories et photos dans le dashboard Responsable, puis intégrer les changements concernés dans la branche.
2. Créer l'interface client (inscription, connexion, catalogue public, détail des produits et panier).
3. Ajouter les opérations de commande et de réservation en ligne avec des routes dédiées au client. L'identité devra être déduite de son JWT, afin qu'il ne puisse pas consulter ou commander au nom d'un autre client. Relier ensuite le suivi des commandes et livraisons à son espace.
4. Compléter les interfaces du personnel selon les responsabilités de chaque rôle : serveur (salle et commandes), cuisinier (préparation), caissier (encaissement) et livreur (livraisons).
5. Relier les modules aux événements, au journal, au stock et à la facturation, puis tester le parcours complet.

L'idée est de faire avancer les interfaces à partir d'APIs réellement disponibles plutôt que de construire des écrans avec des données fictives ou des actions qui ne fonctionnent pas encore. De votre côté, vous pouvez continuer à développer vos modules avec le Core commun. Quand on doit modifier un modèle partagé, un rôle, un statut SQL ou le format d'une réponse API, il vaut mieux se mettre d'accord avant de faire la fusion pour éviter de casser le travail des autres.

Voilà où j'en suis pour le moment sur `youssef`. La prochaine étape sera le portail client React, après les vérifications locales du catalogue et de l'authentification. On disposera ainsi d'un menu géré par le responsable et consultable par les clients à partir des mêmes données.
L