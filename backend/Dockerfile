FROM postgres:17-alpine

ENV POSTGRES_DB=aerolinea_db
ENV POSTGRES_USER=admin
ENV POSTGRES_PASSWORD=admin123

COPY init.sql /docker-entrypoint-initdb.d/01-init.sql

EXPOSE 3000
