# TallerTech Manager para Windows x64

## Instalación y primer uso

1. Ejecutá TallerTech-Instalar.exe desde la cuenta de Windows que usará el taller.
   Si el instalador indica acceso denegado, extraé TallerTech-Windows.zip en una carpeta propia con permiso de escritura. Abrí TallerTechManager.exe dentro de la carpeta extraída. Conservá todos los archivos juntos. Esta opción no crea accesos directos ni registra un desinstalador. No uses el antiguo instalador NSIS.
2. Abrí TallerTech Manager desde el escritorio o Inicio. En el primer inicio copiá el identificador, envialo al vendedor y pegá la licencia que te entregue. Guardala para futuras reinstalaciones. Después escribí el nombre del taller y elegí una contraseña de al menos 12 caracteres con letras y números.
3. Ingresá con el usuario **admin** y la clave elegida. Guardala en un gestor de contraseñas.
4. En Configuración completá los datos para los comprobantes. Creá usuarios individuales para el personal.

La aplicación trabaja en esta PC sin conexión a internet. Cada perfil de Windows tiene datos propios. No hay sincronización entre equipos. Para probar antes de entregar, usá otra cuenta de Windows.

## Copias a cargo del taller

Al cerrar la jornada, descargá el JSON con fotos desde Configuración → Respaldos. Conservá también una copia completa siguiendo estos pasos.

1. Cerrá TallerTech Manager.
2. Presioná Windows + R y abrí `%APPDATA%\TallerTech Manager`.
3. Copiá la carpeta completa a una unidad externa cifrada, en una carpeta con fecha. Incluí tallertech.db, sus archivos auxiliares si existen y desktop-secrets.json. Este último es indispensable para recuperar los datos de desbloqueo cifrados. Guardá la copia bajo llave.
4. Comprobá periódicamente la recuperación en otro perfil de prueba. Con la aplicación cerrada, copiá el respaldo completo en la misma ubicación del perfil nuevo y abrí el programa con el usuario y la contraseña del respaldo. Verificá órdenes, fotos y saldos.

Las instantáneas automáticas se guardan en el mismo disco. Se conservan hasta 12. El JSON no incluye la clave de cifrado. La restauración JSON reemplaza los registros actuales y tiene un límite de envío de 90 MB. Para bases grandes usá la carpeta completa.

Antes de actualizar o reinstalar, hacé una copia externa y cerrá el programa. El desinstalador conserva los datos del perfil. Si ya existen datos en el destino, resguardalos por separado antes de restaurar.

## Generar el instalador

En Windows x64 con Node 24, npm, PowerShell 7 y el compilador de .NET Framework 4, ejecutá npm ci y npm run desktop:make. El archivo que se entrega es out/TallerTech-Instalar.exe. Para probar sin instalar usá npm run desktop:dev con un perfil de prueba.
