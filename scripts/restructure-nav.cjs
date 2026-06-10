const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "..", "src", "routes", "index.tsx");
let c = fs.readFileSync(filePath, "utf8");
let original = c;

// 1. Add new imports after CalendarPanel import
c = c.replace(
  'import { CalendarPanel, type CalEvent } from "@/components/CalendarPanel";',
  [
    'import { CalendarPanel, type CalEvent } from "@/components/CalendarPanel";',
    'import { HomePanel } from "@/components/HomePanel";',
    'import { LifePanel } from "@/components/LifePanel";',
    'import { ProfilePanel } from "@/components/ProfilePanel";',
  ].join("\n")
);

// 2. Replace TabId type definition and tabs array
const oldTabsDef = [
  'type TabId = "timeline" | "tasks" | "reminders" | "wishlist" | "money" | "calendar" | "chat";',
  "",
  "const tabs: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [",
  '  { id: "timeline", label: "Timeline", icon: LayoutDashboard },',
  '  { id: "chat", label: "Chat", icon: MessageCircle },',
  '  { id: "tasks", label: "Tasks", icon: ListChecks },',
  '  { id: "reminders", label: "Reminders", icon: AlarmClock },',
  '  { id: "wishlist", label: "Wishlist", icon: Heart },',
  '  { id: "money", label: "Money", icon: Wallet },',
  '  { id: "calendar", label: "Calendar", icon: CalendarDays },',
  "];",
].join("\n");

const newTabsDef = [
  'type TabId = "home" | "chat" | "life" | "money" | "profile";',
  "",
  "const tabs: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [",
  '  { id: "home", label: "Home", icon: LayoutDashboard },',
  '  { id: "chat", label: "Chat", icon: MessageCircle },',
  '  { id: "life", label: "Life", icon: Heart },',
  '  { id: "money", label: "Money", icon: Wallet },',
  '  { id: "profile", label: "Profile", icon: User },',
  "];",
].join("\n");

if (c.includes(oldTabsDef)) {
  c = c.replace(oldTabsDef, newTabsDef);
} else {
  console.log("WARN: Could not find old tabs definition. Check if already replaced.");
}

// 3. Change initial activeTab
c = c.replace(
  'const [activeTab, setActiveTab] = useState<TabId>("timeline");',
  'const [activeTab, setActiveTab] = useState<TabId>("home");'
);

// 4. Find and replace the content section
const contentStart = '          {activeTab === "chat" && (';
const contentStartIdx = c.indexOf(contentStart);

// Find the closing </div> after the calendar section
const afterCalendarMarker = '        </div>\n      </section>\n\n      <nav';
const afterCalendarIdx = c.indexOf(afterCalendarMarker);

if (contentStartIdx === -1 || afterCalendarIdx === -1) {
  console.log("contentStartIdx:", contentStartIdx);
  console.log("afterCalendarIdx:", afterCalendarIdx);
  console.error("Could not find content section boundaries");
  process.exit(1);
}

