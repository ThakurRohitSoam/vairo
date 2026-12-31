# ------------------------------------------------------------------------------
# Shared dependencies stage
# ------------------------------------------------------------------------------
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json ./
RUN npm install

# ------------------------------------------------------------------------------
# Development stage (Vite dev server with HMR / Compose Watch sync)
# ------------------------------------------------------------------------------
FROM deps AS dev
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "3000"]

# ------------------------------------------------------------------------------
# Build stage (Vite production bundle)
# ------------------------------------------------------------------------------
FROM deps AS build
ARG VITE_API_URL=/api/v1
ARG VITE_WS_URL=
ARG VITE_USE_MOCK=false
ENV VITE_API_URL=${VITE_API_URL} \
    VITE_WS_URL=${VITE_WS_URL} \
    VITE_USE_MOCK=${VITE_USE_MOCK}
COPY . .
RUN npm run build

# ------------------------------------------------------------------------------
# Production stage (static Nginx serving SPA only)
# ------------------------------------------------------------------------------
FROM nginx:1.27-alpine AS prod
COPY nginx.spa.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
