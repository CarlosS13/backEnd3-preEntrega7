# ShipNow API — Pre-entrega Módulo 7 (Carga de archivos, documentos y comprobantes con Multer)

API de **ShipNow** organizada bajo una arquitectura por capas (**Controller → Service → Repository**), con validación de variables de entorno al arranque, constantes inmutables de dominio, módulo de **mocking** y **carga controlada de datos de prueba (`seed`)**, **sistema centralizado de manejo de errores** mediante errores personalizados, diccionario de errores y middleware global, **logging centralizado con Winston** con rotación diaria de archivos, **documentación interactiva OpenAPI / Swagger UI**, **suite de pruebas funcionales automatizadas con Mocha, Chai y Supertest** y **carga y validación de archivos con Multer (`multipart/form-data`)** para documentos de usuario y comprobantes asociados a pedidos.

## Estructura del proyecto

```text
shipnow-api/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── uploads/                  # Ignorada en Git (subcarpetas users/ y receipts/)
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   ├── index.js
│   │   ├── database.js
│   │   ├── logger.js
│   │   ├── multer.js
│   │   └── swagger.js
│   ├── controllers/
│   │   ├── mock.controller.js
│   │   ├── order.controller.js
│   │   ├── product.controller.js
│   │   └── user.controller.js
│   ├── errors/
│   │   ├── AppError.js
│   │   └── errorDictionary.js
│   ├── middlewares/
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── Delivery.js
│   │   ├── Order.js
│   │   ├── Product.js
│   │   └── User.js
│   ├── repositories/
│   │   ├── delivery.repository.js
│   │   ├── order.repository.js
│   │   ├── product.repository.js
│   │   └── user.repository.js
│   ├── routes/
│   │   ├── log.routes.js
│   │   ├── mock.routes.js
│   │   ├── order.routes.js
│   │   ├── product.routes.js
│   │   └── user.routes.js
│   ├── services/
│   │   ├── mock.service.js
│   │   ├── order.service.js
│   │   ├── product.service.js
│   │   └── user.service.js
│   └── utils/
│       └── constants.js
└── tests/
    ├── setup.js
    ├── users.test.js
    ├── mocks.test.js
    ├── logger.swagger.test.js
    └── uploads.test.js
```

## Cómo correr el proyecto localmente

### 1. Requisitos previos
- **Node.js** (versión 18 o superior; probado en Node 22).
- **MongoDB** (un clúster en **MongoDB Atlas** o una instancia local/Docker de MongoDB).

### 2. Clonar el repositorio e instalar dependencias

```bash
git clone https://github.com/CarlosS13/backEnd3-preEntrega7.git
cd backEnd3-preEntrega7
npm install
```

### 3. Configurar las variables de entorno

Copiá el archivo `.env.example` a `.env` y completá los valores reales correspondientes a tu entorno (por ejemplo, tu `MONGODB_URI` de MongoDB Atlas o local):

```bash
cp .env.example .env
```

*(En Windows PowerShell podés usar `Copy-Item .env.example .env`.)*

Variables definidas en `.env`:
- `NODE_ENV`: entorno de ejecución (`development`, `production` o `test`). Define el nivel mínimo de registro en consola y en el log combinado (`debug` en `development`/`test`; `info` en `production`) y el comportamiento de resolución de base de datos en `src/config/index.js`.
- `PORT`: puerto HTTP en el que escuchará el servidor (por defecto `3000`, o el que indiques, como `4000`).
- `MONGODB_URI`: cadena de conexión a MongoDB. Es obligatoria; si falta o está vacía (y no hay `MONGODB_URI_TEST` en modo `test`), `src/config/index.js` lanza un error descriptivo al iniciar y detiene el arranque.
- `MONGODB_URI_TEST`: opcional; cadena de conexión alternativa utilizada cuando `NODE_ENV=test`. Si no se define, se reutiliza `MONGODB_URI` con limpieza automática de los registros generados por las pruebas.

