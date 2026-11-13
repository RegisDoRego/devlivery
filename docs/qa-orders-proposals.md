# Vérification locale des commandes, propositions et sockets

Date : 12 novembre 2026. Branche : `feat/orders`.

## Environnement et méthode

Le site de développement Docker a été testé sur `http://localhost:3000`, avec l'API Express sur le port 3001 et PostgreSQL local.
Deux contextes Chrome séparés ont servi aux parcours client et développeur. Un troisième contexte sans session a servi aux liens publics. Les essais mobiles utilisent une largeur de 390 px dans Chrome de bureau ; ils ne remplacent pas un essai sur un téléphone réel.

La simulation comporte **20 comptes de test : 10 clients et 10 développeurs**. Les deux premiers comptes ont été créés par les formulaires du site ; les 18 autres par l'API d'inscription. Les 20 comptes ont été connectés aux sockets en même temps.
Les comptes utilisent les préfixes `qa.client` et `qa.dev`, le suffixe `20261112` et le domaine fictif `test.invalid`. Les comptes existants n'ont pas été modifiés.

Les 20 utilisateurs ont simulé **30 commandes par HTTP et sockets**. Quatre commandes supplémentaires ont été créées par les formulaires du navigateur. Les données de test restent dans la base locale, avec les préfixes `[QA 20261112]` et `[QA UI]`, pour permettre une relecture manuelle. Aucun mot de passe ni cookie de session n'est enregistré dans ce rapport.

## Résultats automatisés

- Simulation : **377 contrôles réussis**, 279 requêtes HTTP, 388 événements d'actualisation socket reçus.
- Commandes simulées : 10 publiques et 20 demandes directes ; 30 candidatures sur les commandes publiques.
- Statuts à la fin de cette simulation, avant les quatre parcours navigateur : 8 clôturées, 12 annulées, 7 en recherche, 3 en cours.
- Messages échangés par sockets sur les commandes démarrées ; écriture refusée après clôture.
- Accès refusé à un autre client ou au mauvais développeur pour une demande privée.
- Aucune annonce de demande privée envoyée dans le canal public des développeurs.
- Les 23 tests unitaires existants passent.
- Vérification TypeScript de l'API et build Next.js réussis.
- Mise en forme Prettier et `git diff --check` vérifiés.

Des vérifications séparées sur des bases temporaires supprimées après usage avaient également validé les réponses simultanées, les doubles candidatures, les reconnexions et les mises à jour de plusieurs onglets. Elles ne sont pas comptées dans les 377 contrôles de la simulation.

Cette simulation est une vérification fonctionnelle ; elle ne mesure pas une capacité de charge en production. Les 20 comptes n'ont pas chacun parcouru toutes les pages dans un navigateur : les parcours visuels ont été réalisés avec un client et un développeur, les autres échanges étant automatisés via HTTP et sockets.

## Parcours vérifiés dans le navigateur

| Parcours                                                                                | Résultat                                                                                          |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Inscription client et développeur, conditions, stacks et tarif                          | Réussi                                                                                            |
| Connexion, déconnexion et reconnexion après changement de mot de passe                  | Réussi                                                                                            |
| Menu client, menu développeur et changement de mode depuis une commande                 | Réussi après correction du changement de mode                                                     |
| Publication d'une commande publique                                                     | Réussi                                                                                            |
| Candidature depuis la liste, refus par le client, nouvelle candidature puis acceptation | Réussi ; mise à jour des deux sessions sans rechargement manuel                                   |
| Messages client vers développeur et développeur vers client                             | Réussi                                                                                            |
| Fin du travail, validation client et chat en lecture seule                              | Réussi                                                                                            |
| Accès à la fiche depuis la liste et demande directe limitée aux stacks du développeur   | Réussi                                                                                            |
| Lecture d'une demande directe avant réponse                                             | Réussi                                                                                            |
| Refus d'une demande directe et annulation visible côté client                           | Réussi                                                                                            |
| Acceptation d'une seconde demande directe et ouverture du chat                          | Réussi                                                                                            |
| Création et annulation d'une commande depuis le menu mobile                             | Réussi                                                                                            |
| Compte client : nom, e-mail avec confirmation du mot de passe, mot de passe             | Réussi ; confirmation incorrecte refusée, adresse de test restaurée                               |
| Profil développeur : modification du tarif                                              | Réussi ; tarif du profil passé de 45 à 50, tarif de la commande déjà acceptée conservé à 45       |
| Filtre de la liste des développeurs par stack                                           | Réussi                                                                                            |
| Mentions légales depuis l'inscription et politique de confidentialité                   | Réussi après correction du lien `/legal` vers `/legals`                                           |
| Affichage à 390 px : compte, profil, menu et formulaire de commande                     | Lisible ; largeur de la page de commande égale à celle de la fenêtre, sans débordement horizontal |
| Détail d'une commande : observation réseau pendant 12 secondes sans action              | Aucun appel supplémentaire aux routes des commandes                                               |

