<div align="center">

<img src="docs/assets/readme/platelio.png" alt="Identité visuelle Platelio" width="640">

# PLATELIO

### Système intégré de gestion de restaurant

**Mini-projet académique — Java avancé**  
Année universitaire 2026–2027

Java 17+ · React · MySQL / MariaDB · API REST

</div>

---

## 🟧 1. Présentation du projet

**Platelio** est une application web de gestion de restaurant qui centralise les activités du personnel, les commandes, la cuisine, les réservations, les livraisons, la facturation, la caisse et les stocks.

L'objectif est de coordonner les différents acteurs du restaurant à travers un système unique, de garantir la traçabilité des opérations et de fournir au responsable des indicateurs d'aide à la décision.

Le projet repose sur un serveur HTTP développé en **Java, sans framework web**, une interface React et une base de données relationnelle.

## 🟨 2. Membres du groupe

| Nom et prénom |
| :--- |
| Youssef Fissal |
| Hamza Rafik |
| Oussama Ait Mendil |
| Yassin Makil |

<p align="center">
  <img src="docs/assets/readme/team.png" alt="Illustration de l’équipe Platelio" width="520">
</p>

## 🟩 3. Fonctionnalités principales

| Espace | Principales fonctionnalités |
| :--- | :--- |
| **Responsable** | Gestion du personnel, planning, sessions, journal d'activité, catalogue, promotions, tables, stocks, fournisseurs, caisse et rapports financiers. |
| **Serveur** | Accueil et installation des clients, suivi des tables et des visites, prise de commandes, service et édition de l'addition. |
| **Cuisinier** | File de préparation par poste et mode de consommation, suivi des statuts, signalement des incidents et consultation du stock. |
| **Caissier** | Réservations téléphoniques, validation des arrivées, encaissements, factures, remises des livreurs et remboursements autorisés. |
| **Livreur** | Consultation des commandes à livrer, prise en charge, suivi des livraisons et remise des recettes au caissier. |
| **Client** | Consultation du catalogue, panier, personnalisation des plats, commandes, suivi, favoris et évaluations. |

Le système prend en charge trois modes de consommation : **sur place**, **à emporter** et **livraison**. Les réservations sont gérées par le personnel de caisse.

## 🟦 4. Architecture et technologies

<table align="center">
  <tr>
    <td align="center" width="120"><img src="docs/assets/readme/java.svg" alt="Java" width="40" height="40"><br><strong>Java</strong><br><sub>Backend</sub></td>
    <td align="center" width="120"><img src="docs/assets/readme/maven.svg" alt="Maven" width="40" height="40"><br><strong>Maven</strong><br><sub>Compilation</sub></td>
    <td align="center" width="120"><img src="docs/assets/readme/mysql.svg" alt="MySQL" width="40" height="40"><br><strong>MySQL</strong><br><sub>Base de données</sub></td>
    <td align="center" width="120"><img src="docs/assets/readme/mariadb.svg" alt="MariaDB" width="40" height="40"><br><strong>MariaDB</strong><br><sub>Base de données</sub></td>
    <td align="center" width="120"><img src="docs/assets/readme/nodejs.svg" alt="Node.js" width="40" height="40"><br><strong>Node.js</strong><br><sub>Environnement web</sub></td>
  </tr>
  <tr>
    <td align="center" width="120"><img src="docs/assets/readme/react.svg" alt="React" width="40" height="40"><br><strong>React</strong><br><sub>Interface</sub></td>
    <td align="center" width="120"><img src="docs/assets/readme/vite.svg" alt="Vite" width="40" height="40"><br><strong>Vite</strong><br><sub>Build</sub></td>
    <td align="center" width="120"><img src="docs/assets/readme/tailwind.svg" alt="Tailwind CSS" width="40" height="40"><br><strong>Tailwind CSS</strong><br><sub>Style</sub></td>
    <td align="center" width="120"><img src="docs/assets/readme/redux.svg" alt="Redux" width="40" height="40"><br><strong>Redux</strong><br><sub>État global</sub></td>
    <td align="center" width="120"><img src="docs/assets/readme/axios.svg" alt="Axios" width="40" height="40"><br><strong>Axios</strong><br><sub>Client HTTP</sub></td>
  </tr>
