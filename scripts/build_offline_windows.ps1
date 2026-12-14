[CmdletBinding()]
param(
    [string]$EspIdfSourcePath = "C:\Espressif",
    [string]$VcRedistPath = "",
    [string]$LlmSourcePath = ""
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest
$OutputEncoding = [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()

$RepositoryRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$FrontendDirectory = Join-Path $RepositoryRoot "frontend"
$PythonExecutable = Join-Path $RepositoryRoot ".venv\Scripts\python.exe"
$SpecFile = Join-Path $RepositoryRoot "EntornoESP32.spec"
$BuildRoot = Join-Path $RepositoryRoot "build\offline-final"
$PyInstallerWork = Join-Path $BuildRoot "pyinstaller-work"
$ApplicationDist = Join-Path $BuildRoot "application-dist"
$HelperDist = Join-Path $BuildRoot "helper-dist"
$InstallerDist = Join-Path $BuildRoot "installer-dist"
$ConstantsDirectory = Join-Path $BuildRoot "installer-constants"
$KitRoot = Join-Path $RepositoryRoot "dist_offline\KIT_ENTORNO_ESP32_FINAL"
$PayloadRoot = Join-Path $KitRoot "payload"
$PayloadApp = Join-Path $PayloadRoot "app"
$PayloadLlm = Join-Path $PayloadRoot "llm"
$PayloadEspIdf = Join-Path $PayloadRoot "esp-idf\image"
$PayloadDrivers = Join-Path $PayloadRoot "drivers\CH340"
$PayloadRuntimes = Join-Path $PayloadRoot "runtimes"
$PayloadLicenses = Join-Path $PayloadRoot "licenses"
$PackagingRoot = Join-Path $RepositoryRoot "packaging"
$LicenseRoot = Join-Path $RepositoryRoot "Licencias"
$ExpectedModelHash = "626B4A6678B86442240E33DF819E00132D3BA7DDDFE1CDC4FBB18E0A9615C62D"
$ExpectedIdfVersion = "5.4.4"

if (-not $VcRedistPath) {
    $VcRedistPath = Join-Path $PackagingRoot "Runtimes\VC_redist.x64.exe"
}
if (-not $LlmSourcePath) {
    $LlmSourcePath = Join-Path $RepositoryRoot "LLM"
}

function Assert-LastExitCode {
    param([string]$Step, [int[]]$AcceptedCodes = @(0))
    if ($LASTEXITCODE -notin $AcceptedCodes) {
        throw "$Step falló con código $LASTEXITCODE. No se intentará ninguna reparación por Internet."
    }
}

function Remove-RepositoryDirectory {
    param([string]$Target)

    $RepositoryPrefix = $RepositoryRoot.TrimEnd("\") + "\"
    $ResolvedTarget = [System.IO.Path]::GetFullPath($Target)
    if (-not $ResolvedTarget.StartsWith($RepositoryPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Se rechazó limpiar una ruta fuera del repositorio: $ResolvedTarget"
    }
    if (Test-Path -LiteralPath $ResolvedTarget) {
        Remove-Item -LiteralPath $ResolvedTarget -Recurse -Force
    }
}

function Copy-DirectoryWithRobocopy {
    param(
        [string]$Source,
        [string]$Destination,
        [string[]]$ExcludedDirectories = @(),
        [string[]]$ExcludedFiles = @()
    )

    New-Item -ItemType Directory -Path $Destination -Force | Out-Null
    $arguments = @($Source, $Destination, "/E", "/COPY:DAT", "/DCOPY:DAT", "/R:1", "/W:1", "/XJ", "/NP", "/NFL", "/NDL")
    if ($ExcludedDirectories.Count -gt 0) {
        $arguments += "/XD"
        $arguments += $ExcludedDirectories
    }
    if ($ExcludedFiles.Count -gt 0) {
        $arguments += "/XF"
        $arguments += $ExcludedFiles
    }
    & robocopy.exe @arguments
    Assert-LastExitCode "robocopy de $Source" @(0, 1, 2, 3, 4, 5, 6, 7)
}

function Assert-ValidSignature {
    param([string]$Path, [string]$ExpectedSignerPattern)

    $Signature = Get-AuthenticodeSignature -LiteralPath $Path
    if ($Signature.Status -ne [System.Management.Automation.SignatureStatus]::Valid) {
        throw "Firma Authenticode inválida: $Path ($($Signature.Status))."
    }
    if (-not $Signature.SignerCertificate -or $Signature.SignerCertificate.Subject -notmatch $ExpectedSignerPattern) {
        throw "El firmante de $Path no coincide con $ExpectedSignerPattern."
    }
}

function Get-PathLengthPreflight {
    param([string]$CurrentKitRoot)

    $ExpectedSourceRoot = "C:\KIT_ENTORNO_ESP32_FINAL"
    $ExpectedStagingRoot = "C:\E32S\1"
    $ExpectedEspIdfRoot = "C:\Espressif"
    $ExpectedApplicationRoot = "C:\Program Files\EntornoESP32"
    $Result = [ordered]@{
        expected_source_root = $ExpectedSourceRoot
        expected_staging_root = $ExpectedStagingRoot
        source_max_length = 0
        staging_max_length = 0
        espidf_destination_max_length = 0
        application_destination_max_length = 0
        final_destination_max_length = 0
        source_longest_path = ""
        staging_longest_path = ""
        final_longest_path = ""
    }

    foreach ($File in Get-ChildItem -LiteralPath $CurrentKitRoot -File -Recurse -Force) {
        $Relative = $File.FullName.Substring($CurrentKitRoot.Length + 1).Replace("\", "/")
        $SourceCandidate = Join-Path $ExpectedSourceRoot $Relative.Replace("/", "\")
        $StageRelative = $null
        $FinalCandidate = $null
        if ($Relative.StartsWith("payload/esp-idf/image/", [StringComparison]::Ordinal)) {
            $Tail = $Relative.Substring("payload/esp-idf/image/".Length).Replace("/", "\")
            $StageRelative = Join-Path "idf" $Tail
            $FinalCandidate = Join-Path $ExpectedEspIdfRoot $Tail
            if ($FinalCandidate.Length -gt $Result.espidf_destination_max_length) {
                $Result.espidf_destination_max_length = $FinalCandidate.Length
            }
        }
        elseif ($Relative.StartsWith("payload/app/", [StringComparison]::Ordinal)) {
            $Tail = $Relative.Substring("payload/app/".Length).Replace("/", "\")
            $StageRelative = Join-Path "app" $Tail
            $FinalCandidate = Join-Path $ExpectedApplicationRoot $Tail
            if ($FinalCandidate.Length -gt $Result.application_destination_max_length) {
                $Result.application_destination_max_length = $FinalCandidate.Length
            }
        }
        elseif ($Relative.StartsWith("payload/llm/", [StringComparison]::Ordinal)) {
            $Tail = $Relative.Substring("payload/llm/".Length).Replace("/", "\")
            $StageRelative = Join-Path "llm" $Tail
            $FinalCandidate = Join-Path (Join-Path $ExpectedApplicationRoot "LLM") $Tail
            if ($FinalCandidate.Length -gt $Result.application_destination_max_length) {
                $Result.application_destination_max_length = $FinalCandidate.Length
            }
        }
        elseif ($Relative.StartsWith("payload/drivers/", [StringComparison]::Ordinal)) {
            $StageRelative = Join-Path "drv" $Relative.Substring("payload/drivers/".Length).Replace("/", "\")
        }
        elseif ($Relative.StartsWith("payload/runtimes/", [StringComparison]::Ordinal)) {
            $StageRelative = Join-Path "rt" $Relative.Substring("payload/runtimes/".Length).Replace("/", "\")
        }
        elseif ($Relative.StartsWith("payload/licenses/", [StringComparison]::Ordinal)) {
            $Tail = $Relative.Substring("payload/licenses/".Length).Replace("/", "\")
            $StageRelative = Join-Path "lic" $Tail
            $FinalCandidate = Join-Path (Join-Path $ExpectedApplicationRoot "Licencias") $Tail
            if ($FinalCandidate.Length -gt $Result.application_destination_max_length) {
                $Result.application_destination_max_length = $FinalCandidate.Length
            }
        }
        elseif ($Relative.StartsWith("Licencias/", [StringComparison]::Ordinal)) {
            $StageRelative = Join-Path "lic-kit" $Relative.Substring("Licencias/".Length).Replace("/", "\")
        }
        elseif (-not $Relative.Contains("/")) {
            $StageRelative = Join-Path "meta" $Relative
            if ($Relative -eq "LICENCIA.txt") {
                $FinalCandidate = Join-Path $ExpectedApplicationRoot $Relative
                if ($FinalCandidate.Length -gt $Result.application_destination_max_length) {
                    $Result.application_destination_max_length = $FinalCandidate.Length
                }
            }
        }
        else {
            throw "El preflight no reconoce la ruta del kit: $Relative"
        }

        $StageCandidate = Join-Path $ExpectedStagingRoot $StageRelative
        if ($SourceCandidate.Length -gt $Result.source_max_length) {
            $Result.source_max_length = $SourceCandidate.Length
            $Result.source_longest_path = $SourceCandidate
        }
        if ($StageCandidate.Length -gt $Result.staging_max_length) {
            $Result.staging_max_length = $StageCandidate.Length
            $Result.staging_longest_path = $StageCandidate
        }
        if ($FinalCandidate -and $FinalCandidate.Length -gt $Result.final_destination_max_length) {
            $Result.final_destination_max_length = $FinalCandidate.Length
            $Result.final_longest_path = $FinalCandidate
        }
    }
    if ($Result.staging_max_length -ge 260) {
        throw "El staging corto previsto todavía alcanza $($Result.staging_max_length) caracteres: $($Result.staging_longest_path)"
    }
    return [PSCustomObject]$Result
}

function Assert-EspIdfImage {
    param([string]$Root)

    $Framework = Join-Path $Root "frameworks\esp-idf-v$ExpectedIdfVersion"
    $ExportBat = Join-Path $Framework "export.bat"
    if (-not (Test-Path -LiteralPath $ExportBat -PathType Leaf)) {
        throw "La imagen ESP-IDF no contiene $ExportBat."
    }
    $Git = Get-ChildItem -LiteralPath (Join-Path $Root "tools\idf-git") -Filter git.exe -Recurse -File |
        Where-Object { $_.FullName -match "\\cmd\\git\.exe$" } |
        Sort-Object FullName -Descending |
        Select-Object -First 1
    if (-not $Git) {
        throw "La imagen ESP-IDF no contiene Git administrado."
    }
    $ManagedPython = Get-ChildItem -LiteralPath (Join-Path $Root "tools\idf-python") -Filter python.exe -Depth 1 -File |
        Sort-Object FullName -Descending |
        Select-Object -First 1
    if (-not $ManagedPython -or $ManagedPython.Directory.Name -notmatch "^(\d+)\.(\d+)(?:\.\d+)?$") {
        throw "La imagen ESP-IDF no contiene un Python administrado reconocible."
    }
    $ManagedPythonEnvironment = Join-Path $Root "python_env\idf5.4_py$($Matches[1]).$($Matches[2])_env"
    if (-not (Test-Path -LiteralPath (Join-Path $ManagedPythonEnvironment "Scripts\python.exe") -PathType Leaf)) {
        throw "Falta el entorno Python portable correspondiente: $ManagedPythonEnvironment"
    }

    Write-Host "      Verificando objetos Git y submódulos exclusivamente en local..."
    & $Git.FullName -C $Framework fsck --full --strict
    Assert-LastExitCode "git fsck del framework"
    $SubmoduleStatus = & $Git.FullName -C $Framework submodule status --recursive
    Assert-LastExitCode "estado local de submódulos"
    $InvalidSubmodule = $SubmoduleStatus | Where-Object { $_ -match "^[-+U]" }
    if ($InvalidSubmodule) {
        throw "La imagen contiene submódulos ausentes o en revisión incorrecta: $($InvalidSubmodule -join '; ')"
    }
    & $Git.FullName -C $Framework submodule foreach --recursive --quiet "git fsck --full --strict"
    Assert-LastExitCode "git fsck de los submódulos"

    $PreviousIdfPath = $env:IDF_PATH
    $PreviousToolsPath = $env:IDF_TOOLS_PATH
    $PreviousPipNoIndex = $env:PIP_NO_INDEX
    $PreviousPythonEnvironment = $env:IDF_PYTHON_ENV_PATH
    $PreviousPath = $env:PATH
    try {
        $env:IDF_PATH = $Framework
        $env:IDF_TOOLS_PATH = $Root
        $env:IDF_PYTHON_ENV_PATH = $ManagedPythonEnvironment
        $env:PATH = "$($ManagedPython.Directory.FullName);$($Git.Directory.FullName);$PreviousPath"
        $env:PIP_NO_INDEX = "1"
        $PreviousErrorActionPreference = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        try {
            $VersionOutput = & cmd.exe /d /s /c "call `"$ExportBat`" >nul && idf.py --version" 2>&1
            $VersionExitCode = $LASTEXITCODE
        }
        finally {
            $ErrorActionPreference = $PreviousErrorActionPreference
        }
        if ($VersionExitCode -ne 0) {
            throw "idf.py --version falló con código $VersionExitCode. Salida: $($VersionOutput -join ' ')"
        }
        if (($VersionOutput -join "`n") -notmatch "ESP-IDF\s+v?$([regex]::Escape($ExpectedIdfVersion))") {
            throw "No se confirmó ESP-IDF $ExpectedIdfVersion. Salida: $($VersionOutput -join ' ')"
        }
    }
    finally {
        $env:IDF_PATH = $PreviousIdfPath
        $env:IDF_TOOLS_PATH = $PreviousToolsPath
        $env:IDF_PYTHON_ENV_PATH = $PreviousPythonEnvironment
        $env:PATH = $PreviousPath
        $env:PIP_NO_INDEX = $PreviousPipNoIndex
    }
    return $Git.FullName
}

if ($PSVersionTable.PSEdition -eq "Core" -and -not $IsWindows) {
    throw "Este empaquetado solo puede generarse en Windows x64."
}
if (-not [Environment]::Is64BitOperatingSystem) {
    throw "Se requiere Windows x64 para construir la distribución."
}
foreach ($RequiredFile in @($PythonExecutable, $SpecFile, $VcRedistPath)) {
    if (-not (Test-Path -LiteralPath $RequiredFile -PathType Leaf)) {
        throw "Falta el artefacto de construcción: $RequiredFile"
    }
}
if (-not (Get-Command "npm.cmd" -ErrorAction SilentlyContinue)) {
    throw "npm no está disponible en la máquina de desarrollo. El script no descarga dependencias."
}
if (-not (Test-Path -LiteralPath (Join-Path $FrontendDirectory "node_modules") -PathType Container)) {
    throw "Falta frontend\node_modules. Prepare las dependencias antes; este script no ejecuta npm install."
}
& $PythonExecutable -c "import PyInstaller; print(PyInstaller.__version__)"
Assert-LastExitCode "comprobación de PyInstaller"
$PythonBits = & $PythonExecutable -c "import struct; print(struct.calcsize('P') * 8)"
Assert-LastExitCode "comprobación de arquitectura Python"
if ($PythonBits.Trim() -ne "64") {
    throw "PyInstaller debe ejecutarse con Python x64; se detectó Python $PythonBits-bit."
}

$ResolvedEspIdf = (Resolve-Path -LiteralPath $EspIdfSourcePath -ErrorAction Stop).Path
$ResolvedLlm = (Resolve-Path -LiteralPath $LlmSourcePath -ErrorAction Stop).Path
$ModelSource = Join-Path $ResolvedLlm "qwen2.5-3b-instruct-q4_k_m.gguf"
$LlamaServerSource = Join-Path $ResolvedLlm "llama.cpp\llama-server.exe"
$DriverSource = Join-Path $ResolvedEspIdf "tools\idf-driver\whc-ch343ser-2022-08-02\CH341SER"
$DriverCatalog = Join-Path $DriverSource "CH341SER.CAT"
$DriverSetup = Join-Path $DriverSource "DRVSETUP64\DRVSETUP64.exe"
foreach ($RequiredArtifact in @($ModelSource, $LlamaServerSource, $DriverCatalog, $DriverSetup)) {
    if (-not (Test-Path -LiteralPath $RequiredArtifact -PathType Leaf)) {
        throw "Falta el artefacto offline requerido: $RequiredArtifact"
    }
}

Write-Host "[1/10] Validando artefactos fuente sin usar red..."
$ModelHash = (Get-FileHash -LiteralPath $ModelSource -Algorithm SHA256).Hash
if ($ModelHash -ne $ExpectedModelHash) {
    throw "Hash GGUF inválido. Esperado: $ExpectedModelHash. Obtenido: $ModelHash."
}
Assert-ValidSignature $VcRedistPath "Microsoft Corporation"
Assert-ValidSignature $DriverCatalog "Microsoft Windows Hardware Compatibility Publisher"
Assert-ValidSignature $DriverSetup "Nanjing Qinheng Microelectronics"
$ManagedGit = Assert-EspIdfImage $ResolvedEspIdf
$EspCommit = & $ManagedGit -C (Join-Path $ResolvedEspIdf "frameworks\esp-idf-v$ExpectedIdfVersion") rev-parse HEAD
Assert-LastExitCode "lectura del commit ESP-IDF"

Write-Host "[2/10] Compilando frontend con dependencias ya presentes..."
Push-Location $FrontendDirectory
try {
    & npm.cmd run build
    Assert-LastExitCode "npm run build"
}
finally {
    Pop-Location
}
if (-not (Test-Path -LiteralPath (Join-Path $FrontendDirectory "dist\index.html") -PathType Leaf)) {
    throw "El build del frontend no produjo frontend\dist\index.html."
}

Write-Host "[3/10] Limpiando exclusivamente salidas de construcción anteriores..."
Remove-RepositoryDirectory $BuildRoot
Remove-RepositoryDirectory $KitRoot
foreach ($Directory in @($PyInstallerWork, $ApplicationDist, $HelperDist, $InstallerDist, $ConstantsDirectory, $PayloadApp, $PayloadLlm, $PayloadEspIdf, $PayloadDrivers, $PayloadRuntimes, $PayloadLicenses)) {
    New-Item -ItemType Directory -Path $Directory -Force | Out-Null
}

Write-Host "[4/10] Creando aplicación PyInstaller onedir y autocomprobador..."
Push-Location $RepositoryRoot
try {
    & $PythonExecutable -m PyInstaller --noconfirm --clean --workpath $PyInstallerWork --distpath $ApplicationDist $SpecFile
    Assert-LastExitCode "PyInstaller de EntornoESP32"
    & $PythonExecutable -m PyInstaller --noconfirm --clean --onefile --console --name Comprobar_EntornoESP32 --paths $RepositoryRoot --specpath $BuildRoot --workpath (Join-Path $PyInstallerWork "selfcheck") --distpath $HelperDist (Join-Path $RepositoryRoot "installer\self_check_entry.py")
    Assert-LastExitCode "PyInstaller del autocomprobador"
}
finally {
    Pop-Location
}
$BuiltApplication = Join-Path $ApplicationDist "EntornoESP32"
if (-not (Test-Path -LiteralPath (Join-Path $BuiltApplication "EntornoESP32.exe") -PathType Leaf)) {
    throw "PyInstaller no produjo EntornoESP32.exe."
}
Copy-Item -Path (Join-Path $BuiltApplication "*") -Destination $PayloadApp -Recurse -Force
Copy-Item -LiteralPath (Join-Path $HelperDist "Comprobar_EntornoESP32.exe") -Destination $PayloadApp -Force

Write-Host "[5/10] Copiando Qwen, llama.cpp y licencias..."
Copy-DirectoryWithRobocopy (Join-Path $ResolvedLlm "llama.cpp") (Join-Path $PayloadLlm "llama.cpp")
Copy-Item -LiteralPath $ModelSource -Destination $PayloadLlm -Force
Copy-DirectoryWithRobocopy $LicenseRoot (Join-Path $KitRoot "Licencias")
Copy-DirectoryWithRobocopy $LicenseRoot $PayloadLicenses
Copy-Item -LiteralPath (Join-Path $RepositoryRoot "LICENCIA.txt") -Destination $KitRoot -Force
Copy-Item -LiteralPath (Join-Path $PackagingRoot "LEEME_PRIMERO.txt") -Destination $KitRoot -Force
Copy-Item -LiteralPath (Join-Path $RepositoryRoot "docs\GUIA_INSTALACION_PILOTO_WINDOWS.md") -Destination (Join-Path $KitRoot "GUIA_INSTALACION_WINDOWS.md") -Force

Write-Host "[6/10] Copiando imagen ESP-IDF íntegra desde disco local..."
Copy-DirectoryWithRobocopy $ResolvedEspIdf $PayloadEspIdf @(
    (Join-Path $ResolvedEspIdf "dist"),
    (Join-Path $ResolvedEspIdf "tools\idf-driver"),
    (Join-Path $ResolvedEspIdf "python_env\idf5.4_py3.10_env")
) @("unins000.exe", "unins000.dat")

Write-Host "[7/10] Incorporando únicamente CH340/WCH y VC++ x64 verificados..."
Copy-DirectoryWithRobocopy $DriverSource $PayloadDrivers
Copy-Item -LiteralPath $VcRedistPath -Destination (Join-Path $PayloadRuntimes "VC_redist.x64.exe") -Force

$VcItem = Get-Item -LiteralPath $VcRedistPath
$VcHash = (Get-FileHash -LiteralPath $VcRedistPath -Algorithm SHA256).Hash.ToLowerInvariant()
$PayloadMeasure = Get-ChildItem -LiteralPath $PayloadRoot -File -Recurse -Force | Measure-Object -Property Length -Sum
$PathPreflight = Get-PathLengthPreflight $KitRoot
Write-Host "[8/10] Preflight de rutas: source=$($PathPreflight.source_max_length), staging=$($PathPreflight.staging_max_length), ESP-IDF=$($PathPreflight.espidf_destination_max_length), app=$($PathPreflight.application_destination_max_length), final=$($PathPreflight.final_destination_max_length)."
$KitInfo = [ordered]@{
    product = "Entorno ESP32"
    release = "intervencion-v1.0"
    generated_at = (Get-Date).ToString("o")
    architecture = "Windows x64"
    internet_required = $false
    esp_idf_version = $ExpectedIdfVersion
    esp_idf_commit = ($EspCommit | Select-Object -First 1).Trim()
    esp_idf_strategy = "verified_local_image"
    qwen_model = "qwen2.5-3b-instruct-q4_k_m.gguf"
    qwen_sha256 = $ModelHash.ToLowerInvariant()
    llama_cpp_build = "b10950"
    vc_redist_version = $VcItem.VersionInfo.FileVersion
    vc_redist_sha256 = $VcHash
    driver = "CH340/WCH VID_1A86 PID_7523"
    payload_files = $PayloadMeasure.Count
    payload_bytes = [int64]$PayloadMeasure.Sum
    path_length_preflight = $PathPreflight
}
$Utf8WithoutBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $KitRoot "KIT_INFO.json"), ($KitInfo | ConvertTo-Json -Depth 4), $Utf8WithoutBom)

Write-Host "[9/10] Generando manifiesto SHA-256 integral..."
$ManifestPath = Join-Path $KitRoot "SHA256SUMS.txt"
$InstallerPath = Join-Path $KitRoot "Instalar_EntornoESP32.exe"
$InstallerHashPath = Join-Path $KitRoot "INSTALLER_SHA256.txt"
$ManifestFiles = Get-ChildItem -LiteralPath $KitRoot -File -Recurse -Force |
    Where-Object { $_.FullName -notin @($ManifestPath, $InstallerPath, $InstallerHashPath) } |
    Sort-Object FullName
$ManifestLines = New-Object System.Collections.Generic.List[string]
$ManifestIndex = 0
foreach ($File in $ManifestFiles) {
    $ManifestIndex++
    $RelativePath = $File.FullName.Substring($KitRoot.Length + 1).Replace("\", "/")
    $Hash = (Get-FileHash -LiteralPath $File.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    $ManifestLines.Add("$Hash  $RelativePath")
    if (($ManifestIndex % 5000) -eq 0 -or $ManifestIndex -eq $ManifestFiles.Count) {
        Write-Host "      Hashes: $ManifestIndex/$($ManifestFiles.Count)"
    }
}
[System.IO.File]::WriteAllLines($ManifestPath, $ManifestLines, $Utf8WithoutBom)
$ManifestHash = (Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant()
$Constants = "EXPECTED_MANIFEST_SHA256 = `"$ManifestHash`"`n"
[System.IO.File]::WriteAllText((Join-Path $ConstantsDirectory "kit_build_constants.py"), $Constants, $Utf8WithoutBom)

Write-Host "[10/10] Creando bootstrapper elevado y resumen final..."
Push-Location $RepositoryRoot
try {
    & $PythonExecutable -m PyInstaller --noconfirm --clean --onefile --console --uac-admin --name Instalar_EntornoESP32 --paths $RepositoryRoot --paths $ConstantsDirectory --specpath $BuildRoot --workpath (Join-Path $PyInstallerWork "installer") --distpath $InstallerDist (Join-Path $RepositoryRoot "installer\install_entry.py")
    Assert-LastExitCode "PyInstaller del instalador"
}
finally {
    Pop-Location
}
$Installer = $InstallerPath
Copy-Item -LiteralPath (Join-Path $InstallerDist "Instalar_EntornoESP32.exe") -Destination $Installer -Force
$InstallerHash = (Get-FileHash -LiteralPath $Installer -Algorithm SHA256).Hash.ToLowerInvariant()
[System.IO.File]::WriteAllText((Join-Path $KitRoot "INSTALLER_SHA256.txt"), "$InstallerHash  Instalar_EntornoESP32.exe`n", $Utf8WithoutBom)

$Total = Get-ChildItem -LiteralPath $KitRoot -File -Recurse -Force | Measure-Object -Property Length -Sum
$TotalGiB = [Math]::Round($Total.Sum / 1GB, 3)
Write-Host ""
Write-Host "Kit offline final creado correctamente."
Write-Host "Ruta: $KitRoot"
Write-Host "Archivos: $($Total.Count)"
Write-Host "Tamaño: $TotalGiB GiB ($($Total.Sum) bytes)"
Write-Host "SHA-256 del manifiesto incorporado al instalador: $ManifestHash"
Write-Host "SHA-256 del instalador: $InstallerHash"
Write-Host "La PC destino no necesita Python, Node.js, Git, CMake, Ninja ni Internet."
