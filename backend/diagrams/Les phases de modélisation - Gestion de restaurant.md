# Les phases de modélisation

Cette partie analyse le cahier des charges du **Système de gestion de restaurant** (désignation retenue, ci-après « le système »). Les éléments marqués **(H1)** à **(H10)** sont des hypothèses d'analyse, détaillées dans la section 6.

## 1. Définition des besoins

Le système informatise l'ensemble des activités du restaurant, de la consultation du menu jusqu'au service ou à la livraison. Il centralise les informations et facilite la coordination entre les services.

### 1.1 Besoins fonctionnels

| ID | Domaine | Le système doit permettre de |
| --- | --- | --- |
| BF01 | Menu et produits | Gérer les catégories, les produits, les menus, les menus spéciaux, les promotions, les recettes, les options personnalisables et la disponibilité. |
| BF02 | Commandes | Passer une commande au restaurant ou en ligne (sur place, à emporter, en livraison), avec options et instructions ; vérifier la disponibilité avant validation. |
| BF03 | Cycle de commande | Suivre les états, modifier ou annuler avant la préparation, et conserver l'historique des changements. |
| BF04 | Cuisine | Transmettre les commandes confirmées, les répartir par poste ou catégorie, suivre chaque plat, signaler les problèmes et estimer le délai. |
| BF05 | Tables et réservations | Gérer les tables et les réservations, attribuer les tables, associer les commandes aux tables et suivre l'occupation en temps réel. |
| BF06 | Livraison | Enregistrer les coordonnées du client, affecter un livreur, horodater les étapes, informer le client et traiter les échecs. |
| BF07 | Paiement et facturation | Calculer le montant, gérer plusieurs modes de paiement, les paiements partiels ou partagés, les factures, les remboursements et les annulations. |
| BF08 | Stocks | Gérer les ingrédients et les lots, mettre à jour le stock, détecter les insuffisances et les péremptions proches, inventorier et enregistrer les pertes. |
| BF09 | Approvisionnement | Gérer les fournisseurs et leurs commandes, contrôler les réceptions et alimenter le stock après validation. |
| BF10 | Personnel et accès | Gérer les profils, les équipes, les horaires et les affectations ; suivre les opérations ; adapter les droits au rôle. |
| BF11 | Reporting | Produire les statistiques de ventes, de délais, d'annulations, de paiements, de performances, de coûts et de marges. |

### 1.2 Besoins non fonctionnels

| ID | Exigence | Description |
| --- | --- | --- |
| BNF01 | Contrôle d'accès | Les fonctionnalités accessibles dépendent du rôle de l'utilisateur. |
| BNF02 | Centralisation | Les données des clients, commandes, plats, ingrédients, personnel, fournisseurs et transactions sont réunies dans l'application. |
| BNF03 | Cohérence des données | Aucune commande avec un plat indisponible ; aucune attribution incompatible d'une même table. |
| BNF04 | Traçabilité | Les états, modifications, annulations, mouvements de stock et opérations sont historisés. |
| BNF05 | Actualisation | L'occupation des tables est suivie en temps réel ; les modifications de commande sont répercutées sur la cuisine et les ingrédients. |
| BNF06 | Accessibilité à distance | Une interface en ligne permet aux clients de commander à distance. |

Le cahier des charges ne fixe aucune exigence chiffrée de performance, de disponibilité, de sauvegarde, d'ergonomie ou de technologie. Il ne précise pas non plus les mécanismes de sécurité au-delà des droits d'accès.

## 2. Diagramme d'acteurs

Le système compte six acteurs humains principaux et un acteur secondaire, le fournisseur. Aucun système externe n'est explicitement mentionné.

### 2.1 Questions d'identification

| Question | Réponse |
| --- | --- |
| Qui utilise le système ? | Client, serveur, cuisinier, caissier, livreur et responsable. |
| Qui installe le système ? | Non précisé dans le cahier des charges (H2). |
| Qui démarre le système ? | Non précisé (H2). |
| Qui maintient le système ? | La maintenance technique n'est pas précisée (H2). Le responsable assure la mise à jour des données de gestion (menus, stocks, personnel). |
| Qui ferme le système ? | Non précisé (H2). |
| Quels autres systèmes utilisent le système ? | Aucun système externe n'est mentionné (H3). |
| Qui a besoin d'information venant du système ? | Le client (menu, délai, avancement, factures, historique), les employés (commandes, livraisons), le responsable (suivi, alertes, rapports) et le fournisseur (contenu des commandes d'approvisionnement) (H4). |
| Quelque chose est-il produit automatiquement ? | Oui : transmission des commandes en cuisine, calcul du montant et des besoins en ingrédients, mise à jour du stock, factures, estimation des délais, information du client sur la livraison, détection des ruptures et des péremptions proches. |
| Peut-on généraliser des acteurs ? | Oui : un acteur abstrait **Employé** généralise Responsable, Serveur, Cuisinier, Caissier et Livreur. |

