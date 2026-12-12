# **Socle technique (core) : ce qui a été fait et pourquoi** 

Application de gestion de restaurant, version Java 17 sans framework. Documentation du 12 décembre 2026. 

## **1. Objectif** 

Le dossier d'architecture demande d'écrire le socle avant toute logique métier (sections 3 et 11). Sans Spring, c'est lui qui fournit le serveur et les routes, l'accès à la base, les transactions, la sécurité, les événements et la gestion des erreurs. Il ne contient aucune règle métier. 

**État de vérification :** le code n'a été ni compilé ni exécuté (aucun JDK disponible dans mon 

environnement). La première étape est donc de lancer `mvn clean verify` . 

## **2. Structure livrée** 

```
restaurant-backend/
  pom.xml, README.md
  src/main/resources/application.properties
  src/main/java/com/restaurant/
    Main.java
    core/            classes du socle
    core/exception/  erreurs métier
    demo/            DemoModule (provisoire)
  src/test/java/com/restaurant/core/JwtServiceTest.java
```

## **3. Déroulement d'une requête** 

```
HttpServer -> Router (CORS, recherche de route, AuthFilter)
  -> Handler -> Service (transaction, événements) -> DAO -> MySQL
En cas d'exception : ErrorHandler -> réponse JSON {status, message}
```

Ce découpage sépare les responsabilités : le handler parle HTTP, le service applique les règles, le DAO écrit le SQL. Le socle fournit les outils de chaque étage ; les services et DAO métier restent à écrire. 

## **4. Les classes : rôle et raison** 

### **_Serveur et routes (Dev 1)_** 

|**Classe**|**Rôle**|**Pourquoi**|
|---|---|---|
|Router, Handler|Associe méthode et URL à un traitement|Évite de répéter ce code dans chaque<br>module. La route la plus précise gagne<br>(/tables/disponibles avant /tables/{id})|
|Context|Lit paramètres et corps JSON, envoie la<br>réponse|Les handlers n'ont pas à manipuler<br>HttpExchange. Le corps est limité à 1 Mo|
|CorsFilter|Autorise l'origine du frontend|React (port 5173) et l'API (port 8080) ont<br>des origines différentes|



### **_Sécurité (Dev 1)_** 

|**Classe**|**Rôle**|**Pourquoi**|
|---|---|---|
|JwtService|Crée et vérifie les jetons HMAC SHA-256|Pas de session serveur ; la signature et<br>l'expiration sont contrôlées|
|AuthFilter, Role, AuthUser|Vérifie le rôle exigé par la route|La vraie protection doit être côté backend|
|PasswordHasher|Hachage BCrypt|Aucun mot de passe en clair en base|



Page 1 

### **_Données (Dev 2)_** 

|**Classe**|**Rôle**|**Pourquoi**|
|---|---|---|
|Database|Pool de connexions et transactions|La connexion est liée au thread : tous les<br>DAO d'une transaction partagent le même<br>commit ou rollback|
|GenericDao, RowMapper|Opérations SQL communes|Moins de répétition ; PreparedStatement<br>contre l'injection SQL ; connexions toujours<br>fermées|
|DataAccessException|Enveloppe SQLException|Évite les throws SQLException dans tous les<br>services|



### **_Événements et erreurs (Dev 3)_** 

|**Classe**|**Rôle**|**Pourquoi**|
|---|---|---|
|EventBus, DomainEvent|Publication et abonnement|Les modules réagissent sans dépendre<br>directement les uns des autres|
|AppException et 5<br>sous-classes|Erreurs 400, 401, 403, 404, 409|Un code HTTP cohérent pour chaque erreur<br>métier|
|ErrorHandler|Traduit les exceptions en JSON|Les détails internes ne sont pas envoyés au<br>client|
|JsonUtil|Gson avec dates ISO|Format de date unique entre Java et React|



### **_Assemblage et outils (Dev 4)_** 

|**Classe**|**Rôle**|**Pourquoi**|
|---|---|---|
|Config|Lit application.properties et l'environnem|ent<br>Les secrets peuvent rester hors de Git|
|AppContext, Module, M|ain<br>Démarrage en deux phases : services pu<br>routes|is<br>Un module peut utiliser le service d'un autre<br>sans injection automatique|
|SchedulerService|Tâches périodiques|Nécessaire au contrôle de péremption ; une<br>erreur n'arrête pas les exécutions suivantes|
|NumeroGenerator,<br>PageResult|Numéros de commande et pagination|Formats communs à tous les modules|
|**5. Décisions p**<br>**Sujet**|**rises et écarts avec le dos**<br>**Décision**|**sier**<br>**Raison**|
|Plusieurs rôles|Set.of(Role.CUISINIER,<br>Role.RESPONSABLE)|L'exemple du dossier place un paramètre après<br>plusieurs rôles ; aucune méthode du Router ne<br>l'accepte|
|PUBLIC et TOUS|PUBLIC : sans jeton. TOUS : tout employé<br>connecté|Le dossier utilise TOUS pour les deux sens|
|Erreurs d'abonnés|subscribe annule la transaction ;<br>subscribeSafe journalise et continue|Le dossier demande l'isolation des erreurs, mais un<br>stock non décrémenté ne doit pas être validé|
|Accès à la connexion|withConnection au lieu de getConnection|La fermeture et la réutilisation de la transaction sont<br>gérées à un seul endroit|
|Module de<br>démonstration|GET /api/sante et /api/demo/moi|Tester route, transaction, événement et jeton avant<br>le métier|



## **5. Décisions prises et écarts avec le dossier** 

Page 2 

## **6. Bibliothèques** 

|**Bibliothèque**|**Usage**|
|---|---|
|mysql-connector-j|Pilote JDBC|
|Gson|Conversion JSON|
|jBCrypt|Mots de passe|
|HikariCP|Pool de connexions|
|slf4j-simple|Affiche les journaux de HikariCP|
|JUnit 5|Tests|



## **7. Lancer et tester** 

Il faut JDK 17, Maven et MySQL 8 démarré avec une base `restaurant` . 

```
export JWT_SECRET="une-phrase-secrete-de-32-caracteres-minimum"
export DB_PASSWORD="votre-mot-de-passe"
mvn clean verify
mvn compile exec:java
curl http://localhost:8080/api/sante      # attendu : {"base":true}
curl http://localhost:8080/api/demo/moi   # attendu : erreur 401
```

Trois tests sont écrits, tous sur JwtService : jeton valide, signature invalide et jeton expiré. 

## **8. Limites et travail restant** 

- Le compteur de NumeroGenerator repart à 1 au redémarrage : à initialiser depuis la base. 

- Un compte désactivé garde un jeton valable jusqu'à son expiration (8 heures par défaut). 

- Une méthode non prévue sur une URL existante renvoie 404 au lieu de 405. 

- Tests à ajouter : Router, Database, EventBus, Config, NumeroGenerator. 

- Non livrés : schema.sql (non joint), modules métier, connexion /api/auth/login, projet React. 

## **9. Prochaines étapes** 

Compiler et tester, ajouter schema.sql, puis développer le module personnel avec la connexion. Chaque développeur devrait relire sa partie du socle pour pouvoir l'expliquer à la soutenance. Supprimer ensuite DemoModule. 

Page 3 

