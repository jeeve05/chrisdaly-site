# Build stage
FROM node:22-bookworm-slim AS build

# Install Hugo Extended
RUN apt-get update && apt-get install -y wget && \
    wget -qO hugo.deb https://github.com/gohugoio/hugo/releases/download/v0.147.6/hugo_extended_0.147.6_linux-amd64.deb && \
    dpkg -i hugo.deb && \
    rm hugo.deb && \
    apt-get purge -y wget && apt-get autoremove -y && rm -rf /var/lib/apt/lists/*

# Enable pnpm via corepack
RUN corepack enable && corepack prepare pnpm@10.20.0 --activate

WORKDIR /app
COPY . .

# Install dependencies and build
RUN pnpm install --frozen-lockfile
RUN pnpm run build

# Production stage
FROM node:22-bookworm-slim

RUN corepack enable && corepack prepare pnpm@10.20.0 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile

COPY server.js .
COPY --from=build /app/exampleSite/public ./exampleSite/public

EXPOSE 3000
CMD ["node", "server.js"]