### 2.2 Description des acteurs

| Nom | Type | Description | Rôle et responsabilités | Objectifs et interactions |
| --- | --- | --- | --- | --- |
| Client | Principal, humain | Personne qui consomme ou commande | Consulter le menu, commander, réserver, payer | Obtenir sa commande ; suivre son avancement ; consulter factures et historique |
| Serveur | Principal, humain | Employé du service en salle | Prendre les commandes, les associer aux tables, servir | Assurer le service et suivre les commandes des tables |
| Cuisinier | Principal, humain | Employé de la cuisine | Préparer les plats, indiquer début et fin, signaler les problèmes | Consulter les commandes à préparer et mettre à jour leur état |
| Caissier | Principal, humain | Employé chargé des encaissements (H5) | Enregistrer les paiements et remettre les factures | Encaisser correctement chaque commande |
| Livreur | Principal, humain | Employé chargé des livraisons | Récupérer, transporter et remettre les commandes ; signaler les échecs | Consulter ses livraisons et mettre à jour leur état |
| Responsable | Principal, humain | Gestionnaire du restaurant | Gérer menus, tables, stocks, fournisseurs, personnel, remboursements | Piloter l'activité grâce au suivi et aux rapports |
| Fournisseur | Secondaire, externe (organisation) | Entreprise qui approvisionne le restaurant | Recevoir les commandes d'achat et livrer les marchandises (H4) | Interaction indirecte : aucun accès au système n'est mentionné |

### 2.3 Généralisation à représenter

| Acteur général (abstrait) | Acteurs spécialisés | Éléments communs |
| --- | --- | --- |
| Employé | Responsable, Serveur, Cuisinier, Caissier, Livreur | Profil, fonction, coordonnées, horaires, affectation, droits d'accès |

Le client n'hérite pas de l'acteur Employé.

## 3. Diagramme de contexte statique

Le système étudié est le **Système de gestion de restaurant**, entouré de sept entités externes.

### 3.1 Frontières du système

| Dans le système | Hors du système |
| --- | --- |
| Menus, commandes, suivi en cuisine, tables et réservations, livraisons, paiements et factures, stocks, approvisionnement, personnel, rapports | Préparation physique des plats, service et transport, remise des espèces, traitement bancaire (H3), livraison des marchandises par le fournisseur |

Le système enregistre et coordonne ces activités physiques, mais ne les exécute pas. La cuisine est une fonction interne au système ; le cuisinier, lui, est externe.

### 3.2 Entités externes et flux

| Entité externe | Multiplicité | Informations envoyées au système | Informations reçues du système |
| --- | --- | --- | --- |
| Client | 0..\* | Commandes, réservations, coordonnées, instructions, paiements | Menu, délai estimé, état de la commande, factures, historique |
| Serveur | 0..\* | Commandes, association aux tables, état « Servie » | État des tables et des commandes |
| Cuisinier | 0..\* | Début et fin de préparation, retards, ingrédients indisponibles | Commandes à préparer, options, restrictions alimentaires |
| Caissier | 0..\* | Paiements et modes de paiement (H5) | Montants dus, factures, soldes restants |
| Livreur | 0..\* | Disponibilité, étapes de livraison, motifs d'échec | Livraisons affectées, adresse, téléphone, instructions |
| Responsable | 0..\* | Menus, tables, stocks, achats, personnel, décisions | Suivi des opérations, alertes, rapports |
| Fournisseur | 0..\* | Marchandises et informations de livraison, saisies par le restaurant (H4) | Commandes d'approvisionnement (H4) |

Les multiplicités 0..\* sont proposées : le cahier des charges ne fixe aucun effectif.

## 4. Diagramme de cas d'utilisation

L'analyse retient 29 cas d'utilisation, deux relations d'inclusion et trois relations d'extension. « Employé » désigne l'acteur abstrait défini en 2.3.

