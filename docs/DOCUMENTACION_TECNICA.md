# TallerTech Manager

## Documentación técnica y guía para la presentación

**Versión documentada:** 1.2.0
**Tipo de aplicación:** sistema web de gestión para talleres de reparación informática y electrónica
**Stack principal:** React, Vite, Node.js, Express y SQLite

---

## Resumen del proyecto

TallerTech Manager organiza el trabajo diario de un taller de reparación en un solo sistema. Permite registrar clientes y equipos, seguir cada orden desde la recepción hasta la entrega, controlar repuestos, registrar cobros y gastos, consultar reportes y dejar trazabilidad de las acciones.

La aplicación separa la interfaz del servidor: React muestra las pantallas y se comunica por HTTP con una API Express. El servidor aplica las reglas del negocio y guarda los datos en SQLite. Para este despliegue, Litestream replica el archivo SQLite a un bucket privado de Supabase Storage, que funciona como almacenamiento de la copia; **la aplicación no consulta Supabase PostgreSQL**.

---

## 1. Problema que resuelve

En un taller, la información suele quedar dispersa entre planillas, mensajes, papeles y memoria del personal. Eso dificulta saber qué equipos están en reparación, qué repuestos se usaron, cuánto pagó cada cliente y qué queda pendiente.

El sistema centraliza esa información y conecta sus partes. Una orden relaciona un cliente, un equipo, un estado, un técnico, los repuestos usados, las fotografías y los pagos. Las operaciones que cambian varios registros se guardan juntas para evitar estados parciales.

### Usuarios

- **Administrador:** configura el taller y los usuarios, administra el inventario y puede anular operaciones según los permisos del sistema.
- **Técnico:** consulta órdenes y registra diagnósticos, avances y tareas permitidas para su rol.
- **Cliente:** no inicia sesión en el sistema; sus datos se gestionan desde el personal del taller.

### Funciones principales

| Área | Qué permite hacer |
|---|---|
| Recepción | Registrar cliente, equipo, accesorios, falla, estado físico, prioridad, presupuesto, seña y fotografías. |
| Órdenes | Buscar reparaciones, asignar técnicos, cambiar estados y consultar el historial. |
| Inventario | Administrar productos, proveedores, stock, entradas, salidas y ajustes. |
| Finanzas | Registrar pagos, ingresos y gastos, y consultar saldos y movimientos de caja. |
| Reportes | Filtrar información y generar documentos PDF y planillas Excel. |
| Administración | Gestionar usuarios, permisos, configuración, auditoría y respaldos. |
| Móvil | Usar una interfaz responsive y una PWA instalable; la recepción rápida puede acceder a la cámara del dispositivo. |

---

## 2. Arquitectura

```mermaid
flowchart LR
  B[Navegador o PWA<br/>React + Vite] -->|fetch /api y cookie de sesión| V[Vercel<br/>Frontend y proxy /api]
  V --> R[Render<br/>Node.js + Express]
  R --> D[(SQLite<br/>node:sqlite)]
  R -->|Litestream: copia y restauración| S[Supabase Storage<br/>bucket S3 privado]
```

### Componentes

1. **Frontend — React 19 y Vite.** Renderiza las pantallas como una SPA, administra las rutas y presenta formularios, tablas, paneles y gráficos. Las páginas se cargan de forma diferida para no descargar todas al abrir la aplicación.
2. **API — Node.js 24 y Express 5.** Recibe las solicitudes, autentica usuarios, valida datos, ejecuta las reglas del taller y devuelve JSON o archivos.
3. **Datos — SQLite.** Guarda usuarios, clientes, órdenes, historial, inventario, pagos y demás registros en un archivo local al proceso Node. El esquema define claves foráneas, índices y restricciones.
4. **Copia remota — Litestream y Supabase Storage.** Litestream replica SQLite como objetos en un bucket privado. Al iniciar el servidor, intenta restaurar el archivo desde esa réplica.
5. **Despliegue — Vercel y Render.** Vercel publica los archivos del frontend y reenvía `/api/*` al servicio de Render. Render ejecuta el backend.

### Qué hace cada proveedor

