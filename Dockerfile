# syntax=docker/dockerfile:1
# One image serves the API and the built React app (same origin → no CORS, cookies work).

# ---- 1. build the React client
FROM node:22-alpine AS client
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
# Public business details are compiled into the frontend at build time. Set these as service variables
# (Railway passes them to the build automatically) — otherwise the defaults from site.js are used.
ARG VITE_BUSINESS_NAME
ARG VITE_POWERED_BY
ARG VITE_CONTACT_EMAIL
ARG VITE_CONTACT_PHONE
ARG VITE_BUSINESS_ADDRESS
ARG VITE_GRIEVANCE_OFFICER
ARG VITE_SITE_URL
RUN npm run build

# ---- 2. production server dependencies
FROM node:22-alpine AS deps
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---- 3. runtime
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
RUN apk add --no-cache tini
COPY --from=deps /app/server/node_modules ./server/node_modules
COPY server/package.json ./server/
COPY server/src ./server/src
COPY --from=client /app/client/dist ./client/dist
RUN mkdir -p server/storage/logs server/storage/mail && chown -R node:node /app
USER node
WORKDIR /app/server
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "src/server.js"]
