# Tirages au sort vérifiables (tous les concours)

Page : **https://dipduck.xyz/tirage.html** (liste) et `tirage.html?c=<id>` (un tirage).
Gratuit : la page ne fait que **lire** Robinhood Chain (aucun portefeuille, aucune transaction).

## Ajouter un concours (3 étapes)

1. Copier `public/tirages/dipduckinleonida.json` en `public/tirages/<id>.json`
   (`<id>` : minuscules, chiffres et tirets seulement, ex. `concours-noel-2026`).
2. Remplir :
   - `title`, `prize` : textes en `en`, `fr`, `es`, `zh` (l'anglais sert de secours) ;
   - `contestPost` : lien du post X du concours ;
   - `winners` : nombre de gagnants ;
   - `drawAt` : heure du tirage en UTC, format `2026-12-02T00:00:00Z`
     (19 h à Montréal en hiver = minuit UTC le lendemain) ;
   - `participants` : `{ "handle": "pseudo_sans_@", "entry": "lien du post" }` (l'ordre n'a pas d'importance, la page trie) ;
   - `participantsFinal` : `false` pendant le concours, `true` quand la liste est figée.
3. Ajouter `<id>` dans `public/tirages/index.json`, puis publier (git push → GitHub Pages).

## Règles d'honnêteté (à respecter à chaque fois)

- **La liste finale doit être publiée (poussée sur GitHub) AVANT `drawAt`**, avec
  `participantsFinal: true`, et annoncée sur X avec le lien de la page. L'historique git prouve la date.
- **Ne jamais modifier la liste ni `drawAt` après l'heure du tirage.**
- Vérifier aussi les réponses rangées par X dans « Spam probable » sous le post du concours.
- Gagnants contactés **en public sur X uniquement**, paiement depuis le Safe 2/3 par l'utilisateur.

## Vérifier soi-même

```
python tools/verifier-tirage.py <id>
```

Le script refait le calcul avec la même règle et doit donner les mêmes gagnants que la page.

## La règle

1. Participants triés par pseudo en minuscules (ordre des caractères), numérotés à partir de 0.
2. Bloc de départ B = premier bloc de Robinhood Chain dont l'horodatage est ≥ `drawAt`.
3. Gagnant i = bloc B + i ; numéro = empreinte (nombre) modulo nombre de participants restants ;
   on retire le gagnant et on passe au bloc suivant.

## Page Concours (concours.html)

La page https://dipduck.xyz/concours.html lit les mêmes fichiers. Champs de présentation en plus :
- `theme` (4 langues), `opens` et `closes` (UTC) : affichés dans la fiche du concours ;
- `results` : à remplir **après le tirage et le paiement** :
  `[{ "handle": "pseudo", "tx": "0x…hash de la transaction de paiement" }]`
  → affiche les gagnants avec un lien « payé ✓ » vers Blockscout.

Un concours est « en cours » tant qu'il est ouvert ou en attente du tirage ; il passe automatiquement dans « terminés » dès l'heure du tirage ;
ensuite il passe dans l'historique. L'accueil affiche aussi une bannière automatique (draw-banner.js)
de 21 jours avant à 7 jours après chaque tirage.