| Servicio | Responsabilidad en este proyecto | Qué no hace |
|---|---|---|
| Vercel | Publica el frontend y redirige las llamadas `/api/*`. | No ejecuta esta API Express persistente. |
| Render | Ejecuta Node.js, Express y Litestream. | El plan gratuito puede suspender o dormir el servicio. |
| Supabase Storage | Guarda la réplica S3 de SQLite. | No es el motor de base de datos de la aplicación en esta arquitectura. |
| SQLite | Base relacional que usa la API durante la ejecución. | No es una base distribuida para varias instancias escritoras. |

### Recorrido de una solicitud

Ejemplo: el navegador envía un formulario para crear una orden.

1. React recopila los datos y hace `POST /api/orders`.
2. Vercel reenvía la ruta a la API de Render.
3. Express ejecuta el middleware de autenticación y la ruta de órdenes.
4. Zod valida la estructura y los valores recibidos.
5. La ruta confirma que el cliente, el equipo y el técnico existan.
6. Una transacción SQLite registra el cliente si hace falta, la orden, su historial y los movimientos relacionados.
7. La API devuelve la orden creada y el frontend actualiza la vista.
8. Litestream replica los cambios de la base a Supabase Storage.

---

## 3. Tecnologías y motivos

| Tecnología | Uso en el sistema | Motivo |
|---|---|---|
| React 19 | Componentes y estado de la interfaz. | Permite organizar pantallas de gestión reutilizando componentes. |
| React Router 7 | Rutas del frontend. | Asocia URL como `/ordenes` o `/inventario` a cada pantalla. |
| Vite 7 | Servidor de desarrollo y compilación. | Ofrece recarga rápida y genera los recursos estáticos de producción. |
| Tailwind CSS 3 | Estilos responsive. | Mantiene utilidades de diseño consistentes en escritorio y móvil. |
| Node.js 24 | Runtime del servidor. | Ejecuta JavaScript fuera del navegador e incluye `node:sqlite`. |
| Express 5 | API REST y servidor web. | Organiza middleware, rutas y manejo centralizado de errores. |
| SQLite | Persistencia relacional. | No requiere un servidor de base de datos aparte y admite transacciones. |
| Zod | Validación de entradas. | Define reglas reutilizables y mensajes claros para datos incorrectos. |
| bcryptjs y JWT | Contraseñas y sesiones. | Guarda hashes de contraseñas y firma tokens de sesión. |
| PDFKit y ExcelJS | Exportaciones. | Generan comprobantes y reportes desde el backend. |
| Litestream | Réplica de SQLite. | Envía cambios de la base a almacenamiento compatible con S3. |

### Por qué SQLite

Para un taller con una instancia del servidor, SQLite reduce la infraestructura y mantiene las propiedades de una base relacional: tablas, claves foráneas, índices y transacciones. La aplicación no necesita instalar un servidor de base de datos aparte.

La elección tiene un límite: un único archivo SQLite es apropiado para una instancia escritora. Si el sistema crece a varias sucursales, varias instancias del backend o alta concurrencia, conviene migrar el acceso a datos a PostgreSQL.

---

## 4. Modelo de datos

Las tablas guardan entidades del taller y relaciones entre ellas:

| Grupo | Tablas destacadas | Relación principal |
|---|---|---|
| Identidad | `users`, `login_attempts`, `activity_log` | Usuarios registran operaciones y eventos de auditoría. |
| Clientes y órdenes | `clients`, `orders`, `equipment_types`, `technicians` | Cada orden pertenece a un cliente y clasifica el equipo. |
| Seguimiento | `order_status_history`, `order_interventions`, `order_photos` | Una orden tiene historial, intervenciones y fotografías. |
| Dinero | `payments`, `transactions` | Los pagos vinculados a órdenes también generan ingresos. |
| Inventario | `products`, `product_categories`, `suppliers`, `inventory_movements`, `order_parts` | Las reparaciones consumen repuestos y registran el movimiento de stock. |
| Configuración | `settings`, `schema_meta` | Guarda preferencias del taller y metadatos del esquema. |

### Reglas de integridad importantes

- El esquema activa claves foráneas y modo WAL de SQLite.
- `phone_normalized` permite detectar clientes duplicados por teléfono normalizado.
- Los estados y roles tienen restricciones para limitar los valores aceptados.
- El saldo de una orden se calcula a partir del importe de la orden y los pagos vigentes; no se mantiene una copia independiente que pueda desincronizarse.
- Anular un pago o movimiento financiero conserva la fila y marca su baja lógica para mantener la trazabilidad.
- El stock y el historial del movimiento se actualizan en la misma transacción.
- La contraseña o patrón de desbloqueo del equipo se cifra antes de guardarse.

