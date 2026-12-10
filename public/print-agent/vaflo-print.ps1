<#
  Vaflo Print — kassa kompyuteri uchun chek chop etish yordamchisi (Windows 7/10/11, PowerShell 5+).

  Faqat shu kompyuterda (127.0.0.1:17841) tinglaydi. Vaflo sayti chekni ESC/POS baytlari ko'rinishida
  yuboradi, yordamchi ularni Windows printeriga (masalan Xprinter XP-58 / XP-80, drayver v7.77) RAW
  holda uzatadi. Natijada brauzerning chop etish oynasi chiqmaydi.

  So'rovlarni faqat ruxsat berilgan saytlardan qabul qiladi (-Origins).
  Ishga tushirish:  powershell -ExecutionPolicy Bypass -File vaflo-print.ps1 -Origins "https://vaflo.uz"
#>
param(
  [string]$Origins = "",
  [int]$Port = 17841
)

$ErrorActionPreference = "Stop"
$Version = "1.0.0"
$AllowedOrigins = @($Origins -split "[,; ]+" | Where-Object { $_ } | ForEach-Object { $_.TrimEnd("/").ToLowerInvariant() })

Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public static class VafloRawPrinter {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public class DOCINFO {
    [MarshalAs(UnmanagedType.LPWStr)] public string pDocName;
    [MarshalAs(UnmanagedType.LPWStr)] public string pOutputFile;
    [MarshalAs(UnmanagedType.LPWStr)] public string pDataType;
  }
  [DllImport("winspool.drv", EntryPoint = "OpenPrinterW", SetLastError = true, CharSet = CharSet.Unicode)]
  static extern bool OpenPrinter(string name, out IntPtr h, IntPtr defaults);
  [DllImport("winspool.drv", SetLastError = true)]
  static extern bool ClosePrinter(IntPtr h);
  [DllImport("winspool.drv", EntryPoint = "StartDocPrinterW", SetLastError = true, CharSet = CharSet.Unicode)]
  static extern int StartDocPrinter(IntPtr h, int level, [In] DOCINFO di);
  [DllImport("winspool.drv", SetLastError = true)]
  static extern bool EndDocPrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)]
  static extern bool StartPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)]
  static extern bool EndPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)]
  static extern bool WritePrinter(IntPtr h, byte[] buf, int count, out int written);

  public static void Send(string printer, string job, byte[] data) {
    IntPtr h;
    if (!OpenPrinter(printer, out h, IntPtr.Zero))
      throw new Exception("Printer topilmadi: " + printer + " (xato " + Marshal.GetLastWin32Error() + ")");
    try {
      DOCINFO di = new DOCINFO();
      di.pDocName = job;
      di.pDataType = "RAW";
      if (StartDocPrinter(h, 1, di) == 0) throw new Exception("StartDocPrinter xatosi " + Marshal.GetLastWin32Error());
      try {
        StartPagePrinter(h);
        int written;
        if (!WritePrinter(h, data, data.Length, out written) || written != data.Length)
          throw new Exception("WritePrinter xatosi " + Marshal.GetLastWin32Error());
        EndPagePrinter(h);
      } finally { EndDocPrinter(h); }
    } finally { ClosePrinter(h); }
  }
}
"@

function Get-Printers { @([System.Drawing.Printing.PrinterSettings]::InstalledPrinters) }
function Get-DefaultPrinter { (New-Object System.Drawing.Printing.PrinterSettings).PrinterName }

function Json($obj) { ($obj | ConvertTo-Json -Compress -Depth 4) }

function Write-Response($stream, [int]$status, [string]$body, [string]$origin) {
  $reason = @{ 200 = "OK"; 204 = "No Content"; 400 = "Bad Request"; 403 = "Forbidden"; 404 = "Not Found"; 500 = "Internal Server Error" }[$status]
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)
  $h = "HTTP/1.1 $status $reason`r`n"
  if ($origin) {
    $h += "Access-Control-Allow-Origin: $origin`r`nVary: Origin`r`n"
    $h += "Access-Control-Allow-Methods: GET, POST, OPTIONS`r`nAccess-Control-Allow-Headers: Content-Type`r`n"
    $h += "Access-Control-Allow-Private-Network: true`r`nAccess-Control-Max-Age: 600`r`n"
  }
  $h += "Content-Type: application/json; charset=utf-8`r`nContent-Length: $($bytes.Length)`r`nConnection: close`r`n`r`n"
  $hb = [System.Text.Encoding]::ASCII.GetBytes($h)
  $stream.Write($hb, 0, $hb.Length)
  if ($bytes.Length) { $stream.Write($bytes, 0, $bytes.Length) }
  $stream.Flush()
}

