$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try{
    & "$env:WINDIR\Microsoft.NET\Framework\v4.0.30319\csc.exe" /nologo /target:exe /platform:anycpu /codepage:65001 /optimize+ /define:ISOLATED /main:QA /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:Microsoft.CSharp.dll /resource:release-public.xml,public.xml /win32icon:farm.ico /resource:logo.png,logo.png /resource:../game.html,game.html /out:qa.exe Launcher.cs Install.cs Updater.cs Desktop.cs Lan.cs QA.cs
    if($LASTEXITCODE){throw 'Test compilation failed'}
    & .\qa.exe @args
    if($LASTEXITCODE){throw 'QA failed'}
}finally{Pop-Location}
