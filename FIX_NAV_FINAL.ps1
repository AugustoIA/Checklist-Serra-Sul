$cssPath = "c:/Users/Augusto/Documents/APPS Augusto/checklist-obras/css/styles.css"
$cssContent = Get-Content $cssPath -Raw

# 1. Remove ALL pseudo-elements that might be causing the double strip
$cssContent = $cssContent -replace "(?s)\.module-btn::(?:before|after)\s*\{.*?\}", ""

# 2. Cleanup existing active state border transitions
$cssContent = $cssContent -replace "(?s)\.module-btn\.active\s*\{.*?\}", ""

# 3. Cleanup ALL module-nav blocks to avoid conflicts
$cssContent = $cssContent -replace "(?s)\.module-nav\s*\{.*?\}", ""

# 4. Inject Unified Premium Navigation Logic (Coordinated Sticky)
$navLogic = @"
/* ===== UNIFIED PREMIUM NAVIGATION & STICKY LOGIC ===== */
.module-nav {
    display: flex;
    gap: 0;
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 1.5rem;
    background: white;
    position: sticky;
    top: 92px; /* Standard Header Height */
    z-index: 1000;
    border-bottom: 1px solid rgba(0, 0, 0, 0.05);
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.header.scrolled + .module-nav {
    top: 61px; /* Compact Header Height */
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
}

.module-btn {
    flex: 1;
    padding: 1rem 1.2rem;
    border: none;
    background: #f8f9fa;
    color: var(--text-secondary);
    font-size: 0.95rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    position: relative;
    border-bottom: 3px solid transparent;
}

.module-btn:hover {
    background: #f1f3f5;
    color: var(--primary-color);
}

.module-btn.active {
    background: white;
    color: var(--primary-color);
    border-bottom: 3px solid var(--primary-color);
}

/* Remove any legacy decoration */
.module-btn::after, .module-btn::before {
    display: none !important;
    content: none !important;
}
"@

# Insert before OS Section to be safe or at the end
$cssContent = $cssContent + "`n`n" + $navLogic

Set-Content $cssPath -Value $cssContent -Encoding UTF8
