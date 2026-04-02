$cssPath = "c:/Users/Augusto/Documents/APPS Augusto/checklist-obras/css/styles.css"
$cssContent = Get-Content $cssPath -Raw -Encoding UTF8

# 1. Update Header Base Styles & Sticky Logic
$headerSearch = "(?s)/\* Header \*/\s*\.header \{.*?\}"
$headerReplace = @"
/* Header */
.header {
    background-color: #fff;
    padding: 1.5rem 1rem;
    box-shadow: var(--shadow-sm);
    position: sticky;
    top: 0;
    z-index: 1100;
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.header.scrolled {
    padding: 0.5rem 1rem;
    box-shadow: var(--shadow-md);
    background: rgba(255, 255, 255, 0.98);
    backdrop-filter: blur(10px);
}

.header-content {
    max-width: 1200px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    gap: 1.5rem;
    transition: all 0.4s ease;
}

.logo {
    height: 60px;
    transition: all 0.4s ease;
}

.header.scrolled .logo {
    height: 40px;
}

.header-text {
    flex-grow: 1;
    transition: all 0.4s ease;
}

.header.scrolled .header-text h1 {
    font-size: 1.1rem;
}

.header.scrolled .header-text p {
    display: none;
}
"@
$cssContent = $cssContent -replace $headerSearch, $headerReplace

# 2. Update Sticky Nav Logic
$navSearch = "(?s)/\* ===== NAVEGAÇÃO STICKY PREMIUM ===== \*/\s*\.module-nav \{.*?\}"
$navReplace = @"
/* ===== NAVEGAÇÃO STICKY PREMIUM ===== */
.module-nav {
    position: sticky;
    top: 92px; /* Height approx */
    z-index: 1000;
    background: rgba(255, 255, 255, 0.8);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border-bottom: 1px solid rgba(0, 0, 0, 0.05);
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.header.scrolled + .module-nav {
    top: 61px; /* Height compact approx */
    background: rgba(255, 255, 255, 0.95);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}
"@
$cssContent = $cssContent -replace $navSearch, $navReplace

Set-Content $cssPath -Value $cssContent -Encoding UTF8