### 4.1 Tableau des cas d'utilisation

| ID | Cas d'utilisation | Acteur(s) | Préconditions | Postconditions |
| --- | --- | --- | --- | --- |
| CU01 | S'authentifier | Employé (H1) | Compte existant | Accès accordé selon le rôle |
| CU02 | Consulter le menu | Client, Serveur | Menu enregistré | Produits, prix et disponibilités affichés |
| CU03 | Gérer le menu et les produits | Responsable | Responsable authentifié | Menu mis à jour |
| CU04 | Gérer les recettes | Responsable (H7) | Plat et ingrédients enregistrés | Recette enregistrée |
| CU05 | Passer une commande | Client, Serveur | Menu disponible | Commande enregistrée avec numéro et montant |
| CU06 | Vérifier la disponibilité des produits | Cas inclus | Liste de produits fournie | Disponibilité confirmée ou refusée |
| CU07 | Modifier une commande | Client, Serveur (H6) | Préparation non commencée | Commande, cuisine et besoins mis à jour |
| CU08 | Annuler une commande | Client, Serveur (H6) | Préparation non commencée | Commande « Annulée » et historisée |
| CU09 | Suivre une commande | Client, Employé | Commande existante | État et délai estimé consultés |
| CU10 | Consulter l'historique et les factures | Client | Client identifié (H1) | Transactions et factures affichées |
| CU11 | Préparer une commande | Cuisinier | Commande « Confirmée » | Commande « Prête » |
| CU12 | Signaler un problème en cuisine | Cuisinier | Commande en cours de traitement | Retard ou manque enregistré |
| CU13 | Servir une commande | Serveur | Commande sur place « Prête » | Commande « Servie » |
| CU14 | Réserver une table | Client | Date, heure et nombre de personnes connus | Réservation enregistrée |
| CU15 | Gérer les modifications et annulations de réservation | Responsable | Réservation existante | Réservation modifiée ou annulée |
| CU16 | Gérer les tables et leur attribution | Responsable | Responsable authentifié | Tables mises à jour ou attribuées |
| CU17 | Associer une commande à une table | Serveur | Client présent, table identifiée | Commande liée à la table |
| CU18 | Affecter une livraison à un livreur | Responsable (H7), Livreur | Commande prête et conditionnée | Livraison affectée |
| CU19 | Mettre à jour l'état d'une livraison | Livreur, Client | Livraison affectée | Étape horodatée, client informé |
| CU20 | Signaler un échec de livraison | Livreur, Responsable | Livraison en cours | Motif enregistré et transmis |
| CU21 | Enregistrer un paiement | Caissier (H5), Client | Commande validée avec solde à payer | Paiement enregistré, solde mis à jour |
| CU22 | Gérer les remboursements et annulations de transactions | Responsable | Transaction existante | Transaction remboursée ou annulée |
| CU23 | Consulter et suivre les stocks | Responsable | Ingrédients enregistrés | Quantités, alertes et mouvements affichés |
| CU24 | Réaliser un inventaire et déclarer les pertes | Responsable | Ingrédients enregistrés | Stock corrigé, mouvement historisé |
| CU25 | Gérer les fournisseurs | Responsable (H7) | Responsable authentifié | Fiches fournisseurs mises à jour |
| CU26 | Gérer les commandes fournisseurs | Responsable, Fournisseur | Fournisseur enregistré | Commande créée ou état mis à jour |
| CU27 | Réceptionner une livraison fournisseur | Responsable (H7), Fournisseur | Commande « Envoyée » ou « Partiellement livrée » | Écarts enregistrés, stock augmenté |
| CU28 | Gérer le personnel et les plannings | Responsable | Responsable authentifié | Profils, équipes et horaires mis à jour |
| CU29 | Consulter les rapports et statistiques | Responsable | Données d'activité disponibles | Indicateurs affichés |

CU01 est une précondition des cas réservés aux employés. Il n'est donc pas relié par des relations « include » répétées.

### 4.2 Relations entre cas d'utilisation