> Nota: los archivos `.env`, `node_modules/`, la carpeta `logs/` y la carpeta `uploads/` están excluidos mediante `.gitignore` y nunca deben subirse al repositorio.

### 4. Levantar el servidor

Para desarrollo (con recarga automática mediante `node --watch`):

```bash
npm run dev
```

Para ejecución estándar:

```bash
npm start
```

Una vez iniciado, el servidor quedará disponible en `http://localhost:<PORT>` (por ejemplo, `http://localhost:4000`).

## Carga de archivos, documentos y comprobantes con Multer

La configuración de **Multer** está centralizada en `src/config/multer.js` (separada de los routers), organizada por subcarpetas y conectada al manejo centralizado de errores (`runUpload` + `errorHandler.js`) y al logger de Winston.

- **Almacenamiento en disco y subcarpetas:** los archivos se guardan en `uploads/users` (documentos de usuario) y `uploads/receipts` (comprobantes de pedidos), creándose automáticamente las carpetas si no existen y generando nombres únicos seguros (`nombre-saneado-timestamp-random.ext`). La carpeta `uploads/` está incluida en `.gitignore`.
- **Validaciones de archivo y datos:**
  - **Campo esperado:** `file` (`multipart/form-data`).
  - **Tipos permitidos:** `JPG`, `JPEG`, `PNG`, `WEBP` y `PDF` (validación por extensión y MIME type).
  - **Tamaño máximo:** `5 MB` por archivo.
  - **Entidad y tipo de documento:** se verifica que el usuario (`User`) o pedido (`Order`) exista en MongoDB y que `documentType` sea válido (`DNI`, `PASSPORT`, `LICENSE`, `PROOF_OF_ADDRESS` para documentos de usuario; `PAYMENT_RECEIPT`, `DELIVERY_RECEIPT`, `INVOICE` para comprobantes de pedido, con `PAYMENT_RECEIPT` por defecto si se omite). Si falla la persistencia de metadatos, se elimina el archivo subido para evitar residuos huérfanos.
- **Metadatos guardados en MongoDB (nunca el archivo):** tanto `User.documents[]` como `Order.receipt` almacenan únicamente metadatos: `originalName`, `fileName`, `path`, `mimeType`, `size`, `documentType` y `uploadedAt`.

## Documentación interactiva con Swagger (`/api/docs`)

La configuración de OpenAPI 3.0 está separada de las rutas en `src/config/swagger.js` (con `swagger-jsdoc`) y se expone mediante `swagger-ui-express` en:

- **Swagger UI:** `http://localhost:<PORT>/api/docs` (por ejemplo, `http://localhost:4000/api/docs`).

### Módulos, tags y schemas documentados
- **Tags:** `Users`, `Orders`, `Deliveries`, `Mocks` y `Logger`.
- **Schemas reutilizables (`components.schemas`):** `User`, `Order`, `Delivery`, `OrderItem`, `SuccessResponse` y `ErrorResponse`.
- **Endpoints `multipart/form-data`:** `POST /api/users/{id}/documents` y `POST /api/orders/{id}/receipt` documentan el campo binario `file`, los tipos de documento permitidos y las respuestas exitosas (`201`) y de error (`400`, `404`).

## Testing funcional (Mocha, Chai y Supertest)

La suite de pruebas funcionales automatizadas está ubicada en `tests/` e importa `src/app.js` directamente mediante **Supertest**, permitiendo ejecutar las pruebas sin levantar manualmente un servidor ni abrir un puerto extra.

