# TallerTech Desktop · Uso privado

Entregá únicamente out/TallerTech-Instalar.exe de la versión con activación. Las compilaciones anteriores a este cambio funcionan sin licencia. No compartas el repositorio ni la carpeta private-seller.

En la PC del cliente copiá el identificador. En tu cuenta de Windows abrí private-seller/TallerTech-License-Manager.exe. Anotá una referencia del taller, pegá el identificador, generá la licencia y copiá el resultado. Pegalo en Activar TallerTech. El historial privado se guarda en licencias.tsv. El nombre es una referencia interna.

La licencia permanente funciona sin conexión. Se guarda en desktop.license en el perfil del taller. Otro usuario del mismo Windows puede pegar el mismo código. Si cambia el identificador tras reinstalar Windows o cambiar de PC, emití una licencia nueva. La anterior seguirá funcionando en el equipo original. La activación no es una garantía contra copias modificadas o instalaciones clonadas con el mismo identificador.

## Respaldo del vendedor

issuer.dpapi depende de tu perfil actual de Windows. Antes de vender o formatear, usá PowerShell 7.5 o superior en la raíz del proyecto con la unidad externa conectada. Adaptá la letra de la unidad.

    ./license-manager/respaldo.ps1 -Archivo E:\TallerTech-emisor.p8

Guardá la contraseña aparte y protegé también licencias.tsv. Para recuperar en un perfil nuevo conservá el proyecto con desktop/issuer.pem, el generador y el respaldo. Creá la carpeta private-seller, colocá el generador allí y ejecutá en el perfil nuevo con la carpeta sin issuer.dpapi.

    ./license-manager/respaldo.ps1 -Archivo E:\TallerTech-emisor.p8 -Restaurar

No regeneres las claves al actualizar. Para recompilar el generador usá ./license-manager/build.ps1. Para generar el instalador con la misma clave pública usá npm run desktop:make con PowerShell 7 disponible.
