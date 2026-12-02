# RegistroPlus

Aplicación web para registrar y administrar usuarios. El proyecto separa la
interfaz, la API y la base de datos en servicios Docker Compose.

## Funcionalidades

- Crear, consultar, editar y eliminar usuarios.
- Mostrar los registros en tarjetas y contar los registros cargados.
- Enviar por correo los datos de un usuario.

## Arquitectura

| Componente | Tecnología | Ubicación / acceso |
| --- | --- | --- |
| Interfaz web | HTML, CSS, JavaScript y Materialize CSS | [`mysite/`](./mysite); Apache/PHP en `http://localhost:8080` |
| API REST | Node.js 20, Express, mysql2 y Nodemailer | [`my_site_backend/`](./my_site_backend); `http://localhost:3000` |
| Base de datos | MySQL 8 | Servicio `db`; puerto `3307` desde el equipo y `3306` dentro de Docker |

Aunque la imagen de Apache parte de PHP, la aplicación actual sirve archivos
estáticos y no contiene código PHP. La interfaz consulta la API, que persiste
los registros en MySQL; no usa Local Storage para almacenarlos.

## Requisitos

- Docker Engine y Docker Compose v2 (`docker compose`).
- Conexión a Internet para cargar Materialize CSS y sus iconos desde CDN.
- Para enviar correos, credenciales SMTP de Gmail (usuario y contraseña de
  aplicación).

## Inicio rápido

1. Configura las variables de entorno de la API. Si aún no tienes un archivo
   local, copia la plantilla:

   ```sh
   cp my_site_backend/.env.example my_site_backend/.env
   ```

   Edita `my_site_backend/.env`: configura `GOOGLE_USER` y `GOOGLE_PASSWORD`
   con tus credenciales SMTP. `DB_PORT` debe ser `3306`, y los valores de
   `DB_HOST`, `DB_USER`, `DB_PASS` y `DB_NAME` deben coincidir con el servicio
   `db` de `docker-compose.yml`. No reemplaces un `.env` existente sin guardar
   antes su configuración.

2. Desde la raíz del proyecto, construye e inicia los servicios:

   ```sh
   docker compose up --build
   ```

3. Abre <http://localhost:8080>. La API también está disponible en
   <http://localhost:3000>.

Para detener los servicios, pulsa `Ctrl+C` y ejecuta `docker compose down`.
La base de datos se conserva en el volumen `db_data`; eliminarlo con
`docker compose down -v` borra permanentemente esos datos.

## Cargar el respaldo SQL

MySQL crea la base de datos al iniciar, pero no carga automáticamente
`respaldo.sql`. Con los contenedores en ejecución, puedes importar el esquema
y los datos incluidos en el respaldo así:

```sh
docker compose exec -T db sh -c \
  'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' \
  < respaldo.sql
```

El respaldo contiene datos de usuarios. Revísalo y confirma que tienes
autorización antes de importarlo, compartirlo o publicarlo.

## API

Todas las rutas usan el prefijo `/api`:

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/usuarios` | Lista los usuarios |
| `GET` | `/api/usuarios/:id` | Consulta un usuario |
| `POST` | `/api/usuarios` | Crea un usuario |
| `PUT` | `/api/usuarios/:id` | Actualiza un usuario |
| `DELETE` | `/api/usuarios/:id` | Elimina un usuario |
| `POST` | `/api/usuarios/:id/enviar-correo` | Envía por correo los datos del usuario |

Los campos que espera la API para crear y actualizar son `nombre`, `email`,
`telefono` y `ocupacion`.

## Configuración y seguridad

- `docker-compose.yml` contiene credenciales de ejemplo para desarrollo.
  Cámbialas antes de exponer el servicio: la contraseña de MySQL configurada
  para la API debe coincidir con la de `db`.
- No subas `my_site_backend/.env` ni incluyas credenciales en archivos ZIP.
  `.env` está excluido por `.gitignore`, pero los archivos ZIP deben revisarse
  por separado.
- Si una contraseña o credencial real se compartió o publicó, revócala y
  genera una nueva.
- En `mysite/app.js`, el frontend usa la API local cuando se abre desde
  `localhost` y una API alojada externamente en otros nombres de host. Ajusta
  esa URL si despliegas el frontend y la API en otro entorno.

## Estructura principal

```text
.
├── Dockerfile
├── docker-compose.yml
├── mysite/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── my_site_backend/
│   ├── server.js
│   ├── package.json
│   └── .env.example
└── respaldo.sql
```