Le serveur Next.js de développement a dû être redémarré pour reconnaître le dossier `OrderForm` ajouté par la fusion. Le fichier était présent dans le conteneur et le build fonctionnait ; le redémarrage du seul service `client` a résolu le problème.

## Défaut identifié lors du premier passage

Sur `/dashboard/profile`, les cases de stacks ne reflètent pas le profil enregistré, et les boutons de spécialités conservent un état visuel indépendant des données envoyées à l'API.

Reproduction avec le compte développeur de test : activer « Front-end », cliquer sur « Enregistrer », puis consulter le profil renvoyé par l'API. La spécialité reste `fullstack`, avec les stacks React et Node.js. L'écran affiche pourtant un succès. Le tarif est bien enregistré.

Ce défaut avait été signalé sans réécrire le formulaire dans le commit consacré aux commandes, propositions et sockets. Il est corrigé dans la modification du profil décrite ci-dessous.

Le paiement reste absent du projet ; aucun débit n'a été testé ni annoncé comme effectué.

## Vérification de la correction du profil développeur

Le formulaire charge désormais les stacks depuis l'API et préremplit les choix enregistrés. La page conserve les choix du formulaire dans deux tableaux ; les cases et boutons affichent ces mêmes tableaux, qui sont envoyés à l'API à l'enregistrement.

Vérifications dans la session Chrome isolée du développeur QA, à 390 px de largeur :

- Les stacks React et Node.js et la spécialité Full-stack étaient correctement sélectionnées au chargement.
- Remplacement de Node.js par PostgreSQL, puis de Full-stack par Front-end et Back-end : la lecture du profil par l'API confirme ces choix, toujours sélectionnés après rechargement de la page.
- Une troisième spécialité est désactivée lorsque deux sont sélectionnées.
- « Annuler » restaure les dernières stacks, spécialités et le tarif enregistrés, sans envoyer les modifications abandonnées.
- Une sélection sans stack ou sans spécialité affiche une erreur et ne déclenche pas d'enregistrement.
- L'API refuse avec un statut 400 un tarif décimal, trois spécialités, aucune stack ou aucune spécialité ; le profil enregistré reste intact.
- La fiche publique et le formulaire de demande directe proposent les nouvelles stacks React et PostgreSQL, sans Node.js.

Le compte QA a été conservé avec React/PostgreSQL, Front-end/Back-end et un tarif de 50. Aucun compte existant hors simulation n'a été modifié.

## Vérification après fusion de `feat/order-form` — 13 novembre 2026

Les ajouts du formulaire ont été réunis dans `feat/orders` en conservant une seule annulation, les contrôles d'accès et les notifications socket. Les cartes développeur proposent désormais une commande ; le formulaire revient au tableau de bord client après création. Une commande annulée porte un badge rouge.

Les tests d'intégration ont été alignés sur les règles décidées par l'équipe : `deadlineAt` et `expiresAt` valent `null`, et le développeur du scénario de candidature maîtrise bien la stack de la commande.

- `pnpm test` dans `api/` : 23 tests unitaires et 6 tests d'intégration réussis. La base Docker de test a été créée pour l'exécution puis supprimée par le dispositif de test existant.
- Vérifications TypeScript API/client et build Next.js réussis.
- Deux sessions navigateur isolées : publication, retour au tableau de bord, candidature, annulation avec badge rouge, demande directe, acceptation et accès à la commande démarrée réussis.
- Aucun doublon de route, de fonction ou de bouton d'annulation conservé.

Les améliorations d'accessibilité/SEO restent dans une branche séparée et ne font pas partie de cette fusion.
