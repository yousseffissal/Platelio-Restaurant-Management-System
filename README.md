<div align="center">

<img src="docs/assets/readme/platelio-logo.png" alt="Platelio" width="375">

<table width="100%">
  <tr>
    <td width="20%" align="center" valign="middle">
      <img src="docs/assets/readme/universite-hassan-1.png" alt="Logo de l’Université Hassan Ier" width="112">
    </td>
    <td width="60%" align="center" valign="middle">
      <h2>Système intégré de gestion de restaurant</h2>
      <strong>Université Hassan Ier</strong><br>
      <strong>Faculté des Sciences et Techniques de Settat</strong><br><br>
     Mini-prjet de Java avancé<br>
     Année universitaire 2026–2027<br><br>
<strong>Encadré par M. Said El Kafhali</strong>
    </td>
    <td widoth="20%" align="center" valign="middle">
      <img src="docs/assets/readme/fst-settat.png" alt="Logo de la Faculté des Sciences et Techniques de Settat" width="112">
    </td>
  </tr>
</table>

<p align="center">
<img src="docs/assets/readme/badges/java.svg" alt="Java 17+" height="30">
<img src="docs/assets/readme/badges/maven.svg" alt="Maven" height="30">
<img src="docs/assets/readme/badges/react.svg" alt="React" height="30">
<img src="docs/assets/readme/badges/tailwind.svg" alt="Tailwind CSS" height="30">
<img src="docs/assets/readme/badges/redux.svg" alt="Redux Toolkit" height="30">
<br>
<img src="docs/assets/readme/badges/mysql.svg" alt="MySQL" height="30">
<img src="docs/assets/readme/badges/mariadb.svg" alt="MariaDB" height="30">
<img src="docs/assets/readme/badges/nodejs.svg" alt="Node.js" height="30">
<img src="docs/assets/readme/badges/vite.svg" alt="Vite" height="30">
<img src="docs/assets/readme/badges/axios.svg" alt="Axios" height="30">
</p>

