<div align="center">

<img src="docs/assets/readme/platelio-logo.png" alt="Platelio" width="375">

<table width="100%">
  <tr>
    <td width="20%" align="center" valign="middle">
      <img src="docs/assets/readme/universite-hassan-1.png" alt="Logo de lâ€™UniversitÃ© Hassan Ier" width="112">
    </td>
    <td width="60%" align="center" valign="middle">
      <h2>SystÃ¨me intÃ©grÃ© de gestion de restaurant</h2>
      <strong>UniversitÃ© Hassan Ier</strong><br>
      <strong>FacultÃ© des Sciences et Techniques de Settat</strong><br><br>
     Mini-projet de Java avancÃ©<br>
     AnnÃ©e universitaire 2026â€“2027<br><br>
<strong>EncadrÃ© par M. Said El Kafhali</strong>
    </td>
    <td width="20%" align="center" valign="middle">
      <img src="docs/assets/readme/fst-settat.png" alt="Logo de la FacultÃ© des Sciences et Techniques de Settat" width="112">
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

[PrÃ©sentation](#1-prÃ©sentation-du-projet) Â· [Ã‰quipe](#2-Ã©quipe-du-projet) Â· [FonctionnalitÃ©s](#3-fonctionnalitÃ©s-principales) Â· [Architecture](#4-architecture-et-technologies) Â· [Installation](#6-installation-et-exÃ©cution)

</div>

---

## 1. PrÃ©sentation du projet

**Platelio** est une application web de gestion de restaurant qui centralise les activitÃ©s du personnel, les commandes, la cuisine, les rÃ©servations, les livraisons, la facturation, la caisse et les stocks.

L'objectif est de coordonner les diffÃ©rents acteurs du restaurant Ã  travers un systÃ¨me unique, de garantir la traÃ§abilitÃ© des opÃ©rations et de fournir au responsable des indicateurs d'aide Ã  la dÃ©cision.

Le projet repose sur un serveur HTTP dÃ©veloppÃ© en **Java, sans framework web**, une interface React et une base de donnÃ©es relationnelle.

## 2. Ã‰quipe du projet

<table align="center" width="100%">
  <tr>
    <td align="center" valign="middle" width="60%">
      <p align="center">
  <img
    src="docs/assets/readme/team-card.png"
    alt="Ã‰quipe Platelio â€” Youssef Fissal, Hamza Rafik, Oussama Ait Mendil, Yassin Makil"
    width="100%"
  >
</p>
    </td>
    <td align="center" valign="middle" width="40%">
      <h3>Youssef Fissal</h3>
      <h3>Hamza Rafik</h3>
      <h3>Oussama Ait Mendil</h3>
      <h3>Yassin Makil</h3>
    </td>
  </tr>
</table>

## 3. FonctionnalitÃ©s principales

| Espace          | Principales fonctionnalitÃ©s                                                                                                                       |
| :-------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Responsable** | Gestion du personnel, planning, sessions, journal d'activitÃ©, catalogue, promotions, tables, stocks, fournisseurs, caisse et rapports financiers. |
| **Serveur**     | Accueil et installation des clients, suivi des tables et des visites, prise de commandes, service et Ã©dition de l'addition.                       |
| **Cuisinier**   | File de prÃ©paration par poste et mode de consommation, suivi des statuts, signalement des incidents et consultation du stock.                     |
| **Caissier**    | RÃ©servations tÃ©lÃ©phoniques, validation des arrivÃ©es, encaissements, factures, remises des livreurs et remboursements autorisÃ©s.                   |
| **Livreur**     | Consultation des commandes Ã  livrer, prise en charge, suivi des livraisons et remise des recettes au caissier.                                    |
| **Client**      | Consultation du catalogue, panier, personnalisation des plats, commandes, suivi, favoris et Ã©valuations.                                          |

Le systÃ¨me prend en charge trois modes de consommation : **sur place**, **Ã  emporter** et **livraison**. Les rÃ©servations sont gÃ©rÃ©es par le personnel de caisse.

## 4. Architecture et technologies

### 4.1. Architecture gÃ©nÃ©rale

<p align="center">
  <img src="docs/assets/readme/architecture.png" alt="React (5173) Ã©change avec Java REST (8080) par HTTP/JSON ; Java accÃ¨de Ã  MySQL/MariaDB (3306) via JDBC/SQL." width="100%">
</p>

L'application repose sur une architecture Ã  trois couches : prÃ©sentation, logique mÃ©tier et persistance. Le navigateur communique exclusivement avec l'API REST ; le serveur Java applique les rÃ¨gles mÃ©tier et accÃ¨de Ã  la base de donnÃ©es par JDBC.

### 4.2. Pile technologique

<table width="100%">
  <tr>
    <td width="50%" align="left" valign="top">
      <h3>Backend</h3>
      <p><img src="docs/assets/readme/badges/java.svg" alt="Java 17+" height="30">
<img src="docs/assets/readme/badges/maven.svg" alt="Maven" height="30"></p>
      <p>API REST Â· JDK HttpServer Â· compilation et gestion des dÃ©pendances.</p>
    </td>
    <td width="50%" align="left" valign="top">
      <h3>Frontend</h3>
      <p><img src="docs/assets/readme/badges/react.svg" alt="React" height="30">
<img src="docs/assets/readme/badges/tailwind.svg" alt="Tailwind CSS" height="30">
      <br>
<img src="docs/assets/readme/badges/redux.svg" alt="Redux Toolkit" height="30">
<img src="docs/assets/readme/badges/axios.svg" alt="Axios" height="30"></p>
      <p>Interfaces par rÃ´le Â· Ã©tat global Â· requÃªtes HTTP Â· React Router Â· Recharts.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" align="left" valign="top">
      <h3>Base de donnÃ©es</h3>
      <p><img src="docs/assets/readme/badges/mysql.svg" alt="MySQL" height="30">
<img src="docs/assets/readme/badges/mariadb.svg" alt="MariaDB" height="30"></p>
      <p>JDBC Â· HikariCP Â· intÃ©gritÃ© relationnelle Â· transactions SQL.</p>
    </td>
    <td width="50%" align="left" valign="top">
      <h3>Outils frontend</h3>
      <p><img src="docs/assets/readme/badges/nodejs.svg" alt="Node.js" height="30">
<img src="docs/assets/readme/badges/vite.svg" alt="Vite" height="30"></p>
      <p>Installation des dÃ©pendances Â· serveur de dÃ©veloppement Â· compilation des ressources.</p>
    </td>
  </tr>
</table>

| Composants complÃ©mentaires | RÃ´le                                                                              |
| :------------------------- | :-------------------------------------------------------------------------------- |
| JWT et BCrypt              | Authentification, mots de passe hachÃ©s, contrÃ´le d'accÃ¨s par rÃ´le et sessions.    |
| Gson                       | SÃ©rialisation et dÃ©sÃ©rialisation JSON.                                            |
| PDFBox et QR codes         | GÃ©nÃ©ration des documents de restauration et identification rapide des opÃ©rations. |
| Jakarta Mail               | Envoi des demandes d'approvisionnement par SMTP.                                  |
| Logback                    | Journalisation technique du serveur.                                              |

### 4.3. Concepts de Java avancÃ© exploitÃ©s

- **GÃ©nÃ©ricitÃ©** : DAO gÃ©nÃ©riques, pagination typÃ©e et conversion des rÃ©sultats SQL.
- **Interfaces et polymorphisme** : contrats des repositories et services, organisation modulaire.
- **Programmation fonctionnelle** : expressions lambda, rÃ©fÃ©rences de mÃ©thodes et Stream API.
- **Concurrence** : pool de threads HTTP, tÃ¢ches planifiÃ©es, collections concurrentes.
- **Gestion des exceptions et des ressources** : exceptions mÃ©tier, try-with-resources, transactions et rollback.
- **Architecture Ã©vÃ©nementielle** : EventBus pour coordonner les opÃ©rations mÃ©tier, par exemple la facturation et le stock.

## 5. Organisation de l'archive

L'archive de remise comporte le fichier README, le rÃ©pertoire du code source et celui de la documentation. L'arborescence ci-dessous reprend les rÃ©pertoires et fichiers de configuration essentiels de la structure communiquÃ©e par l'Ã©quipe.

<details open>
<summary><strong>Arborescence du projet</strong></summary>

```text
Platelio/
â”œâ”€â”€ code/
â”‚   â”œâ”€â”€ backend/
â”‚   â”‚   â”œâ”€â”€ demo/
â”‚   â”‚   â”‚   â”œâ”€â”€ src/main/
â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ java/com/restaurant/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ caisse/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ catalogue/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ client/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ commande/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ core/
â”‚   â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ exception/
â”‚   â”‚   â”‚   â”‚   â”‚   â”‚   â””â”€â”€ pdf/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ cuisine/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ events/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ facturation/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ fournisseur/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ livraison/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ personnel/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ reporting/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ salle/
â”‚   â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ stock/
â”‚   â”‚   â”‚   â”‚   â”‚   â””â”€â”€ Main.java
â”‚   â”‚   â”‚   â”‚   â””â”€â”€ resources/
â”‚   â”‚   â”‚   â”‚       â”œâ”€â”€ application.example.properties
â”‚   â”‚   â”‚   â”‚       â””â”€â”€ logback.xml
â”‚   â”‚   â”‚   â””â”€â”€ pom.xml
â”‚   â”‚   â”œâ”€â”€ uploads/produits/
â”‚   â”‚   â””â”€â”€ .gitignore
â”‚   â”œâ”€â”€ database/
â”‚   â”‚   â”œâ”€â”€ schema.sql
â”‚   â”‚   â””â”€â”€ seeds.sql *
â”‚   â””â”€â”€ frontend/
â”‚       â”œâ”€â”€ public/
â”‚       â”‚   â”œâ”€â”€ images/client/
â”‚       â”‚   â”œâ”€â”€ Logos/
â”‚       â”‚   â”œâ”€â”€ favicon.ico
â”‚       â”‚   â””â”€â”€ site.webmanifest
â”‚       â”œâ”€â”€ src/
â”‚       â”‚   â”œâ”€â”€ api/
â”‚       â”‚   â”œâ”€â”€ assets/
â”‚       â”‚   â”œâ”€â”€ caisse/
â”‚       â”‚   â”œâ”€â”€ client/
â”‚       â”‚   â”‚   â”œâ”€â”€ api/
â”‚       â”‚   â”‚   â”œâ”€â”€ components/
â”‚       â”‚   â”‚   â”œâ”€â”€ context/
â”‚       â”‚   â”‚   â”œâ”€â”€ hooks/
â”‚       â”‚   â”‚   â””â”€â”€ pages/
â”‚       â”‚   â”œâ”€â”€ components/
â”‚       â”‚   â”œâ”€â”€ context/
â”‚       â”‚   â”œâ”€â”€ dashboards/
â”‚       â”‚   â”‚   â”œâ”€â”€ admin/
â”‚       â”‚   â”‚   â”œâ”€â”€ caissier/
â”‚       â”‚   â”‚   â”œâ”€â”€ cuisinier/
â”‚       â”‚   â”‚   â”œâ”€â”€ livreur/
â”‚       â”‚   â”‚   â”œâ”€â”€ serveur/
â”‚       â”‚   â”‚   â””â”€â”€ shared/
â”‚       â”‚   â”œâ”€â”€ facturation/
â”‚       â”‚   â”œâ”€â”€ fournisseur/
â”‚       â”‚   â”œâ”€â”€ orders/
â”‚       â”‚   â”œâ”€â”€ pages/
â”‚       â”‚   â”œâ”€â”€ routers/
â”‚       â”‚   â”œâ”€â”€ store/
â”‚       â”‚   â”œâ”€â”€ tools/
â”‚       â”‚   â”œâ”€â”€ App.jsx
â”‚       â”‚   â”œâ”€â”€ index.css
â”‚       â”‚   â””â”€â”€ main.jsx
â”‚       â”œâ”€â”€ .env.example
â”‚       â”œâ”€â”€ .gitignore
â”‚       â”œâ”€â”€ eslint.config.js
â”‚       â”œâ”€â”€ index.html
â”‚       â”œâ”€â”€ package.json
â”‚       â”œâ”€â”€ package-lock.json
â”‚       â”œâ”€â”€ postcss.config.js
â”‚       â”œâ”€â”€ tailwind.config.js
â”‚       â””â”€â”€ vite.config.js
â”œâ”€â”€ docs/
â”‚   â””â”€â”€ assets/readme/
â””â”€â”€ README.md
```

</details>

\* `seeds.sql` est le fichier de donnÃ©es de dÃ©monstration fourni sÃ©parÃ©ment (environ 1,8 Mo, donc exclu par le filtre de taille de l'inventaire). Le rapport dÃ©taillÃ© et le support de prÃ©sentation doivent Ã©galement Ãªtre placÃ©s dans `docs/` ; leurs noms ne sont pas prÃ©sents dans l'inventaire filtrÃ©.

[Consulter l'arborescence dÃ©taillÃ©e communiquÃ©e par l'Ã©quipe (fichiers Java, JSX et JavaScript)](docs/assets/readme/project-tree.txt).

### 5.1. Organisation du backend

| Module        | ResponsabilitÃ©                                                                                    |
| :------------ | :------------------------------------------------------------------------------------------------ |
| `core`        | Configuration, accÃ¨s SQL, routage, sÃ©curitÃ©, Ã©vÃ©nements, tÃ¢ches planifiÃ©es et utilitaires PDF/QR. |
| `personnel`   | EmployÃ©s, rÃ´les, authentification, sessions, planning et journal d'activitÃ©.                      |
| `client`      | Comptes, authentification et notifications des clients.                                           |
| `catalogue`   | Produits, catÃ©gories, recettes, promotions, prÃ©fÃ©rences et images.                                |
| `salle`       | Tables, rÃ©servations et visites.                                                                  |
| `commande`    | CrÃ©ation, suivi et historique des commandes.                                                      |
| `cuisine`     | Postes, lignes de prÃ©paration et incidents.                                                       |
| `livraison`   | Affectations, suivi de livraison et remises.                                                      |
| `caisse`      | Encaissements, recettes et opÃ©rations de caisse.                                                  |
| `facturation` | Factures, remboursements et Ã©dition PDF.                                                          |
| `stock`       | IngrÃ©dients, lots et mouvements de stock.                                                         |
| `fournisseur` | Fournisseurs, approvisionnements et envoi de demandes.                                            |
| `reporting`   | Indicateurs et rapports financiers.                                                               |
| `events`      | Coordination des Ã©vÃ©nements mÃ©tier.                                                               |

Les modules distinguent, selon leurs besoins, les modÃ¨les (`model`), les objets de transfert (`dto`), l'accÃ¨s aux donnÃ©es (`dao`), les traitements mÃ©tier (`service`) et les points d'entrÃ©e HTTP (`handler`).

### 5.2. Organisation du frontend

| RÃ©pertoire                                                           | Contenu                                                                                |
| :------------------------------------------------------------------- | :------------------------------------------------------------------------------------- |
| `src/client/`                                                        | Site public, compte client, catalogue, panier et suivi des commandes.                  |
| `src/dashboards/`                                                    | Interfaces responsable, caissier, cuisinier, livreur et serveur ; composants partagÃ©s. |
| `src/caisse/`, `src/facturation/`, `src/fournisseur/`, `src/orders/` | Interfaces mÃ©tier rÃ©utilisables.                                                       |
| `src/api/`, `src/tools/`                                             | Client HTTP, sessions, catalogue des endpoints et rÃ´les.                               |
| `src/components/`, `src/context/`                                    | Composants communs et contexte d'authentification.                                     |
| `src/pages/`, `src/routers/`, `src/store/`                           | Pages gÃ©nÃ©rales, navigation et gestion d'Ã©tat Redux.                                   |
| `public/`, `src/assets/`                                             | Logos, images et ressources statiques.                                                 |

## 6. Installation et exÃ©cution

### 6.1. PrÃ©requis

| Outil           | Version ou configuration                                  |
| :-------------- | :-------------------------------------------------------- |
| JDK             | 17 ou supÃ©rieur (JDK 21 recommandÃ©)                       |
| Maven           | 3.9 ou supÃ©rieur                                          |
| Node.js         | 22.12 ou supÃ©rieur (Node.js 24 LTS recommandÃ©)            |
| npm             | Version fournie avec Node.js                              |
| MySQL / MariaDB | MySQL 8.0.16+ ou MariaDB 10.4+                            |
| XAMPP           | Facultatif, utile pour MariaDB et phpMyAdmin sous Windows |

VÃ©rifier les installations depuis un terminal :

```bash
java -version
mvn -version
node -v
npm -v
```

Les commandes suivantes supposent que l'archive a Ã©tÃ© extraite et que le terminal se trouve initialement dans le dossier `Platelio/`.

### 6.2. Initialiser la base de donnÃ©es

1. DÃ©marrer MySQL/MariaDB (service **MySQL** dans XAMPP ; dÃ©marrer aussi Apache pour phpMyAdmin).
2. Ouvrir [phpMyAdmin](http://localhost/phpmyadmin).
3. Dans une base neuve, importer `code/database/schema.sql` : le script crÃ©e et sÃ©lectionne `restaurant_db`.
4. Placer le fichier consolidÃ© `seeds.sql` fourni sÃ©parÃ©ment dans `code/database/`, sâ€™il nâ€™y est pas encore, puis lâ€™importer dans cette mÃªme base.

Le schÃ©ma consolidÃ© intÃ¨gre les migrations 001 Ã  024 : **ne pas rÃ©exÃ©cuter les anciennes migrations**. Les seeds doivent Ãªtre importÃ©s une seule fois dans une base vide. Sauvegarder toute base existante avant une nouvelle installation.

### 6.3. Configurer et lancer le backend

Dans un premier terminal PowerShell, Ã  la racine de l'archive :

```powershell
cd code/backend/demo
Copy-Item src/main/resources/application.example.properties src/main/resources/application.properties
```

Ouvrir `src/main/resources/application.properties` et adapter au minimum les propriÃ©tÃ©s suivantes (conserver les autres rÃ©glages du fichier fourni) :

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

- Adapter les identifiants SQL Ã  l'installation locale ; le mot de passe vide correspond uniquement Ã  une configuration XAMPP locale qui l'autorise.
- Choisir un secret JWT alÃ©atoire d'au moins 32 octets et ne pas diffuser le fichier de configuration contenant des secrets.
- Le mode fournisseur `simulation` permet de tester le circuit sans envoyer d'e-mail rÃ©el. SMTP peut Ãªtre configurÃ© sÃ©parÃ©ment si nÃ©cessaire.
- Conserver le rÃ©pertoire d'images associÃ© au catalogue ; ses fichiers sont nÃ©cessaires Ã  l'affichage des photos importÃ©es.

Compiler puis exÃ©cuter le serveur :

```powershell
mvn clean compile exec:java
```

Le lancement est confirmÃ© par le message :

```text
Serveur dÃ©marrÃ© sur le port 8080
```

Pour compiler et empaqueter sÃ©parÃ©ment le backend, utiliser `mvn clean package`. Le point d'entrÃ©e est `com.restaurant.Main`, exÃ©cutÃ© via Maven.

### 6.4. Installer et lancer le frontend

Ouvrir un **second terminal** Ã  la racine de l'archive, sans arrÃªter le backend :

```powershell
cd code/frontend
npm ci
npm run dev -- --port 5173 --strictPort
```

Le fichier `package-lock.json` permet de reproduire les dÃ©pendances verrouillÃ©es avec `npm ci`. Si le verrou doit Ãªtre rÃ©gÃ©nÃ©rÃ© aprÃ¨s une mise Ã  jour volontaire des dÃ©pendances, utiliser `npm install`.

Le frontend utilise par dÃ©faut l'API `http://localhost:8080`. Si le port du backend est modifiÃ©, crÃ©er un fichier `.env.local` dans `code/frontend/` contenant `VITE_API_URL=http://localhost:NOUVEAU_PORT`, puis redÃ©marrer Vite. Adapter Ã©galement `cors.origin` si l'adresse du frontend change.

Pour gÃ©nÃ©rer la version compilÃ©e du frontend :

```bash
npm run build
```

Les fichiers gÃ©nÃ©rÃ©s se trouvent dans `code/frontend/dist/`.

## 7. AccÃ¨s et comptes de dÃ©monstration

| Interface              | Adresse                                                      |
| :--------------------- | :----------------------------------------------------------- |
| Connexion du personnel | [http://localhost:5173/](http://localhost:5173/)             |
| Espace client          | [http://localhost:5173/client](http://localhost:5173/client) |
| API Java               | http://localhost:8080/api                                    |

La connexion du personnel redirige automatiquement chaque utilisateur vers le tableau de bord correspondant Ã  son rÃ´le.

| RÃ´le                         | Matricule | Mot de passe local |
| :--------------------------- | :-------- | :----------------- |
| Responsable (administrateur) | `ADMIN`   | `123456789`        |
| Responsable                  | `EMP001`  | `PlatelioDemo123!` |
| Serveur                      | `EMP002`  | `PlatelioDemo123!` |
| Cuisinier                    | `EMP007`  | `PlatelioDemo123!` |
| Caissier                     | `EMP011`  | `PlatelioDemo123!` |
| Livreur                      | `EMP014`  | `PlatelioDemo123!` |

Compte client de dÃ©monstration : `amal.raji01@platelio.example` / `PlatelioClient2026!`.

> **Note de sÃ©curitÃ© â€”** Ces identifiants correspondent aux donnÃ©es SQL fournies et sont rÃ©servÃ©s Ã  la dÃ©monstration locale. Modifier les mots de passe avant tout dÃ©ploiement. Le responsable doit dÃ©finir le code d'autorisation de remboursement dans les paramÃ¨tres du restaurant pour tester ce circuit.

## 8. VÃ©rification fonctionnelle

Les donnÃ©es initiales simulent plusieurs semaines d'activitÃ© dÃ©jÃ  clÃ´turÃ©e. Ã€ l'ouverture, aucun ticket n'est en cours de prÃ©paration ou de livraison et les tables sont libres ; les archives, factures, mouvements de stock, rÃ©servations futures et plannings sont disponibles.

Pour une dÃ©monstration de bout en bout :

1. Se connecter en tant que responsable et consulter les indicateurs, le planning et le stock.
2. Se connecter en tant que serveur, ouvrir une visite de table et crÃ©er une commande sur place.
3. Se connecter en tant que cuisinier et terminer la prÃ©paration.
4. Revenir dans l'espace serveur pour remettre la commande et prÃ©senter l'addition.
5. Se connecter en tant que caissier, encaisser et gÃ©nÃ©rer la facture.
6. LibÃ©rer la table aprÃ¨s le dÃ©part du client et vÃ©rifier la mise Ã  jour des archives, de la caisse et du stock.

Les opÃ©rations Ã  emporter, en livraison et les rÃ©servations peuvent Ãªtre dÃ©montrÃ©es de la mÃªme maniÃ¨re Ã  partir des espaces concernÃ©s.

---

<div align="center">

**Platelio** Â· UniversitÃ© Hassan Ier Â· FST de Settat Â· 2026â€“2027

<sub>IcÃ´nes technologiques : <a href="https://react-icons.github.io/react-icons/">React Icons</a> (Font Awesome et Simple Icons). Les marques appartiennent Ã  leurs propriÃ©taires respectifs.</sub>

</div>

