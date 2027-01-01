$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$nsis=Get-Command makensis.exe -ErrorAction SilentlyContinue
if($nsis){$nsis=Get-Item -LiteralPath $nsis.Source}
if(!$nsis){$nsis=Get-ChildItem "$env:LOCALAPPDATA\electron-builder\Cache" -Filter makensis.exe -Recurse | Select-Object -First 1}
if(!$nsis){throw 'Falta NSIS'}
foreach($tipo in 'demo','pc'){
  node herramientas/construir.mjs $tipo
  if($LASTEXITCODE){throw 'Fallo al compilar'}
  $edicion=if($tipo -eq 'demo'){'Demo'}else{'Completa'}
  & $nsis.FullName /V2 "/DEDICION=$edicion" herramientas\windows.nsi
  if($LASTEXITCODE){throw 'Fallo al empaquetar'}
}
Get-FileHash entrega\*.exe | Format-Table -AutoSize
