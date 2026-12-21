FROM postgres:17-alpine

ENV POSTGRES_DB=aerolinea_db
ENV POSTGRES_USER=admin
ENV POSTGRES_PASSWORD=admin123

COPY schema.sql /docker-entrypoint-schemadb.d/01-schema.sql

EXPOSE 5432