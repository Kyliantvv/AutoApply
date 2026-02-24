FROM node:20-slim AS base
WORKDIR /app
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
COPY prisma ./prisma/
RUN npm install

FROM base AS dev
EXPOSE 3001
CMD ["sh", "-c", "npm install && npx prisma generate && npx prisma db push --accept-data-loss && npm run dev"]

FROM base AS build
COPY . .
RUN npx prisma generate && npm run build

FROM node:20-slim AS prod
WORKDIR /app
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/prisma ./prisma
EXPOSE 3001
CMD ["node", "dist/index.js"]
