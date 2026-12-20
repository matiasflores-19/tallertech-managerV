param([switch]$ReuseZip)
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$env:TEMP=(New-Item -ItemType Directory -Force .build-tmp\temp).FullName
$env:TMP=$env:TEMP
$compiler="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$folder=(Resolve-Path 'out\TallerTech Manager-win32-x64').Path
$archive=Join-Path $PWD 'out\TallerTech-Windows.zip'
if(!$ReuseZip){
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $newArchive=Join-Path $PWD 'out\TallerTech-Windows.new.zip'
  [IO.Compression.ZipFile]::CreateFromDirectory($folder,$newArchive,[IO.Compression.CompressionLevel]::Fastest,$false)
  Move-Item -LiteralPath $newArchive -Destination $archive -Force
}
Get-ChildItem -LiteralPath $folder -Recurse -File | ForEach-Object { $_.FullName.Substring($folder.Length+1) } | Set-Content .build-tmp\files.txt -Encoding UTF8
$flags=@('/nologo','/target:winexe','/platform:x64','/codepage:65001','/r:System.IO.Compression.dll','/r:System.IO.Compression.FileSystem.dll')
& $compiler @flags /win32icon:desktop\tallertech.ico /define:REMOVE /out:.build-tmp\remove.exe /resource:.build-tmp\files.txt,files desktop\Installer.cs
if($LASTEXITCODE){exit $LASTEXITCODE}
& $compiler @flags /win32icon:desktop\tallertech.ico /out:out\TallerTech-Instalar.exe /resource:out\TallerTech-Windows.zip,app /resource:.build-tmp\remove.exe,remove desktop\Installer.cs
exit $LASTEXITCODE