</table>

```text
Interface React            Serveur Java                   Base de données
     :5173             API REST / HTTP :8080            MySQL / MariaDB :3306
       │                       │                               │
       └──── HTTP / JSON ──────►│────── JDBC / SQL ─────────────►│
       ◄───────────────────────┘◄──────────────────────────────┘
```

| Couche | Technologies et choix techniques |
| :--- | :--- |
| **Backend** | Java, JDK HttpServer, API REST, Maven |
| **Frontend** | React, Vite, Tailwind CSS, Redux Toolkit, React Router, Axios, Recharts |
| **Persistance** | MySQL / MariaDB, JDBC, HikariCP, transactions SQL |
| **Sécurité** | JWT, BCrypt, contrôle d'accès par rôle et suivi des sessions |
| **Services complémentaires** | Gson (JSON), PDFBox (documents PDF), Jakarta Mail (SMTP) |

### Concepts de Java avancé exploités

- **Généricité** : DAO génériques, pagination typée et conversion des résultats SQL.
- **Interfaces et polymorphisme** : contrats des repositories et services, organisation modulaire.
- **Programmation fonctionnelle** : expressions lambda, références de méthodes et Stream API.
- **Concurrence** : pool de threads HTTP, tâches planifiées, collections concurrentes.
- **Gestion des exceptions et des ressources** : exceptions métier, try-with-resources, transactions et rollback.
- **Architecture événementielle** : EventBus pour coordonner les opérations métier, par exemple la facturation et le stock.

## 🟪 5. Organisation de l'archive

L'archive de remise est organisée en trois éléments : ce fichier, le code source et la documentation.

```text
Platelio/
├── README.md
├── code/
│   ├── backend/
│   │   ├── demo/
│   │   │   ├── pom.xml
│   │   │   └── src/main/
│   │   │       ├── java/com/restaurant/
│   │   │       │   ├── Main.java
│   │   │       │   ├── core/
│   │   │       │   ├── personnel/
│   │   │       │   ├── client/
│   │   │       │   ├── catalogue/
│   │   │       │   ├── salle/
│   │   │       │   ├── commande/
│   │   │       │   ├── cuisine/
│   │   │       │   ├── livraison/
│   │   │       │   ├── facturation/
│   │   │       │   ├── caisse/
│   │   │       │   ├── stock/
│   │   │       │   ├── fournisseur/
│   │   │       │   ├── reporting/
│   │   │       │   └── events/
│   │   │       └── resources/
│   │   │           └── application.example.properties
│   │   └── uploads/produits/
│   ├── frontend/
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── api/
│   │   │   ├── client/
│   │   │   ├── dashboards/
│   │   │   ├── components/
│   │   │   ├── routers/
│   │   │   ├── store/
│   │   │   └── tools/
│   │   └── package.json
│   └── database/
│       ├── schema.sql
│       └── seeds.sql
└── docs/
    ├── assets/readme/
    ├── Rapport du projet (PDF)
    └── Support de présentation (PDF ou PPTX)
```

| Répertoire | Contenu |
| :--- | :--- |
| `code/backend/demo/` | Serveur Java et logique métier, organisés par modules. |
| `code/backend/uploads/produits/` | Images du catalogue enregistrées par le serveur. |
| `code/frontend/` | Application web, interfaces par rôle et ressources graphiques. |
| `code/database/` | Schéma SQL consolidé et données de démonstration. |
| `docs/` | Rapport détaillé et support de soutenance. |
| `docs/assets/readme/` | Visuels et icônes utilisés dans ce fichier. |

Chaque module métier du backend distingue, selon ses besoins, les modèles, les DTO, les DAO, les services et les handlers HTTP. Le package `core` rassemble les composants transversaux (configuration, connexion SQL, routage, authentification et événements).

