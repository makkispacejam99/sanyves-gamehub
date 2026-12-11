@echo off
cd /d "%~dp0"
git config user.name "Leonel Rodriguez"
git config user.email "leonel@local"
git add -A
git commit -q -m "San YVES Game Hub: sitio y API de puntajes"
echo ---STATUS---
git status --short
echo ---COUNT---
git ls-files > "%TEMP%\syg-files.txt"
find /c /v "" < "%TEMP%\syg-files.txt"
echo ---PACK---
git count-objects -vH
echo ---LOG---
git log --oneline -2
