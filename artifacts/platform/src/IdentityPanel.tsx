import { ChevronDown, ChevronRight, X, User, BarChart2, Puzzle, GitMerge, Pen, Package, ShoppingBag, Globe } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { FRAMEWORK_REGIONS } from "./FrameworkPanel";

export interface IdentityOption {
  id: string;
  label: string;
  description: string;
}

export const IDENTITY_OPTIONS: IdentityOption[] = [
  { id: "workspace",    label: "Workspace",           description: "Everything you have brought in — files, notes, and raw material." },
  { id: "frameworks",  label: "Active Frameworks",   description: "The knowledge traditions shaping how you think and decide." },
  { id: "intelligence",label: "Live Intelligence",    description: "Every active data stream feeding into your workspace right now." },
  { id: "insights",    label: "Synthesized Insights", description: "Distilled findings from your Synthesize runs." },
  { id: "style",       label: "Personal Style",       description: "Your design and creative identity, derived from your content." },
  { id: "inventory",   label: "Inventory Profile",    description: "What you own, how it is sorted, and where it came from." },
  { id: "marketplace", label: "Marketplace Activity", description: "Your buy, sell, and negotiation history in this session." },
];

// ── Shared card shell ─────────────────────────────────────────────────────────

function CardShell({
  icon: Icon, label, badge, isExpanded, onToggle, onRemove, children,
}: {
  icon: React.ElementType;
  label: string;
  badge?: string | number | null;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <Icon size={11} className="text-gray-400 shrink-0" />
          <span className="text-xs font-semibold text-gray-800">{label}</span>
          {badge != null && badge !== "" && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {badge}
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>
      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {children}
        </div>
      )}
    </div>
  );
}

function EmptyHint({ text }: { text: string }) {
  return <p className="text-[11px] text-gray-400 italic leading-relaxed">{text}</p>;
}