| Relation | Cas source | Cas cible | Justification ou condition |
| --- | --- | --- | --- |
| «include» | CU05 Passer une commande | CU06 Vérifier la disponibilité | Vérification obligatoire avant validation |
| «include» | CU07 Modifier une commande | CU06 Vérifier la disponibilité | La commande modifiée ne doit contenir aucun plat indisponible |
| «extend» | CU17 Associer une commande à une table | CU05 Passer une commande | Condition : commande sur place prise par le serveur |
| «extend» | CU12 Signaler un problème en cuisine | CU11 Préparer une commande | Condition : retard ou ingrédient indisponible |
| «extend» | CU20 Signaler un échec de livraison | CU19 Mettre à jour l'état d'une livraison | Condition : remise au client impossible |

La flèche «include» va du cas de base vers le cas inclus. La flèche «extend» va du cas d'extension (source) vers le cas de base (cible).

Aucune généralisation entre cas d'utilisation n'est retenue. La seule généralisation concerne les acteurs (Employé).

## 5. Description textuelle de haut niveau des cas d'utilisation

Chaque fiche reprend les identifiants de la section 4. Les rubriques « Scénarios alternatifs » et « Exceptions » n'apparaissent que lorsqu'elles s'appliquent. Les contrôles de saisie courants (donnée manquante, invalide ou en double, conflit) sont des propositions d'analyse, à valider.

### CU01 – S'authentifier

**Acteur principal :** Employé (H1). **Acteurs secondaires :** aucun.

**Description :** l'employé s'identifie pour utiliser le système.

**Objectif :** limiter l'accès aux fonctionnalités de son rôle.

**Préconditions :** un compte existe.

**Scénario nominal :**

1. L'employé saisit ses informations d'identification.
2. Le système les vérifie.
3. Le système ouvre les fonctionnalités autorisées.

**Exceptions :** identification incorrecte : l'accès est refusé.

**Postconditions :** l'employé est authentifié.

### CU02 – Consulter le menu

**Acteur principal :** Client. **Acteurs secondaires :** Serveur.

**Description :** consultation des plats et boissons par catégorie.

**Objectif :** connaître l'offre avant de commander.

**Préconditions :** le menu est enregistré.

**Scénario nominal :**

1. L'acteur ouvre le menu.
2. Le système affiche les catégories, produits, prix et disponibilités.
3. L'acteur consulte le détail et les options d'un produit.

**Scénarios alternatifs :** des menus spéciaux ou promotions sont affichés pendant leur période de validité.

**Postconditions :** les informations sont consultées sans modification.

### CU03 – Gérer le menu et les produits

**Acteur principal :** Responsable. **Acteurs secondaires :** aucun.

**Description :** gestion des catégories, produits, options, menus spéciaux et promotions.

**Objectif :** maintenir une offre à jour.

**Préconditions :** le responsable est authentifié.

**Scénario nominal :**

1. Le responsable choisit un menu ou un produit.
2. Il le crée ou modifie ses informations.
3. Le système enregistre et publie les changements.

**Scénarios alternatifs :** définir une offre sur une période ; rendre un plat temporairement indisponible.

**Exceptions :** information obligatoire manquante : l'enregistrement est refusé.

**Postconditions :** le menu est à jour.

### CU04 – Gérer les recettes

**Acteur principal :** Responsable (H7). **Acteurs secondaires :** aucun.

**Description :** association d'une recette à un plat.

**Objectif :** permettre le calcul des ingrédients nécessaires.

**Préconditions :** le plat et les ingrédients existent.

**Scénario nominal :**

1. Le responsable choisit un plat.
2. Il indique les ingrédients et les quantités.
3. Le système enregistre la recette.

**Scénarios alternatifs :** modifier une recette existante.

**Postconditions :** la recette est liée au plat.

### CU05 – Passer une commande

**Acteur principal :** Client ou Serveur. **Acteurs secondaires :** aucun.

**Description :** enregistrement d'une commande au restaurant ou en ligne.

**Objectif :** commander des produits disponibles.

**Préconditions :** le menu est disponible.

**Scénario nominal :**

1. L'acteur choisit les produits, quantités, options et instructions.
2. Il précise le mode de consommation.
3. Le système vérifie la disponibilité (include CU06).
4. Le système calcule le montant, remises et frais compris.
5. L'acteur valide la commande.
6. Le système attribue un numéro, enregistre la date et l'état, génère la facture et met à jour le stock (H8).
7. Une fois confirmée, la commande est transmise à la cuisine (H9).

**Scénarios alternatifs :** à emporter ou livraison : saisir nom, téléphone, adresse et instructions ; sur place : associer une table (extend CU17).

**Exceptions :** produit indisponible : la commande ne peut pas être validée en l'état.

