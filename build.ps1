param([switch]$SkipSetup)
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
 $out=[IO.Path]::GetFullPath("$PSScriptRoot\out")
 $sdk="$out\wv\sdk"
 $zip="$out\wv\sdk.zip"
 $version=(Get-Content VERSION -Raw).Trim()
 if($version -notmatch '^\d+\.\d+\.\d+$'){throw 'Version format'}
 $build="$out\Desktop-$version"
 # A fresh stage prevents stray files from being embedded in the installer.
 $app=Join-Path $build ('stage-'+[Guid]::NewGuid().ToString('N'))
 New-Item -ItemType Directory -Force "$out\wv",$app |Out-Null
 $public=[Security.Cryptography.RSA]::Create()
 $public.ImportFromPem((Get-Content update-public.pem -Raw))
 $key=$public.ExportParameters($false)
 $public.Dispose()
 $info="$build\Build.cs"
 @"
[assembly:System.Reflection.AssemblyVersion("$version.0")]
internal static class Build {
    internal const string Version="$version";
    internal const string Modulus="$([Convert]::ToBase64String($key.Modulus))";
    internal const string Exponent="$([Convert]::ToBase64String($key.Exponent))";
}
"@ | Set-Content -LiteralPath $info -Encoding utf8
 if(!(Test-Path $zip)){
  Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4402.50/microsoft.web.webview2.1.0.4402.50.nupkg' -OutFile $zip
 }
 if((Get-FileHash $zip).Hash -ne 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'){throw 'WebView2 SDK hash mismatch'}
 Expand-Archive $zip $sdk -Force
 node build.mjs $app
 if($LASTEXITCODE){throw 'UI build failed'}
 $fw="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
 $refs=@('System.Drawing','System.Windows.Forms','System.Runtime.WindowsRuntime','System.Runtime','System.Runtime.InteropServices.WindowsRuntime','System.Web.Extensions')|ForEach-Object {"/r:$fw\$_.dll"}
 $refs+=@('Foundation','Media','Globalization','Graphics','Storage')|ForEach-Object {"/r:$env:WINDIR\System32\WinMetadata\Windows.$_.winmd"}
 foreach($lib in 'Core','WinForms'){
  $file="Microsoft.Web.WebView2.$lib.dll"
  Copy-Item "$sdk\lib\net462\$file" $app
  $refs+="/r:$app\$file"
 }
 Copy-Item "$sdk\runtimes\win-x64\native\WebView2Loader.dll" $app
 Copy-Item "$sdk\LICENSE.txt","$sdk\NOTICE.txt" $app
 $options=@('/nologo','/platform:x64','/codepage:65001','/optimize+','/target:winexe',"/win32icon:$app\icon.ico")
 $sources=@('Friends','Open','Scan','Delivery')|ForEach-Object {"kakao\$_.cs"}
 & "$fw\csc.exe" $options $refs "/out:$app\CartaoFacil.exe" $sources Desktop.cs Kakao.cs Attachments.cs Updates.cs $info
 if($LASTEXITCODE){throw 'Desktop build failed'}
 $dest="$build\app"
 if(Test-Path -LiteralPath $dest){Move-Item -LiteralPath $dest -Destination "$app.previous"}
 Move-Item -LiteralPath $app -Destination $dest
 $app=$dest
 $options[-1]="/win32icon:$app\icon.ico"
 if(!$SkipSetup){
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $payload="$build\Desktop.zip"
  if(Test-Path $payload){[IO.File]::Delete($payload)}
  [IO.Compression.ZipFile]::CreateFromDirectory($app,$payload)
  & "$fw\csc.exe" $options "/r:$fw\System.IO.Compression.dll" "/r:$fw\System.IO.Compression.FileSystem.dll" "/r:$fw\Microsoft.CSharp.dll" "/resource:$payload,install.zip" "/out:$build\CartaoFacil-Setup-$version.exe" Setup.cs $info
  if($LASTEXITCODE){throw 'Installer build failed'}
  Get-FileHash "$build\CartaoFacil-Setup-$version.exe"
 }
}finally{Pop-Location}
