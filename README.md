<div align="center">

# ⚡ DevEnv

**A local-first dev environment manager.** Run, stop, and watch every dev server on your machine from one place.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Mongoose](https://img.shields.io/badge/Mongoose-8-880000?style=for-the-badge&logo=mongoose&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Auth-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Demo Account](#demo-account)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [License](#license)

---

## Overview

Most developers juggle five or six dev servers across different folders, each with its own command, port, and environment variables. DevEnv puts them in one dashboard.

- **Local-first.** Projects, accounts, and process output stay on your machine. The only services are your local MongoDB and the local API.
- **Real processes.** Start and stop actually spawn your commands (`npm run dev`, `python manage.py runserver`, anything). Stopping kills the whole process group, so child servers don't linger.
- **Per-project configuration.** Each project has its own folder, command, port, accent color, and environment variables.

---

## Screenshots

### 1. Sign in

![Sign in page](/screenshots/01-login.png)

### 2. Create an account

![Create account page](/screenshots/02-register.png)

### 3. Empty dashboard

![Empty dashboard](/screenshots/03-dashboard-empty.png)

### 4. New project

![New project modal](/screenshots/04-new-project.png)

### 5. Project overview (stopped)

![Project overview, stopped](/screenshots/05-project-stopped.png)

### 6. Project overview (running)

![Project overview, running with live output](/screenshots/06-project-running.png)

### 7. Edit project

![Edit project modal](/screenshots/07-edit-project.png)

---

## Features

**Authentication**

- Register and sign in with email and password
- Passwords hashed with bcrypt (cost 10)
- JWT sessions valid for 7 days, stored client-side
- Session restored automatically on reload; expired tokens redirect to sign-in

**Project management**

- Create, edit, and delete projects
- Fields: name, folder path, start command, port, accent color
- Per-project environment variables injected into the spawned process
- `PORT` is set automatically when a port is configured
- Projects are scoped to their owner; other accounts get `404`

**Process control**

- Start and stop each project independently
- Stop kills the entire process group on macOS and Linux
- Orphaned processes are terminated when the API receives `SIGINT` or `SIGTERM`
- Running state is reflected live in the UI

**Output and monitoring**

- Live stdout and stderr panel, polled every 1.5 seconds
- Last 500 lines kept per project
- Clear the view without stopping the process
- Exit codes are logged when a process ends

**Interface**

- Master-detail layout with a searchable project rail
- Status indicators and a running count in the footer
- Accent colors per project
- Responsive down to mobile widths
- Keyboard focus rings and labelled controls

**Developer experience**

- `npm run seed` creates a demo user and sample projects
- `npm run dev` watches the API for changes
- Vite dev server proxies `/api` to the Express server, so there is no CORS setup in development

---

## Tech Stack

| Layer           | Technology                                       | Purpose                            |
| --------------- | ------------------------------------------------ | ---------------------------------- |
| Runtime         | Node.js 18+                                      | Server runtime                     |
| API             | Express 5                                        | HTTP routing, async error handling |
| Database        | MongoDB 8                                        | Users and projects                 |
| ODM             | Mongoose 8                                       | Schemas, validation, queries       |
| Auth            | jsonwebtoken, bcryptjs                           | Signed sessions, password hashing  |
| Process control | `child_process`                                  | Spawning and stopping dev servers  |
| UI              | React 18                                         | Component UI                       |
| Build           | Vite 5                                           | Dev server, bundling, `/api` proxy |
| Styling         | Plain CSS with custom properties                 | Theme tokens, no framework         |
| Fonts           | Instrument Serif, Hanken Grotesk, JetBrains Mono | Display, body, and code text       |

---

## Architecture

```
┌──────────────────────┐        /api (proxied in dev)       ┌──────────────────────────┐
│   React client       │ ─────────────────────────────────▶ │   Express API            │
│   localhost:5173     │ ◀───────────── JSON ───────────── │   localhost:4000         │
│                      │                                    │                          │
│  - AuthScreen        │                                    │  /api/auth               │
│  - Dashboard         │                                    │  /api/projects           │
│  - ProjectForm       │                                    │                          │
└──────────────────────┘                                    │  ┌────────────────────┐  │
                                                            │  │ Process table      │  │
                                                            │  │ (in memory)        │──┼──▶ child processes
                                                            │  └────────────────────┘  │     (npm, node, ...)
                                                            └────────────┬─────────────┘
                                                                         │ Mongoose
                                                                         ▼
                                                            ┌──────────────────────────┐
                                                            │   MongoDB                │
                                                            │   users, projects        │
                                                            └──────────────────────────┘
```

**Notes on the design**

- Process handles live in memory. If the API restarts, running projects are stopped and their status resets to _stopped_. This is intentional, because the API is the only owner of those child processes.
- Output buffers are kept in memory and reset on API restart.
- The client stores only the JWT, in `localStorage`, under `devenv_token`.

---

## Project Structure

```
devenv-manager-mern/
├── README.md
├── docs/
│   └── screenshots/              # UI screenshots referenced above
├── server/
│   ├── index.js                  # App setup, DB connection, routes
│   ├── seed.js                   # Demo user + sample projects
│   ├── .env.example
│   ├── package.json
│   ├── middleware/
│   │   └── auth.js               # JWT verification
│   ├── models/
│   │   ├── User.js
│   │   └── Project.js
│   └── routes/
│       ├── auth.js               # register, login, me
│       └── projects.js           # CRUD + start/stop/logs
└── client/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx               # Session gate + Dashboard
        ├── AuthScreen.jsx
        ├── ProjectForm.jsx
        ├── api.js                # fetch wrapper with auth header
        └── styles.css
```

---

## Getting Started

### Prerequisites

- **Node.js** 18 or later
- **MongoDB** running locally, either installed directly or via Docker:

  ```bash
  docker run -d --name devenv-mongo -p 27017:27017 mongo:8
  ```

### 1. Configure and start the API

```bash
cd server
npm install
cp .env.example .env          # then edit JWT_SECRET
npm run seed                  # optional: demo account and sample projects
npm run dev                   # API on http://localhost:4000
```

Generate a secret for `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 2. Start the client

In a second terminal:

```bash
cd client
npm install
npm run dev                   # UI on http://localhost:5173
```

### 3. Open the app

Go to **http://localhost:5173**, then sign in with the demo account or create your own.

### Production build

```bash
cd client && npm run build    # outputs client/dist
```

Serve `client/dist` with any static host and point `/api` at the Express server. Set `CLIENT_URL` in the server's `.env` to the public origin of the client.

---

## Demo Account

After running `npm run seed`:

| Field    | Value               |
| -------- | ------------------- |
| Email    | `demo@devenv.local` |
| Password | `demo123`           |

The seed also creates three sample projects (_Storefront_, _API Gateway_, _Docs Site_) with paths under `~/code/`. Edit or delete them as needed. Running the seed again resets all users and projects.

---

## Environment Variables

Set these in `server/.env`:

| Variable     | Default                            | Required | Description                                                  |
| ------------ | ---------------------------------- | -------- | ------------------------------------------------------------ |
| `PORT`       | `4000`                             | No       | Port for the Express API                                     |
| `MONGO_URI`  | `mongodb://127.0.0.1:27017/devenv` | No       | MongoDB connection string                                    |
| `JWT_SECRET` | none                               | **Yes**  | Secret used to sign session tokens. Use a long random value. |
| `CLIENT_URL` | `http://localhost:5173`            | No       | Origin allowed by CORS                                       |

> **Never commit `.env`.** Add it to `.gitignore`.

---

## API Reference

All project routes require `Authorization: Bearer <token>`.

### Auth

| Method | Route                | Body                        | Response                |
| ------ | -------------------- | --------------------------- | ----------------------- |
| `POST` | `/api/auth/register` | `{ name, email, password }` | `201` `{ token, user }` |
| `POST` | `/api/auth/login`    | `{ email, password }`       | `200` `{ token, user }` |
| `GET`  | `/api/auth/me`       | —                           | `200` `{ user }`        |

### Projects

| Method   | Route                     | Body                                          | Response                   |
| -------- | ------------------------- | --------------------------------------------- | -------------------------- |
| `GET`    | `/api/projects`           | —                                             | `200` `[project]`          |
| `POST`   | `/api/projects`           | `{ name, cwd, command, port?, color?, env? }` | `201` `project`            |
| `PUT`    | `/api/projects/:id`       | Same as create                                | `200` `project`            |
| `DELETE` | `/api/projects/:id`       | —                                             | `200` `{ ok: true }`       |
| `POST`   | `/api/projects/:id/start` | —                                             | `200` `project`            |
| `POST`   | `/api/projects/:id/stop`  | —                                             | `200` `project`            |
| `GET`    | `/api/projects/:id/logs`  | —                                             | `200` `{ logs: string[] }` |

A `project` object includes `status: "running" | "stopped"` alongside its stored fields.

### Errors

Errors return JSON in the form `{ "error": "message" }` with an appropriate status code: `400` for validation, `401` for missing or expired sessions, `404` for unknown or unowned projects, `409` for duplicate emails.

---

## Troubleshooting

**`MongooseServerSelectionError` on startup**
MongoDB isn't reachable at `MONGO_URI`. Start `mongod` or the Docker container, then restart `npm run dev`.

**Start button does nothing, or the log says `ENOENT`**
The folder in _Folder_ doesn't exist, or the command isn't on your `PATH`. Check both on the project's edit screen.

**Port already in use**
Another process holds the port. Stop it, or change the project's port. The `PORT` variable is passed to the process, but your command must read it for the change to apply.

**Stopped project still serving on its port (Windows)**
Process-group termination is only implemented for macOS and Linux. On Windows, end the process from Task Manager or run `npx kill-port <port>`.

**Sign-in fails after restarting the API**
Usually `JWT_SECRET` changed between runs. Existing tokens become invalid and you'll be returned to the sign-in screen. Sign in again.

**Blank page at `localhost:5173`**
Check the browser console. The most common cause is the API not running on port 4000, which breaks the `/api` proxy.

---

## Future Improvements

- Persist process state across API restarts
- Windows process-tree termination
- Import and export projects as JSON
- Per-project log search and download
- Start and stop multiple projects together
- Automated tests (API with Supertest, UI with Vitest and Testing Library)
- Docker Compose setup for MongoDB and the API

---

## Contributing

1. Fork the repository and create a feature branch.
2. Keep changes focused, and include a short description of what changed and why.
3. Run `npm run build` in `client/` before opening a pull request.

---

## License

MIT. See [LICENSE](LICENSE) for details.

---

## 👨‍💻 Author

**Ajinkya Dhatrak**

GitHub: [@ajinkya029](https://github.com/ajinkya029)

---

⭐ If you find this project useful, consider giving it a star!
