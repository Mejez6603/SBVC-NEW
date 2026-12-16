# Makes the fingerprint of the SBVC admin key (the key that can save any online preaching lesson).
# Nothing is saved or sent: you type the key, it shows the fingerprint and copies it to the clipboard.
# Paste the fingerprint in the Firebase console (project sbvc-new) > Firestore Database > Data:
#   collection  adminKeys  >  document  master  >  field  hash  (type: string)
# To change the key later, run this again and replace that field. Delete the document to turn the admin key off.
# Never write the key itself into a file of this project: the repository is public.

function Read-Key([string]$prompt) {
  $secure = Read-Host -Prompt $prompt -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { $text = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
  # the website ignores capital letters, spaces and punctuation (cleanCode in js/lessons.js)
  return ($text.ToUpperInvariant() -replace '[^A-Z0-9]', '')
}

$key = Read-Key 'Type the admin key (it stays hidden)'
if ($key.Length -lt 12) { Write-Host 'Too short: use at least 12 letters or numbers. Nothing was made.'; return }
if ($key.Length -gt 100) { Write-Host 'Too long: the website box takes up to 100 characters.'; return }
if ($key -cne (Read-Key 'Type it again')) { Write-Host 'The two did not match. Run this again.'; return }

$sha = [Security.Cryptography.SHA256]::Create()
$hash = -join ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($key)) | ForEach-Object { $_.ToString('x2') })
Write-Host ''
Write-Host "Fingerprint: $hash"
try { Set-Clipboard -Value $hash; Write-Host '(copied to the clipboard)' } catch {}
