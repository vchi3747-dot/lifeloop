$path = "D:\LifeInLoop\lifeloop\src\routes\index.tsx"
$content = [System.IO.File]::ReadAllText($path)

$old = @"
                                    {subRows.length === 0 && !catRow && (
                                      <p className="px-1 py-2 text-[0.65rem] text-muted-foreground text-center">No budgets in this category</p>
                                    )}
                                  </div>
"@

$new = @"
                                    {subRows.length === 0 && !catRow && (
                                      <p className="px-1 py-2 text-[0.65rem] text-muted-foreground text-center">No budgets in this category</p>
                                    )}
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
                                            <span className={`tabular-nums font-semibold shrink-0 ml-2 ${e.isIncome ? "text-emerald-500" : "text-destructive"}`}>{e.isIncome ? "+" : "−"}{cur}{e.amount.toFixed(2)}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
"@

$result = $content -replace [regex]::Escape($old), $new

if ($result -eq $content) {
    Write-Host "No replacement was made - old string not found"
    exit 1
}

[System.IO.File]::WriteAllText($path, $result)
Write-Host "Replacement successful!"
