# Minh chứng Horizontal Scaling (PowerShell, chạy ở thư mục gốc dự án khi stack đang chạy)
#   powershell -ExecutionPolicy Bypass -File scripts/demo-scaling.ps1
$ErrorActionPreference = 'Stop'
$url = 'http://localhost/api/health'

function Get-Map {
  $map = @{}
  foreach ($c in 'pcstore_api_1', 'pcstore_api_2') {
    $ip = docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $c 2>$null
    if ($ip) { $map["${ip}:3001"] = $c }
  }
  $map
}

function Send-Requests($n) {
  $map = Get-Map
  $count = @{}
  1..$n | ForEach-Object {
    try {
      $r = Invoke-WebRequest $url -UseBasicParsing
      $up = [string]$r.Headers['X-Upstream']
      $name = if ($map.ContainsKey($up)) { $map[$up] } else { $up }
      $count[$name] = 1 + [int]$count[$name]
    } catch { $count['LOI'] = 1 + [int]$count['LOI'] }
  }
  $count.GetEnumerator() | Sort-Object Name | Format-Table @{n='Instance';e={$_.Name}}, @{n='So request';e={$_.Value}} -AutoSize
}

Write-Host "`n[1] Gui 20 request toi $url - ky vong chia deu cho 2 instance" -ForegroundColor Cyan
Send-Requests 20

Write-Host "[2] Dung pcstore_api_1, gui 10 request - ky vong van 200, tat ca do pcstore_api_2 xu ly" -ForegroundColor Cyan
docker stop pcstore_api_1 | Out-Null
Start-Sleep -Seconds 2
Send-Requests 10

Write-Host "[3] Bat lai pcstore_api_1, doi 15 giay, gui 20 request - ky vong chia deu tro lai" -ForegroundColor Cyan
docker start pcstore_api_1 | Out-Null
Start-Sleep -Seconds 15
Send-Requests 20
