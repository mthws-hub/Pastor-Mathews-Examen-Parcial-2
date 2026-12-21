# Gestión de Vuelos — Examen Parcial 2

Aplicación web CRUD para la gestión de vuelos, compuesta por tres servicios independientes contenedorizados con Docker y publicados en Docker Hub.

- **Estudiante:** Mathews Pastor
- **Asignatura:** Programación Web — Parcial 2 (ESPE)
- **Docker Hub:** https://hub.docker.com/u/mthwssd

## Stack y arquitectura

| Servicio | Tecnología | Puerto | Imagen en Docker Hub |
| :--- | :--- | :---: | :--- |
| Base de datos | PostgreSQL 17 (`postgres:17-alpine`) | `5432` | `mthwssd/aerolinea-db:v1` |
| Backend (API REST) | Node.js 20 + Express + `pg` | `3000` | `mthwssd/aerolinea-backend:v1` |
| Frontend (Web + Proxy) | HTML5, CSS3, JavaScript + Nginx | `8080` | `mthwssd/aerolinea-frontend:v1` |

El frontend consume la ruta relativa `/api/vuelos` a través del proxy inverso de Nginx (`http://backend:3000`), por lo que la aplicación funciona tanto en `localhost` como desde otros dispositivos en la misma red local usando la IP del equipo anfitrión.

## Requisitos previos

- Docker Desktop (Windows/macOS) o Docker Engine (Linux) en ejecución.
- Puertos `5432`, `3000` y `8080` libres (si alguno está ocupado, cambia únicamente el número izquierdo en el mapeo `-p` o en `ports:`).

---

## Opción 1: Descargar y ejecutar desde Docker Hub (`docker pull` + `docker run`)

Ejecutar en **PowerShell**, **Bash** o terminal de Linux/macOS (sin necesidad de descargar el código fuente):

```bash
# 1. Descargar las tres imágenes
docker pull mthwssd/aerolinea-db:v1
docker pull mthwssd/aerolinea-backend:v1
docker pull mthwssd/aerolinea-frontend:v1

# 2. Crear la red interna
docker network create aerolinea_net

# 3. Levantar PostgreSQL (el alias "db" permite la resolución por nombre desde el backend)
docker run -d --name aerolinea_db --network aerolinea_net --network-alias db -v aerolinea_pgdata:/var/lib/postgresql/data -p 5432:5432 mthwssd/aerolinea-db:v1

# 4. Esperar entre 5 y 10 segundos y levantar el backend (alias "backend" requerido por Nginx)
docker run -d --name aerolinea_backend --network aerolinea_net --network-alias backend -p 3000:3000 -e DB_HOST=db -e DB_PORT=5432 -e DB_NAME=aerolinea_db -e DB_USER=admin -e DB_PASSWORD=admin123 mthwssd/aerolinea-backend:v1

# 5. Levantar el frontend
docker run -d --name aerolinea_frontend --network aerolinea_net -p 8080:80 mthwssd/aerolinea-frontend:v1
```

> **Nota para CMD de Windows:** ejecuta cada comando `docker` sin las líneas que empiezan con `#`, ya que `cmd.exe` no interpreta `#` como comentario.

---

## Opción 2: Ejecutar con `docker-compose.yml` (directo desde Docker Hub)

Guarda el siguiente archivo como `docker-compose.yml` en una carpeta vacía y ejecuta `docker compose up -d`:

```yaml
services:
  db:
    image: mthwssd/aerolinea-db:v1
    container_name: aerolinea_db
    environment:
      POSTGRES_DB: aerolinea_db
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: admin123
    ports:
      - "5432:5432"
    volumes:
      - aerolinea_pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U admin -d aerolinea_db"]
      interval: 5s
      timeout: 5s
      retries: 5
    networks:
      - aerolinea_net

  backend:
    image: mthwssd/aerolinea-backend:v1
    container_name: aerolinea_backend
    environment:
      PORT: 3000
      DB_HOST: db
      DB_PORT: 5432
      DB_NAME: aerolinea_db
      DB_USER: admin
      DB_PASSWORD: admin123
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy
    networks:
      - aerolinea_net

  frontend:
    image: mthwssd/aerolinea-frontend:v1
    container_name: aerolinea_frontend
    ports:
      - "8080:80"
    depends_on:
      - backend
    networks:
      - aerolinea_net

volumes:
  aerolinea_pgdata:

networks:
  aerolinea_net:
    driver: bridge
```

*(Si tienes clonado el repositorio completo y deseas compilar localmente en lugar de descargar las imágenes, usa `docker compose up --build -d`.)*

---

## Acceso y verificación

- **Interfaz web:** http://localhost:8080
- **API directa (todos los vuelos):** http://localhost:3000/api/vuelos
- **Estado de la API y conexión a BD:** http://localhost:3000/api/health
- **Acceso desde otros dispositivos en la misma red:** reemplaza `localhost` por la dirección IPv4 del equipo anfitrión (por ejemplo, `http://192.168.1.15:8080`). Si el firewall bloquea la conexión, habilita una regla de entrada TCP para el puerto `8080`.

### Endpoints disponibles

| Método | Ruta | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/health` | Verifica disponibilidad del backend y PostgreSQL | `200`, `500` |
| `GET` | `/api/vuelos` | Lista todos los vuelos ordenados por `id` | `200`, `500` |
| `GET` | `/api/vuelos/:id` | Consulta un vuelo por su identificador | `200`, `400`, `404` |
| `POST` | `/api/vuelos` | Registra un nuevo vuelo | `201`, `400` |
| `PUT` | `/api/vuelos/:id` | Actualiza un vuelo existente | `200`, `400`, `404` |
| `DELETE` | `/api/vuelos/:id` | Elimina un vuelo por su identificador | `200`, `400`, `404` |

La base de datos se inicializa con 10 registros de prueba en la tabla `vuelos`.

### Credenciales de base de datos (entorno académico local)

- **Base de datos:** `aerolinea_db`
- **Usuario:** `admin`
- **Contraseña:** `admin123`

*(Credenciales fijadas únicamente para facilitar la evaluación local; no aptas para entornos de producción.)*

---

## Detener y limpiar contenedores

Con `docker run` (Opción 1):

```bash
docker rm -f aerolinea_frontend aerolinea_backend aerolinea_db
docker volume rm aerolinea_pgdata
docker network rm aerolinea_net
```

Con `docker-compose.yml` (Opción 2):

```bash
docker compose down -v
```