---

## 5. Recorrido por las partes importantes del código

Los fragmentos siguientes son extractos representativos del repositorio. Se muestran abreviados cuando se omiten detalles que no cambian la idea.

### 5.1 Inicio del servidor y montaje de rutas

**Archivo:** `server/index.js`

```js
app.use(helmet(/* política de seguridad y CSP */));
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '90mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/reports', reportRoutes);
```

**Qué hace:** configura protecciones y utilidades compartidas antes de delegar cada familia de URL a su router. El orden importa: primero se interpretan cookies y JSON; después, las rutas pueden leer esos datos. `helmet` agrega cabeceras de seguridad y la política CSP restringe desde dónde se cargan recursos.

Express también configura una ruta de salud (`GET /api/health`), sirve el frontend compilado si existe `dist/` y concentra la conversión de errores a respuestas JSON.

### 5.2 Acceso a SQLite y transacciones

**Archivo:** `server/db.js`

```js
export function get(sql, params = []) {
  return db.prepare(sql).get(...normalizeParams(params));
}

export function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
```

**Qué hace:** centraliza consultas preparadas y una transacción reutilizable. Los parámetros se envían por separado del SQL, lo cual evita concatenar los valores recibidos directamente dentro de una consulta. `BEGIN IMMEDIATE` inicia una transacción de escritura; si falla una operación, `ROLLBACK` deshace el conjunto.

### 5.3 Validación de una nueva orden

**Archivo:** `server/routes/orders.js`

```js
const createOrderSchema = z.object({
  client_id: optionalId.optional(),
  client: clientInputSchema.optional(),
  equipment_type_id: z.coerce.number().int().positive(),
  brand: requiredString('La marca', 1, 80),
  model: requiredString('El modelo', 1, 120),
  declared_issue: requiredString('La falla declarada', 3, 300),
  priority: z.enum(PRIORITIES).default('NORMAL'),
  estimated_budget: z.coerce.number().min(0).default(0),
  deposit_amount: z.coerce.number().min(0).default(0),
  // Cliente existente o datos para crear uno nuevo.
}).refine((data) => data.client_id || data.client, {
  message: 'Seleccioná un cliente existente o cargá uno nuevo.',
});
```

**Qué hace:** define qué datos son obligatorios y sus límites. También comprueba una regla entre campos: debe elegirse un cliente existente o informarse uno nuevo. La ruta ejecuta `parse(createOrderSchema, req.body)` antes de escribir en la base, y rechaza datos inválidos con un error que el cliente puede mostrar.

### 5.4 Guardar la orden como una unidad

**Archivo:** `server/routes/orders.js`

```js
const created = transaction(() => {
  let clientId = data.client_id || null;
  if (!clientId) {
    clientId = insert(
      `INSERT INTO clients (...)
       VALUES (?, ?, ?, ...)`,
      [data.client.first_name, data.client.last_name, /* ... */],
    );
  }

  const orderNumber = (() => {
    const year = new Date().getFullYear();
    const row = get(
      `SELECT order_number FROM orders WHERE order_number LIKE ? ORDER BY id DESC LIMIT 1`,
      [`OT-${year}-%`],
    );
    let sequence = 1;
    if (row) {
      const match = row.order_number.match(/(\d+)$/);
      if (match) sequence = Number(match[1]) + 1;
    }
    return `OT-${year}-${String(sequence).padStart(4, '0')}`;
  })();
  const orderId = insert(
    `INSERT INTO orders (order_number, client_id, ...)
     VALUES (?, ?, ...)`,
    [orderNumber, clientId, /* ... */],
  );
  run(`INSERT INTO order_status_history (...)
       VALUES (?, NULL, 'RECIBIDO', ...)`, [orderId, /* ... */]);
  // Si corresponde, también registra diagnóstico, seña e ingreso.
  return { orderId, orderNumber, clientId };
});
```