function Read-Request($stream) {
  # Sarlavhalarni o'qish (\r\n\r\n gacha)
  $buf = New-Object System.Collections.Generic.List[byte]
  $one = New-Object byte[] 1
  while ($true) {
    $n = $stream.Read($one, 0, 1)
    if ($n -le 0) { return $null }
    $buf.Add($one[0])
    $c = $buf.Count
    if ($c -ge 4 -and $buf[$c-4] -eq 13 -and $buf[$c-3] -eq 10 -and $buf[$c-2] -eq 13 -and $buf[$c-1] -eq 10) { break }
    if ($c -gt 16384) { return $null }
  }
  $lines = [System.Text.Encoding]::ASCII.GetString($buf.ToArray()) -split "`r`n"
  $parts = $lines[0] -split " "
  $headers = @{}
  foreach ($l in $lines[1..($lines.Count-1)]) {
    $i = $l.IndexOf(":")
    if ($i -gt 0) { $headers[$l.Substring(0, $i).Trim().ToLowerInvariant()] = $l.Substring($i + 1).Trim() }
  }
  $len = 0
  if ($headers["content-length"]) { $len = [int]$headers["content-length"] }
  if ($len -gt 10MB) { throw "Juda katta so'rov" }
  $body = New-Object byte[] $len
  $read = 0
  while ($read -lt $len) {
    $n = $stream.Read($body, $read, $len - $read)
    if ($n -le 0) { break }
    $read += $n
  }
  $path = $parts[1]; $query = @{}
  $q = $path.IndexOf("?")
  if ($q -ge 0) {
    foreach ($kv in $path.Substring($q + 1) -split "&") {
      $p = $kv -split "=", 2
      if ($p[0]) { $query[[Uri]::UnescapeDataString($p[0])] = [Uri]::UnescapeDataString(($p[1] + "").Replace("+", " ")) }
    }
    $path = $path.Substring(0, $q)
  }
  return @{ Method = $parts[0]; Path = $path; Query = $query; Headers = $headers; Body = $body }
}

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
try { $listener.Start() } catch { Write-Host "Port $Port band - yordamchi allaqachon ishlayapti."; exit 0 }
Write-Host "Vaflo Print $Version ishlayapti: http://127.0.0.1:$Port  (ruxsat: $($AllowedOrigins -join ', '))"

while ($true) {
  $client = $listener.AcceptTcpClient()
  try {
    $client.ReceiveTimeout = 10000
    $stream = $client.GetStream()
    $req = Read-Request $stream
    if (-not $req) { continue }
    $origin = $req.Headers["origin"]
    $okOrigin = $origin -and ($AllowedOrigins -contains $origin.TrimEnd("/").ToLowerInvariant())
    if (-not $okOrigin) {
      Write-Response $stream 403 (Json @{ error = "Bu sayt uchun ruxsat yo'q: $origin" }) $null
      continue
    }
    if ($req.Method -eq "OPTIONS") { Write-Response $stream 204 "" $origin; continue }

    switch ("$($req.Method) $($req.Path)") {
      "GET /status" {
        Write-Response $stream 200 (Json @{ ok = $true; version = $Version; printers = @(Get-Printers); defaultPrinter = (Get-DefaultPrinter) }) $origin
      }
      "POST /print" {
        $printer = $req.Query["printer"]
        if (-not $printer) { $printer = Get-DefaultPrinter }
        $job = $req.Query["job"]; if (-not $job) { $job = "Vaflo chek" }
        if ($req.Body.Length -eq 0) { Write-Response $stream 400 (Json @{ error = "Bo'sh chek" }) $origin; break }
        try {
          [VafloRawPrinter]::Send($printer, $job, $req.Body)
          Write-Response $stream 200 (Json @{ ok = $true; printer = $printer }) $origin
        } catch {
          Write-Response $stream 500 (Json @{ error = $_.Exception.Message }) $origin
        }
      }
      default { Write-Response $stream 404 (Json @{ error = "Topilmadi" }) $origin }
    }
  } catch {
    Write-Host "Xato: $($_.Exception.Message)"
  } finally {
    $client.Close()
  }
}
