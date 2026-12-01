# Build the shell and serve it with nginx. Set the API URL at build time:
#   docker build --build-arg VITE_API_BASE_URL=https://api.platform.techraq.com -t workfusion-ui .
FROM node:24-alpine AS build
WORKDIR /app
COPY . .
ARG VITE_API_BASE_URL=""
ARG VITE_AUTH_MODE="entra"
ARG VITE_ENTRA_CLIENT_ID=""
ARG VITE_ENTRA_TENANT_ID=""
ARG VITE_ENTRA_API_SCOPE=""
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL VITE_AUTH_MODE=$VITE_AUTH_MODE VITE_ENTRA_CLIENT_ID=$VITE_ENTRA_CLIENT_ID VITE_ENTRA_TENANT_ID=$VITE_ENTRA_TENANT_ID VITE_ENTRA_API_SCOPE=$VITE_ENTRA_API_SCOPE
RUN npm ci && npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/shell/dist /usr/share/nginx/html
EXPOSE 8080
