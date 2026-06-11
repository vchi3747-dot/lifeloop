import { readFileSync, writeFileSync } from "fs";
const path = "D:\\LifeInLoop\\lifeloop\\src\\routes\\index.tsx";
let content = readFileSync(path, "utf8");

// Check if already applied
if (content.includes("Category expenses for current period")) {
  console.log("Already applied - skipping");
  process.exit(0);
}

// Find the budget section boundaries
const budgetSectionStart = content.indexOf('moneySection === "budget"');
const budgetSectionEnd = content.indexOf('moneySection === "emi"');
if (budgetSectionStart < 0 || budgetSectionEnd < 0) {
  console.log("Budget or EMI section not found");
  process.exit(1);
}

const section = content.slice(budgetSectionStart, budgetSectionEnd);

// Find "No budgets in this category" pattern - the last occurrence in budget section
const noBudgetsIdx = section.lastIndexOf("No budgets in this category");
if (noBudgetsIdx < 0) {
  console.log("No 'No budgets' text found");
  process.exit(1);
}

// Find the </div> right after the "No budgets" paragraph
const divAfterNoBudgets = section.indexOf("</div>", noBudgetsIdx);
// Find the next </CollapsibleContent> after that div
const collapsibleEndIdx = section.indexOf("</CollapsibleContent>", divAfterNoBudgets);

if (divAfterNoBudgets < 0 || collapsibleEndIdx < 0) {
  console.log("Could not find closing tags around No budgets text");
  process.exit(1);
}

// The text BEFORE the </div> (which closes the "No budgets" block)
const beforeMatch = section.slice(0, divAfterNoBudgets + 6); // include </div>
const afterMatch = section.slice(collapsibleEndIdx);

const newBlock = `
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
                                            <span className={'tabular-nums font-semibold shrink-0 ml-2 ' + (e.isIncome ? "text-emerald-500" : "text-destructive")}>{e.isIncome ? "+" : "\\u2212"}{cur}{e.amount.toFixed(2)}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                            ` + afterMatch;

const newSection = beforeMatch + newBlock;
const newContent = content.slice(0, budgetSectionStart) + newSection + content.slice(budgetSectionEnd);

writeFileSync(path, newContent, "utf8");
console.log("Applied category expenses view successfully");
