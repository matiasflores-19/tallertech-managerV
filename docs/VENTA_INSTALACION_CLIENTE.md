# TallerTech Manager: modelo de instalación para clientes

## Modelo propuesto

Cada taller recibe una instalación separada de la aplicación, la API y su base SQLite. El cliente crea y conserva las cuentas de hosting y almacenamiento; vos realizás la instalación inicial. No hay una base compartida entre talleres ni necesitás pagar una infraestructura central.

```text
Cuenta del cliente
├── Frontend (sitio web)
├── API privada (servidor)
└── SQLite + fotos + respaldos
```

El cliente es dueño de sus datos y de las cuentas. Si deja de trabajar con vos, mantiene el acceso a su instancia y a sus copias. Tu servicio puede cobrarse como instalación inicial y, si lo ofrecés, mantenimiento/actualizaciones por separado.

## Lo que debe quedar claro en la venta

- El precio de instalación no incluye hosting pago, dominio, soporte continuo ni recuperación de datos, salvo que se acuerde explícitamente.
- El cliente crea las cuentas y es responsable de conservar correo, contraseñas, método de pago y acceso de recuperación.
- El cliente debe programar, descargar y comprobar sus copias de seguridad. Una copia en el mismo proveedor no protege ante pérdida de la cuenta o borrado accidental.
- La disponibilidad, límites y condiciones del plan gratuito dependen del proveedor y pueden cambiar. No prometas disponibilidad permanente ni almacenamiento gratuito indefinido.
- El usuario y la contraseña iniciales se entregan por un canal privado y se cambian en el primer ingreso.
- Cada instalación debe tener secretos distintos. Nunca reutilizar los secretos de tu demo ni enviar claves de Supabase al navegador.
- Antes de aceptar datos reales, confirmar quién administra los datos personales y qué obligaciones legales aplican en la jurisdicción del cliente.

## Arquitectura de bajo costo

La app tiene un frontend Vite/React y una API Node/Express que utiliza SQLite. Supabase por sí solo no ejecuta la API. Para publicar una instalación completa hacen falta:

1. Hosting del frontend.
2. Un servicio que ejecute la API Node.
3. Almacenamiento persistente para `DATA_DIR`, o una réplica externa configurada por el cliente.

La configuración actual del proyecto contiene un ejemplo con Vercel, Render y Supabase Storage/Litestream. Para un taller individual, las cuentas y credenciales deben pertenecer al cliente. Si el backend usa almacenamiento efímero, una copia local de SQLite desaparece al reiniciar; en ese caso Litestream debe estar configurado y hay que verificar una restauración real. En un servidor con disco persistente, guardar `DATA_DIR` en ese disco y programar copias fuera del servidor.

Los planes gratuitos pueden dormir, limitar uso, pausar proyectos o no permitir uso comercial. Verificar las condiciones vigentes antes de vender una instalación con esos planes. Para un negocio en producción, el cliente puede necesitar contratar un plan pago.

## Procedimiento de instalación por cliente

### 1. Preparar las cuentas

El cliente crea, con su correo, cuentas en los proveedores elegidos y agrega un medio de recuperación. Que te invite temporalmente con el nivel mínimo necesario para instalar; después puede revocar ese acceso. No le pidas que te envíe su contraseña personal.

### 2. Crear una copia independiente del código

Crear un repositorio privado por cliente a partir de una versión estable del proyecto. Registrar el identificador de versión instalado y no incluir `.env`, bases SQLite, archivos de respaldo ni secretos en Git. Aplicar actualizaciones de forma controlada y con una copia previa.

### 3. Aprovisionar el backend

- Crear una API Node/Express independiente.
- Configurar `NODE_ENV=production`, `COOKIE_SECURE=true`, `SEED_DEMO=false` y un `DATA_DIR` persistente.
- Definir `ADMIN_USER` y una contraseña inicial única y fuerte.
- Generar `JWT_SECRET` y `ENCRYPTION_KEY` nuevos para esa instalación y conservarlos en el gestor de secretos del proveedor.
- Mantener `SEED_DEMO=false`; en producción la app ahora se niega a iniciar si la demo está habilitada o faltan secretos seguros.
- Si el disco del backend es efímero, configurar la réplica Litestream en almacenamiento del propio cliente antes de ingresar datos reales.
- Verificar `https://<api>/api/health` y hacer el procedimiento de reinicio/restauración antes de entregar.