// Build the new content using template string that won't conflict
const homeSection = [
  '          {activeTab === "home" && (',
  "            <HomePanel",
  "              myName={myName}",
  "              partnerName={partnerName}",
  "              coupleId={coupleId}",
  "              myId={auth.user?.id}",
  "              streak={(() => {",
  "                if (!me?.couple?.created_at) return 1;",
  '                const d = new Date(me.couple.created_at);',
  "                const now = new Date();",
  "                return Math.max(1, Math.round((now.getTime() - d.getTime()) / 86400000));",
  "              })()}",
  '              onOpenAddTask={() => setTaskDialogOpen(true)}',
  '              onOpenAddReminder={() => setReminderDialogOpen(true)}',
  '              onOpenAddWish={() => setWishDialogOpen(true)}',
  '              onOpenAddExpense={() => setExpenseDialogOpen(true)}',
  '              onNavigate={(tab) => setActiveTab(tab as TabId)}',
  "            />",
  "          )}",
  "",
  '          {activeTab === "chat" && (',
  "            <ChatPanel",
  "              myId={auth.user?.id}",
  "              myName={myName}",
  "              partnerName={partnerName}",
  "              coupleId={me?.couple?.id}",
  '              active={me?.couple?.status === "active"}',
  "              myStatus={me?.profile?.chat_status ?? null}",
  "              partnerStatus={(me?.partner as any)?.chat_status ?? null}",
  "            />",
  "          )}",
  "",
  '          {activeTab === "life" && (',
  "            <LifePanel",
  "              myName={myName}",
  "              partnerName={partnerName}",
  "              coupleId={coupleId}",
  "              myId={auth.user?.id}",
  "              cur={cur}",
  "              tasks={tasks}",
  "              wishes={wishes}",
  "              reminders={reminders}",
  "              emis={emis}",
  "              bills={bills}",
  "              onToggleTask={toggleTaskDone}",
  "              onDeleteTask={deleteTask}",
  "              onToggleReminder={toggleReminderDone}",
  "              onDeleteReminder={deleteReminder}",
  "              onToggleWish={toggleWishDone}",
  "              onDeleteWish={deleteWish}",
  "              onToggleWishFinances={toggleWishFinances}",
  "              onUpdateWishSaved={updateWishSaved}",
  "              onOpenAddTask={() => {",
  "                setPrefillDate(null);",
  "                setTaskDialogOpen(true);",
  "              }}",
  "              onOpenAddReminder={() => {",
  "                setPrefillDate(null);",
  "                setReminderDialogOpen(true);",
  "              }}",
  '              onOpenAddWish={() => setWishDialogOpen(true)}',
  "              onOpenAddTaskWithDate={(date) => {",
  "                setPrefillDate(date);",
  "                setTaskDialogOpen(true);",
  "              }}",
  "              onOpenAddReminderWithDate={(date) => {",
  "                setPrefillDate(date);",
  "                setReminderDialogOpen(true);",
  "              }}",
  "            />",
  "          )}",
  "",
].join("\n");

const moneySectionEnd = '          })()}\n            </div>\n          </section>)}';

// Build the money and profile sections
const profileSection = '\n          {activeTab === "profile" && (\n            <ProfilePanel />\n          )}';

// We need to find where the money section ends and insert the profile section after it
// But also need to keep the money section intact (it's already in the file)

// The approach: replace everything from contentStart to afterCalendarMarker
// with the new content + the existing money section + profile section

// First, let's get the EXISTING money section from the file
const moneyStart = c.indexOf('          {activeTab === "money" &&');
const moneySectionFull = moneyStart > contentStartIdx 
  ? c.slice(moneyStart, afterCalendarIdx)
  : "";

const newContent = homeSection + moneySectionFull + profileSection;

// Replace the old content with new content
c = c.slice(0, contentStartIdx) + newContent + c.slice(afterCalendarIdx);

// 5. Update NotificationsPanel entityToTab
const oldEntityToTab = [
  '    if (e === "task") return "tasks";',
  '    if (e === "wish") return "wishlist";',
  '    if (e === "reminder") return "reminders";',
  '    if (e === "message") return "chat";',
  '    return "timeline";',
].join("\n");
const newEntityToTab = [
  '    if (e === "task") return "life";',
  '    if (e === "wish") return "life";',
  '    if (e === "reminder") return "life";',
  '    if (e === "message") return "chat";',
  '    return "home";',
].join("\n");

if (c.includes(oldEntityToTab)) {
  c = c.replace(oldEntityToTab, newEntityToTab);
} else {
  console.log("WARN: Could not find old entityToTab mapping.");
}

// 6. Update the upcomingReminders onNavigate
c = c.replace(
  'onNavigate("reminders")',
  'onNavigate("life")'
);

// 7. Change MoneySection "bills" to "split" label
c = c.replace(
  '                  { id: "bills", label: "Bills" },',
  '                  { id: "bills", label: "Split" },'
);

// 8. Remove unused imports
c = c.replace(
  'import { Checkbox } from "@/components/ui/checkbox";\n',
  ""
);
c = c.replace(
  'import { TimelinePanel } from "@/components/TimelinePanel";\n',
  ""
);
c = c.replace(
  'import { CalendarPanel, type CalEvent } from "@/components/CalendarPanel";\n',
  ""
);

// Verify changes
const fileSize = c.length;
console.log(`File size: ${fileSize} chars`);
console.log(`Changes made: ${original !== c ? "Yes" : "No"}`);

if (c.includes("CalendarPanel") || c.includes("TimelinePanel")) {
  console.log("NOTE: Some CalendarPanel/TimelinePanel references may remain in helper functions.");
}

fs.writeFileSync(filePath, c, "utf8");
console.log("Done! File updated successfully.");