**Postconditions :** la commande est enregistrée et traçable.

### CU06 – Vérifier la disponibilité des produits

**Acteur principal :** aucun (cas inclus). **Acteurs secondaires :** aucun.

**Description :** contrôle des produits d'une commande.

**Objectif :** empêcher la commande de produits indisponibles.

**Préconditions :** une liste de produits est fournie.

**Scénario nominal :**

1. Le système lit la disponibilité de chaque produit.
2. Il tient compte des ruptures et des décisions du responsable.
3. Il retourne le résultat au cas appelant.

**Exceptions :** un produit est indisponible : il est signalé et bloqué.

**Postconditions :** la disponibilité est confirmée ou refusée.

### CU07 – Modifier une commande

**Acteur principal :** Client ou Serveur (H6). **Acteurs secondaires :** aucun.

**Description :** changement du contenu d'une commande.

**Objectif :** corriger la commande avant sa préparation.

**Préconditions :** la préparation n'a pas commencé.

**Scénario nominal :**

1. L'acteur sélectionne la commande.
2. Il modifie les produits, quantités ou options.
3. Le système vérifie la disponibilité (include CU06).
4. Il recalcule le montant et les ingrédients.
5. Il informe la cuisine et historise la modification.

**Exceptions :** préparation commencée, règle du restaurant non respectée ou produit indisponible : modification refusée.

**Postconditions :** la commande et les données associées sont cohérentes.

### CU08 – Annuler une commande

**Acteur principal :** Client ou Serveur (H6). **Acteurs secondaires :** aucun.

**Description :** annulation d'une commande non encore préparée.

**Objectif :** arrêter son traitement.

**Préconditions :** la préparation n'a pas commencé.

**Scénario nominal :**

1. L'acteur sélectionne la commande.
2. Il demande l'annulation.
3. Le système vérifie les règles applicables.
4. Il passe la commande à « Annulée », informe la cuisine, ajuste les besoins en ingrédients (H8) et historise l'action.

**Scénarios alternatifs :** si un paiement existe, le responsable traite le remboursement (CU22).

**Exceptions :** annulation non autorisée : demande refusée.

**Postconditions :** la commande est annulée.

### CU09 – Suivre une commande

**Acteur principal :** Client ou Employé concerné. **Acteurs secondaires :** aucun.

**Description :** consultation de l'avancement d'une commande.

**Objectif :** connaître son état et son délai estimé.

**Préconditions :** la commande existe.

**Scénario nominal :**

1. L'acteur sélectionne une commande.
2. Le système affiche l'état de la commande et de ses plats.
3. Il affiche le délai estimé selon les commandes en attente et la charge de la cuisine.

**Exceptions :** accès non autorisé : consultation refusée.

**Postconditions :** l'avancement est consulté.

### CU10 – Consulter l'historique et les factures

**Acteur principal :** Client. **Acteurs secondaires :** aucun.

**Description :** consultation des transactions passées.

**Objectif :** retrouver ses commandes et factures.

**Préconditions :** le client est identifié (H1).

**Scénario nominal :**

1. Le client ouvre son historique.
2. Le système affiche ses commandes et transactions.
3. Le client ouvre une facture détaillée.

**Scénarios alternatifs :** aucun historique : le système l'indique.

**Postconditions :** les informations sont consultées.

## 6. Points à clarifier

Le cahier des charges ne tranche pas les points suivants. Ils sont à confirmer avec l'enseignant, puis à retirer de cette section une fois réglés.

| Réf. | Point ambigu ou absent | Hypothèse retenue |
| --- | --- | --- |
| H1 | Authentification et comptes clients non décrits | Les employés s'authentifient (déduit des droits par rôle) ; le client est identifié pour son historique |
| H2 | Installation, démarrage, maintenance et arrêt non décrits | Aucun acteur technique ajouté |
| H3 | Aucune passerelle de paiement ni service de notification mentionné | Aucun acteur « système externe » ajouté |
| H4 | Accès du fournisseur et mode d'envoi des commandes non précisés | Fournisseur secondaire, sans accès direct |
| H5 | Tâches du caissier non décrites | Le caissier enregistre les paiements |
| H6 | Auteur et règles de modification ou d'annulation non précisés | Client ou serveur, avant la préparation |
| H7 | Responsable de certaines opérations non désigné : recettes, affectation des livraisons, fiches fournisseurs, réception | Responsable |
| H8 | Règles de mise à jour du stock « selon les règles retenues » | Déduction à la validation ; réintégration à confirmer en cas d'annulation |
| H9 | Auteur de la confirmation d'une commande et lien avec le paiement non précisés | Confirmation distincte de la validation, sans acteur imposé |
| H10 | Aucun état pour une commande à emporter retirée ou pour un échec de livraison | Aucun état ajouté |