- **Herramientas utilizadas:** **Mocha** (estructura y ejecución de pruebas con `describe`, `it` y hooks), **Chai** (`expect` para validar códigos de estado HTTP, estructura del body y propiedades) y **Supertest** (`request(app)` para peticiones HTTP contra la aplicación Express).
- **Cómo ejecutar los tests:**
  En Windows PowerShell:
  ```powershell
  $env:NODE_ENV="test"; npm test
  ```
  El script `"test"` en `package.json` ejecuta `mocha "tests/**/*.test.js" --exit`. La suite está diseñada para ser repetible y puede correrse varias veces seguidas sin borrar datos a mano.
- **Módulos y escenarios cubiertos:**
  - **Users (`tests/users.test.js`):** listado de usuarios (`GET /api/users`), creación de usuario válido (`POST /api/users`), consulta por ID (`GET /api/users/:id`), actualización de rol (`PATCH /api/users/:id/role`) y casos de error (`400` por datos incompletos, `400` con código `INVALID_ROLE` ante rol inválido y `404` con código `USER_NOT_FOUND` ante ID inexistente).
  - **Mocks (`tests/mocks.test.js`):** generación en memoria de usuarios (`GET /api/mocks/users?qty=2`), pedidos (`GET /api/mocks/orders?qty=2`), entregas (`GET /api/mocks/deliveries?qty=2`) validando cantidad y estructura, y caso de error `400` con código `INVALID_MOCK_QTY` ante cantidad inválida (`qty=-3`).
  - **Logger, Swagger y rutas inexistentes (`tests/logger.swagger.test.js`):** prueba del endpoint de logger (`GET /api/logs/test` con `success: true` y niveles esperados), acceso a la interfaz de Swagger UI (`GET /api/docs/`) y manejo de ruta inexistente (`GET /api/ruta-inexistente` devolviendo `404` con código `NOT_FOUND`).
  - **Carga de archivos (`tests/uploads.test.js`):** subida exitosa de documento de usuario (`POST /api/users/:id/documents`) guardando metadatos, error `400` cuando falta el archivo, error `400` con tipo de documento inválido, subida de comprobante a pedido existente (`POST /api/orders/:id/receipt`) y error `404` (`ORDER_NOT_FOUND`) cuando el pedido no existe, limpiando los archivos temporales creados durante las pruebas.
- **Base de datos de testing y estrategia de limpieza:** no es obligatorio crear ni conectar una base de datos externa nueva; si no se especifica `MONGODB_URI_TEST`, se reutiliza la conexión configurada y `tests/setup.js` conecta a MongoDB cuando es necesario y elimina automáticamente solo los registros de prueba (`@shipnow-e2e-test.com`) antes de iniciar, después de cada test y al finalizar la suite (`before`, `afterEach`, `after`). Si se desea aislar aún más, puede configurarse `MONGODB_URI_TEST`.
- **Variables de entorno necesarias:** `NODE_ENV=test` al ejecutar la suite, junto con `MONGODB_URI` (o `MONGODB_URI_TEST` cuando `NODE_ENV=test`), y `PORT` si se personaliza el puerto.

## Por qué separar la lógica entre Service y Repository

Separar **Service** y **Repository** permite aplicar el principio de responsabilidad única y aislar las reglas del negocio de los detalles de persistencia:

- **Repository (acceso a datos / Mongoose):** es la única capa que conoce Mongoose y ejecuta consultas contra MongoDB. Encapsula filtros por defecto (como excluir registros eliminados o inactivos), proyecciones de campos (`select` / `projection`), operaciones `insertMany` para la carga controlada, persistencia de metadatos de archivos (`addDocument`, `attachReceipt`) y consultas CRUD sin tomar decisiones de negocio ni manejar `req` o `res`. De este modo, si cambia la forma de consultar o persistir datos en MongoDB, el impacto queda contenido en el Repository y no se filtra hacia el resto de la aplicación.
- **Service (lógica de negocio y mocking):** concentra las reglas del dominio de ShipNow, la validación de archivos/tipos de documento y la construcción coherente de datos simulados: validar campos obligatorios, evitar duplicados de `sku` o `email`, usar las constantes de `src/utils/constants.js` para roles (`USER`, `COURIER`, `ADMIN`), estados y prioridades de pedidos y estados de entregas, y respetar las relaciones entre entidades (pedido asociado a un usuario/cliente y entrega asociada a un pedido y, cuando corresponde, a un repartidor con rol `COURIER`). Al no depender directamente de Mongoose ni del protocolo HTTP, la lógica resulta más clara, mantenible y fácil de probar.