Para generar dos secretos aleatorios desde PowerShell:

```powershell
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(48).toString('hex')); console.log('ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
```

No regenerar estos secretos después de comenzar a usar la instalación: la clave de cifrado es necesaria para leer los datos protegidos ya guardados. `ADMIN_PASSWORD` solo se usa al crear el primer usuario en una base vacía; para cambiar la clave después, hacerlo dentro de la app.

### 4. Publicar el frontend

En el repositorio de esa instalación, apuntar el proxy `/api/*` de Vercel a la URL de la API del cliente. El proyecto trae el comando:

```bash
npm run vercel:api -- https://<api-del-cliente>
```

Este comando edita `vercel.json`; confirmar el cambio antes de desplegar. Si se crea la instalación desde una plantilla, revisar que el destino no siga apuntando a la API de otra persona. Publicar y verificar `/api/health`, login y cierre de sesión por HTTPS.

El comando acepta únicamente el origen HTTPS de la API (sin `/api`, ruta, parámetros ni credenciales) para evitar construir un proxy duplicado o filtrar tokens en la URL.

### 5. Personalizar y entregar

- Completar nombre, dirección, teléfono, moneda y condiciones del taller en Configuración.
- Cambiar la contraseña inicial y crear cuentas individuales para el personal.
- Confirmar que `SEED_DEMO=false` y no hay registros ficticios.
- Entregar URL, instrucciones, responsable de hosting, pasos de respaldo y versión instalada.
- Eliminar tu acceso temporal si el cliente ya puede administrar su cuenta.

## Copias de seguridad: responsabilidad del cliente

La pantalla **Configuración → Respaldos** permite descargar un respaldo JSON completo (incluye fotos si se elige esa opción) y crear/descargar una instantánea SQLite. El sistema conserva hasta 12 instantáneas locales, pero estas no bastan si el servidor se pierde. En la variante con disco efímero, la réplica Litestream protege ante reinicios del proceso, pero no reemplaza una copia descargada fuera de la cuenta del proveedor.

Rutina sugerida para acordar con cada taller:

1. Descargar el respaldo JSON semanalmente y después de cambios importantes.
2. Guardarlo cifrado en dos ubicaciones que controle el cliente; por ejemplo, una PC externa al servidor y un almacenamiento propio.
3. Mantener al menos una copia desconectada o con historial/versionado.
4. Probar restaurar en una instalación de prueba cada cierto tiempo; una descarga sin prueba no demuestra que el respaldo sirva.
5. Anotar fecha, responsable y resultado de cada restauración de prueba.

Las copias contienen información sensible, usuarios y registros del taller. Protegerlas con acceso restringido y cifrado. La restauración JSON reemplaza los datos actuales; realizar una copia adicional antes de restaurar.

## Alcance de soporte sugerido

Separar por escrito:

- **Instalación:** publicación inicial, configuración, acceso administrador y verificación básica.
- **Capacitación:** uso cotidiano y administración de usuarios.
- **Mantenimiento opcional:** actualizaciones, revisión de disponibilidad y ayuda con respaldos/restauración.
- **Costos externos:** hosting, dominio y almacenamiento a cargo del cliente, pagados directamente al proveedor.

No ofrecer recuperación garantizada si el cliente no genera copias y pierde sus credenciales o su cuenta de hosting.

## Lista de entrega

- [ ] Repositorio/instancia exclusivos para el cliente.
- [ ] Frontend y API pertenecen a cuentas del cliente.
- [ ] Persistencia configurada y reinicio comprobado.
- [ ] Secretos exclusivos guardados fuera del código.
- [ ] Datos de demo desactivados y contraseña cambiada.
- [ ] Datos del taller personalizados.
- [ ] Respaldo JSON descargado y almacenado por el cliente.
- [ ] Cliente sabe dónde y cómo hacer copias y solicitar ayuda.
- [ ] URL, versión y límites del plan anotados en la entrega.