Si l'enseignant attend un paiement en ligne via une banque, il faudra ajouter un acteur secondaire « Système de paiement » aux sections 2 à 5.

### CU11 – Préparer une commande

**Acteur principal :** Cuisinier. **Acteurs secondaires :** aucun.

**Description :** préparation des plats répartis par poste ou catégorie.

**Objectif :** produire la commande et suivre chaque plat.

**Préconditions :** commande « Confirmée » et transmise à la cuisine ; cuisinier authentifié.

**Scénario nominal :**

1. Le cuisinier consulte les commandes à préparer.
2. Il indique le début de préparation d'un plat.
3. Le système passe la commande à « En préparation ».
4. Le cuisinier indique la fin de chaque plat.
5. Quand tous les plats sont terminés, le système passe la commande à « Prête ».

**Scénarios alternatifs :** retard ou ingrédient indisponible (extend CU12).

**Postconditions :** la commande est prête et les états sont historisés.

### CU12 – Signaler un problème en cuisine

**Acteur principal :** Cuisinier. **Acteurs secondaires :** aucun.

**Description :** signalement d'un retard ou d'un manque d'ingrédient.

**Objectif :** informer les personnes concernées.

**Préconditions :** une commande est en cours de traitement.

**Scénario nominal :**

1. Le cuisinier sélectionne le plat concerné.
2. Il décrit le problème.
3. Le système enregistre le signalement et le rend consultable.

**Postconditions :** le problème est tracé.

### CU13 – Servir une commande

**Acteur principal :** Serveur. **Acteurs secondaires :** aucun.

**Description :** confirmation du service à table.

**Objectif :** clôturer le service de la commande (H10).

**Préconditions :** commande sur place « Prête ».

**Scénario nominal :**

1. Le serveur sélectionne la commande.
2. Il la sert au client.
3. Il la marque « Servie ».
4. Le système enregistre la date et l'heure.

**Postconditions :** la commande est « Servie ».

### CU14 – Réserver une table

**Acteur principal :** Client. **Acteurs secondaires :** aucun.

**Description :** demande de réservation.

**Objectif :** disposer d'une table à la date voulue.

**Préconditions :** le client connaît la date, l'heure et le nombre de personnes.

**Scénario nominal :**

1. Le client saisit ces informations.
2. Le système vérifie la compatibilité avec les réservations existantes.
3. Il enregistre la réservation.

**Exceptions :** aucune table compatible : la réservation n'est pas enregistrée.

**Postconditions :** la réservation est enregistrée ; la table peut être attribuée par le responsable (CU16).

### CU15 – Gérer les modifications et annulations de réservation

**Acteur principal :** Responsable. **Acteurs secondaires :** aucun.

**Description :** mise à jour d'une réservation existante.

**Objectif :** tenir le planning des réservations à jour.

**Préconditions :** la réservation existe.

**Scénario nominal :**

1. Le responsable sélectionne la réservation.
2. Il modifie la date, l'heure ou le nombre de personnes.
3. Le système vérifie les conflits et enregistre.

**Scénarios alternatifs :** annuler la réservation et libérer le créneau.

**Exceptions :** conflit avec une autre réservation : modification refusée.

**Postconditions :** la réservation est à jour.

### CU16 – Gérer les tables et leur attribution

**Acteur principal :** Responsable. **Acteurs secondaires :** aucun.

**Description :** gestion des tables, de leur état et de leur attribution.

**Objectif :** organiser l'occupation de la salle.

**Préconditions :** le responsable est authentifié.

**Scénario nominal :**

1. Le responsable consulte les disponibilités.
2. Il choisit une réservation et une table de capacité adaptée.
3. Le système contrôle les conflits.
4. Il attribue la table et met à jour son état.

**Scénarios alternatifs :** créer ou modifier une table (numéro, capacité, localisation, état).

**Exceptions :** table indisponible ou réservation incompatible : attribution refusée.

**Postconditions :** les tables et attributions sont à jour.

### CU17 – Associer une commande à une table