## Logging y monitoreo básico con Winston

El sistema de logging centralizado está configurado en `src/config/logger.js` utilizando **Winston** y **`winston-daily-rotate-file`**, integrándose con el arranque del servidor, la conexión a MongoDB, los servicios (`mock.service.js`, `user.service.js`, `order.service.js`, `product.service.js`), el middleware HTTP de rutas y el middleware global de errores (`src/middlewares/errorHandler.js`).

### Niveles de log definidos
De menor a mayor severidad:
- `debug`: detalle técnico o diagnóstico en desarrollo.
- `http`: trazas de peticiones HTTP entrantes.
- `info`: eventos operativos normales (arranque del servidor, conexión a MongoDB, `seed` completado, altas/actualizaciones/bajas, carga exitosa de documentos y comprobantes).
- `warning`: errores controlados o de negocio/validación (cantidades o roles inválidos, tipos de documento o archivo inválidos, archivos faltantes, recursos no encontrados, conflictos, rutas inexistentes).
- `error`: fallas inesperadas del servidor o errores no operativos (por ejemplo al persistir metadatos de archivo).
- `fatal`: fallas críticas (fallo al conectar a MongoDB, fallo en el arranque de la aplicación o `SEED_FAILED`).

### Comportamiento según entorno (`NODE_ENV`)
- **`development`** (por defecto): muestra en consola y guarda en el log combinado desde `debug` (`debug`, `http`, `info`, `warning`, `error`, `fatal`).
- **`production`**: aplica un nivel mínimo `info` en consola y en el log combinado (`info`, `warning`, `error`, `fatal`), reduciendo el ruido de `debug` y `http`.
- **`test`**: permite ejecutar la suite de pruebas sin levantar el servidor HTTP en un puerto fijo y con resolución de URI compatible con pruebas.

### Persistencia y rotación de archivos en `logs/`
Los archivos generados se almacenan en la carpeta `logs/` (ignorada en Git mediante `.gitignore`) con rotación diaria (`YYYY-MM-DD`), límite de tamaño de `10m` y retención de `14d`:
- `logs/error-YYYY-MM-DD.log`: filtra y guarda **únicamente** los niveles `error` y `fatal`.
- `logs/combined-YYYY-MM-DD.log`: guarda el registro consolidado según el nivel activo del entorno.

Formato de salida:
```text
2026-11-26 23:39:08 [info] Conexión a MongoDB establecida (development)
2026-11-26 23:39:08 [info] Servidor ShipNow escuchando en http://localhost:4000
```

## Manejo centralizado de errores

Las rutas y controllers derivan cualquier excepción hacia el middleware global (`src/middlewares/errorHandler.js`), que es el único punto encargado de construir y enviar las respuestas de error y de registrar el evento en Winston (`warning` para errores controlados/dominio, `error` para errores inesperados y `fatal` para fallas críticas como `SEED_FAILED`). Los `services` (y el fallback de ruta inexistente en `src/app.js`) lanzan errores tipados (`AppError`, `ValidationError`, `NotFoundError`, `ConflictError`, `InvalidMockError` y `SeedError` en `src/errors/AppError.js`) respaldados por `ERROR_CODES` y `ERROR_DICTIONARY` en `src/errors/errorDictionary.js`, mientras que `src/config/multer.js` traduce errores de Multer o tipos inválidos al mismo esquema y el middleware normaliza errores técnicos de Mongoose o JSON malformado.

## Estructura uniforme de respuesta de error

