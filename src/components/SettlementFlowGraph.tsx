import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Plus, Sparkles, Users } from 'lucide-react';
import type {
  GroupLedgerSummary,
  SimplifiedTransfer,
  SplitGroup,
} from '../types/splitflow';
import { formatMoney } from '../lib';
import { getInitials } from '../utils/id';

interface SettlementFlowGraphProps {
  group: SplitGroup;
  summary: GroupLedgerSummary;
  onSelectTransfer: (transfer: SimplifiedTransfer) => void;
  onAddExpense?: () => void;
  onManageMembers?: () => void;
}

interface PositionedNode {
  memberId: string;
  name: string;
  color: string;
  netMinor: number;
  x: number;
  y: number;
  labelDx: number;
  labelDy: number;
}

interface ComputedEdge {
  transfer: SimplifiedTransfer;
  pathD: string;
  midX: number;
  midY: number;
}

const SVG_WIDTH = 720;
const SVG_HEIGHT = 440;
const CENTER_X = SVG_WIDTH / 2;
const CENTER_Y = SVG_HEIGHT / 2;
const NODE_RADIUS = 24;

export function SettlementFlowGraph({
  group,
  summary,
  onSelectTransfer,
  onAddExpense,
  onManageMembers,
}: SettlementFlowGraphProps) {
  const shouldReduceMotion = useReducedMotion();
  const [hoveredMemberId, setHoveredMemberId] = useState<string | null>(null);
  const [lockedMemberId, setLockedMemberId] = useState<string | null>(null);

  const activeMemberId = lockedMemberId ?? hoveredMemberId;

  const balanceByMemberId = useMemo(() => {
    const map = new Map<string, number>();
    for (const bal of summary.balances) {
      map.set(bal.memberId, bal.netMinor);
    }
    return map;
  }, [summary.balances]);

  const nodes = useMemo<PositionedNode[]>(() => {
    const count = group.members.length;
    if (count === 0) return [];

    if (count === 1) {
      const m = group.members[0];
      return [
        {
          memberId: m.id,
          name: m.name,
          color: m.color,
          netMinor: balanceByMemberId.get(m.id) ?? 0,
          x: CENTER_X,
          y: CENTER_Y - 70,
          labelDx: 0,
          labelDy: 44,
        },
      ];
    }

    if (count === 2) {
      return group.members.map((m, idx) => {
        const x = idx === 0 ? CENTER_X - 185 : CENTER_X + 185;
        return {
          memberId: m.id,
          name: m.name,
          color: m.color,
          netMinor: balanceByMemberId.get(m.id) ?? 0,
          x,
          y: CENTER_Y,
          labelDx: 0,
          labelDy: 44,
        };
      });
    }

    const rx = count > 6 ? 245 : 220;
    const ry = count > 6 ? 152 : 140;

    return group.members.map((m, idx) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / count;
      const x = CENTER_X + rx * Math.cos(angle);
      const y = CENTER_Y + ry * Math.sin(angle);
      const sin = Math.sin(angle);
      const labelDy = sin < -0.55 ? -44 : 44;
      return {
        memberId: m.id,
        name: m.name,
        color: m.color,
        netMinor: balanceByMemberId.get(m.id) ?? 0,
        x,
        y,
        labelDx: 0,
        labelDy,
      };
    });
  }, [group.members, balanceByMemberId]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, PositionedNode>();
    for (const node of nodes) {
      map.set(node.memberId, node);
    }
    return map;
  }, [nodes]);

  const edges = useMemo<ComputedEdge[]>(() => {
    return summary.transfers
      .map((transfer, index) => {
        const from = nodeMap.get(transfer.fromMemberId);
        const to = nodeMap.get(transfer.toMemberId);
        if (!from || !to) return null;

        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist;
        const uy = dy / dist;

        const startPad = NODE_RADIUS + 6;
        const endPad = NODE_RADIUS + 12;

        const sx = from.x + ux * startPad;
        const sy = from.y + uy * startPad;
        const ex = to.x - ux * endPad;
        const ey = to.y - uy * endPad;

        // Perpendicular vector for smooth orbital curvature
        const nx = -uy;
        const ny = ux;
        const curveSign = index % 2 === 0 ? 1 : -1;
        const curveOffset = Math.min(54, Math.max(28, dist * 0.16)) * curveSign;

        const cx = (sx + ex) / 2 + nx * curveOffset;
        const cy = (sy + ey) / 2 + ny * curveOffset;

        const midX = 0.25 * sx + 0.5 * cx + 0.25 * ex;
        const midY = 0.25 * sy + 0.5 * cy + 0.25 * ey;

        return {
          transfer,
          pathD: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          midX,
          midY,
        };
      })
      .filter((edge): edge is ComputedEdge => edge !== null);
  }, [summary.transfers, nodeMap]);

  const connectedMembers = useMemo(() => {
    const set = new Set<string>();
    if (!activeMemberId) return set;
    set.add(activeMemberId);
    for (const t of summary.transfers) {
      if (t.fromMemberId === activeMemberId) set.add(t.toMemberId);
      if (t.toMemberId === activeMemberId) set.add(t.fromMemberId);
    }
    return set;
  }, [activeMemberId, summary.transfers]);

  if (group.members.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 px-6 py-14 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
          <Users className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
          Add members to map your group flow
        </h3>
        <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
          Once at least two members are in this group, SplitFlow visualizes every net balance and
          simplified transfer path right here.
        </p>
        {onManageMembers && (
          <button
            type="button"
            onClick={onManageMembers}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Members
          </button>
        )}
      </div>
    );
  }

  const hasActivity = group.expenses.length > 0 || group.settlements.length > 0;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-800/70 px-5 py-3.5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Who-Owes-Whom Settlement Flow
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {summary.isAllSettled
              ? 'All balances are squared up across the group.'
              : `${summary.transfers.length} simplified transfer${
                  summary.transfers.length === 1 ? '' : 's'
                } — click any amount pill to settle`}
          </p>
        </div>

        {lockedMemberId && (
          <button
            type="button"
            onClick={() => setLockedMemberId(null)}
            className="rounded-lg border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-colors"
          >
            Clear filter
          </button>
        )}
      </div>

      <div className="relative bg-gradient-to-b from-slate-50/70 to-white dark:from-slate-950/40 dark:to-[#111827] px-2 py-3 sm:px-4">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="mx-auto h-auto w-full max-w-[740px] select-none overflow-visible"
          role="img"
          aria-label="Settlement flow graph showing member balances and simplified transfers"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setLockedMemberId(null);
            }
          }}
        >
          <defs>
            <filter id="flow-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <radialGradient id="settled-aura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.24" />
              <stop offset="70%" stopColor="#10b981" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </radialGradient>

            {edges.map(({ transfer }) => (
              <marker
                key={`marker-${transfer.id}`}
                id={`arrow-${transfer.id}`}
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#6366f1" />
              </marker>
            ))}
          </defs>

          {/* Subtle orbital guide ring */}
          {nodes.length >= 3 && (
            <ellipse
              cx={CENTER_X}
              cy={CENTER_Y}
              rx={nodes.length > 6 ? 245 : 220}
              ry={nodes.length > 6 ? 152 : 140}
              fill="none"
              stroke="currentColor"
              strokeDasharray="4 6"
              className="text-slate-200/80 dark:text-slate-800/80"
              strokeWidth="1.2"
            />
          )}

          {/* Celebratory All Settled center micro-interaction */}
          <AnimatePresence>
            {summary.isAllSettled && (
              <motion.g
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              >
                <circle cx={CENTER_X} cy={CENTER_Y} r="96" fill="url(#settled-aura)" />
                {!shouldReduceMotion && (
                  <>
                    <motion.circle
                      cx={CENTER_X}
                      cy={CENTER_Y}
                      r="44"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="1.5"
                      initial={{ r: 34, opacity: 0.65 }}
                      animate={{ r: 78, opacity: 0 }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                    />
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => {
                      const rad = (deg * Math.PI) / 180;
                      const r1 = 44;
                      const r2 = 62;
                      return (
                        <motion.circle
                          key={deg}
                          cx={CENTER_X + r2 * Math.cos(rad)}
                          cy={CENTER_Y + r2 * Math.sin(rad)}
                          r="2.6"
                          fill={idx % 2 === 0 ? '#10b981' : '#34d399'}
                          initial={{
                            cx: CENTER_X + r1 * Math.cos(rad),
                            cy: CENTER_Y + r1 * Math.sin(rad),
                            opacity: 0,
                            scale: 0.5,
                          }}
                          animate={{
                            cx: CENTER_X + r2 * Math.cos(rad),
                            cy: CENTER_Y + r2 * Math.sin(rad),
                            opacity: [0, 1, 0],
                            scale: [0.6, 1.2, 0.5],
                          }}
                          transition={{
                            duration: 2.4,
                            repeat: Infinity,
                            delay: idx * 0.12,
                            ease: 'easeOut',
                          }}
                        />
                      );
                    })}
                  </>
                )}

                <circle
                  cx={CENTER_X}
                  cy={CENTER_Y - 8}
                  r="26"
                  fill="#10b981"
                  className="shadow-lg"
                />
                <motion.path
                  d={`M ${CENTER_X - 11} ${CENTER_Y - 8} L ${CENTER_X - 3} ${CENTER_Y} L ${
                    CENTER_X + 12
                  } ${CENTER_Y - 16}`}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: shouldReduceMotion ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                />
                <text
                  x={CENTER_X}
                  y={CENTER_Y + 34}
                  textAnchor="middle"
                  className="fill-emerald-600 dark:fill-emerald-400 text-[15px] font-bold"
                >
                  All Settled!
                </text>
                <text
                  x={CENTER_X}
                  y={CENTER_Y + 51}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[11px]"
                >
                  {hasActivity ? 'Zero pending transfers' : 'Ready for first expense'}
                </text>
              </motion.g>
            )}
          </AnimatePresence>

          {/* Transfer Bezier Curves */}
          {edges.map(({ transfer, pathD, midX, midY }) => {
            const isHighlighted =
              !activeMemberId ||
              transfer.fromMemberId === activeMemberId ||
              transfer.toMemberId === activeMemberId;
            const edgeOpacity = isHighlighted ? 1 : 0.14;
            const amountLabel = formatMoney(transfer.amountMinor, group.currency);
            const pillWidth = Math.max(70, amountLabel.length * 7.8 + 20);

            return (
              <g
                key={transfer.id}
                style={{ opacity: edgeOpacity, transition: 'opacity 180ms ease' }}
              >
                {/* Soft base glow curve */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#6366f1"
                  strokeOpacity={isHighlighted ? 0.22 : 0.08}
                  strokeWidth={isHighlighted ? 6 : 3}
                  filter="url(#flow-glow)"
                />

                {/* Primary directional curve */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth={isHighlighted ? 2.2 : 1.5}
                  markerEnd={`url(#arrow-${transfer.id})`}
                />

                {/* Animated flowing dash overlay */}
                {!shouldReduceMotion && isHighlighted && (
                  <motion.path
                    d={pathD}
                    fill="none"
                    stroke="#a5b4fc"
                    strokeWidth="2.2"
                    strokeDasharray="6 10"
                    initial={{ strokeDashoffset: 0 }}
                    animate={{ strokeDashoffset: -32 }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                  />
                )}

                {/* Flowing pulse particle along the Bezier curve */}
                {!shouldReduceMotion && isHighlighted && (
                  <circle r="3.6" fill="#34d399" filter="url(#flow-glow)">
                    <animateMotion dur="2.4s" repeatCount="indefinite" path={pathD} />
                  </circle>
                )}

                {/* Clickable Midpoint Amount Pill */}
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={`Settle ${amountLabel} from ${transfer.fromName} to ${transfer.toName}`}
                  onClick={() => onSelectTransfer(transfer)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTransfer(transfer);
                    }
                  }}
                  className="cursor-pointer group focus:outline-none"
                >
                  <rect
                    x={midX - pillWidth / 2}
                    y={midY - 13}
                    width={pillWidth}
                    height={26}
                    rx={13}
                    className="fill-white dark:fill-slate-900 stroke-indigo-500/70 dark:stroke-indigo-400/70 transition-all group-hover:fill-indigo-600 group-hover:stroke-indigo-500"
                    strokeWidth="1.4"
                  />
                  <text
                    x={midX}
                    y={midY + 4}
                    textAnchor="middle"
                    className="tabular-nums text-[11px] font-semibold fill-slate-900 dark:fill-slate-100 group-hover:fill-white pointer-events-none"
                  >
                    {amountLabel}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Member Orbital Nodes */}
          {nodes.map((node) => {
            const isDimmed = activeMemberId !== null && !connectedMembers.has(node.memberId);
            const isSelected = lockedMemberId === node.memberId;
            const isPositive = node.netMinor > 0;
            const isNegative = node.netMinor < 0;
            const balLabel =
              node.netMinor === 0
                ? 'Settled'
                : formatMoney(node.netMinor, group.currency, { showSign: true, compact: true });

            const pillColorClass = isPositive
              ? 'fill-emerald-500/15 stroke-emerald-500/40'
              : isNegative
                ? 'fill-rose-500/15 stroke-rose-500/40'
                : 'fill-slate-500/10 stroke-slate-400/30';

            const textColorClass = isPositive
              ? 'fill-emerald-600 dark:fill-emerald-400'
              : isNegative
                ? 'fill-rose-600 dark:fill-rose-400'
                : 'fill-slate-500 dark:fill-slate-400';

            const balPillW = Math.max(58, balLabel.length * 6.8 + 14);
            const labelAbove = node.labelDy < 0;
            const nameY = labelAbove ? node.y - 46 : node.y + 40;
            const balY = labelAbove ? node.y - 34 : node.y + 47;

            return (
              <g
                key={node.memberId}
                role="button"
                tabIndex={0}
                aria-label={`${node.name}, net balance ${balLabel}. Click to highlight connected transfers.`}
                onMouseEnter={() => setHoveredMemberId(node.memberId)}
                onMouseLeave={() => setHoveredMemberId(null)}
                onClick={() =>
                  setLockedMemberId((prev) => (prev === node.memberId ? null : node.memberId))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setLockedMemberId((prev) => (prev === node.memberId ? null : node.memberId));
                  }
                }}
                style={{
                  opacity: isDimmed ? 0.22 : 1,
                  transition: 'opacity 180ms ease',
                }}
                className="cursor-pointer focus:outline-none"
              >
                {/* Selection / hover halo */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? NODE_RADIUS + 6 : NODE_RADIUS + 3}
                  fill={node.color}
                  fillOpacity={isSelected ? 0.28 : 0.14}
                />

                {/* Avatar Circle */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={NODE_RADIUS}
                  fill={node.color}
                  stroke={isSelected ? '#ffffff' : 'rgba(255,255,255,0.65)'}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />

                <text
                  x={node.x}
                  y={node.y + 5}
                  textAnchor="middle"
                  className="fill-white text-[13px] font-bold pointer-events-none"
                >
                  {getInitials(node.name)}
                </text>

                {/* Member Name */}
                <text
                  x={node.x}
                  y={nameY}
                  textAnchor="middle"
                  className="fill-slate-800 dark:fill-slate-100 text-[12px] font-semibold pointer-events-none"
                >
                  {node.name.length > 14 ? `${node.name.slice(0, 13)}…` : node.name}
                </text>

                {/* Net Balance Pill */}
                <rect
                  x={node.x - balPillW / 2}
                  y={balY}
                  width={balPillW}
                  height={19}
                  rx={9.5}
                  className={pillColorClass}
                  strokeWidth="1"
                />
                <text
                  x={node.x}
                  y={balY + 13}
                  textAnchor="middle"
                  className={`tabular-nums text-[10.5px] font-semibold pointer-events-none ${textColorClass}`}
                >
                  {balLabel}
                </text>
              </g>
            );
          })}
        </svg>

        {summary.isAllSettled && !hasActivity && onAddExpense && (
          <div className="mb-3 flex justify-center">
            <button
              type="button"
              onClick={onAddExpense}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Add First Expense
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 dark:border-slate-800/70 bg-slate-50/50 dark:bg-slate-900/40 px-5 py-2.5 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          {summary.isAllSettled ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              Balanced ledger
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              Hover or tap a member to isolate their transfers
            </>
          )}
        </span>
        <span>Arrows point Debtor → Creditor</span>
      </div>
    </div>
  );
}
