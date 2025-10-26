# First convert all PNGs to webps
Write-Host "Converting PNGs to webps..."
Get-ChildItem -Path "./public/images/360" -Filter "*.tga" | ForEach-Object {
    Write-Host "Converting $($_.Name) to webp..."
    $num = [int]($_.BaseName -replace '1152_(\d+)$', '$1')
    $webpPath = "./public/images/360/360_{0:D3}.webp" -f ($num + 1)
    magick convert $_.FullName -quality 90 -alpha off $webpPath
    Remove-Item $_.FullName
}