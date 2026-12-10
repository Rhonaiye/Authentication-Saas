# SpakCloud (Authentication SaaS)

SpakCloud is a side-project backend-as-a-service prototype for developers who want a managed place to configure authentication and common backend capabilities for multiple applications. It pairs a Next.js console with an Express API and MongoDB-backed project data.

## Overview

A developer creates a platform account, creates a project for an application, configures that project's authentication settings, then integrates the project API with the application. Depending on the project configuration, user and application data can use a managed MongoDB database or an external MongoDB connection. The console brings project settings, end-user identity, resources, activity, and backend tools together.

The repository includes these product areas:

- **Platform and project management:** platform sign-in, project creation, API keys, collaborators, role permissions, project settings, key rotation, usage limits, audit logs, and analytics.
- **Application authentication:** project-scoped sign-up and login, password reset and verification email flows, JWT sessions, password rules, account lockout controls, TOTP two-factor authentication, passwordless magic links, and user/session administration.
- **Hosted sign-in and OAuth:** a configurable hosted authentication UI and provider flows for services such as Google, GitHub, Microsoft, Apple, Discord, GitLab, LinkedIn, and Twitter, subject to provider credentials and callback setup.
- **Data APIs:** schema-defined project resources with generated CRUD endpoints, access checks, audit events, and webhook delivery hooks.
- **Backend services:** project webhooks, email notifications and templates, file storage integration, chat, realtime channels and presence, and configurable edge functions with HTTP, webhook, cron, or authentication triggers.
- **Operations console:** dashboards for projects, users, sessions, API activity, logs, realtime usage, functions, storage, and settings.

## Primary use case

**A small product team adds sign-in and backend building blocks to a new SaaS application.** The team creates a SpakCloud project, chooses its database mode, configures sign-in policy and optional OAuth providers, then connects its application with the project's API key. Its users can sign up, sign in, reset passwords, or use configured passwordless and two-factor flows. The team can define data resources and use their CRUD APIs, send events to webhooks, and monitor sessions and activity from the console.

See [docs/USE_CASE.md](docs/USE_CASE.md) for the full actor, prerequisites, main flow, alternate flows, and outcomes.

## Repository layout

```text
backend/   Express and TypeScript API, MongoDB models, auth, data, realtime, and function services
frontend/  Next.js and React console, hosted UI, and marketing pages
docs/      Product use case and workflow
```

## Technology

- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS
- Backend: Express 5, TypeScript, Socket.IO
- Data: MongoDB and Mongoose; per-project managed or external database connections
- Optional integrations: Resend for email, Redis for multi-instance realtime messaging, and S3-compatible storage

## Run locally

Use Node.js 20 or newer and a MongoDB instance. From the repository root:

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
cp backend/.env.example backend/.env
```

Edit `backend/.env` and provide local MongoDB URIs and database names, a strong `JWT_SECRET`, and a strong `ENCRYPTION_SECRET`. Add a Resend API key if you want email delivery. Set `FRONTEND_URL` and `CORS_ORIGIN` to the origin you use for the console (the root `npm run dev` script starts it on port `3001`). Do not commit `.env` files.

The frontend API client currently points to `http://172.20.10.2:3000/api` in `frontend/src/lib/api.ts`. For a typical local setup, change that base URL to `http://localhost:3000/api`; for another environment, set it to the deployed API origin. The backend's HTTP CORS allowlist is configured in `backend/src/app.ts` and may also need the console origin added.

Start both services from the root:

```bash
npm run dev
```

The backend listens on port `3000` and the console on port `3001`. To run a service separately, use `npm run dev:backend` or `PORT=3001 npm run dev:frontend`.

The backend requires `JWT_SECRET`, `MONGODB_URI`, `MONGODB_DB_NAME`, `PLATFORM_MONGODB_URI`, and `PLATFORM_MONGODB_DB_NAME` at startup. `backend/.env.example` lists the local development settings. Email, OAuth, Redis, and S3-compatible storage need their own provider configuration when those features are used.

## Current implementation notes

- The billing screen and checkout endpoint are scaffolding: the checkout controller returns a mock Stripe-style URL and does not create a real payment session.
- Edge-function code is run in a Node.js worker thread. A worker thread is not a strong security boundary for arbitrary tenant-supplied code; treat functions as trusted code until execution is moved to a hardened isolation environment.
- The frontend API origin is currently a source-code constant, as described above, rather than a public environment setting.
- This is an actively incomplete side project. Review configuration, security controls, and provider setup before exposing an instance to real users.

## Useful commands

```bash
npm run build:backend
npm run build:frontend
```
