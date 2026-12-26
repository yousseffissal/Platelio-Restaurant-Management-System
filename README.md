# Platelio — État d'avancement de ma branche `youssef`

**Youssef Fissal — 26 décembre 2026**

Salut à tous,

Voici un nouveau point sur l'avancement de ma branche `youssef`. Depuis les dernières intégrations, j'ai travaillé principalement sur l'amélioration des interfaces, la communication entre les modules et la gestion complète des opérations du restaurant.

L'objectif est désormais de couvrir l'ensemble du fonctionnement quotidien du restaurant, depuis l'ouverture et le contrôle du stock jusqu'à l'encaissement des commandes et au calcul de la rentabilité.

## 1. Amélioration des dashboards

J'ai amélioré les interfaces du Responsable, du Serveur, du Cuisinier, du Caissier et du Livreur, tout en conservant une identité visuelle commune.

Les principales améliorations sont :

- Harmonisation des sidebars, des headers et des composants.
- Ajout de la recherche textuelle dans les tableaux et les listes de commandes.
- Amélioration des filtres et de la pagination.
- Possibilité de sélectionner le nombre d'éléments affichés par page.
- Export CSV des principales données de gestion.
- Amélioration de la lisibilité des tableaux et des graphiques.
- Possibilité de masquer et de réafficher les graphiques.
- Réorganisation des pages et des sous-menus.
- Suppression des textes explicatifs inutiles dans les interfaces.

### Personnalisation de la page Overview

Le responsable peut sélectionner jusqu'à trois raccourcis vers les pages qu'il utilise le plus souvent, en les ajoutant à ses favoris.

Les raccourcis sélectionnés sont conservés après le rafraîchissement de la page.

Les sections Planning et Journal ont également été harmonisées pour conserver une présentation équilibrée, indépendamment du nombre d'éléments affichés.

## 2. Gestion du planning des employés

J'ai amélioré la consultation et la présentation du planning.

Chaque employé dispose désormais d'une page **Mon planning**, permettant de consulter ses affectations sous la forme d'un calendrier mensuel.

Le calendrier distingue visuellement :

- Les journées de travail.
- Les horaires de début et de fin de service.
- Les journées de repos (OFF).
- Les journées sans affectation.

Dans l'interface Responsable, la sélection des employés affiche leur nom et leur rôle afin de faciliter la gestion des affectations.

## 3. Gestion des commandes et des préparations

Les interfaces de gestion des commandes ont été améliorées avec des filtres, une recherche textuelle et une pagination adaptée aux commandes actives et archivées.

Le cycle de traitement d'une commande est désormais organisé autour des responsabilités de chaque employé.

### Commande sur place ou à emporter

```text
EN_ATTENTE
    -> CONFIRMEE
    -> EN_PREPARATION
    -> PRETE
    -> SERVIE
    -> TERMINEE
```

### Commande avec livraison

```text
EN_ATTENTE
    -> CONFIRMEE
    -> EN_PREPARATION
    -> PRETE
    -> EN_LIVRAISON
    -> LIVREE
    -> TERMINEE
```

La confirmation permet de distribuer les lignes de commande aux postes de cuisine concernés.

Le démarrage de la première préparation fait passer la commande à l'état `EN_PREPARATION`. Lorsque toutes les lignes sont terminées, la commande passe automatiquement à l'état `PRETE`.

La clôture définitive d'une commande est liée à son encaissement par le caissier.

## 4. Gestion du stock et consommation des ingrédients

J'ai relié la préparation des commandes à la gestion du stock.

Lorsqu'un cuisinier démarre une préparation, le système détermine les ingrédients nécessaires à partir de la recette du produit, de la quantité commandée et des personnalisations demandées par le client.

Les ingrédients retirés par le client ne sont pas comptabilisés dans la consommation correspondante.

Le prélèvement des ingrédients respecte la méthode FEFO (*First Expired, First Out*), qui consiste à utiliser en priorité les lots dont la date de péremption est la plus proche.

```text
Démarrage de la préparation
    -> Identification des ingrédients nécessaires
    -> Sélection des lots selon FEFO
    -> Vérification des quantités disponibles
    -> Consommation du stock
    -> Enregistrement des mouvements
```

