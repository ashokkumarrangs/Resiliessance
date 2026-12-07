"use client";

import React, { useRef, useState } from "react";
import {
  Bell,
  Check,
  Flame,
  Moon,
  Plus,
  Search,
  Shield,
  Sun,
  Wallet,
} from "lucide-react";
import {
  AlertBadge,
  Avatar,
  Banner,
  BarsChart,
  BottomSheet,
  BulkBar,
  Button,
  CalendarCell,
  Card,
  CardHeader,
  Checkbox,
  Chip,
  Combobox,
  ConfirmDialog,
  Count,
  DateInput,
  DeltaPill,
  Divider,
  Dot,
  Drawer,
  EmptyState,
  ErrorState,
  Field,
  HBar,
  HeatMap,
  Input,
  Kbd,
  KpiTile,
  Lead,
  Legend,
  LineChart,
  Modal,
  MoneyInput,
  Pill,
  Popover,
  ProgressBar,
  Ring,
  Row,
  RowButton,
  ScatterPlot,
  ScreenSkeleton,
  SegmentedControl,
  Select,
  Skeleton,
  SortableHeader,
  SparkBars,
  StatCell,
  Stepper,
  Sunk,
  Switch,
  Table,
  Tabs,
  Textarea,
  Tile,
  TimeInput,
  TreeRow,
  V2Link,
  v2Toast,
} from "@/components/v2/ui";
import { formatDate, formatDurationHuman, formatINR, formatRelativeDay } from "@/lib/v2/format";
import { useV2Theme } from "@/lib/v2/theme";

function ShowcaseBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-4">
      <CardHeader title={title} />
      {children}
    </Card>
  );
}

