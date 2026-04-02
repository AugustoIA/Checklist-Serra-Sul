$file = "c:\Users\Augusto\Documents\APPS Augusto\checklist-obras\js\dashboard-module.js"
# Read with proper UTF-8 encoding
$bytes = [System.IO.File]::ReadAllBytes($file)
# Check for BOM
if ($bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
    $content = [System.Text.Encoding]::UTF8.GetString($bytes, 3, $bytes.Length - 3)
    Write-Host "File has BOM"
}
else {
    $content = [System.Text.Encoding]::UTF8.GetString($bytes)
    Write-Host "File has no BOM"
}

# Fix the corrupted characters
$content = $content.Replace('NÂº Checklist', [char]0x004E + [char]0x00BA + ' Checklist')
$content = $content.Replace('NÂ° Checklist', [char]0x004E + [char]0x00B0 + ' Checklist')
$content = $content.Replace('LocalizaÃ§Ã£o', 'Localiza' + [char]0x00E7 + [char]0x00E3 + 'o')
$content = $content.Replace('EndereÃ§o', 'Endere' + [char]0x00E7 + 'o')
$content = $content.Replace('InspeÃ§Ã£o', 'Inspe' + [char]0x00E7 + [char]0x00E3 + 'o')

# Write back as UTF-8 without BOM
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($file, $content, $utf8NoBom)
Write-Host "SUCCESS: Fixed encoding issues!"
