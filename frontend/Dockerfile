FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# Bake API base URL at build time for Railway/static hosting.
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

ENV NODE_ENV=production
ENV PORT=4173
EXPOSE 4173
CMD ["npm", "run", "start"]