function KitShowcase({ forcedTheme }: { forcedTheme?: "light" | "dark" }) {
  const [switchOn, setSwitchOn] = useState(true);
  const [checkOn, setCheckOn] = useState(true);
  const [roundCheckOn, setRoundCheckOn] = useState(false);
  const [seg, setSeg] = useState<"expense" | "income" | "transfer">("expense");
  const [tab, setTab] = useState<"overview" | "accounts" | "budget">("overview");
  const [moneyVal, setMoneyVal] = useState<number | "">(48264);
  const [comboVal, setComboVal] = useState("Food");
  const [stepperVal, setStepperVal] = useState(60);
  const [chipSelected, setChipSelected] = useState<string>("all");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [selectedRows, setSelectedRows] = useState<number[]>([0]);
  const [statExpanded, setStatExpanded] = useState<number | null>(0);
  const [treeOpen, setTreeOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [popOpen, setPopOpen] = useState(false);
  const popBtnRef = useRef<HTMLButtonElement>(null);

  const heatCells = Array.from({ length: 70 }, (_, idx) => ({
    date: `2026-10-${String((idx % 28) + 1).padStart(2, "0")}`,
    level: ((idx % 5) as 0 | 1 | 2 | 3 | 4),
    joker: idx === 19 || idx === 44,
    title: `Day ${idx + 1}`,
  }));

  return (
    <div
      className={
        forcedTheme === "dark"
          ? "rs-v2 dark rounded-[var(--rs-r-2xl)] p-5 sm:p-6 bg-canvas text-ink border border-line"
          : forcedTheme === "light"
          ? "rs-v2 rounded-[var(--rs-r-2xl)] p-5 sm:p-6 bg-canvas text-ink border border-line"
          : ""
      }
      style={forcedTheme ? { minHeight: "auto", width: "100%" } : undefined}
    >
      <div className="flex flex-col gap-5">
        {forcedTheme && (
          <div className="flex items-center justify-between">
            <span className="rs-cap">
              {forcedTheme === "light" ? "Light · Steel blue" : "Dark · Midnight slate"}
            </span>
            <Pill variant="acc">{forcedTheme}</Pill>
          </div>
        )}

        {/* Typography & formatting */}
        <ShowcaseBlock title="Typography & Indian formatting (§2.5, §2.9)">
          <div className="flex flex-col gap-2">
            <div className="rs-disp">Display 40 · {formatINR(4826410)}</div>
            <div className="rs-h1">Heading 1 · Good afternoon, Arun</div>
            <div className="rs-h2">Heading 2 · Money overview</div>
            <div className="rs-h3">Heading 3 · Recent transactions</div>
            <p className="rs-body-lg text-ink">
              Body lg · Compact: {formatINR(4826410, { compact: true })} · Negative:{" "}
              {formatINR(-18640)} · Delta:{" "}
              <span className="text-rs-success font-semibold">
                {formatINR(131212, { sign: true })}
              </span>
            </p>
            <div className="flex flex-wrap gap-3 rs-sm text-ink-2">
              <span>Date: {formatDate("2026-12-05")}</span>
              <span>Relative: {formatRelativeDay("2026-12-07")}</span>
              <span>Duration: {formatDurationHuman(80)}</span>
              <V2Link href="/v2">V2 Link hover</V2Link>
            </div>
          </div>
        </ShowcaseBlock>

        {/* Buttons */}
        <ShowcaseBlock title="Buttons (§3.2)">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" kbd="C">
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              Capture
            </Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Delete</Button>
            <Button variant="danger-soft">Remove</Button>
            <Button variant="joker">
              <Shield className="w-4 h-4" strokeWidth={1.75} />
              Joker
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="primary">Small</Button>
            <Button size="md" variant="primary">Medium</Button>
            <Button size="lg" variant="primary">Large</Button>
            <Button size="xl" variant="primary">Extra large</Button>
            <Button size="md" variant="secondary" icon aria-label="Search">
              <Search className="w-5 h-5" strokeWidth={1.75} />
            </Button>
            <Button size="md" variant="primary" loading>
              Saving
            </Button>
            <Button size="md" variant="secondary" disabled title="No Jokers left this month">
              Disabled
            </Button>
            <Button size="md" variant="secondary" selected>
              Selected
            </Button>
          </div>
        </ShowcaseBlock>

        {/* Form controls */}
        <ShowcaseBlock title="Form controls (§3.3)">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Account name" required hint="Must be unique across accounts.">
              <Input placeholder="HDFC Savings" />
            </Field>
            <Field label="Amount" required error="Amount must be greater than zero.">
              <MoneyInput value={moneyVal} onValueChange={setMoneyVal} error />
            </Field>
            <Field label="Large amount">
              <MoneyInput inputSize="lg" value={moneyVal} onValueChange={setMoneyVal} />
            </Field>
            <Field label="Category (Combobox)">
              <Combobox
                value={comboVal}
                onChange={setComboVal}
                options={["Food", "Vehicles", "Pets", "Subscriptions", "Utilities"]}
                placeholder="Pick category"
              />
            </Field>
            <Field label="Account type">
              <Select defaultValue="Savings">
                <option value="Savings">Savings</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Cash">Cash</option>
              </Select>
            </Field>
            <Field label="Date & time">
              <div className="grid grid-cols-2 gap-2">
                <DateInput defaultValue="2026-12-07" maxToday />
                <TimeInput defaultValue="15:05" />
              </div>
            </Field>
            <Field label="Notes">
              <Textarea placeholder="Optional notes…" />
            </Field>
            <div className="flex flex-col gap-3 justify-center">
              <Switch checked={switchOn} onCheckedChange={setSwitchOn} label="Paid by me" />
              <Checkbox checked={checkOn} onCheckedChange={setCheckOn} label="Full tank" />
              <Checkbox
                checked={roundCheckOn}
                onCheckedChange={setRoundCheckOn}
                round
                label="Mark task complete"
              />
              <div className="flex items-center gap-3">
                <span className="rs-sm text-ink-2">Rest default</span>
                <Stepper
                  value={stepperVal}
                  onChange={setStepperVal}
                  step={15}
                  min={15}
                  max={300}
                  formatValue={(v) => `${v}s`}
                />
              </div>
            </div>
          </div>
          <Divider />
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {["all", "food", "fuel"].map((id) => (
                <Chip
                  key={id}
                  selected={chipSelected === id}
                  count={id === "all" ? 12 : undefined}
                  onClick={() => setChipSelected(id)}
                >
                  {id === "all" ? "All" : id === "food" ? "Food" : "Fuel"}
                </Chip>
              ))}
              <Chip size="sm" selected>
                Small chip
              </Chip>
            </div>
            <SegmentedControl
              value={seg}
              onChange={setSeg}
              options={[
                { value: "expense", label: "Expense" },
                { value: "income", label: "Income" },
                { value: "transfer", label: "Transfer" },
              ]}
            />
            <Tabs
              value={tab}
              onChange={setTab}
              items={[
                { value: "overview", label: "Overview", count: 8 },
                { value: "accounts", label: "Accounts" },
                { value: "budget", label: "Budget" },
              ]}
            />
          </div>
        </ShowcaseBlock>

        {/* Cards, Tiles, StatCells */}
        <ShowcaseBlock title="Cards, Tiles & StatCells (§3.4)">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <KpiTile label="Net worth" value={formatINR(4826410)} sub="↑ ₹1.27L since 1 Dec" />
            <KpiTile label="Income" value={formatINR(120000, { sign: true })} valueTone="success" />
            <KpiTile label="Over budget" value={formatINR(-4200)} valueTone="danger" />
            <KpiTile label="Active" value="13" sub="habits scheduled" />
          </div>
          <Card flat>
            <div className="rs-sm text-ink-2">Flat nested card (`bg-surface-2`, 1px `line` border)</div>
          </Card>
          <Sunk>
            <div className="rs-sm text-subtle">Sunk preview well (`bg-sunk`)</div>
          </Sunk>
          <Card padding="none" className="overflow-hidden">
            <div className="grid grid-cols-2 sm:grid-cols-4">
              {[
                { label: "Liquidity", value: "₹6,42,880", sub: "8 accounts" },
                { label: "Assets", value: "₹43,08,000", sub: "4 holdings" },
                { label: "Receivables", value: "+₹85,000", sub: "3 people", tone: "success" as const },
                { label: "Liabilities", value: "−₹2,09,470", sub: "2 lenders", tone: "danger" as const },
              ].map((cell, idx) => (
                <StatCell
                  key={cell.label}
                  label={cell.label}
                  value={cell.value}
                  sub={cell.sub}
                  valueTone={cell.tone}
                  expanded={statExpanded === idx}
                  onClick={() => setStatExpanded(statExpanded === idx ? null : idx)}
                />
              ))}
            </div>
          </Card>
        </ShowcaseBlock>

        {/* Status, Pills, Progress, Ring */}
        <ShowcaseBlock title="Status, Pills, Progress & Rings (§3.6)">
          <div className="flex flex-wrap items-center gap-2">
            <Pill variant="ok" icon={<Check className="w-3.5 h-3.5" />}>Success +3</Pill>
            <Pill variant="tol">Tolerance +1</Pill>
            <Pill variant="fail">Failure −1</Pill>
            <Pill variant="crit">Critical −3</Pill>
            <Pill variant="joker" icon={<Shield className="w-3.5 h-3.5" />}>Joker</Pill>
            <Pill variant="neutral">Not entered</Pill>
            <Pill variant="err">Overdue 2d</Pill>
            <Pill variant="acc" icon={<Flame className="w-3.5 h-3.5" />}>Focus</Pill>
            <DeltaPill value={12} />
            <DeltaPill value={-8} invert />
            <Count>14</Count>
            <Dot color="brand" />
            <Kbd>⌘K</Kbd>
            <div className="relative inline-flex">
              <Button variant="ghost" size="sm" icon aria-label="Alerts">
                <Bell className="w-4 h-4" />
              </Button>
              <AlertBadge count={4} />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <ProgressBar value={45} pace={23} size="lg" />
            <ProgressBar value={82} variant="tol" size="xl" />
            <ProgressBar value={100} variant="ok" size="sm" />
          </div>
          <div className="flex items-center gap-5 flex-wrap">
            <Ring percent={62} size="sm">
              <span className="text-[11px] font-semibold">62</span>
            </Ring>
            <Ring percent={45} size="md" color="ok">
              <span className="text-[14px] font-semibold">5/11</span>
            </Ring>
            <Ring percent={78} size="lg" color="brand">
              <div className="flex flex-col items-center">
                <span className="rs-num-lg">78</span>
                <span className="rs-xs text-subtle">Momentum</span>
              </div>
            </Ring>
          </div>
        </ShowcaseBlock>

        {/* Lists, Avatars, Tables */}
        <ShowcaseBlock title="Lists, Avatars & Tables (§3.5)">
          <div className="flex items-center gap-2 flex-wrap">
            <Avatar name="Arun Kumar" />
            <Avatar name="Ramesh S" />
            <Avatar name="Karthik V" />
            <Avatar name="Divya M" />
            <Avatar name="Bruno" />
            <Avatar name="Milo" />
          </div>
          <div className="flex flex-col">
            <Row>
              <Lead variant="acc"><Wallet className="w-5 h-5" strokeWidth={1.75} /></Lead>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-ink">HDFC Savings</div>
                <div className="rs-xs text-subtle">Savings · ••4412 · 6 secrets</div>
              </div>
              <span className="rs-num text-ink">{formatINR(284120)}</span>
            </Row>
            <RowButton onClick={() => v2Toast.info("Clicked row")}>
              <Lead emoji>🏃</Lead>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-ink">Morning run</div>
                <div className="rs-xs text-subtle">Number · ≥ 5 km · 🔥 4d</div>
              </div>
              <Pill variant="ok">Success +3</Pill>
            </RowButton>
          </div>
          <TreeRow
            depth={0}
            hasChildren
            expanded={treeOpen}
            onToggleExpand={() => setTreeOpen((o) => !o)}
            title="Study"
            trailing={<Count>4</Count>}
          />
          {treeOpen && (
            <TreeRow depth={1} title="Desk" selected trailing={<Count active>2</Count>} />
          )}
          <BulkBar
            count={selectedRows.length}
            summary={formatINR(4297)}
            actions={
              <>
                <Button size="sm" variant="secondary" onClick={() => setSelectedRows([])}>
                  Clear
                </Button>
              </>
            }
          />
          <Table>
            <thead>
              <tr>
                <th className="w-10">Pick</th>
                <th>Particular</th>
                <th className="text-right">
                  <SortableHeader
                    label="Amount"
                    active
                    direction={sortDir}
                    align="right"
                    onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
                  />
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <Checkbox
                    checked={selectedRows.includes(0)}
                    onCheckedChange={(c) => setSelectedRows(c ? [0] : [])}
                  />
                </td>
                <td>Lunch at Saravana Bhavan</td>
                <td className="text-right rs-num">{formatINR(-450)}</td>
              </tr>
            </tbody>
          </Table>
        </ShowcaseBlock>

        {/* Charts */}
        <ShowcaseBlock title="Charts (§3.6, Appendix C)">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Tile className="flex flex-col gap-3">
              <span className="rs-cap">7-day volume</span>
              <SparkBars
                items={[
                  { label: "Tue", value: 4200 },
                  { label: "Wed", value: 6240 },
                  { label: "Thu", value: 0 },
                  { label: "Fri", value: 5100 },
                  { label: "Sat", value: 3180 },
                  { label: "Sun", value: 0 },
                  { label: "Mon", value: 4800 },
                ]}
              />
            </Tile>
            <Tile className="flex flex-col gap-3">
              <span className="rs-cap">Categories</span>
              <HBar label="Food & dining" valueLabel="₹12,400 · 40%" percent={40} />
              <HBar label="Transport" valueLabel="₹6,200 · 20%" percent={20} variant="ok" />
            </Tile>
          </div>
          <BarsChart
            height={160}
            formatValue={(v) => formatINR(v)}
            data={[
              { label: "Sep", value: 42000 },
              { label: "Oct", value: 51000 },
              { label: "Nov", value: 38000 },
              { label: "Dec", value: 13257 },
            ]}
          />
          <LineChart
            height={160}
            goalValue={2000}
            data={[
              { label: "Mon", value: 1850, secondary: 1700 },
              { label: "Tue", value: 2120, secondary: 1850 },
              { label: "Wed", value: 1940, secondary: 1900 },
              { label: "Thu", value: 1780, secondary: 1820 },
            ]}
          />
          <ScatterPlot
            height={180}
            points={[
              { x: 1, y: 20 },
              { x: 2, y: 35 },
              { x: 3, y: 48 },
              { x: 4, y: 72 },
            ]}
          />
          <Legend
            items={[
              { label: "Income", color: "var(--rs-chart-2)" },
              { label: "Expense", color: "var(--rs-chart-4)" },
              { label: "Habit", color: "var(--rs-chart-1)" },
            ]}
          />
          <HeatMap cells={heatCells} />
          <div className="grid grid-cols-7 gap-1.5 max-w-[260px]">
            <CalendarCell day="1" status="success" />
            <CalendarCell day="2" status="tolerance" />
            <CalendarCell day="3" status="failure" />
            <CalendarCell day="4" status="critical" />
            <CalendarCell day="5" status="joker" />
            <CalendarCell day="6" status="off" />
            <CalendarCell day="7" status="future" />
          </div>
        </ShowcaseBlock>

        {/* Feedback & Overlays */}
        <ShowcaseBlock title="Feedback & Overlays (§3.7–3.8)">
          <div className="flex flex-col gap-2.5">
            <Banner variant="info">
              AI sees names only — never balances, amounts on record, notes or vault secrets.
            </Banner>
            <Banner variant="ok">Everything needed is filled in.</Banner>
            <Banner variant="warn" action={<Button size="sm" variant="ghost">Fix</Button>}>
              Allocations exceed your savings pool by ₹12,000.
            </Banner>
            <Banner variant="err">Couldn’t save. Nothing was changed.</Banner>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <EmptyState
              icon={<Wallet className="w-6 h-6" strokeWidth={1.75} />}
              title="No accounts yet"
              body="Add a bank account, card, wallet or cash to start tracking balances."
              actionLabel="New account"
              onAction={() => v2Toast.success("Action clicked")}
            />
            <ErrorState onRetry={() => v2Toast.info("Retrying…")} />
          </div>
          <ScreenSkeleton />
          <div className="flex flex-wrap items-center gap-2 relative">
            <Button onClick={() => setModalOpen(true)}>Open Modal</Button>
            <Button onClick={() => setDrawerOpen(true)}>Open Drawer</Button>
            <Button onClick={() => setSheetOpen(true)}>Open BottomSheet</Button>
            <Button variant="danger-soft" onClick={() => setConfirmOpen(true)}>
              Open Confirm
            </Button>
            <div className="relative">
              <Button ref={popBtnRef} onClick={() => setPopOpen((o) => !o)}>
                Open Popover
              </Button>
              <Popover open={popOpen} onClose={() => setPopOpen(false)} anchorRef={popBtnRef}>
                <div className="py-2 flex flex-col gap-2">
                  <div className="rs-h3">Alerts</div>
                  <p className="rs-sm text-subtle">All clear.</p>
                </div>
              </Popover>
            </div>
            <Button
              variant="primary"
              onClick={() =>
                v2Toast.success("Expense saved · HDFC Savings −₹450", () =>
                  v2Toast.info("Reverted")
                )
              }
            >
              Toast with Undo
            </Button>
            <Button variant="danger" onClick={() => v2Toast.error("Wrong passcode. Try again.")}>
              Error Toast
            </Button>
          </div>
        </ShowcaseBlock>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Sample modal">
        <p className="rs-sm text-ink-2">
          Focus moves inside on open, traps Tab, closes on Esc or scrim click, and restores focus.
        </p>
        <Input placeholder="Focuses cleanly" data-autofocus />
      </Modal>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="New transaction"
        width={520}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setDrawerOpen(false)}>
              Save
            </Button>
          </>
        }
      >
        <Field label="Amount" required>
          <MoneyInput inputSize="lg" value={450} onValueChange={() => {}} />
        </Field>
        <Field label="Category">
          <Input defaultValue="Food" />
        </Field>
      </Drawer>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Mobile sheet">
        <p className="rs-sm text-ink-2">
          Grabber tap or swipe-down closes this sheet. Entrance animation plays on first open only.
        </p>
        <Skeleton className="h-12" />
      </BottomSheet>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          v2Toast.success("Deleted");
        }}
        destructive
        title="Delete “Design”?"
        body="This also deletes its 12 action items."
        confirmLabel="Delete"
      />
    </div>
  );
}

export default function V2UiKitPage() {
  const { resolvedTheme, toggleTheme, theme, setTheme } = useV2Theme();
  const [sideBySide, setSideBySide] = useState(true);

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="Resiliessance" className="w-7 h-7" />
          <div>
            <div className="rs-cap">Phase 1 · Foundations</div>
            <h1 className="rs-h1 text-ink">V2 UI Kit</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            value={theme}
            onChange={setTheme}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "system", label: "System" },
            ]}
          />
          <Button variant="secondary" onClick={toggleTheme} kbd="D">
            {resolvedTheme === "dark" ? (
              <Sun className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={1.75} />
            )}
            Toggle
          </Button>
          <Button
            variant={sideBySide ? "primary" : "secondary"}
            onClick={() => setSideBySide((s) => !s)}
          >
            {sideBySide ? "Side-by-side: On" : "Side-by-side: Off"}
          </Button>
        </div>
      </header>

      {sideBySide ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          <KitShowcase forcedTheme="light" />
          <KitShowcase forcedTheme="dark" />
        </div>
      ) : (
        <KitShowcase />
      )}
    </main>
  );
}