## 🟧 6. Installation et exécution

### 6.1. Prérequis

| Outil | Version ou configuration |
| :--- | :--- |
| JDK | 17 ou supérieur (JDK 21 recommandé) |
| Maven | 3.9 ou supérieur |
| Node.js | 22.12 ou supérieur (Node.js 24 LTS recommandé) |
| npm | Version fournie avec Node.js |
| MySQL / MariaDB | MySQL 8.0.16+ ou MariaDB 10.4+ |
| XAMPP | Facultatif, utile pour MariaDB et phpMyAdmin sous Windows |

Vérifier les installations depuis un terminal :

```bash
java -version
mvn -version
node -v
npm -v
```

Les commandes suivantes supposent que l'archive a été extraite et que le terminal se trouve initialement dans le dossier `Platelio/`.

### 6.2. 🗄️ Initialiser la base de données

1. Démarrer MySQL/MariaDB (service **MySQL** dans XAMPP ; démarrer aussi Apache pour phpMyAdmin).
2. Ouvrir [phpMyAdmin](http://localhost/phpmyadmin).
3. Dans une base neuve, importer `code/database/schema.sql` : le script crée et sélectionne `restaurant_db`.
4. Importer ensuite `code/database/seeds.sql` dans cette même base.

Le schéma consolidé intègre les migrations 001 à 024 : **ne pas réexécuter les anciennes migrations**. Les seeds doivent être importés une seule fois dans une base vide. Sauvegarder toute base existante avant une nouvelle installation.

### 6.3. ☕ Configurer et lancer le backend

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

### 6.4. ⚛️ Installer et lancer le frontend

Ouvrir un **second terminal** à la racine de l'archive, sans arrêter le backend :

```powershell
cd code/frontend
npm install
npm run dev -- --port 5173 --strictPort
```

Si `package-lock.json` est fourni et à jour, `npm ci` peut remplacer `npm install` pour reproduire les dépendances verrouillées.

Le frontend utilise par défaut l'API `http://localhost:8080`. Si le port du backend est modifié, créer un fichier `.env.local` dans `code/frontend/` contenant `VITE_API_URL=http://localhost:NOUVEAU_PORT`, puis redémarrer Vite. Adapter également `cors.origin` si l'adresse du frontend change.

Pour générer la version compilée du frontend :

```bash
npm run build
```

Les fichiers générés se trouvent dans `frontend/dist/`.

## 🟦 7. Accès et comptes de démonstration

| Interface | Adresse |
| :--- | :--- |
| Connexion du personnel | [http://localhost:5173/](http://localhost:5173/) |
| Espace client | [http://localhost:5173/client](http://localhost:5173/client) |
| API Java | http://localhost:8080/api |

La connexion du personnel redirige automatiquement chaque utilisateur vers le tableau de bord correspondant à son rôle.

| Rôle | Matricule | Mot de passe local |
| :--- | :--- | :--- |
| Responsable (administrateur) | `ADMIN` | `123456789` |
| Responsable | `EMP001` | `PlatelioDemo123!` |
| Serveur | `EMP002` | `PlatelioDemo123!` |
| Cuisinier | `EMP007` | `PlatelioDemo123!` |
| Caissier | `EMP011` | `PlatelioDemo123!` |
| Livreur | `EMP014` | `PlatelioDemo123!` |

Compte client de démonstration : `amal.raji01@platelio.example` / `PlatelioClient2026!`.

> **Note de sécurité —** Ces identifiants correspondent aux données SQL fournies et sont réservés à la démonstration locale. Modifier les mots de passe avant tout déploiement. Le responsable doit définir le code d'autorisation de remboursement dans les paramètres du restaurant pour tester ce circuit.

## 🟩 8. Vérification fonctionnelle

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

**Platelio** · Mini-projet de Java avancé · 2026–2027

<sub>Icônes technologiques : <a href="https://react-icons.github.io/react-icons/">React Icons</a> (Font Awesome et Simple Icons). Les marques appartiennent à leurs propriétaires respectifs.</sub>

</div>