**Qué representa:** es una versión abreviada del bloque real. El código verifica antes el equipo y el técnico, crea el cliente si corresponde, genera el número de orden, inserta el estado inicial y, si hay seña, registra el pago y su ingreso financiero. Si una de las escrituras de la transacción falla, el rollback evita dejar a medias esos registros.

### 5.5 Sesión y control de permisos

**Archivo:** `server/auth.js`

```js
const token = jwt.sign(
  { sub: String(user.id), username: user.username, role: user.role },
  config.jwtSecret,
  { expiresIn: `${config.sessionHours}h`, issuer: 'tallertech-manager' },
);

res.cookie(config.cookieName, token, {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.COOKIE_SECURE === 'true',
  maxAge: config.sessionHours * 60 * 60 * 1000,
});
```

**Qué hace:** firma un JWT con el identificador del usuario y su rol, y lo guarda en una cookie `httpOnly`. El navegador envía esa cookie en solicitudes posteriores, pero JavaScript de la página no puede leerla directamente. El middleware `requireAuth` verifica la firma y comprueba que el usuario siga activo; `requireRole` limita las operaciones por rol.

Las contraseñas se verifican con bcrypt. No se guarda la contraseña en texto plano.

### 5.6 API del frontend

**Archivo:** `src/lib/api.js`

```js
const response = await fetch(`/api${path}`, {
  method,
  credentials: 'same-origin',
  headers,
  body,
  signal,
});
```

**Qué hace:** concentra las solicitudes del frontend bajo `/api`. `credentials: 'same-origin'` permite que el navegador incluya la cookie de sesión cuando la API está expuesta bajo el mismo dominio mediante el proxy. La función lee la respuesta, transforma errores HTTP a `ApiError` y notifica a la aplicación cuando recibe un 401.

### 5.7 Rutas y carga diferida de pantallas

**Archivo:** `src/App.jsx`

```jsx
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Orders = lazy(() => import('./pages/Orders.jsx'));
const Inventory = lazy(() => import('./pages/Inventory.jsx'));

<Suspense fallback={<Splash label="Cargando sección…" />}>
  <Routes>
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/ordenes" element={<Orders />} />
    <Route path="/inventario" element={<Inventory />} />
  </Routes>
</Suspense>
```

**Qué hace:** React importa cada pantalla cuando la ruta la necesita, en vez de incluir todos los módulos de páginas en el primer paquete. `Suspense` muestra un indicador mientras llega el fragmento correspondiente. Esta mejora afecta la descarga del navegador; no reemplaza ni cambia la API.

### 5.8 Restauración de la base en Render

**Archivos:** `scripts/start-render.sh`, `litestream.yml` y `render.yaml`

El script de inicio ejecuta Litestream con la opción de restaurar la base si el archivo local no existe; luego Litestream inicia el servidor Node. `litestream.yml` indica la ruta de SQLite y el destino S3 de Supabase Storage. Las claves se cargan como variables de entorno en Render, no se escriben en el repositorio.

En este diseño, cuando Litestream no puede consultar el bucket, el servidor no llega a quedar listo. Por eso un error de la réplica puede presentarse en el navegador como 502 de la API, aunque Vercel haya publicado correctamente la interfaz.

---

## 6. Seguridad, integridad y privacidad

- **Autenticación:** JWT firmado y cookie `httpOnly`, con expiración.
- **Contraseñas:** hash con bcrypt; el servidor no necesita guardar la clave legible.
- **Roles:** middleware de autenticación y autorización por rol.
- **Validación:** esquemas Zod en operaciones de escritura.
- **SQL:** consultas preparadas con parámetros.
- **Cabeceras:** Helmet, CSP, `nosniff` y deshabilitación de `X-Powered-By`.
- **Datos sensibles:** secretos de desbloqueo cifrados con AES-256-GCM antes de persistirlos.
- **Auditoría:** acciones importantes registran usuario, entidad y fecha.
- **Trazabilidad financiera:** anulaciones con baja lógica preservan el registro original.
- **Fotos:** en el modo actual pueden almacenarse como BLOB asociados a la orden; Litestream replica el archivo SQLite completo.
- **Secretos de despliegue:** `JWT_SECRET`, `ENCRYPTION_KEY` y credenciales S3 deben estar solo en las variables de entorno del servicio. No deben subirse a GitHub ni incluirse en capturas públicas.

---

