param([switch]$InitializeKey)
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
 $id='CartaoFacil-Desktop-Release-v1'
 $public=Join-Path $PSScriptRoot 'update-public.pem'
 if($InitializeKey){
  if((Test-Path $public) -or [Security.Cryptography.CngKey]::Exists($id)){throw 'Release key already exists'}
  $opts=[Security.Cryptography.CngKeyCreationParameters]::new()
  $opts.ExportPolicy=[Security.Cryptography.CngExportPolicies]::None
  $opts.KeyUsage=[Security.Cryptography.CngKeyUsages]::Signing
  $opts.Parameters.Add([Security.Cryptography.CngProperty]::new('Length',[BitConverter]::GetBytes([int]3072),0))
  $key=[Security.Cryptography.CngKey]::Create([Security.Cryptography.CngAlgorithm]::Rsa,$id,$opts)
 }else{
  $key=[Security.Cryptography.CngKey]::Open($id)
 }
 $rsa=[Security.Cryptography.RSACng]::new($key)
 if($InitializeKey){
  [IO.File]::WriteAllText($public,$rsa.ExportSubjectPublicKeyInfoPem()+"`n")
  return
 }
 $check=[Security.Cryptography.RSA]::Create()
 $check.ImportFromPem([IO.File]::ReadAllText($public))
 $version=(Get-Content VERSION -Raw).Trim()
 if($version -notmatch '^\d+\.\d+\.\d+$'){throw 'Version format'}
 $name="CartaoFacil-Setup-$version-beta.exe"
 $src=Get-Item -LiteralPath "out\Desktop-$version\$name"
 if($src.VersionInfo.FileVersion -ne "$version.0"){throw "Wrong installer version"}
 $sum=(Get-FileHash $src.FullName).Hash.ToLowerInvariant()
 $bytes=[Text.Encoding]::ASCII.GetBytes("$sum  $name`n")
 $signature=$rsa.SignData($bytes,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1)
 if(!$check.VerifyData($bytes,$signature,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1)){throw 'Incorrect release key'}
 $dist=(New-Item -ItemType Directory -Force -Path dist).FullName
 Copy-Item -LiteralPath $src.FullName -Destination $dist
 [IO.File]::WriteAllBytes("$dist\SHA256SUMS",$bytes)
 [IO.File]::WriteAllBytes("$dist\SHA256SUMS.sig",$signature)
 Write-Output "Verified $name $sum"
}finally{
 if($check){$check.Dispose()}
 if($rsa){$rsa.Dispose()}
 if($key){$key.Dispose()}
 Pop-Location
}
