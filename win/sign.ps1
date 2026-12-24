# Uses a non-exported local Windows user key. Only the public key is distributed.
$ErrorActionPreference = 'Stop'
$exe=Join-Path $PSScriptRoot 'BellValleySetup.exe'
$v=[Reflection.AssemblyName]::GetAssemblyName($exe).Version.ToString(3)
$hash=(Get-FileHash -Algorithm SHA256 -LiteralPath $exe).Hash.ToLowerInvariant()
$body='BellValleyFarm|'+$v+'|'+(Get-Item -LiteralPath $exe).Length+'|'+$hash
$cp=New-Object Security.Cryptography.CspParameters(24)
$cp.KeyContainerName='ZJesCloud.BellValley.Release.V1'
$cp.Flags=[Security.Cryptography.CspProviderFlags]::UseExistingKey
$key=New-Object Security.Cryptography.RSACryptoServiceProvider($cp)
try {
    if($key.ToXmlString($false) -ne [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'release-public.xml'))){throw 'Publisher key mismatch'}
    $sig=$key.SignData([Text.Encoding]::ASCII.GetBytes($body),[Security.Cryptography.CryptoConfig]::MapNameToOID('SHA256'))
    [IO.File]::WriteAllText((Join-Path $PSScriptRoot 'update.txt'),$body+'|'+[Convert]::ToBase64String($sig),[Text.Encoding]::ASCII)
    Write-Output $body
} finally { $key.Dispose() }