[Présentation](#1-présentation-du-projet) · [Équipe](#2-équipe-du-projet) · [Fonctionnalités](#3-fonctionnalités-principales) · [Architecture](#4-architecture-et-technologies) · [Installation](#6-installation-et-exécution)

</div>

---

## 1. Présentation du projet

**Platelio** est une application web de gestion de restaurant qui centralise les activités du personnel, les commandes, la cuisine, les réservations, les livraisons, la facturation, la caisse et les stocks.

L'objectif est de coordonner les différents acteurs du restaurant à travers un système unique, de garantir la traçabilité des opérations et de fournir au responsable des indicateurs d'aide à la décision.

Le projet repose sur un serveur HTTP développé en **Java, sans framework web**, une interface React et une base de données relationnelle.

## 2. Équipe du projet

<p align="center">
  <img src="docs/assets/readme/team-card.svg"
       alt="Équipe Platelio"
       width="100%">
</p>

## 3. Fonctionnalités principales

| Espace          | Principales fonctionnalités                                                                                                                       |
| :-------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Responsable** | Gestion du personnel, planning, sessions, journal d'activité, catalogue, promotions, tables, stocks, fournisseurs, caisse et rapports financiers. |
| **Serveur**     | Accueil et installation des clients, suivi des tables et des visites, prise de commandes, service et édition de l'addition.                       |
| **Cuisinier**   | File de préparation par poste et mode de consommation, suivi des statuts, signalement des incidents et consultation du stock.                     |
| **Caissier**    | Réservations téléphoniques, validation des arrivées, encaissements, factures, remises des livreurs et remboursements autorisés.                   |
| **Livreur**     | Consultation des commandes à livrer, prise en charge, suivi des livraisons et remise des recettes au caissier.                                    |
| **Client**      | Consultation du catalogue, panier, personnalisation des plats, commandes, suivi, favoris et évaluations.                                          |

Le système prend en charge trois modes de consommation : **sur place**, **à emporter** et **livraison**. Les réservations sont gérées par le personnel de caisse.

## 4. Architecture et technologies

### 4.1. Architecture générale

<p align="center">
  <img src="docs/assets/readme/architecture.png" alt="React (5173) échange avec Java REST (8080) par HTTP/JSON ; Java accède à MySQL/MariaDB (3306) via JDBC/SQL." width="100%">
</p>

L'application repose sur une architecture à trois couches : présentation, logique métier et persistance. Le navigateur communique exclusivement avec l'API REST ; le serveur Java applique les règles métier et accède à la base de données par JDBC.

### 4.2. Pile technologique

<table width="100%">
  <tr>
    <td width="50%" align="left" valign="top">
      <h3>Backend</h3>
      <p><img src="docs/assets/readme/badges/java.svg" alt="Java 17+" height="30">
<img src="docs/assets/readme/badges/maven.svg" alt="Maven" height="30"></p>
      <p>API REST · JDK HttpServer · compilation et gestion des dépendances.</p>
    </td>
    <td width="50%" align="left" valign="top">
      <h3>Frontend</h3>
      <p><img src="docs/assets/readme/badges/react.svg" alt="React" height="30">
<img src="docs/assets/readme/badges/tailwind.svg" alt="Tailwind CSS" height="30">
      <br>
<img src="docs/assets/readme/badges/redux.svg" alt="Redux Toolkit" height="30">
<img src="docs/assets/readme/badges/axios.svg" alt="Axios" height="30"></p>
      <p>Interfaces par rôle · état global · requêtes HTTP · React Router · Recharts.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" align="left" valign="top">
      <h3>Base de données</h3>
      <p><img src="docs/assets/readme/badges/mysql.svg" alt="MySQL" height="30">
<img src="docs/assets/readme/badges/mariadb.svg" alt="MariaDB" height="30"></p>
      <p>JDBC · HikariCP · intégrité relationnelle · transactions SQL.</p>
    </td>
    <td width="50%" align="left" valign="top">
      <h3>Outils frontend</h3>
      <p><img src="docs/assets/readme/badges/nodejs.svg" alt="Node.js" height="30">
<img src="docs/assets/readme/badges/vite.svg" alt="Vite" height="30"></p>
      <p>Installation des dépendances · serveur de développement · compilation des ressources.</p>
    </td>
  </tr>
</table>

| Composants complémentaires | Rôle                                                                              |
| :------------------------- | :-------------------------------------------------------------------------------- |
| JWT et BCrypt              | Authentification, mots de passe hachés, contrôle d'accès par rôle et sessions.    |
| Gson                       | Sérialisation et désérialisation JSON.                                            |
| PDFBox et QR codes         | Génération des documents de restauration et identification rapide des opérations. |
| Jakarta Mail               | Envoi des demandes d'approvisionnement par SMTP.                                  |
| Logback                    | Journalisation technique du serveur.                                              |

### 4.3. Concepts de Java avancé exploités

- **Généricité** : DAO génériques, pagination typée et conversion des résultats SQL.
- **Interfaces et polymorphisme** : contrats des repositories et services, organisation modulaire.
- **Programmation fonctionnelle** : expressions lambda, références de méthodes et Stream API.
- **Concurrence** : pool de threads HTTP, tâches planifiées, collections concurrentes.
- **Gestion des exceptions et des ressources** : exceptions métier, try-with-resources, transactions et rollback.
- **Architecture événementielle** : EventBus pour coordonner les opérations métier, par exemple la facturation et le stock.

## 5. Organisation de l'archive

L'archive de remise comporte le fichier README, le répertoire du code source et celui de la documentation. L'arborescence ci-dessous reprend les répertoires et fichiers de configuration essentiels de la structure communiquée par l'équipe.

<details open>
<summary><strong>Arborescence du projet</strong></summary>

```text
Platelio/
├── code/
│   ├── backend/
│   │   ├── demo/
│   │   │   ├── src/main/
│   │   │   │   ├── java/com/restaurant/
│   │   │   │   │   ├── caisse/
│   │   │   │   │   ├── catalogue/
│   │   │   │   │   ├── client/
│   │   │   │   │   ├── commande/
│   │   │   │   │   ├── core/
│   │   │   │   │   │   ├── exception/
│   │   │   │   │   │   └── pdf/
│   │   │   │   │   ├── cuisine/
│   │   │   │   │   ├── events/
│   │   │   │   │   ├── facturation/
│   │   │   │   │   ├── fournisseur/
│   │   │   │   │   ├── livraison/
│   │   │   │   │   ├── personnel/
│   │   │   │   │   ├── reporting/
│   │   │   │   │   ├── salle/
│   │   │   │   │   ├── stock/
│   │   │   │   │   └── Main.java
│   │   │   │   └── resources/
│   │   │   │       ├── application.example.properties
│   │   │   │       └── logback.xml
│   │   │   └── pom.xml
│   │   ├── uploads/produits/
│   │   └── .gitignore
│   ├── database/
│   │   ├── schema.sql
│   │   └── seeds.sql *
│   └── frontend/
│       ├── public/
│       │   ├── images/client/
│       │   ├── Logos/
│       │   ├── favicon.ico
│       │   └── site.webmanifest
│       ├── src/
│       │   ├── api/
│       │   ├── assets/
│       │   ├── caisse/
│       │   ├── client/
│       │   │   ├── api/
│       │   │   ├── components/
│       │   │   ├── context/
│       │   │   ├── hooks/
│       │   │   └── pages/
│       │   ├── components/
│       │   ├── context/
│       │   ├── dashboards/
│       │   │   ├── admin/
│       │   │   ├── caissier/
│       │   │   ├── cuisinier/
│       │   │   ├── livreur/
│       │   │   ├── serveur/
│       │   │   └── shared/
│       │   ├── facturation/
│       │   ├── fournisseur/
│       │   ├── orders/
│       │   ├── pages/
│       │   ├── routers/
│       │   ├── store/
│       │   ├── tools/
│       │   ├── App.jsx
│       │   ├── index.css
│       │   └── main.jsx
│       ├── .env.example
│       ├── .gitignore
│       ├── eslint.config.js
│       ├── index.html
│       ├── package.json
│       ├── package-lock.json
│       ├── postcss.config.js
│       ├── tailwind.config.js
│       └── vite.config.js
├── docs/
│   └── assets/readme/
└── README.md
```

</details>

\* `seeds.sql` est le fichier de données de démonstration fourni séparément (environ 1,8 Mo, donc exclu par le filtre de taille de l'inventaire). Le rapport détaillé et le support de présentation doivent également être placés dans `docs/` ; leurs noms ne sont pas présents dans l'inventaire filtré.

[Consulter l'arborescence détaillée communiquée par l'équipe (fichiers Java, JSX et JavaScript)](docs/assets/readme/project-tree.txt).

### 5.1. Organisation du backend

| Module        | Responsabilité                                                                                    |
| :------------ | :------------------------------------------------------------------------------------------------ |
| `core`        | Configuration, accès SQL, routage, sécurité, événements, tâches planifiées et utilitaires PDF/QR. |
| `personnel`   | Employés, rôles, authentification, sessions, planning et journal d'activité.                      |
| `client`      | Comptes, authentification et notifications des clients.                                           |
| `catalogue`   | Produits, catégories, recettes, promotions, préférences et images.                                |
| `salle`       | Tables, réservations et visites.                                                                  |
| `commande`    | Création, suivi et historique des commandes.                                                      |
| `cuisine`     | Postes, lignes de préparation et incidents.                                                       |
| `livraison`   | Affectations, suivi de livraison et remises.                                                      |
| `caisse`      | Encaissements, recettes et opérations de caisse.                                                  |
| `facturation` | Factures, remboursements et édition PDF.                                                          |
| `stock`       | Ingrédients, lots et mouvements de stock.                                                         |
| `fournisseur` | Fournisseurs, approvisionnements et envoi de demandes.                                            |
| `reporting`   | Indicateurs et rapports financiers.                                                               |
| `events`      | Coordination des événements métier.                                                               |

Les modules distinguent, selon leurs besoins, les modèles (`model`), les objets de transfert (`dto`), l'accès aux données (`dao`), les traitements métier (`service`) et les points d'entrée HTTP (`handler`).

### 5.2. Organisation du frontend

| Répertoire                                                           | Contenu                                                                                |
| :------------------------------------------------------------------- | :------------------------------------------------------------------------------------- |
| `src/client/`                                                        | Site public, compte client, catalogue, panier et suivi des commandes.                  |
| `src/dashboards/`                                                    | Interfaces responsable, caissier, cuisinier, livreur et serveur ; composants partagés. |
| `src/caisse/`, `src/facturation/`, `src/fournisseur/`, `src/orders/` | Interfaces métier réutilisables.                                                       |
| `src/api/`, `src/tools/`                                             | Client HTTP, sessions, catalogue des endpoints et rôles.                               |
| `src/components/`, `src/context/`                                    | Composants communs et contexte d'authentification.                                     |
| `src/pages/`, `src/routers/`, `src/store/`                           | Pages générales, navigation et gestion d'état Redux.                                   |
| `public/`, `src/assets/`                                             | Logos, images et ressources statiques.                                                 |

## 6. Installation et exécution

### 6.1. Prérequis

| Outil           | Version ou configuration                                  |
| :-------------- | :-------------------------------------------------------- |
| JDK             | 17 ou supérieur (JDK 21 recommandé)                       |
| Maven           | 3.9 ou supérieur                                          |
| Node.js         | 22.12 ou supérieur (Node.js 24 LTS recommandé)            |
| npm             | Version fournie avec Node.js                              |
| MySQL / MariaDB | MySQL 8.0.16+ ou MariaDB 10.4+                            |
| XAMPP           | Facultatif, utile pour MariaDB et phpMyAdmin sous Windows |

Vérifier les installations depuis un terminal :

```bash
java -version
mvn -version
node -v
npm -v
```

Les commandes suivantes supposent que l'archive a été extraite et que le terminal se trouve initialement dans le dossier `Platelio/`.

### 6.2. Initialiser la base de données

1. Démarrer MySQL/MariaDB (service **MySQL** dans XAMPP ; démarrer aussi Apache pour phpMyAdmin).
2. Ouvrir [phpMyAdmin](http://localhost/phpmyadmin).
3. Dans une base neuve, importer `code/database/schema.sql` : le script crée et sélectionne `restaurant_db`.
4. Placer le fichier consolidé `seeds.sql` fourni séparément dans `code/database/`, s’il n’y est pas encore, puis l’importer dans cette même base.

Le schéma consolidé intègre les migrations 001 à 024 : **ne pas réexécuter les anciennes migrations**. Les seeds doivent être importés une seule fois dans une base vide. Sauvegarder toute base existante avant une nouvelle installation.

### 6.3. Configurer et lancer le backend

Dans un premier terminal PowerShell, à la racine de l'archive :

```powershell
cd code/backend/demo
Copy-Item src/main/resources/application.example.properties src/main/resources/application.properties
```

Ouvrir `src/main/resources/application.properties` et adapter au minimum les propriétés suivantes (conserver les autres réglages du fichier fourni) :

```properties
server.port=8080
server.threads=16
db.url=jdbc:mysql://localhost:3306/restaurant_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
db.user=root
db.password=
jwt.secret=REMPLACER_PAR_UN_SECRET_ALEATOIRE_D_AU_MOINS_32_OCTETS
jwt.duree.minutes=480
cors.origin=http://localhost:5173
catalogue.images.dir=../uploads/produits
fournisseur.envoi.mode=simulation
fournisseur.frontend.url=http://localhost:5173
fournisseur.invitation.heures=72
```

- Adapter les identifiants SQL à l'installation locale ; le mot de passe vide correspond uniquement à une configuration XAMPP locale qui l'autorise.
- Choisir un secret JWT aléatoire d'au moins 32 octets et ne pas diffuser le fichier de configuration contenant des secrets.
- Le mode fournisseur `simulation` permet de tester le circuit sans envoyer d'e-mail réel. SMTP peut être configuré séparément si nécessaire.
- Conserver le répertoire d'images associé au catalogue ; ses fichiers sont nécessaires à l'affichage des photos importées.

Compiler puis exécuter le serveur :

```powershell
mvn clean compile exec:java
```

Le lancement est confirmé par le message :

```text
Serveur démarré sur le port 8080
```

Pour compiler et empaqueter séparément le backend, utiliser `mvn clean package`. Le point d'entrée est `com.restaurant.Main`, exécuté via Maven.

### 6.4. Installer et lancer le frontend

Ouvrir un **second terminal** à la racine de l'archive, sans arrêter le backend :

```powershell
cd code/frontend
npm ci
npm run dev -- --port 5173 --strictPort
```

Le fichier `package-lock.json` permet de reproduire les dépendances verrouillées avec `npm ci`. Si le verrou doit être régénéré après une mise à jour volontaire des dépendances, utiliser `npm install`.

Le frontend utilise par défaut l'API `http://localhost:8080`. Si le port du backend est modifié, créer un fichier `.env.local` dans `code/frontend/` contenant `VITE_API_URL=http://localhost:NOUVEAU_PORT`, puis redémarrer Vite. Adapter également `cors.origin` si l'adresse du frontend change.

Pour générer la version compilée du frontend :

```bash
npm run build
```

Les fichiers générés se trouvent dans `code/frontend/dist/`.

## 7. Accès et comptes de démonstration

| Interface              | Adresse                                                      |
| :--------------------- | :----------------------------------------------------------- |
| Connexion du personnel | [http://localhost:5173/](http://localhost:5173/)             |
| Espace client          | [http://localhost:5173/client](http://localhost:5173/client) |
| API Java               | http://localhost:8080/api                                    |

La connexion du personnel redirige automatiquement chaque utilisateur vers le tableau de bord correspondant à son rôle.

| Rôle                         | Matricule | Mot de passe local |
| :--------------------------- | :-------- | :----------------- |
| Responsable (administrateur) | `ADMIN`   | `123456789`        |
| Responsable                  | `EMP001`  | `PlatelioDemo123!` |
| Serveur                      | `EMP002`  | `PlatelioDemo123!` |
| Cuisinier                    | `EMP007`  | `PlatelioDemo123!` |
| Caissier                     | `EMP011`  | `PlatelioDemo123!` |
| Livreur                      | `EMP014`  | `PlatelioDemo123!` |

Compte client de démonstration : `amal.raji01@platelio.example` / `PlatelioClient2026!`.

> **Note de sécurité —** Ces identifiants correspondent aux données SQL fournies et sont réservés à la démonstration locale. Modifier les mots de passe avant tout déploiement. Le responsable doit définir le code d'autorisation de remboursement dans les paramètres du restaurant pour tester ce circuit.

## 8. Vérification fonctionnelle

Les données initiales simulent plusieurs semaines d'activité déjà clôturée. À l'ouverture, aucun ticket n'est en cours de préparation ou de livraison et les tables sont libres ; les archives, factures, mouvements de stock, réservations futures et plannings sont disponibles.

Pour une démonstration de bout en bout :

1. Se connecter en tant que responsable et consulter les indicateurs, le planning et le stock.
2. Se connecter en tant que serveur, ouvrir une visite de table et créer une commande sur place.
3. Se connecter en tant que cuisinier et terminer la préparation.
4. Revenir dans l'espace serveur pour remettre la commande et présenter l'addition.
5. Se connecter en tant que caissier, encaisser et générer la facture.
6. Libérer la table après le départ du client et vérifier la mise à jour des archives, de la caisse et du stock.

Les opérations à emporter, en livraison et les réservations peuvent être démontrées de la même manière à partir des espaces concernés.

---

<div align="center">

**Platelio** · Université Hassan Ier · FST de Settat · 2026–2027

<sub>Icônes technologiques : <a href="https://react-icons.github.io/react-icons/">React Icons</a> (Font Awesome et Simple Icons). Les marques appartiennent à leurs propriétaires respectifs.</sub>

</div>