function Row({ label, value, mono }: { label: string; value: string | number; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1 border-b border-gray-50 last:border-0">
      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider shrink-0">{label}</span>
      <span className={`text-[11px] text-gray-700 text-right ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}

function Tag({ text, color = "#8dc63f", bg = "#f0f8e8" }: { text: string; color?: string; bg?: string }) {
  return (
    <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold rounded-full mr-1 mb-1"
      style={{ color, backgroundColor: bg }}>
      {text}
    </span>
  );
}

// ── Workspace card ─────────────────────────────────────────────────────────────

function WorkspaceCard({ isExpanded, onToggle, onRemove }: { isExpanded: boolean; onToggle: () => void; onRemove: () => void }) {
  const { ingestedFiles, notes, brainstormWordCount, integrationWordCount, integrationTexts } = useWorkspace();
  const readyFiles = ingestedFiles.filter((f) => f.status === "ready");
  const activeStreams = Object.entries(integrationTexts).filter(([, t]) => t.trim()).length;
  const totalWords = brainstormWordCount + integrationWordCount;

  return (
    <CardShell icon={User} label="Workspace" badge={totalWords > 0 ? `${totalWords.toLocaleString()} words` : null}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {totalWords === 0 && readyFiles.length === 0 && !notes.trim() ? (
        <EmptyHint text="No content yet — add files or notes in Brainstorm, or activate data streams in Integrations." />
      ) : (
        <div className="space-y-1">
          <Row label="Files ingested" value={readyFiles.length === 0 ? "None" : `${readyFiles.length} file${readyFiles.length > 1 ? "s" : ""}`} />
          <Row label="Notes" value={notes.trim() ? `${notes.trim().split(/\s+/).length} words` : "None"} />
          <Row label="Brainstorm" value={`${brainstormWordCount.toLocaleString()} words`} />
          <Row label="Live streams" value={activeStreams === 0 ? "None active" : `${activeStreams} active`} />
          <Row label="Integration data" value={`${integrationWordCount.toLocaleString()} words`} />
          <Row label="Total context" value={`${totalWords.toLocaleString()} words`} />
          {readyFiles.length > 0 && (
            <div className="pt-1.5 mt-1.5 border-t border-gray-100">
              <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Files</p>
              {readyFiles.map((f) => (
                <div key={f.id} className="flex items-center gap-1.5 py-0.5">
                  <span className="text-[10px] text-gray-500 truncate">{f.name}</span>
                  <span className="text-[9px] text-gray-300 shrink-0">
                    {f.content ? `${f.content.split(/\s+/).length}w` : "image"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </CardShell>
  );
}

// ── Frameworks card ────────────────────────────────────────────────────────────

function FrameworksCard({ isExpanded, onToggle, onRemove }: { isExpanded: boolean; onToggle: () => void; onRemove: () => void }) {
  const { activeFrameworkIds } = useWorkspace();

  const activeFrameworks = FRAMEWORK_REGIONS.flatMap((r) =>
    r.frameworks.filter((f) => activeFrameworkIds.includes(f.id)).map((f) => ({ ...f, region: r.label }))
  );

  return (
    <CardShell icon={BarChart2} label="Active Frameworks" badge={activeFrameworks.length || null}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {activeFrameworks.length === 0 ? (
        <EmptyHint text="No frameworks active — select traditions in the Framework panel to shape how insights are filtered." />
      ) : (
        <div className="space-y-2">
          {FRAMEWORK_REGIONS.map((region) => {
            const active = region.frameworks.filter((f) => activeFrameworkIds.includes(f.id));
            if (!active.length) return null;
            return (
              <div key={region.id}>
                <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1">{region.label}</p>
                <div className="flex flex-wrap">
                  {active.map((f) => <Tag key={f.id} text={f.label} />)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </CardShell>
  );
}

// ── Live Intelligence card ─────────────────────────────────────────────────────

const STREAM_META: Record<string, { label: string; icon: string }> = {
  "pulse":              { label: "Pulse",                icon: "📡" },
  "scraper":            { label: "Web Scraper",          icon: "🔍" },
  "webhooks":           { label: "Webhooks",             icon: "🔗" },
  "data-sync":          { label: "Data Sync",            icon: "🔄" },
  "auth":               { label: "Auth",                 icon: "🔐" },
  "business-intel":     { label: "Business Intelligence",icon: "💼" },
  "community-intel":    { label: "Community Intelligence",icon:"🌐" },
  "cultural-intel":     { label: "Cultural Intelligence",icon: "🎭" },
  "ecological-intel":   { label: "Ecological Intelligence",icon:"🌿" },
  "competitor-analysis":{ label: "Competitor Analysis",  icon: "🏆" },
  "pricing-strategy":   { label: "Pricing Strategy",     icon: "💲" },
  "demand-signals":     { label: "Demand Signals",       icon: "📈" },
  "marketplace-buy":    { label: "Marketplace Buy",      icon: "🛒" },
  "marketplace-sell":   { label: "Marketplace Sell",     icon: "🏷️" },
  "inventory-all":      { label: "Inventory",            icon: "📦" },
  "inventory-org":      { label: "Inventory Structure",  icon: "🗂️" },
};

function IntelligenceCard({ isExpanded, onToggle, onRemove }: { isExpanded: boolean; onToggle: () => void; onRemove: () => void }) {
  const { integrationTexts } = useWorkspace();
  const active = Object.entries(integrationTexts).filter(([, t]) => t.trim());

  return (
    <CardShell icon={Puzzle} label="Live Intelligence" badge={active.length || null}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {active.length === 0 ? (
        <EmptyHint text="No live data yet — activate cards in Integrations or Ecosystem to feed intelligence into your profile." />
      ) : (
        <div className="space-y-2">
          {active.map(([id, text]) => {
            const meta = STREAM_META[id] ?? { label: id, icon: "⚡" };
            const preview = text.split("\n").filter((l) => l.trim()).slice(0, 2).join(" · ").slice(0, 120);
            return (
              <div key={id} className="border border-gray-100 rounded-md p-2">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[11px]">{meta.icon}</span>
                  <span className="text-[10px] font-semibold text-gray-700">{meta.label}</span>
                  <span className="ml-auto text-[9px] text-gray-300">{text.trim().split(/\s+/).length}w</span>
                </div>
                {preview && <p className="text-[10px] text-gray-500 leading-relaxed">{preview}{text.length > 120 ? "…" : ""}</p>}
              </div>
            );
          })}
        </div>
      )}
    </CardShell>
  );
}

// ── Synthesized Insights card ──────────────────────────────────────────────────

function InsightsCard({ isExpanded, onToggle, onRemove }: { isExpanded: boolean; onToggle: () => void; onRemove: () => void }) {
  const { insightCards } = useWorkspace();

  return (
    <CardShell icon={GitMerge} label="Synthesized Insights" badge={insightCards.length || null}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {insightCards.length === 0 ? (
        <EmptyHint text="No insights yet — run Synthesize with workspace content to generate your first set of findings." />
      ) : (
        <div className="space-y-2">
          {insightCards.map((card) => (
            <div key={card.id} className="border border-gray-100 rounded-md p-2 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold text-gray-800 leading-snug">{card.title}</span>
                <Tag text={card.lens} color="#6366f1" bg="#eef2ff" />
              </div>
              {card.finding && <p className="text-[10px] text-gray-600 leading-relaxed">{card.finding}</p>}
              {card.action && (
                <p className="text-[10px] text-[#4a8a10] leading-relaxed">→ {card.action}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </CardShell>
  );
}

// ── Personal Style card ────────────────────────────────────────────────────────

function StyleCard({ isExpanded, onToggle, onRemove }: { isExpanded: boolean; onToggle: () => void; onRemove: () => void }) {
  const { personalStyleCards } = useWorkspace();

  return (
    <CardShell icon={Pen} label="Personal Style" badge={personalStyleCards.length || null}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {personalStyleCards.length === 0 ? (
        <EmptyHint text="No style profile yet — activate cards in the Design panel to build your personal creative identity." />
      ) : (
        <div className="space-y-2">
          {personalStyleCards.map((card) => (
            <div key={card.id} className="border border-gray-100 rounded-md p-2 space-y-1.5">
              <span className="text-[11px] font-semibold text-gray-800">{card.dimension}</span>
              {card.recommendation && (
                <p className="text-[10px] text-gray-600 leading-relaxed">{card.recommendation}</p>
              )}
              {card.signals && card.signals.length > 0 && (
                <div className="flex flex-wrap pt-0.5">
                  {card.signals.slice(0, 4).map((s, i) => <Tag key={i} text={s} color="#6366f1" bg="#eef2ff" />)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </CardShell>
  );
}

// ── Inventory Profile card ─────────────────────────────────────────────────────

const SORT_LABEL: Record<string, string> = { alpha: "A–Z (Alphabetical)", date: "By Date", type: "By File Type" };
const SORT_ICON:  Record<string, string> = { alpha: "🔤", date: "📅", type: "🗂️" };

function InventoryProfileCard({ isExpanded, onToggle, onRemove }: { isExpanded: boolean; onToggle: () => void; onRemove: () => void }) {
  const { integrationTexts, inventorySortMode } = useWorkspace();

  const inventoryText  = integrationTexts["inventory-all"]  ?? "";
  const orgText        = integrationTexts["inventory-org"]  ?? "";
  const marketText     = integrationTexts["marketplace-sell"] ?? "";

  const inventoryLines = inventoryText.split("\n").filter((l) => l.trim() && l !== "Inventory Items");
  const marketLines    = marketText.split("\n").filter((l) => l.trim() && !l.startsWith("Marketplace"));

  const totalItems = inventoryLines.length + (marketLines.length > 0 ? marketLines.length : 0);

  return (
    <CardShell icon={Package} label="Inventory Profile" badge={totalItems || null}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {totalItems === 0 && !inventorySortMode ? (
        <EmptyHint text="No inventory yet — add items in the Inventory panel or create Marketplace listings." />
      ) : (
        <div className="space-y-2">
          {inventorySortMode && (
            <div className="flex items-center gap-2 p-2 rounded-md bg-[#f0f8e8] border border-[#c8e89a]">
              <span>{SORT_ICON[inventorySortMode]}</span>
              <div>
                <p className="text-[10px] font-semibold text-[#4a8a10]">Org-recommended sort</p>
                <p className="text-[9px] text-[#6aaa30]">{SORT_LABEL[inventorySortMode]}</p>
              </div>
            </div>
          )}
          {inventoryLines.length > 0 && (
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1">Items ({inventoryLines.length})</p>
              {inventoryLines.slice(0, 8).map((line, i) => (
                <p key={i} className="text-[10px] text-gray-600 py-0.5 border-b border-gray-50 last:border-0 truncate">{line}</p>
              ))}
              {inventoryLines.length > 8 && <p className="text-[9px] text-gray-400 mt-1">+{inventoryLines.length - 8} more</p>}
            </div>
          )}
          {marketLines.length > 0 && (
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1">From Marketplace ({marketLines.length})</p>
              {marketLines.slice(0, 5).map((line, i) => (
                <p key={i} className="text-[10px] text-gray-600 py-0.5 border-b border-gray-50 last:border-0 truncate">{line}</p>
              ))}
            </div>
          )}
          {orgText && (
            <div className="pt-1 border-t border-gray-100">
              <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1">Structure Recommendation</p>
              <p className="text-[10px] text-gray-500 leading-relaxed">{orgText.replace(/^Organizational recommendation:\s*/i, "").slice(0, 200)}</p>
            </div>
          )}
        </div>
      )}
    </CardShell>
  );
}

// ── Marketplace Activity card ──────────────────────────────────────────────────

function MarketplaceActivityCard({ isExpanded, onToggle, onRemove }: { isExpanded: boolean; onToggle: () => void; onRemove: () => void }) {
  const { integrationTexts } = useWorkspace();

  const buyText  = integrationTexts["marketplace-buy"]  ?? "";
  const sellText = integrationTexts["marketplace-sell"] ?? "";

  const hasBuy  = buyText.trim().length > 0;
  const hasSell = sellText.trim().length > 0;

  const buyPreview  = buyText.split("\n").filter((l) => l.trim()).slice(0, 3).join(" · ").slice(0, 150);
  const sellPreview = sellText.split("\n").filter((l) => l.trim()).slice(0, 3).join(" · ").slice(0, 150);

  return (
    <CardShell icon={ShoppingBag} label="Marketplace Activity" badge={hasBuy || hasSell ? (hasBuy && hasSell ? 2 : 1) : null}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {!hasBuy && !hasSell ? (
        <EmptyHint text="No marketplace activity yet — use Buy or Sell in the Marketplace panel to build your trading profile." />
      ) : (
        <div className="space-y-2">
          {hasBuy && (
            <div className="border border-gray-100 rounded-md p-2">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[11px]">🛒</span>
                <span className="text-[10px] font-semibold text-gray-700">Buy Intelligence</span>
              </div>
              <p className="text-[10px] text-gray-500 leading-relaxed">{buyPreview}{buyText.length > 150 ? "…" : ""}</p>
            </div>
          )}
          {hasSell && (
            <div className="border border-gray-100 rounded-md p-2">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[11px]">🏷️</span>
                <span className="text-[10px] font-semibold text-gray-700">Sell Listings</span>
              </div>
              <p className="text-[10px] text-gray-500 leading-relaxed">{sellPreview}{sellText.length > 150 ? "…" : ""}</p>
            </div>
          )}
        </div>
      )}
    </CardShell>
  );
}

// ── Dispatcher ─────────────────────────────────────────────────────────────────

export function IdentityAccordionCard({
  option, isExpanded, onToggle, onRemove,
}: {
  option: IdentityOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const props = { isExpanded, onToggle, onRemove };

  if (option.id === "workspace")    return <WorkspaceCard    {...props} />;
  if (option.id === "frameworks")   return <FrameworksCard   {...props} />;
  if (option.id === "intelligence") return <IntelligenceCard {...props} />;
  if (option.id === "insights")     return <InsightsCard     {...props} />;
  if (option.id === "style")        return <StyleCard        {...props} />;
  if (option.id === "inventory")    return <InventoryProfileCard {...props} />;
  if (option.id === "marketplace")  return <MarketplaceActivityCard {...props} />;
  return null;
}
