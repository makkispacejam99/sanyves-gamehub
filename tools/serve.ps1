[CmdletBinding()]
param(
  [int]$Port = 8080,
  [string]$Root,
  [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"

$rootPath = if ($Root) {
  (Resolve-Path -LiteralPath $Root).ProviderPath
} else {
  Split-Path -Parent $PSScriptRoot
}

if (-not (Test-Path -LiteralPath $rootPath -PathType Container)) {
  throw "No se encontro la carpeta raiz: $rootPath"
}

$rootPath = [System.IO.Path]::GetFullPath($rootPath).TrimEnd([System.IO.Path]::DirectorySeparatorChar)
$rootPrefix = $rootPath + [System.IO.Path]::DirectorySeparatorChar
$url = "http://localhost:$Port/"
$compare = [System.StringComparison]::OrdinalIgnoreCase

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".htm" = "text/html; charset=utf-8"
  ".css" = "text/css; charset=utf-8"
  ".js" = "text/javascript; charset=utf-8"
  ".mjs" = "text/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".webmanifest" = "application/manifest+json; charset=utf-8"
  ".svg" = "image/svg+xml"
  ".png" = "image/png"
  ".jpg" = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".gif" = "image/gif"
  ".webp" = "image/webp"
  ".avif" = "image/avif"
  ".ico" = "image/x-icon"
  ".wav" = "audio/wav"
  ".mp3" = "audio/mpeg"
  ".ogg" = "audio/ogg"
  ".oga" = "audio/ogg"
  ".m4a" = "audio/mp4"
  ".mp4" = "video/mp4"
  ".webm" = "video/webm"
  ".woff" = "font/woff"
  ".woff2" = "font/woff2"
  ".ttf" = "font/ttf"
  ".otf" = "font/otf"
  ".txt" = "text/plain; charset=utf-8"
  ".xml" = "application/xml; charset=utf-8"
  ".pdf" = "application/pdf"
}

function Write-TextResponse {
  param(
    [System.Net.HttpListenerContext]$Context,
    [int]$StatusCode,
    [string]$Text
  )

  $bytes = [System.Text.Encoding]::UTF8.GetBytes($Text)
  $response = $Context.Response
  $response.StatusCode = $StatusCode
  $response.ContentType = "text/plain; charset=utf-8"
  $response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
  $response.Headers["X-Content-Type-Options"] = "nosniff"
  $response.ContentLength64 = $bytes.Length

  if ($Context.Request.HttpMethod -ne "HEAD") {
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
  }

  $response.OutputStream.Close()
}

$listener = [System.Net.HttpListener]::new()
$listener.IgnoreWriteExceptions = $true
$listener.Prefixes.Add($url)

try {
  $listener.Start()
} catch {
  Write-Error "No se pudo iniciar el servidor en $url. Comprueba si el puerto $Port esta en uso."
  exit 1
}

Write-Host ""
Write-Host "  San YVES | Game Hub" -ForegroundColor Green
Write-Host "  Servidor local: $url" -ForegroundColor Cyan
Write-Host "  Raiz: $rootPath"
Write-Host "  Ctrl+C para detener."
Write-Host ""

if (-not $NoBrowser) {
  try {
    Start-Process $url
  } catch {
    Write-Host "  Abre $url manualmente en el navegador." -ForegroundColor Yellow
  }
}

try {
  while ($listener.IsListening) {
    $pending = $listener.GetContextAsync()
    while (-not $pending.Wait(250)) { }

    $context = $pending.GetAwaiter().GetResult()
    $request = $context.Request
    $response = $context.Response
    $headOnly = $request.HttpMethod -eq "HEAD"

    try {
      if ($request.HttpMethod -ne "GET" -and $request.HttpMethod -ne "HEAD") {
        $response.Headers["Allow"] = "GET, HEAD"
        Write-TextResponse -Context $context -StatusCode 405 -Text "Metodo no permitido."
        continue
      }

      $decodedPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath)
      $relativePath = $decodedPath.TrimStart("/") -replace "/", [System.IO.Path]::DirectorySeparatorChar

      if ([string]::IsNullOrWhiteSpace($relativePath)) {
        $relativePath = "index.html"
      }

      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $rootPath $relativePath))

      if (-not ($fullPath.Equals($rootPath, $compare) -or $fullPath.StartsWith($rootPrefix, $compare))) {
        Write-TextResponse -Context $context -StatusCode 403 -Text "Acceso denegado."
        continue
      }

      if ([System.IO.Directory]::Exists($fullPath)) {
        $fullPath = Join-Path $fullPath "index.html"
      }

      if (-not [System.IO.File]::Exists($fullPath)) {
        Write-TextResponse -Context $context -StatusCode 404 -Text "No encontrado."
        continue
      }

      $extension = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $contentType = $mimeTypes[$extension]
      if (-not $contentType) {
        $contentType = "application/octet-stream"
      }

      $file = [System.IO.FileInfo]::new($fullPath)
      $response.StatusCode = 200
      $response.ContentType = $contentType
      $response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
      $response.Headers["X-Content-Type-Options"] = "nosniff"
      $response.ContentLength64 = $file.Length

      if (-not $headOnly) {
        $stream = [System.IO.File]::OpenRead($fullPath)
        try {
          $stream.CopyTo($response.OutputStream)
        } finally {
          $stream.Dispose()
        }
      }

      $response.OutputStream.Close()
    } catch {
      try {
        Write-TextResponse -Context $context -StatusCode 500 -Text "Error interno del servidor."
      } catch {
      }
    }
  }
} catch [System.Management.Automation.PipelineStoppedException] {
} catch [System.Net.HttpListenerException] {
} catch {
  if ($listener.IsListening) {
    Write-Error $_
  }
} finally {
  if ($listener.IsListening) {
    $listener.Stop()
  }
  $listener.Close()
}