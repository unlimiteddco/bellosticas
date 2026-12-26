# Bellostas Studio — web + Payload CMS, single image for Dokploy.
#
# Builds INSIDE the container (linux) so sharp & Payload native deps get the
# correct linux binaries. Node 22 (Payload-recommended; the Payload CLI also
# works here, unlike Node 24 on the host).
#
# Multi-stage: deps → builder → runner (Next standalone output).

# ---------- base ----------
FROM node:22-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# ---------- deps ----------
FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci

# ---------- builder ----------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# DATABASE_URI / PAYLOAD_SECRET are provided at BUILD time too because Next
# pre-renders pages that read from the CMS. Pass them as build args/secrets in
# Dokploy, or rely on the static fallback (build works even without a DB).
# Valores públicos que Next mete en el código al compilar (no son secretos:
# acaban en el HTML). Dokploy puede cambiarlos en "Build-time Arguments".
ARG NEXT_PUBLIC_SITE_URL=https://bellostas.studio
ARG NEXT_PUBLIC_GA4_ID=G-2800YSB83Q
ARG NEXT_PUBLIC_CAL_LINK=bellostas/30min
ARG NEXT_PUBLIC_CAL_NAMESPACE=30min
ARG NEXT_PUBLIC_CAL_ORIGIN=https://cal.eu
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_GA4_ID=$NEXT_PUBLIC_GA4_ID \
    NEXT_PUBLIC_CAL_LINK=$NEXT_PUBLIC_CAL_LINK \
    NEXT_PUBLIC_CAL_NAMESPACE=$NEXT_PUBLIC_CAL_NAMESPACE \
    NEXT_PUBLIC_CAL_ORIGIN=$NEXT_PUBLIC_CAL_ORIGIN
ENV NODE_ENV=production
# TypeScript ya se revisa en local antes de subir (ver next.config.ts).
ENV SALTAR_TYPECHECK=1
RUN npm run build

# ---------- runner ----------
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

# Standalone server + static assets + public (incl. media upload dir).
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/payload/publicacion-blog/datos/articulos.json /app/.revision-blog.json
ENV BS_REVISION_BLOG=20261226

# Uploads live here. Mount a persistent Dokploy volume at /app/public/media
# so images survive redeploys (or swap Media storage for S3/R2).
RUN mkdir -p /app/public/media && chown -R nextjs:nodejs /app/public/media

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
