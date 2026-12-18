Unicode true
Name "TallerTech Manager"
OutFile "..\out\TallerTech-Manager-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\TallerTech Manager"
RequestExecutionLevel user
SetCompressor zlib
!include "MUI2.nsh"
!define MUI_FINISHPAGE_RUN "$INSTDIR\TallerTechManager.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\TallerTechManager"
Section
  SetOutPath "$INSTDIR"
  File /r "..\out\TallerTech Manager-win32-x64\*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$DESKTOP\TallerTech Manager.lnk" "$INSTDIR\TallerTechManager.exe"
  CreateShortcut "$SMPROGRAMS\TallerTech Manager.lnk" "$INSTDIR\TallerTechManager.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "TallerTech Manager"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\TallerTechManager.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
SectionEnd
Section "Uninstall"
  Delete "$DESKTOP\TallerTech Manager.lnk"
  Delete "$SMPROGRAMS\TallerTech Manager.lnk"
  DeleteRegKey HKCU "${KEY}"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\*.pak"
  Delete "$INSTDIR\*.dll"
  Delete "$INSTDIR\*.bin"
  Delete "$INSTDIR\*.dat"
  Delete "$INSTDIR\LICENSE*"
  Delete "$INSTDIR\version"
  Delete "$INSTDIR\vk_swiftshader_icd.json"
  Delete "$INSTDIR\TallerTechManager.exe"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"
SectionEnd
