Add-Type -AssemblyName System.Drawing
$destination = Join-Path $PSScriptRoot '..\mobile\assets\tripora-icon.png'
$canvas = New-Object System.Drawing.Bitmap 1024,1024
$graphics = [System.Drawing.Graphics]::FromImage($canvas)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#244C3B'))
$cream = New-Object System.Drawing.Pen ([System.Drawing.ColorTranslator]::FromHtml('#F5F0E3')),44
$cream.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
$gold = New-Object System.Drawing.Pen ([System.Drawing.ColorTranslator]::FromHtml('#E8C58A')),52
$gold.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$gold.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$gold.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
$graphics.DrawRectangle($cream,286,345,452,424)
$graphics.DrawArc($cream,402,226,220,220,180,180)
$graphics.DrawLine($cream,402,336,402,345)
$graphics.DrawLine($cream,622,336,622,345)
$points = [System.Drawing.Point[]]@([System.Drawing.Point]::new(399,548),[System.Drawing.Point]::new(487,634),[System.Drawing.Point]::new(646,468))
$graphics.DrawLines($gold,$points)
$canvas.Save($destination,[System.Drawing.Imaging.ImageFormat]::Png)
$cream.Dispose()
$gold.Dispose()
$graphics.Dispose()
$canvas.Dispose()