**Acteur principal :** Serveur. **Acteurs secondaires :** aucun.

**Description :** liaison d'une commande sur place à une table.

**Objectif :** suivre les commandes pendant l'occupation.

**Préconditions :** le client est présent et la table identifiée.

**Scénario nominal :**

1. Le serveur choisit la table.
2. Il lui associe la commande.
3. Le système marque la table « Occupée ».

**Scénarios alternatifs :** ajouter une nouvelle commande à une table déjà occupée par le même client.

**Exceptions :** table indisponible : association refusée.

**Postconditions :** la commande est liée à la table.

### CU18 – Affecter une livraison à un livreur

**Acteur principal :** Responsable (H7). **Acteurs secondaires :** Livreur.

**Description :** affectation d'une commande à livrer.

**Objectif :** confier la commande à un livreur disponible.

**Préconditions :** commande en livraison préparée et conditionnée.

**Scénario nominal :**

1. Le responsable consulte les livreurs disponibles et leurs livraisons en cours.
2. Il choisit un livreur.
3. Le système enregistre l'affectation et la rend visible au livreur.

**Exceptions :** aucun livreur disponible : la commande reste en attente d'affectation.

**Postconditions :** la livraison est liée à une commande et à un livreur.

### CU19 – Mettre à jour l'état d'une livraison

**Acteur principal :** Livreur. **Acteurs secondaires :** Client.

**Description :** suivi des étapes de livraison.

**Objectif :** informer le client de l'avancement.

**Préconditions :** la livraison est affectée au livreur.

**Scénario nominal :**

1. Le livreur signale la récupération de la commande.
2. Il signale le départ ; la commande passe « En cours de livraison ».
3. Il confirme la remise ; la commande passe « Livrée ».
4. Le système horodate chaque étape et informe le client.

**Scénarios alternatifs :** remise impossible (extend CU20).

**Postconditions :** l'avancement est enregistré.

### CU20 – Signaler un échec de livraison

**Acteur principal :** Livreur. **Acteurs secondaires :** Responsable.

**Description :** déclaration d'une livraison non aboutie.

**Objectif :** permettre au responsable de décider des suites.

**Préconditions :** la livraison est en cours.

**Scénario nominal :**

1. Le livreur déclare l'échec.
2. Il précise le motif.
3. Le système l'enregistre et le transmet au responsable.
4. Le responsable décide des mesures à prendre.

**Exceptions :** motif absent : le signalement n'est pas validé.

**Postconditions :** l'échec et son motif sont tracés (H10).

### CU21 – Enregistrer un paiement

**Acteur principal :** Caissier (H5). **Acteurs secondaires :** Client.

**Description :** encaissement total ou partiel d'une commande.

**Objectif :** régler la facture.

**Préconditions :** commande validée avec un solde à payer.

**Scénario nominal :**

1. Le caissier ouvre la facture.
2. Le client choisit le mode : espèces, carte bancaire ou paiement électronique.
3. Le caissier enregistre le montant.
4. Le système enregistre date, mode et état, puis met à jour le solde.

**Scénarios alternatifs :** paiement partiel ; partage de la facture entre plusieurs clients.

**Exceptions :** paiement refusé (H3) : le solde reste inchangé.

**Postconditions :** le paiement est enregistré et la facture consultable.

### CU22 – Gérer les remboursements et annulations de transactions

**Acteur principal :** Responsable. **Acteurs secondaires :** aucun.

**Description :** correction d'une transaction.

**Objectif :** rembourser ou annuler selon les règles du restaurant.

**Préconditions :** la transaction existe.

**Scénario nominal :**

1. Le responsable sélectionne la transaction.
2. Il choisit le remboursement ou l'annulation.
3. Le système vérifie les règles et enregistre l'opération.

**Exceptions :** opération non conforme aux règles : refus.

**Postconditions :** l'état de la transaction est à jour.

### CU23 – Consulter et suivre les stocks

**Acteur principal :** Responsable. **Acteurs secondaires :** aucun.

**Description :** consultation des ingrédients, lots, alertes et mouvements.

**Objectif :** prévenir les ruptures et les péremptions.

**Préconditions :** les ingrédients sont enregistrés.

**Scénario nominal :**

1. Le responsable ouvre le stock.
2. Le système affiche quantités, seuils, lots et conservation.
3. Il signale insuffisances, ruptures et péremptions proches.
4. Le responsable consulte l'historique des mouvements.

