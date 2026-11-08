$ErrorActionPreference = 'Stop'

$local = Join-Path $PSScriptRoot '.local'
$data = Join-Path $local 'data'
$pgCtl = Join-Path $local 'postgresql/bin/pg_ctl.exe'
if (!(Test-Path -LiteralPath $pgCtl) -or !(Test-Path -LiteralPath (Join-Path $data 'PG_VERSION'))) {
    throw 'The workspace PostgreSQL instance has not been initialized. See README.md for PostgreSQL setup.'
}

& $pgCtl -D $data status
if ($LASTEXITCODE -eq 0) {
    exit 0
}

& $pgCtl -D $data -l (Join-Path $local 'postgres.log') -w start
exit $LASTEXITCODE