Si la quantité disponible est insuffisante, la transaction est annulée afin d'éviter une consommation partielle ou une incohérence dans le stock.

Le cuisinier peut également consulter les références des lots et les quantités prélevées pour sa préparation.

### Réorganisation des interfaces du stock

La gestion du stock est maintenant répartie en plusieurs pages :

- Inventaire.
- Lots.
- Mouvements de stock.
- Contrôle quotidien.
- Alertes et péremptions.
- Pertes de stock.

Cette séparation permet de faciliter la navigation et la consultation des informations.

## 5. Contrôle quotidien du stock

J'ai ajouté une fonctionnalité permettant au responsable de confirmer le contrôle physique du stock lors de l'ouverture du restaurant.

Chaque matin, le responsable peut consulter les lots disponibles, identifier les produits périmés et organiser les produits utilisables selon la méthode FEFO.

Après avoir effectué la vérification physique, il confirme le contrôle dans le système.

Les informations enregistrées comprennent :

- La date du contrôle.
- L'heure de confirmation.
- L'identité du responsable connecté.
- Les observations éventuelles.

Une seule confirmation quotidienne est autorisée afin d'éviter les doublons.

L'opération est également enregistrée dans le journal des actions.

## 6. Gestion des dates de péremption

Le système distingue les lots valides, les lots proches de leur date de péremption et les lots périmés.

| État | Comportement |
|---|---|
| Lot valide | Disponible pour la préparation |
| Péremption proche | Utilisable en priorité selon FEFO |
| Lot périmé | Exclu du stock disponible |
| Lot périmé retiré | Retrait physique confirmé et perte enregistrée |

Un lot périmé ne peut plus être utilisé dans une préparation. Cependant, il reste identifiable dans le système tant que son retrait physique n'a pas été confirmé.

Le responsable doit retirer réellement la marchandise concernée avant de confirmer son retrait dans l'interface.

Cette confirmation entraîne :

- La mise à jour de la quantité restante du lot.
- La création d'un mouvement `SORTIE_PEREMPTION`.
- L'enregistrement de la valeur financière de la perte.
- L'identification du responsable ayant effectué l'opération.
- La conservation de l'historique du lot.

Le système empêche également le double retrait d'une même quantité.

## 7. Gestion des pertes de stock

J'ai ajouté la valorisation financière des pertes de stock.

Une perte peut notamment être liée à la péremption, à la détérioration ou au gaspillage d'un ingrédient.

Le responsable et le cuisinier disposent d'opérations de déclaration adaptées à leurs responsabilités.

La valeur d'une perte est calculée à partir de la quantité perdue et du prix d'achat du lot concerné.

```text
Valeur de la perte = Quantité perdue × Prix unitaire d'achat
```

Par exemple, si 3 kg de poulet achetés à 45 DH/kg sont retirés à cause de leur péremption, le système enregistre une perte de 135 DH.

Les pertes sont conservées dans l'historique des mouvements et prises en compte dans les rapports de rentabilité.

Le prix d'achat utilisé est conservé au moment de l'enregistrement du mouvement afin de préserver la valeur historique de l'opération.

## 8. Gestion des fournisseurs et des approvisionnements

Le processus d'approvisionnement est relié à la gestion du stock.

Le responsable peut créer une commande fournisseur en précisant les ingrédients, les quantités, les prix d'achat et la date de livraison prévue.

Le bon de commande peut être transmis au fournisseur par email grâce à SMTP.

Le fournisseur reçoit un lien sécurisé lui permettant d'accepter ou de refuser la commande.

```text
Création de la commande fournisseur
    -> Envoi par email
    -> Acceptation ou refus
    -> Livraison des marchandises
    -> Réception par le responsable
    -> Création des lots
    -> Mise à jour du stock
```

L'acceptation d'une commande fournisseur ne modifie pas directement le stock. Seules les quantités réellement réceptionnées sont ajoutées.

Le système prend également en charge les réceptions partielles et conserve les informations relatives aux lots, aux prix d'achat et aux dates de péremption.

## 9. Gestion de la caisse et des recettes

J'ai amélioré la gestion des encaissements et leur présentation dans les dashboards Responsable et Caissier.

