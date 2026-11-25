# TaskFlow — Deployment Guide

TaskFlow is pre-configured for split production hosting:
- **Frontend**: Vercel (`vercel.json`)
- **Backend + Socket.IO**: Render or compatible Node.js container (`render.yaml`)
- **Database**: MongoDB Atlas (M0+ Replica Set)

## 1. MongoDB Atlas Setup
1. Create a MongoDB Atlas cluster and database user with `readWrite` permissions on the `taskflow` database.
2. Allowlist your Render backend outbound IPs (or configure VPC peering / Atlas network access).
3. Copy the SRV connection string into `MONGO_URI`.

## 2. Backend Deployment (Render)
1. Connect your repository to Render using `render.yaml` (root directory: `server`, start command: `npm start`, health check: `/api/v1/health`).
2. Configure required production environment variables:
   - `NODE_ENV=production`
   - `USE_MEMORY_DB=false`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `CLIENT_URL=https://<your-vercel-domain>`
   - `CORS_ORIGINS=https://<your-vercel-domain>`
   - `JWT_ACCESS_SECRET` (minimum 32 random chars)
   - `JWT_REFRESH_SECRET` (minimum 32 random chars)
   - `COOKIE_SECURE=true`
   - `COOKIE_SAMESITE=none` (required for cross-origin cookie refresh between Vercel and Render)
   - `EMAIL_TRANSPORT=smtp` plus `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
3. Verify health endpoint: `GET https://<render-url>/api/v1/health` returns `200 OK` with `"database": "connected"`.

## 3. Frontend Deployment (Vercel)
1. Import repository in Vercel (configuration provided in `vercel.json` with `client/dist` output and SPA rewrites).
2. Set environment variables in Vercel Project Settings:
   - `VITE_API_URL=https://<render-url>/api/v1`
   - `VITE_SOCKET_URL=https://<render-url>`
3. Deploy and verify login, WebSocket connection (`Realtime connected`), and cross-origin refresh rotation.