## 7. Desarrollo, pruebas y operación

### Requisitos locales

- Node.js 22.5 o superior; el despliegue documentado usa Node 24.
- npm 10 o superior.

### Comandos del repositorio

| Comando | Uso |
|---|---|
| `npm install` | Instala dependencias en desarrollo. |
| `npm run dev` | Inicia Express con recarga y Vite para la interfaz. |
| `npm run build` | Compila React en `dist/`. |
| `npm start` | Inicia la API; si existe `dist/`, Express también puede servir el frontend. |
| `npm test` | Ejecuta pruebas Node de la API, exportaciones y respaldos. |
| `npm run seed` | Carga datos de demostración si la base está vacía. |
| `npm run db:reset` | Restablece datos de demostración; es destructivo. |

Para desarrollo, el navegador abre Vite en `http://localhost:5173`; las solicitudes `/api` se redirigen a Express en `http://127.0.0.1:4000`. Para producción, Vercel publica `dist/` y su configuración reescribe `/api/*` hacia Render.

### Respaldos

El servidor incluye respaldos SQLite locales cuando se ejecuta con disco persistente. En el servicio gratuito configurado con Litestream, la réplica externa en Supabase Storage protege el archivo de la base entre reinicios de Render. Además, existe una exportación JSON administrativa que puede incluir fotografías. Para una demo, conviene revisar antes que el respaldo y los datos de prueba estén disponibles.

---

## 8. Estado actual del despliegue y cómo recuperarlo

El log descargado de Render para el commit `5c2881e` muestra que el build terminó correctamente, pero el proceso falla al restaurar la réplica:

```text
restore failed: ... S3: ListObjectsV2 ... StatusCode: 540 ... UnknownError
```

Supabase documenta el código **540** como proyecto pausado. Litestream no puede listar el bucket para restaurar `tallertech.db`, y el proceso de Render sale con estado 1. Por eso el frontend puede figurar como **Ready** en Vercel y, al mismo tiempo, devolver 502 en `/api/auth/me` y `/api/auth/login`.

### Recuperación

1. Abrir el proyecto de Supabase desde su dashboard y pulsar **Resume project** si figura pausado.
2. Esperar a que Supabase indique que volvió a estar activo.
3. Reiniciar el servicio `tallertech-api` en Render.
4. Consultar `https://tallertech-api-w0xd.onrender.com/api/health`; debe responder un JSON con `ok: true`.
5. Volver a abrir TallerTech e iniciar sesión.

No se debe borrar el bucket `tallertech-db` ni regenerar sus claves como primer intento: el log reporta un proyecto pausado y no demuestra pérdida de los datos.

### Límite de los planes gratuitos

Render Free duerme el backend cuando no recibe tráfico y puede tardar cerca de un minuto en arrancar. Además, Supabase Free puede pausar proyectos con poca actividad durante varios días. Un monitor que consulte `/api/health` ayuda a mantener despierto Render, pero no garantiza que Supabase considere activo el proyecto: la ruta de salud no consulta la base de datos. Estos límites son del alojamiento, no de la compilación de React.