**Scénarios alternatifs :** créer ou modifier la fiche d'un ingrédient.

**Postconditions :** l'état du stock est consulté ou la fiche mise à jour.

### CU24 – Réaliser un inventaire et déclarer les pertes

**Acteur principal :** Responsable. **Acteurs secondaires :** aucun.

**Description :** contrôle du stock réel.

**Objectif :** aligner le stock enregistré sur le stock physique.

**Préconditions :** les ingrédients sont enregistrés.

**Scénario nominal :**

1. Le responsable saisit les quantités constatées.
2. Le système présente les écarts.
3. Le responsable valide.
4. Le système corrige le stock et historise le mouvement.

**Scénarios alternatifs :** déclarer une perte ou un produit détérioré.

**Exceptions :** quantité invalide : saisie refusée.

**Postconditions :** le stock est à jour.

### CU25 – Gérer les fournisseurs

**Acteur principal :** Responsable (H7). **Acteurs secondaires :** aucun.

**Description :** gestion des fiches fournisseurs.

**Objectif :** centraliser leurs coordonnées.

**Préconditions :** le responsable est authentifié.

**Scénario nominal :**

1. Le responsable crée ou ouvre une fiche.
2. Il saisit raison sociale, adresse, téléphone et adresse électronique.
3. Le système enregistre la fiche avec un identifiant unique.

**Exceptions :** identifiant en double : enregistrement refusé.

**Postconditions :** la fiche est à jour.

### CU26 – Gérer les commandes fournisseurs

**Acteur principal :** Responsable. **Acteurs secondaires :** Fournisseur (H4).

**Description :** création et suivi des commandes d'achat.

**Objectif :** approvisionner le restaurant.

**Préconditions :** le fournisseur est enregistré.

**Scénario nominal :**

1. Le responsable choisit un fournisseur.
2. Il saisit produits, quantités, prix d'achat et délai prévu.
3. Le système crée la commande « En préparation ».
4. Après transmission, elle passe à « Envoyée ».

**Scénarios alternatifs :** annuler la commande, qui passe à « Annulée ».

**Postconditions :** la commande et son état sont enregistrés.

### CU27 – Réceptionner une livraison fournisseur

**Acteur principal :** Responsable (H7). **Acteurs secondaires :** Fournisseur.

**Description :** contrôle des marchandises reçues.

**Objectif :** alimenter le stock avec les quantités réelles.

**Préconditions :** commande « Envoyée » ou « Partiellement livrée ».

**Scénario nominal :**

1. Le responsable saisit les quantités reçues et les lots (dates de réception et de péremption).
2. Le système les compare aux quantités commandées.
3. Le responsable valide la réception.
4. Le système ajoute les quantités au stock et passe la commande à « Livrée ».

**Scénarios alternatifs :** livraison incomplète : écarts enregistrés et état « Partiellement livrée ».

**Postconditions :** stock, lots et écarts sont enregistrés.

### CU28 – Gérer le personnel et les plannings

**Acteur principal :** Responsable. **Acteurs secondaires :** aucun.

**Description :** gestion des profils, équipes, horaires et affectations.

**Objectif :** organiser le travail.

**Préconditions :** le responsable est authentifié.

**Scénario nominal :**

1. Le responsable crée ou ouvre un profil.
2. Il renseigne les informations, la fonction et les coordonnées.
3. Il définit l'équipe, les horaires et le service.
4. Le système enregistre et applique les droits liés à la fonction.

**Exceptions :** information obligatoire manquante : enregistrement refusé.

**Postconditions :** le personnel et les plannings sont à jour.

### CU29 – Consulter les rapports et statistiques

**Acteur principal :** Responsable. **Acteurs secondaires :** aucun.

**Description :** analyse de l'activité et des performances.

**Objectif :** optimiser la gestion et la rentabilité.

**Préconditions :** des données d'activité sont disponibles.

**Scénario nominal :**

1. Le responsable choisit un rapport et une période.
2. Le système calcule les indicateurs : ventes, modes de consommation, délais, annulations, paiements, performances des employés, coûts, dépenses et marges.
3. Il affiche les résultats, dont les plats les plus et les moins demandés, les périodes d'affluence et les ingrédients les plus consommés.

**Scénarios alternatifs :** aucune donnée sur la période : le système l'indique.

**Postconditions :** le rapport est consulté.
