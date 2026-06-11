param([string]$FilePath)

if (-not $FilePath) {
    $FilePath = "D:\LifeInLoop\lifeloop\src\routes\index.tsx"
}

$content = [System.IO.File]::ReadAllText($FilePath)

$old = "                                  </CollapsibleContent>"

# Check if the replacement has already been applied
if ($content.Contains("Category expenses for current period")) {
    Write-Host "Already applied - skipping"
    exit 0
}

# Find the LAST occurrence of </CollapsibleContent> before the emi section
# This is in the budget section where categories have CollapsibleContent
$searchFrom = $content.IndexOf('moneySection === "budget"')
if ($searchFrom -lt 0) {
    Write-Host "Budget section not found"
    exit 1
}

$searchTo = $content.IndexOf('moneySection === "emi"')
if ($searchTo -lt 0) {
    Write-Host "EMI section not found"
    exit 1
}

# Find the section within budget that has CollapsibleContent with subRows
$section = $content.Substring($searchFrom, $searchTo - $searchFrom)

# Find all CollapsibleContent tags in this section
$lastIdx = $section.LastIndexOf("</CollapsibleContent>")
if ($lastIdx -lt 0) {
    Write-Host "No CollapsibleContent found in budget section"
    exit 1
}

# Find the one that has "No budgets in this category" before it
$noBudgetsIdx = $section.LastIndexOf("No budgets in this category")
if ($noBudgetsIdx -lt 0) {
    Write-Host "No 'No budgets' text found"
    # Try a simpler approach - find subRows section
    $subRowsIdx = $section.IndexOf("subRows.length === 0 && !catRow")
    if ($subRowsIdx -lt 0) {
        Write-Host "No subRows pattern found"
        exit 1
    }
    # Replace from that point to the next </CollapsibleContent>
    $divEndIdx = $section.IndexOf("</div>", $subRowsIdx)
    $collapsibleEndIdx = $section.IndexOf("</CollapsibleContent>", $divEndIdx)
    
    $before = $section.Substring(0, $subRowsIdx)
    $after = $section.Substring($collapsibleEndIdx)
    
    $newSection = $before + @"
                                {/* Category expenses for current period */}
                                {(() => {
                                  const now = new Date();
                                  const curYear = now.getFullYear();
                                  const curMonth = now.getMonth();
                                  const catExpenses = expenses.filter((e: any) => {
                                    if (e.category !== cat) return false;
                                    if (!e.spentOn) return false;
                                    const d = new Date(e.spentOn);
                                    if (isYear) return d.getFullYear() === curYear;
                                    return d.getFullYear() === curYear && d.getMonth() === curMonth;
                                  });
                                  if (catExpenses.length === 0) return null;
                                  return (
                                    <div className="mt-2 border-t border-border/30 pt-2">
                                      <p className="mb-1.5 px-1 text-[0.55rem] font-semibold uppercase tracking-widest text-muted-foreground">{isYear ? "Yearly expenses" : "Monthly expenses"} · {catExpenses.length} item{catExpenses.length !== 1 ? "s" : ""}</p>
                                      <div className="space-y-1">
                                        {catExpenses.map((e: any) => (
                                          <div key={e.id} className="flex items-center justify-between rounded-md border border-border/40 bg-background/20 px-2 py-1 text-xs">
                                            <div className="flex items-center gap-2 min-w-0">
                                              <span className="tabular-nums text-muted-foreground shrink-0">{new Date(e.spentOn).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}</span>
                                              <span className="truncate text-panel-foreground font-medium">{e.itemName || "Expense"}</span>
                                              {e.subcategory && <span className="text-[0.55rem] text-muted-foreground hidden sm:inline"> · {e.subcategory}</span>}
                                            </div>
                                            <span className={'tabular-nums font-semibold shrink-0 ml-2 ' + (e.isIncome ? "text-emerald-500" : "text-destructive")}>{e.isIncome ? "+" : "\u2212"}{cur}{e.amount.toFixed(2)}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                            " + $after
    
    $newContent = $content.Substring(0, $searchFrom) + $newSection + $content.Substring($searchTo)
    [System.IO.File]::WriteAllText($FilePath, $newContent)
    Write-Host "Applied replacement (fallback method)"
    exit 0
}

# Find the </div> after "No budgets"
$divAfterNoBudgets = $section.IndexOf("</div>", $noBudgetsIdx)
$collapsibleAfterDiv = $section.IndexOf("</CollapsibleContent>", $divAfterNoBudgets)

$beforeMatch = $section.Substring(0, $divAfterNoBudgets + 6)  # include the </div>
$afterMatch = $section.Substring($collapsibleAfterDiv)

$replacement = @"

                                {/* Category expenses for current period */}
                                {(() => {
                                  const now = new Date();
                                  const curYear = now.getFullYear();
                                  const curMonth = now.getMonth();
                                  const catExpenses = expenses.filter((e: any) => {
                                    if (e.category !== cat) return false;
                                    if (!e.spentOn) return false;
                                    const d = new Date(e.spentOn);
                                    if (isYear) return d.getFullYear() === curYear;
                                    return d.getFullYear() === curYear && d.getMonth() === curMonth;
                                  });
                                  if (catExpenses.length === 0) return null;
                                  return (
                                    <div className="mt-2 border-t border-border/30 pt-2">
                                      <p className="mb-1.5 px-1 text-[0.55rem] font-semibold uppercase tracking-widest text-muted-foreground">{isYear ? "Yearly expenses" : "Monthly expenses"} · {catExpenses.length} item{catExpenses.length !== 1 ? "s" : ""}</p>
                                      <div className="space-y-1">
                                        {catExpenses.map((e: any) => (
                                          <div key={e.id} className="flex items-center justify-between rounded-md border border-border/40 bg-background/20 px-2 py-1 text-xs">
                                            <div className="flex items-center gap-2 min-w-0">
                                              <span className="tabular-nums text-muted-foreground shrink-0">{new Date(e.spentOn).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}</span>
                                              <span className="truncate text-panel-foreground font-medium">{e.itemName || "Expense"}</span>
                                              {e.subcategory && <span className="text-[0.55rem] text-muted-foreground hidden sm:inline"> · {e.subcategory}</span>}
                                            </div>
                                            <span className={'tabular-nums font-semibold shrink-0 ml-2 ' + (e.isIncome ? "text-emerald-500" : "text-destructive")}>{e.isIncome ? "+" : "\u2212"}{cur}{e.amount.toFixed(2)}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                            " + $afterMatch

$newSection2 = $beforeMatch + $replacement
$newContent2 = $content.Substring(0, $searchFrom) + $newSection2 + $content.Substring($searchTo)
[System.IO.File]::WriteAllText($FilePath, $newContent2)
Write-Host "Applied replacement successfully"
