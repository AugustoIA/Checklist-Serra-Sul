# Script para atualizar a pasta 'dist' com a versao de producao do sistema
# Autor: Antigravity AI
# Data: 02/04/2026

Write-Host "Iniciando processo de build e atualizacao da pasta dist..."

# 1. Entrar na pasta frontend
$FrontendPath = Join-Path $PSScriptRoot "frontend"
if (-Not (Test-Path $FrontendPath)) {
    Write-Host "Erro: Pasta 'frontend' nao encontrada!"
    exit 1
}

Push-Location $FrontendPath

# 2. Executar o build do Next.js
Write-Host "Gerando build estatico (next build)..."
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "Erro: Falha ao executar o build do Next.js!"
    Pop-Location
    exit 1
}

Pop-Location

# 3. Preparar a pasta dist
$DistPath = Join-Path $PSScriptRoot "dist"
$OutPath = Join-Path $FrontendPath "out"

Write-Host "Limpando pasta dist antiga..."
if (Test-Path $DistPath) {
    Remove-Item -Path $DistPath -Recurse -Force
}
New-Item -ItemType Directory -Path $DistPath

# 4. Sincronizar arquivos para a pasta dist
Write-Host "Copiando arquivos do build para dist..."
Copy-Item -Path "$OutPath\*" -Destination $DistPath -Recurse -Force

Write-Host "Pasta 'dist' atualizada com sucesso!"
Write-Host "Pronto para subir para o Netlify."
