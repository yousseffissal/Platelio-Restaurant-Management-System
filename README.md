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