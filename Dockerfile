# Base stage
FROM node:18-alpine AS base
WORKDIR /app
RUN apk add --no-cache tini

# Dependencies stage
FROM base AS dependencies
COPY package*.json ./
RUN npm ci --only=production

# Development stage
FROM base AS dev
COPY package*.json ./
RUN npm ci

# Production stage
FROM base AS production
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
EXPOSE 3001 3002 3003 3004 5000

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["npm", "start"]
