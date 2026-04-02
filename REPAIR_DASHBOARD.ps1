$jsPath = "c:/Users/Augusto/Documents/APPS Augusto/checklist-obras/js/dashboard-module.js"
$cssPath = "c:/Users/Augusto/Documents/APPS Augusto/checklist-obras/css/styles.css"
$htmlPath = "c:/Users/Augusto/Documents/APPS Augusto/checklist-obras/index.html"

# 1. Fix dashboard-module.js Emojis & Encoding
$jsContent = Get-Content $jsPath -Raw -Encoding UTF8
$jsContent = $jsContent -replace "key:\s*'desocupado',\s*label:\s*'Desocupado',\s*emoji:\s*'.*?'", "key: 'desocupado', label: 'Desocupado', emoji: '🔴'"
$jsContent = $jsContent -replace "key:\s*'ocupado',\s*label:\s*'Ocupado',\s*emoji:\s*'.*?'", "key: 'ocupado', label: 'Ocupado', emoji: '🟢'"
Set-Content $jsPath -Value $jsContent -Encoding UTF8

# 2. Fix index.html Legend
$htmlContent = Get-Content $htmlPath -Raw -Encoding UTF8
$htmlContent = $htmlContent -replace '<span class="dot vermelho"></span> Ocupado', '<span class="dot verde"></span> Ocupado'
$htmlContent = $htmlContent -replace '<span class="dot verde"></span> Desocupado', '<span class="dot vermelho"></span> Desocupado'
Set-Content $htmlPath -Value $htmlContent -Encoding UTF8

# 3. Fix styles.css (Cleanup duplication and fix colors)
# We will target the end of the file where the "bagunça" happened.
$cssLines = Get-Content $cssPath -Encoding UTF8
# Find the first occurrence of NAVEGAÇÃO and keep only code up to that part, then re-append correct version.
$navIndex = [array]::FindIndex($cssLines, [Predicate[string]]{ $args[0] -like "*NAVEGAC**" -or $args[0] -like "*NAVEGAÇÃO*" })
if ($navIndex -gt 0) {
    $cleanCss = $cssLines[0..($navIndex-1)]
} else {
    $cleanCss = $cssLines
}

$suffix = @"

/* ===== NAVEGAÇÃO STICKY PREMIUM ===== */
.module-nav {
    position: sticky;
    top: 0;
    z-index: 1000;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border-bottom: 1px solid rgba(0, 0, 0, 0.05);
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.module-nav.scrolled {
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.module-btn.active::before {
    content: '';
    position: absolute;
    bottom: 0;
    left: 10%;
    width: 80%;
    height: 3px;
    background: var(--primary-color);
}

/* Cores de Casas - Ocupado=Verde, Desocupado=Vermelho */
.house-ocupado, .dot.verde { color: #28a745 !important; background-color: #28a745 !important; }
.house-vago, .dot.vermelho { color: #dc3545 !important; background-color: #dc3545 !important; }

/* Amostragem Geral cards */
.sampling-card {
    background: white;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.05);
    margin-bottom: 20px;
    overflow: hidden;
}
"@

$finalCss = ($cleanCss -join "`r`n") + "`r`n" + $suffix
Set-Content $cssPath -Value $finalCss -Encoding UTF8
