# Build and test a multi-tier application with GitHub Copilot

<img src="https://octodex.github.com/images/Professortocat_v2.png" align="right" height="200px" />

Hey mustoska!

Mona here. I'm done preparing your exercise. Hope you enjoy! 💚

Remember, it's self-paced so feel free to take a break! ☕️

[![](https://img.shields.io/badge/Go%20to%20Exercise-%E2%86%92-1f883d?style=for-the-badge&logo=github&labelColor=197935)](https://github.com/mustoska/skills-build-applications-w-copilot-agent-mode/issues/4)

## Run OctoFit locally

### 1. Prerequisites

- Node.js and npm
- Docker Desktop

Start Docker Desktop and wait until the Docker Engine reports `Engine running`.

### 2. Start MongoDB

Run MongoDB in Docker:

```sh
docker run --name octofit-mongo -p 27017:27017 -d mongo:7
```

If the container already exists, start it instead:

```sh
docker start octofit-mongo
```

You can confirm that MongoDB is running with:

```sh
docker ps
```

### 3. Seed the database

From the repository root, load the demo records:

```sh
npm run seed --prefix octofit-tracker/backend
```

This step only needs to be run once, or again whenever you want to restore or update the demo data.

### 4. Start the backend

In one terminal, run:

```sh
npm run dev --prefix octofit-tracker/backend
```

The Express API starts at <http://localhost:8000>.

### 5. Start the frontend

In a second terminal, run:

```sh
npm run dev --prefix octofit-tracker/frontend
```

Open <http://localhost:5173> in a browser. Vite forwards `/api` requests to the Express backend.

### 6. Stop the application

Press `Ctrl+C` in both development terminals to stop the frontend and backend.

Stop the MongoDB container when it is no longer needed:

```sh
docker stop octofit-mongo
```

