#requires -Version 7.5
param([Parameter(Mandatory)][string]$Archivo,[switch]$Restaurar)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Security
$root=Split-Path $PSScriptRoot
$keyFile=Join-Path $root 'private-seller/issuer.dpapi'
$public=(Get-Content (Join-Path $root 'desktop/issuer.pem') -Raw).Trim()
$path=$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Archivo)
$pass=Read-Host 'Contraseña del respaldo (mínimo 16 caracteres)' -MaskInput
if($pass.Length -lt 16){throw 'Contraseña demasiado corta'}
function Confirm-Key($key) {
  if($key.ExportSubjectPublicKeyInfoPem().Trim() -cne $public){throw 'La clave no coincide con esta edición.'}
}
if($Restaurar){
  if(Test-Path $keyFile){throw 'Ya existe issuer.dpapi. No se reemplazará.'}
  $key=[Security.Cryptography.ECDsaCng]::new(256)
  $read=0
  $key.ImportEncryptedPkcs8PrivateKey($pass,[IO.File]::ReadAllBytes($path),[ref]$read)
  Confirm-Key $key
  $blob=$key.Key.Export([Security.Cryptography.CngKeyBlobFormat]::EccPrivateBlob)
  [IO.File]::WriteAllBytes($keyFile,[Security.Cryptography.ProtectedData]::Protect($blob,$null,'CurrentUser'))
} else {
  if(Test-Path $path){throw 'Elegí un archivo nuevo.'}
  if((Read-Host 'Repetí la contraseña' -MaskInput) -cne $pass){throw 'Las contraseñas no coinciden'}
  $blob=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($keyFile),$null,'CurrentUser')
  $key=[Security.Cryptography.ECDsaCng]::new([Security.Cryptography.CngKey]::Import($blob,[Security.Cryptography.CngKeyBlobFormat]::EccPrivateBlob))
  Confirm-Key $key
  $params=[Security.Cryptography.PbeParameters]::new('Aes256Cbc',[Security.Cryptography.HashAlgorithmName]::SHA256,600000)
  $key.Key.SetProperty([Security.Cryptography.CngProperty]::new('Export Policy',[BitConverter]::GetBytes([int]3),[Security.Cryptography.CngPropertyOptions]::None))
  [IO.File]::WriteAllBytes($path,$key.ExportEncryptedPkcs8PrivateKey($pass,$params))
}
$key.Dispose()
'Operación completada.'
