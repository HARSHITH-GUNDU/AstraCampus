# Node backend image for AstraCampus AI.
# Uses debian-slim (not alpine) because bcrypt/sqlite3 are native modules and
# ship prebuilt binaries that resolve reliably against glibc.
FROM node:20-slim

WORKDIR /app

# Install dependencies first for better layer caching.
COPY package*.json ./
RUN npm install --omit=dev

COPY . .

EXPOSE 8000
CMD ["node", "server.js"]