Todas las respuestas de error siguen el mismo formato:

```json
{
  "success": false,
  "error": {
    "code": "CODIGO_DE_ERROR",
    "message": "Descripción legible del problema",
    "details": null
  }
}
```

- `success`: siempre `false` ante un error.
- `error.code`: identificador semántico definido en `src/errors/errorDictionary.js` (`NOT_FOUND`, `VALIDATION_ERROR`, `INVALID_ID`, `INVALID_STATUS`, `INVALID_ROLE`, `INVALID_MOCK_QTY`, `INVALID_MOCK_ENTITY`, `USER_NOT_FOUND`, `PRODUCT_NOT_FOUND`, `ORDER_NOT_FOUND`, `DELIVERY_NOT_FOUND`, `DUPLICATE_RESOURCE`, `SEED_FAILED`, `INTERNAL_ERROR`).
- `error.message`: mensaje claro del error ocurrido.
- `error.details`: información adicional contextual (como campos, entidad o motivo) o `null` cuando no aplica.

## Endpoints disponibles

- `GET /health` — Verificación básica del estado del servicio.
- `GET /api/docs` — Interfaz interactiva de documentación OpenAPI / Swagger UI.
- `GET /api/logs/test` — Endpoint interno de prueba que emite logs en los 6 niveles (`debug`, `http`, `info`, `warning`, `error`, `fatal`).
- `GET /api/products` — Listar productos activos.
- `GET /api/products/:id` — Obtener un producto por ID.
- `POST /api/products` — Crear un nuevo producto.
- `PATCH /api/products/:id` — Actualizar datos, stock o estado de un producto.
- `DELETE /api/products/:id` — Marcar un producto como eliminado (soft delete).
- `GET /api/users` — Listar usuarios.
- `GET /api/users/:id` — Obtener un usuario por ID.
- `POST /api/users` — Registrar un nuevo usuario.
- `PATCH /api/users/:id/role` — Actualizar el rol de un usuario (`ADMIN` / `USER` / `COURIER`).
- `POST /api/users/:id/documents` — Subir un documento (`multipart/form-data`, campo `file` y `documentType`) y asociar sus metadatos al usuario.
- `POST /api/orders/:id/receipt` — Subir un comprobante (`multipart/form-data`, campo `file` y `documentType` opcional) y asociar sus metadatos al pedido.
- `GET /api/mocks/users?qty=2` — Genera usuarios simulados (incluyendo repartidores) **sin guardar** en MongoDB.
- `GET /api/mocks/orders?qty=3` — Genera pedidos simulados con estados, prioridades y referencia a cliente **sin guardar** en MongoDB.
- `GET /api/mocks/deliveries?qty=3` — Genera entregas simuladas vinculadas a pedidos y repartidores (cuando aplica) **sin guardar** en MongoDB.
- `POST /api/mocks/seed` — Inserta registros de prueba en MongoDB de forma controlada.

## Cómo probar Swagger, el logger, Mocking, Seed, Uploads y los Tests

Con el servidor corriendo en `http://localhost:4000`, podés probar la documentación y los endpoints desde el navegador o desde PowerShell:

### 1. Ejecutar la suite de tests funcionales
```powershell
$env:NODE_ENV="test"; npm test
```

### 2. Probar carga de documentos y comprobantes (`multipart/form-data`)
```powershell
# Subir documento de usuario (requiere un ID de usuario existente)
curl.exe -i -s -X POST "http://localhost:4000/api/users/<USER_ID>/documents" `
  -F "documentType=DNI" `
  -F "file=@./ruta/documento.pdf"

# Subir comprobante de pedido (requiere un ID de pedido existente)
curl.exe -i -s -X POST "http://localhost:4000/api/orders/<ORDER_ID>/receipt" `
  -F "documentType=PAYMENT_RECEIPT" `
  -F "file=@./ruta/comprobante.png"
```

