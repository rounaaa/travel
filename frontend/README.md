# TravelBuddy Frontend

Interface React/Vite pour le projet TravelBuddy. Le front parle au gateway local en développement, ce qui évite les soucis de CORS tout en gardant une seule entrée API.

## Services utilisés

- Gateway: `http://localhost:8083`
- Users: `http://localhost:8085`
- Activities: `http://localhost:8091`
- Accommodation: `http://localhost:8081`
- Feedback: `http://localhost:8082`
- Reservations: `http://localhost:8000`

## Démarrage

1. Installer les dépendances depuis `frontend/`

```bash
npm install
```

2. Démarrer l’interface

```bash
npm run dev
```

3. Lancer le gateway puis les microservices backend avant d’utiliser les écrans CRUD.

## Notes

- Le front utilise les routes `/api/*` et les redirige vers le gateway via `vite.config.js`.
- Le gateway redirige ensuite vers chaque microservice.
- Le service `feedback` expose la lecture et la création, mais pas la modification/suppression.
- Le service `users` expose un endpoint `POST /users/login` pour récupérer un token simple.
