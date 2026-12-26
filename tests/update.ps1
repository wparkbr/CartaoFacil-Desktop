param([switch]$Live)
$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot\.."
try{
 $v=(Get-Content VERSION -Raw).Trim()
 $fw="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
 & "$fw\csc.exe" /nologo /codepage:65001 /target:exe /out:out\UpdateTest.exe "/r:$fw\System.Windows.Forms.dll" "/r:$fw\System.Web.Extensions.dll" Updates.cs "out\Desktop-$v\Build.cs" tests\UpdateTest.cs
 if($LASTEXITCODE){throw 'Test compilation failed'}
 if($Live){& .\out\UpdateTest.exe --live}else{& .\out\UpdateTest.exe}
 if($LASTEXITCODE){throw 'Updater test failed'}
}finally{Pop-Location}
