$ErrorActionPreference = 'Stop'

$local = Join-Path $PSScriptRoot '.local'
$data = Join-Path $local 'data'
$pidFile = Join-Path $data 'postmaster.pid'

if (Test-Path -LiteralPath $pidFile) {
    try {
        $firstLine = (Get-Content -LiteralPath $pidFile -TotalCount 1).Trim()
        if ($firstLine -match '^\d+$') {
            $pidNum = [int]$firstLine
            if (-not (Get-Process -Id $pidNum -ErrorAction SilentlyContinue)) {
                Write-Host "Removing stale postmaster.pid (PID $pidNum is not running)..."
                Remove-Item -LiteralPath $pidFile -Force
            }
        }
    } catch {
        Write-Warning "Could not check postmaster.pid: $_"
    }
}

& (Join-Path $PSScriptRoot 'start-database.ps1')

Write-Host "Starting Admin & Staff website on http://127.0.0.1:8001 ..."
$adminStartInfo = New-Object System.Diagnostics.ProcessStartInfo
$adminStartInfo.FileName = 'php'
$adminStartInfo.Arguments = 'artisan serve --host=127.0.0.1 --port=8001'
$adminStartInfo.WorkingDirectory = $PSScriptRoot
$adminStartInfo.UseShellExecute = $false
$adminStartInfo.EnvironmentVariables['APP_SITE'] = 'admin'
$adminStartInfo.EnvironmentVariables['SESSION_COOKIE'] = 'spade_admin_session'
$adminStartInfo.EnvironmentVariables['CUSTOMER_APP_URL'] = 'http://127.0.0.1:8000'
$adminProc = [System.Diagnostics.Process]::Start($adminStartInfo)

try {
    Write-Host "Starting Customer website on http://127.0.0.1:8000 ..."
    $env:APP_SITE = 'customer'
    $env:SESSION_COOKIE = 'spade_customer_session'
    php artisan serve --host=127.0.0.1 --port=8000
} finally {
    if ($adminProc -and -not $adminProc.HasExited) {
        Write-Host "Stopping Admin & Staff server..."
        $adminProc.Kill()
    }
}
