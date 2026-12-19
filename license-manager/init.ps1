$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
Add-Type -AssemblyName System.Security
$dir=(New-Item -Force -ItemType Directory private-seller).FullName
$file=Join-Path $dir 'issuer.dpapi'
if((Test-Path $file) -or (Test-Path desktop/issuer.pem)){throw 'Ya hay una clave. No se reemplazará.'}
$key=[Security.Cryptography.ECDsaCng]::new(256)
try {
  $blob=$key.Key.Export([Security.Cryptography.CngKeyBlobFormat]::EccPrivateBlob)
  $protected=[Security.Cryptography.ProtectedData]::Protect($blob,$null,'CurrentUser')
  [IO.File]::WriteAllBytes($file,$protected)
  $key.ExportSubjectPublicKeyInfoPem() | Set-Content desktop/issuer.pem -Encoding ASCII
} finally {$key.Dispose()}
