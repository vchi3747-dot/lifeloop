param($filePath)
$content = [System.IO.File]::ReadAllText($filePath)

# Replace opening line
$oldOpen = "          {activeTab === ""calendar"" &&" + [Environment]::NewLine + "            (() => {"
$newOpen = "          {activeTab === ""calendar"" && (" + [Environment]::NewLine + "            <div className={`${tabSlideClass}`}>" + [Environment]::NewLine + "              {(() => {"

# Replace closing line  
$oldClose = "            })()}" + [Environment]::NewLine + "        </div>"
$newClose = "            })()}" + [Environment]::NewLine + "            </div>" + [Environment]::NewLine + "          )}" + [Environment]::NewLine + "        </div>"

$content = $content.Replace($oldOpen, $newOpen)
$content = $content.Replace($oldClose, $newClose)

[System.IO.File]::WriteAllText($filePath, $content)
Write-Host "Replacement complete"
