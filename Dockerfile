# CRM client image: nginx serving the built app on 8080. The API (/graphql) is on the same
# origin behind the edge proxy, so VITE_API_URL stays empty.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# prebuild runs `npm run gen` (generated types from contract/*.graphql), then vite build
RUN npm run build

FROM nginx:alpine
COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY deploy/security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