Une commande est considérée comme terminée après la confirmation de son encaissement.

Les recettes sont enregistrées selon la date réelle de perception de l'argent et non simplement selon la date de création de la commande.

### Règlement des livreurs

Pour les commandes livrées, le livreur collecte les montants auprès des clients.

Le caissier peut ensuite effectuer un règlement regroupant plusieurs commandes livrées par le même livreur.

Le système vérifie que le montant remis correspond au montant attendu avant de confirmer le règlement et de clôturer les commandes concernées.

### Consultation des recettes journalières

J'ai réorganisé l'affichage des recettes journalières.

Lorsqu'un utilisateur sélectionne une journée, une fenêtre affiche son récapitulatif financier.

Cette même fenêtre permet ensuite de consulter :

1. Le récapitulatif des recettes du jour.
2. Le tableau des commandes encaissées.
3. Le détail d'une commande sélectionnée.

La consultation comprend également la recherche, les filtres et la pagination.

## 10. Gestion des dépenses et des charges

J'ai ajouté une page dédiée à l'enregistrement des charges d'exploitation du restaurant.

Elle permet notamment d'enregistrer :

- Les salaires.
- Le loyer.
- L'électricité et l'eau.
- Les frais de maintenance.
- Les frais de transport.
- Les autres charges d'exploitation.

Ces dépenses sont distinguées des achats de marchandises afin d'éviter de comptabiliser plusieurs fois le coût des ingrédients.

Les marchandises achetées mais non consommées restent dans le stock.

## 11. Rapports et calcul de la rentabilité

J'ai ajouté des graphiques et des indicateurs permettant au responsable de mieux analyser l'activité du restaurant.

Les rapports portent notamment sur :

- L'évolution des recettes.
- Les produits et catégories les plus vendus.
- Les modes de consommation.
- Les délais de préparation et de livraison.
- Les annulations et incidents.
- Les performances des employés.
- La consommation des ingrédients.
- Les approvisionnements.
- Les pertes de stock.
- Les charges d'exploitation.
- La rentabilité.

### Calcul du résultat de gestion

Le résultat est calculé selon le principe suivant :

```text
Résultat de gestion =
    Recettes encaissées
    - Coût des matières consommées
    - Pertes de stock
    - Charges d'exploitation
```

Exemple pour un mois d'activité :

| Indicateur | Montant |
|---|---:|
| Recettes encaissées | 85 000 DH |
| Matières consommées | 28 000 DH |
| Pertes par péremption | 1 800 DH |
| Autres pertes de stock | 700 DH |
| Salaires | 18 000 DH |
| Autres charges | 6 000 DH |
| **Résultat de gestion** | **30 500 DH** |

Les coûts de consommation et les pertes sont calculés à partir des mouvements de stock et des prix d'achat des lots.

Lorsqu'un prix d'achat est inconnu, le système signale que le calcul financier est incomplet.

Ce résultat constitue un indicateur de gestion interne. Il ne remplace pas un bilan comptable complet intégrant notamment les impôts, les amortissements et les régularisations comptables.

## 12. Communication entre les modules

Les modules ne fonctionnent plus comme des parties indépendantes de l'application. Ils participent à un processus métier commun.

| Module | Responsabilité |
|---|---|
| Personnel | Employés, authentification, planning, sessions et journal |
| Client | Comptes clients et informations personnelles |
| Catalogue | Produits, catégories et menu |
| Salle | Tables et réservations |
| Commande | Création et suivi des commandes |
| Cuisine | Préparation et incidents |
| Stock | Ingrédients, lots, consommation, péremptions et pertes |
| Fournisseur | Commandes d'approvisionnement et réceptions |
| Livraison | Affectation et suivi des livraisons |
| Caisse | Encaissements et règlements |
| Reporting | Statistiques, coûts, charges et rentabilité |

Le Core commun continue de fournir les services de sécurité, de routage, de gestion des transactions et de communication entre les modules.

L'EventBus permet notamment de relier certaines opérations métier, comme le démarrage d'une préparation et la consommation des ingrédients.

## 13. Exemple de fonctionnement quotidien

