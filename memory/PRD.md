# PRD — HaitiGamer Coin Exchange

## Problem Statement
"il y a un problème pour les gamer haitien d'acheter des pieces pour acheter des joueur, je veux creer une plateforme pour eux pour payer par moncash et natcash et leur information de leur compte et je vais juste acheter les pieces pour eux, donne moi des idées simple, j'ai juste les idees"

Un service de revente manuelle de pièces de jeu pour les gamers haïtiens qui n'ont pas de carte Visa, via MonCash et NatCash.

## Architecture
- **Backend**: FastAPI + MongoDB (motor) — JWT cookie auth, games catalog (en code), orders CRUD, endpoints admin.
- **Frontend**: React 19 + TailwindCSS + Shadcn UI + framer-motion + react-fast-marquee. Contextes Auth + Language (FR/Kreyòl).
- **Auth**: JWT httpOnly cookie (7 jours), bcrypt, admin seedé au démarrage.

## User Personas
1. **Gamer haïtien** — jeune (15–30 ans), paie en HTG via mobile money, veut recharger son compte de jeu rapidement.
2. **Admin (propriétaire)** — valide paiements, achète les pièces sur les stores internationaux, marque les commandes comme livrées.

## Core Requirements (static)
- Support de plusieurs jeux (≥5)
- Paiement MonCash et NatCash (workflow manuel avec Transaction ID)
- Interface bilingue FR / Kreyòl
- Compte client avec historique des commandes
- Dashboard admin avec statuts (verifying, processing, delivered, cancelled) et stats revenus

## Implemented (2026-02)
- Landing page neon/dark (hero, marquee jeux, how-it-works, trust, FAQ, CTA)
- Auth email/password (register, login, logout, me) avec cookie httpOnly
- Catalogue de 6 jeux (eFootball, FIFA, Free Fire, PUBG, Mobile Legends, COD Mobile) avec 3–4 packages chacun
- Flow de commande: sélection jeu+package, infos compte de jeu, choix MonCash/NatCash, instructions paiement avec numéro marchand copiable, saisie Transaction ID + téléphone payeur, notes
- Dashboard utilisateur: tableau commandes avec statuts
- Dashboard admin: stats cards (total/revenue/pending/delivered), filtres par statut, dialog pour gérer une commande (voir compte jeu, TX ID, notes, marquer processing/delivered/cancelled, note admin)
- Bascule langue FR ⇄ Kreyòl persistée (localStorage)
- Admin seedé: admin@haitigamer.ht / Admin2026!
- ✅ 23/23 tests backend réussis (auth, games, orders, admin, RBAC)

## Backlog (P0 / P1 / P2)

### P0 (prochaine itération)
- Intégration API MonCash officielle (compte marchand + clés API) pour automatiser la vérification du Transaction ID
- Upload de preuve de paiement (screenshot) — object storage
- Notifications email/SMS au client quand commande livrée (Resend ou Twilio)

### P1
- Notification WhatsApp au client et à l'admin
- Page "À propos" + politique de confidentialité + CGV (réglementation HT)
- Coupons / codes promo
- Programme de parrainage (referral)

### P2
- Ajout de jeux supplémentaires (Valorant, Genshin, Roblox)
- Multi-admin (rôles manager/support)
- Export CSV des commandes, analytics graphiques
- PWA installable / mode hors-ligne

## Next Tasks
1. Integrate MonCash API when user obtains merchant credentials
2. Add email notifications (Resend) for order status changes
3. Add screenshot upload for payment proof (object storage)
