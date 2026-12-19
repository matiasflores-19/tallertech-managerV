$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$env:TEMP=(New-Item -ItemType Directory -Force .build-tmp/temp).FullName
$env:TMP=$env:TEMP
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /codepage:65001 /r:System.Security.dll /out:private-seller\TallerTech-License-Manager.exe license-manager\Manager.cs
exit $LASTEXITCODE