Fuentes oficiales: [código 540 de Supabase](https://supabase.com/kb/troubleshooting/http-status-codes), [pausas y restauración de proyectos gratuitos de Supabase](https://supabase.com/docs/guides/platform/free-project-pausing), [límites de Render Free](https://render.com/docs/free).

---

## 9. Guion sugerido para la exposición

### Presentación de 5 minutos

1. **Problema (30 s):** explicar cómo se pierde el seguimiento cuando el taller mezcla papeles, planillas y mensajes.
2. **Solución (45 s):** mostrar panel, órdenes, inventario y finanzas; destacar que una orden conecta cliente, equipo, estados, repuestos y pagos.
3. **Arquitectura (60 s):** presentar React/Vite en el navegador, la API Express y SQLite. Explicar que Supabase Storage conserva la réplica del archivo SQLite, no sustituye a SQLite como motor.
4. **Código (90 s):** mostrar `server/routes/orders.js` para validación y creación transaccional; luego `server/auth.js` para la sesión segura; finalmente `src/App.jsx` para las rutas con carga diferida.
5. **Seguridad e integridad (45 s):** mencionar bcrypt, JWT en cookie `httpOnly`, Zod, consultas parametrizadas, transacciones y auditoría.
6. **Despliegue y cierre (30 s):** explicar Vercel + Render + Supabase Storage. Si se muestra el despliegue actual, mencionar honestamente el 540 por pausa del proyecto Supabase y cómo se reanuda.

### Demo funcional sugerida

1. Iniciar sesión con una cuenta de demostración vigente.
2. Abrir el panel y mostrar las órdenes y alertas.
3. Crear una orden de prueba con datos ficticios.
4. Cambiar el estado y agregar una intervención.
5. Registrar un pago de prueba y mostrar su reflejo en finanzas.
6. Consultar la orden y descargar un comprobante, si el servidor está activo.

No uses datos personales reales ni muestres credenciales durante la exposición. Antes de presentar, verificá `/api/health`; en la revisión del 18/12/2026 respondió correctamente y también cargaron el manifiesto PWA y el service worker. Si una futura revisión falla, explicá el estado observado ese día en lugar de atribuirlo a una causa que no hayas confirmado.

### Preguntas que puede hacer el profesor

**¿Por qué separaste frontend y backend?**
Para que la interfaz y las reglas del negocio tengan responsabilidades distintas. React se ocupa de mostrar datos; Express valida, autoriza y persiste.

**¿Por qué SQLite y no PostgreSQL?**
El alcance actual necesita una base relacional sencilla de operar en una instancia. SQLite ofrece claves, índices y transacciones sin desplegar otro servidor. Para varias instancias escritoras o crecimiento de concurrencia, migraría a PostgreSQL.

**¿Cómo evitas que un alta quede a medias?**
Agrupo escrituras relacionadas en una transacción. Si una consulta falla, se ejecuta `ROLLBACK`.

**¿Cómo se guardan las contraseñas?**
Con bcrypt se compara el hash; no se guarda la contraseña en texto plano. La sesión resultante viaja como JWT en una cookie `httpOnly`.

**¿Qué hace Supabase aquí?**
En el despliegue documentado, Supabase Storage recibe los objetos de la réplica Litestream de SQLite. Las rutas del sistema consultan SQLite, no la API de Supabase PostgreSQL.

**¿Qué limita el modo sin costo?**
Render Free puede dormir y Supabase Free puede pausar un proyecto con poca actividad. Para un servicio siempre activo se necesita una modalidad sin suspensión o una actividad periódica fiable; el plan gratuito no ofrece una garantía de disponibilidad.

**¿La PWA funciona sin internet?**
Puede cargar recursos del app shell cacheados, pero las operaciones con datos requieren conexión con la API.

---

## 10. Estructura del repositorio

```text
src/
  App.jsx                  rutas, protección de páginas y carga diferida
  components/              navegación, formularios, modales y elementos comunes
  context/                 sesión y estado visual global
  hooks/                   acceso a API y comportamiento reutilizable
  lib/                     cliente HTTP, formato y constantes
  pages/                   pantallas de cada área del taller
server/
  index.js                 configuración Express y arranque
  db.js                    conexión SQLite, consultas y transacciones
  schema.sql               tablas, índices y restricciones
  auth.js                  JWT, cookie, autenticación y roles
  routes/                  endpoints agrupados por dominio
  services/                PDF, Excel, reportes, fotos y respaldos
scripts/
  start-render.sh          arranque de Render con Litestream
  reset-demo.mjs           reinicio de datos de demostración
functions/
  api/                     proxy para el despliegue Cloudflare Pages
public/
  manifest.webmanifest     metadatos de la PWA
  sw.js                    service worker y caché del app shell
docs/
  ARQUITECTURA.md          modelo y decisiones de arquitectura
  MANUAL_USUARIO.md        tareas de uso
  DOCUMENTACION_TECNICA.md explicación técnica y guion de exposición
```

---

## Cierre

TallerTech Manager combina una interfaz responsive con una API organizada por módulos y una base SQLite transaccional. Sus decisiones principales priorizan una operación simple para un taller pequeño: validación en el servidor, reglas de negocio agrupadas, trazabilidad de órdenes y una réplica externa de la base. La presentación debe distinguir la lógica de la aplicación del estado de los proveedores: el log actual señala que el despliegue de Render no inicia porque Supabase responde 540 al intentar restaurar la réplica.
