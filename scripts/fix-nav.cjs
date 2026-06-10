const fs = require("fs");
const p = require("path");
const fp = p.join(__dirname, "..", "src", "routes", "index.tsx");
let c = fs.readFileSync(fp, "utf8");
let orig = c;

// Normalize line endings for searching, then restore
let n = c.replace(/\r\n/g, "\n");

function findAfter(needle, fromIdx) {
  const idx = n.indexOf(needle, fromIdx);
  return idx;
}

// 1. Add imports
n = n.replace(
  'import { CalendarPanel, type CalEvent } from "@/components/CalendarPanel";',
  'import { CalendarPanel, type CalEvent } from "@/components/CalendarPanel";\nimport { HomePanel } from "@/components/HomePanel";\nimport { LifePanel } from "@/components/LifePanel";\nimport { ProfilePanel } from "@/components/ProfilePanel";'
);

// 2. TabId + tabs
n = n.replace(
  'type TabId = "timeline" | "tasks" | "reminders" | "wishlist" | "money" | "calendar" | "chat";',
  'type TabId = "home" | "chat" | "life" | "money" | "profile";'
);
n = n.replace(
  `const tabs: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "timeline", label: "Timeline", icon: LayoutDashboard },
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "tasks", label: "Tasks", icon: ListChecks },
  { id: "reminders", label: "Reminders", icon: AlarmClock },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "money", label: "Money", icon: Wallet },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
];`,
  `const tabs: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "home", label: "Home", icon: LayoutDashboard },
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "life", label: "Life", icon: Heart },
  { id: "money", label: "Money", icon: Wallet },
  { id: "profile", label: "Profile", icon: User },
];`
);

// 3. Initial activeTab
n = n.replace(
  'const [activeTab, setActiveTab] = useState<TabId>("timeline");',
  'const [activeTab, setActiveTab] = useState<TabId>("home");'
);

// 4. Find and replace content sections
const chatStart = findAfter('          {activeTab === "chat" && (');
const bottomNavStart = findAfter('      <nav\n        aria-label="Bottom navigation"');

if (chatStart === -1 || bottomNavStart === -1) {
  console.error("Could not find section boundaries", { chatStart, bottomNavStart });
  process.exit(1);
}

const homeSectionContent = 
`          {activeTab === "home" && (
            <HomePanel
              myName={myName}
              partnerName={partnerName}
              coupleId={coupleId}
              myId={auth.user?.id}
              streak={(() => {
                if (!me?.couple?.created_at) return 1;
                const d = new Date(me.couple.created_at);
                const now = new Date();
                return Math.max(1, Math.round((now.getTime() - d.getTime()) / 86400000));
              })()}
              onOpenAddTask={() => setTaskDialogOpen(true)}
              onOpenAddReminder={() => setReminderDialogOpen(true)}
              onOpenAddWish={() => setWishDialogOpen(true)}
              onOpenAddExpense={() => setExpenseDialogOpen(true)}
              onNavigate={(tab) => setActiveTab(tab as TabId)}
            />
          )}

          {activeTab === "chat" && (
            <ChatPanel
              myId={auth.user?.id}
              myName={myName}
              partnerName={partnerName}
              coupleId={me?.couple?.id}
              active={me?.couple?.status === "active"}
              myStatus={me?.profile?.chat_status ?? null}
              partnerStatus={(me?.partner as any)?.chat_status ?? null}
            />
          )}

          {activeTab === "life" && (
            <LifePanel
              myName={myName}
              partnerName={partnerName}
              coupleId={coupleId}
              myId={auth.user?.id}
              cur={cur}
              tasks={tasks}
              wishes={wishes}
              reminders={reminders}
              emis={emis}
              bills={bills}
              onToggleTask={toggleTaskDone}
              onDeleteTask={deleteTask}
              onToggleReminder={toggleReminderDone}
              onDeleteReminder={deleteReminder}
              onToggleWish={toggleWishDone}
              onDeleteWish={deleteWish}
              onToggleWishFinances={toggleWishFinances}
              onUpdateWishSaved={updateWishSaved}
              onOpenAddTask={() => { setPrefillDate(null); setTaskDialogOpen(true); }}
              onOpenAddReminder={() => { setPrefillDate(null); setReminderDialogOpen(true); }}
              onOpenAddWish={() => setWishDialogOpen(true)}
              onOpenAddTaskWithDate={(date) => { setPrefillDate(date); setTaskDialogOpen(true); }}
              onOpenAddReminderWithDate={(date) => { setPrefillDate(date); setReminderDialogOpen(true); }}
            />
          )}

`;

// Keep the existing money section
const moneyStart = findAfter('          {activeTab === "money" &&', chatStart);
const moneySection = n.slice(moneyStart, bottomNavStart);

const profileSection = 
`
          {activeTab === "profile" && (
            <ProfilePanel />
          )}
`;

// Replace content from chat start to bottom nav
const beforeContent = n.slice(0, chatStart);
const afterContent = n.slice(bottomNavStart);

n = beforeContent + homeSectionContent + moneySection.trimEnd() + "\n" + profileSection + "\n" + afterContent;

// 5. Update entityToTab
n = n.replace(
  '    if (e === "task") return "tasks";\n    if (e === "wish") return "wishlist";\n    if (e === "reminder") return "reminders";\n    if (e === "message") return "chat";\n    return "timeline";',
  '    if (e === "task") return "life";\n    if (e === "wish") return "life";\n    if (e === "reminder") return "life";\n    if (e === "message") return "chat";\n    return "home";'
);

// 6. Update reminders nav
n = n.replace(
  'onNavigate("reminders")',
  'onNavigate("life")'
);

// 7. Rename Bills to Split in money section pills
n = n.replace(
  '                  { id: "bills", label: "Bills" },',
  '                  { id: "bills", label: "Split" },'
);

// Write back with original line endings
c = n.replace(/\n/g, "\r\n");
console.log("File updated. Size:", c.length, "chars");
console.log("Changed:", orig !== c);
fs.writeFileSync(fp, c, "utf8");