Le fonctionnement général du restaurant peut maintenant être représenté par le scénario suivant :

```text
Ouverture du restaurant
    -> Contrôle quotidien du stock
    -> Retrait des lots périmés
    -> Organisation physique selon FEFO
    -> Approvisionnement si nécessaire
    -> Accueil des clients et réservations
    -> Création et confirmation des commandes
    -> Distribution aux postes de cuisine
    -> Préparation et consommation du stock
    -> Service ou livraison
    -> Encaissement
    -> Règlement des livreurs
    -> Consultation des recettes
    -> Analyse des coûts et des pertes
    -> Calcul du résultat de gestion
    -> Consultation du journal
```

Chaque acteur intervient dans les opérations correspondant à son rôle, tandis que le système assure la cohérence et la traçabilité des données.

## 14. Mise à jour de la base de données

Les dernières modifications nécessitent l'application des migrations SQL manquantes.

Les migrations récentes comprennent notamment :

| Migration | Fonction |
|---|---|
| `012_caisse_recettes.sql` | Gestion des encaissements et des recettes |
| `013_fournisseur_reponse.sql` | Réponses sécurisées des fournisseurs |
| `014_controle_stock_finances.sql` | Contrôle quotidien, valorisation des mouvements, pertes et charges |

Les migrations se trouvent dans :

```text
backend/demo/src/main/resources/migrations/
```

Pour une base existante, il faut effectuer une sauvegarde et appliquer uniquement les migrations manquantes dans l'ordre.

Il ne faut pas réimporter le fichier `schemas.sql` sur une base contenant des données à conserver.

Pour le frontend, les dépendances doivent être mises à jour, notamment pour les composants graphiques utilisant Recharts.

```bash
cd frontend
npm install
npm run dev
```

Pour le backend :

```bash
cd backend/demo
mvn clean test
mvn compile exec:java
```

## 15. État actuel du projet

| Partie | État |
|---|---|
| Core et architecture modulaire | En place |
| Authentification et sessions | En place |
| Gestion des employés | En place |
| Planning mensuel | Implémenté |
| Portail client et panier | Implémenté |
| Catalogue et catégories | Implémenté |
| Tables et réservations | Implémenté |
| Gestion des commandes | Implémenté |
| Dashboards des employés | Implémentés |
| Préparation et consommation du stock | Implémenté |
| Gestion des lots et FEFO | Implémenté |
| Contrôle quotidien du stock | Implémenté |
| Gestion des péremptions | Implémenté |
| Gestion des pertes | Implémenté |
| Fournisseurs et approvisionnements | Implémenté |
| Communication SMTP | Implémentée, configuration nécessaire |
| Livraisons et règlements | Implémenté |
| Caisse et recettes | Implémenté |
| Dépenses et charges | Implémenté |
| Rapports et rentabilité | Implémenté |
| Recherche, filtres et pagination | Améliorés |
| Export CSV | Implémenté |
| Tests d'intégration complets | À finaliser |

## 16. Tests et prochaines étapes

Les dernières modifications ont fait l'objet de vérifications portant sur :

- La compilation du backend Java.
- Le build du frontend React.
- ESLint.
- La consommation du stock selon FEFO.
- La prévention des doubles retraits.
- L'annulation des transactions en cas de stock insuffisant.
- Le calcul des pertes et des recettes.
- Les permissions et la traçabilité.
- Le fonctionnement des nouvelles interfaces.

Les tests de transactions ont été effectués sur une base H2 en mode MySQL, et les interfaces ont été vérifiées avec des APIs simulées.

Il reste donc à valider l'ensemble des opérations sur notre environnement MySQL réel, à tester les échanges SMTP avec un fournisseur et à réaliser un scénario complet impliquant tous les acteurs du restaurant.

La prochaine étape consiste principalement à stabiliser les fonctionnalités existantes, corriger les éventuelles incohérences, finaliser les tests d'intégration et préparer la présentation du projet.

À ce stade, Platelio ne se limite plus à la gestion des commandes. Il couvre la gestion opérationnelle du restaurant, depuis l'approvisionnement et l'organisation du personnel jusqu'au service des clients, à l'encaissement et à l'analyse de la rentabilité.