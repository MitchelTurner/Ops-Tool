# Prisma 6.1+ fixed Alpine 3.21 libssl path detection (/usr/lib vs /lib).
# We still install openssl and keep compatibility symlinks for edge cases.
FROM node:20-alpine
WORKDIR /app

RUN apk add --no-cache \
      chromium \
      nss \
      freetype \
      harfbuzz \
      ca-certificates \
      ttf-freefont \
      openssl \
    && if [ -f /usr/lib/libssl.so.3 ] && [ ! -e /lib/libssl.so.3 ]; then \
         ln -sf /usr/lib/libssl.so.3 /lib/libssl.so.3; \
       fi \
    && if [ -f /usr/lib/libcrypto.so.3 ] && [ ! -e /lib/libcrypto.so.3 ]; then \
         ln -sf /usr/lib/libcrypto.so.3 /lib/libcrypto.so.3; \
       fi

COPY package*.json ./
RUN PUPPETEER_SKIP_DOWNLOAD=1 npm install
COPY . .
RUN npm run prisma:generate && npm run build

ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
ENV PRISMA_CLI_QUERY_ENGINE_TYPE="library"

EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start:dev"]