### 3. Explorar y probar endpoints desde Swagger UI
Abrí `http://localhost:4000/api/docs` en el navegador, seleccioná el endpoint deseado (en `Users`, `Orders`, `Deliveries`, `Mocks` o `Logger`), hacé clic en **Try it out** y ejecutá la petición revisando parámetros, respuestas y códigos de error.

### 4. Probar el endpoint de prueba del logger (`GET /api/logs/test`)

```powershell
curl.exe -i -s http://localhost:4000/api/logs/test
```

Al ejecutarlo en `development`:
- Verás en la consola los niveles `debug`, `http`, `info`, `warning`, `error` y `fatal`.
- En `logs/error-YYYY-MM-DD.log` solo se persistirán las líneas `error` y `fatal`.
- En `logs/combined-YYYY-MM-DD.log` quedará el registro rotado por fecha.

Para verificar el modo `production`:

```powershell
$env:NODE_ENV="production"
npm start
```

*(Luego volvé a `$env:NODE_ENV="development"` si seguís trabajando en desarrollo.)*

### 5. Generar datos simulados sin guardar en la base

```powershell
# Usuarios simulados (no se guardan en MongoDB)
Invoke-RestMethod -Method Get -Uri "http://localhost:4000/api/mocks/users?qty=2"

# Pedidos simulados (no se guardan en MongoDB)
Invoke-RestMethod -Method Get -Uri "http://localhost:4000/api/mocks/orders?qty=3"

# Entregas simuladas (no se guardan en MongoDB)
Invoke-RestMethod -Method Get -Uri "http://localhost:4000/api/mocks/deliveries?qty=3"
```

### 6. Insertar registros de prueba en MongoDB (`POST /api/mocks/seed`)

```powershell
# Insertar 10 usuarios de prueba en MongoDB
Invoke-RestMethod -Method Post -Uri "http://localhost:4000/api/mocks/seed?qty=10"

# Insertar dataset completo relacionado (usuarios, repartidores, productos, pedidos y entregas)
Invoke-RestMethod -Method Post -Uri "http://localhost:4000/api/mocks/seed?entity=all&qty=5"
```

Entidades soportadas en `entity` para `POST /api/mocks/seed`: `users` (por defecto), `couriers`, `products`, `orders`, `deliveries` y `all`.

### 7. Probar casos inválidos y manejo de errores

Podés verificar que las validaciones y el middleware centralizado respondan con la estructura uniforme y registren el evento correspondiente en el logger:

```powershell
# Ruta inexistente (espera HTTP 404 - code: NOT_FOUND)
curl.exe -i -s http://localhost:4000/api/ruta-inexistente

# Cantidad negativa o cero en mocks (espera HTTP 400 - code: INVALID_MOCK_QTY)
curl.exe -i -s "http://localhost:4000/api/mocks/users?qty=-3"
curl.exe -i -s "http://localhost:4000/api/mocks/orders?qty=0"

# Entidad o rol inválido en mocks (espera HTTP 400 - code: INVALID_MOCK_ENTITY / INVALID_ROLE)
curl.exe -i -s -X POST "http://localhost:4000/api/mocks/seed?entity=inexistente&qty=2"
curl.exe -i -s "http://localhost:4000/api/mocks/users?role=INVALIDO"

# ID con formato inválido (espera HTTP 400 - code: INVALID_ID) o recurso inexistente (espera HTTP 404 - code: PRODUCT_NOT_FOUND)
curl.exe -i -s http://localhost:4000/api/users/123-invalido
curl.exe -i -s http://localhost:4000/api/products/65f1a2b3c4d5e6f7a8b9c0d1"

# Falla en carga a MongoDB (espera HTTP 500 - code: SEED_FAILED si MongoDB no está disponible o falla la inserción)
curl.exe -i -s -X POST "http://localhost:4000/api/mocks/seed?entity=users&qty=5"
```