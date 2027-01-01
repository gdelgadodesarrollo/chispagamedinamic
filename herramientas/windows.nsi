Unicode true
RequestExecutionLevel user
SetCompressor zlib
Name "Refugio Estelar - ${EDICION}"
OutFile "..\entrega\Refugio-Estelar-${EDICION}.exe"
InstallDir "$LOCALAPPDATA\RefugioEstelar\${EDICION}"
Page directory
Page instfiles
Section
  StrCpy $0 "$PROGRAMFILES32\Microsoft\Edge\Application\msedge.exe"
  IfFileExists "$0" listo
  StrCpy $0 "$PROGRAMFILES64\Google\Chrome\Application\chrome.exe"
  IfFileExists "$0" listo
  MessageBox MB_OK "Instala Microsoft Edge o Google Chrome para jugar."
  Abort
  listo:
  SetOutPath "$INSTDIR"
  File "..\entrega\${EDICION}.html"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$SMPROGRAMS\Refugio Estelar ${EDICION}.lnk" "$0" '--app="file:///$INSTDIR\${EDICION}.html" --user-data-dir="$LOCALAPPDATA\RefugioEstelar\Perfil${EDICION}" --no-first-run'
  CreateShortcut "$DESKTOP\Refugio Estelar ${EDICION}.lnk" "$0" '--app="file:///$INSTDIR\${EDICION}.html" --user-data-dir="$LOCALAPPDATA\RefugioEstelar\Perfil${EDICION}" --no-first-run'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RefugioEstelar${EDICION}" "DisplayName" "Refugio Estelar ${EDICION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RefugioEstelar${EDICION}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
SectionEnd
Section "Uninstall"
  Delete "$INSTDIR\${EDICION}.html"
  Delete "$INSTDIR\Desinstalar.exe"
  Delete "$SMPROGRAMS\Refugio Estelar ${EDICION}.lnk"
  Delete "$DESKTOP\Refugio Estelar ${EDICION}.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RefugioEstelar${EDICION}"
  RMDir "$INSTDIR"
SectionEnd
