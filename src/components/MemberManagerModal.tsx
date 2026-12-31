import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, Check, Pencil, Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import type { Member, SplitGroup } from '../types/splitflow';
import { MEMBER_COLORS } from '../lib';
import { createId } from '../utils/id';
import { MemberAvatar } from './MemberAvatar';
import { ModalShell } from './ModalShell';

interface MemberManagerModalProps {
  open: boolean;
  onClose: () => void;
  group: SplitGroup;
  onAddMember: (member: Member) => void;
  onUpdateMember: (memberId: string, updates: Pick<Member, 'name' | 'color' | 'upiId'>) => void;
  onRemoveMember: (memberId: string) => void;
}

export function MemberManagerModal({
  open,
  onClose,
  group,
  onAddMember,
  onUpdateMember,
  onRemoveMember,
}: MemberManagerModalProps) {
  const [newName, setNewName] = useState('');
  const [newUpiId, setNewUpiId] = useState('');
  const [newColor, setNewColor] = useState(
    MEMBER_COLORS[group.members.length % MEMBER_COLORS.length],
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editUpiId, setEditUpiId] = useState('');
  const [editColor, setEditColor] = useState(MEMBER_COLORS[0]);
  const [blockedMemberMessage, setBlockedMemberMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setEditingId(null);
    setBlockedMemberMessage(null);
    setNewColor(MEMBER_COLORS[group.members.length % MEMBER_COLORS.length]);
  }, [open, group.id, group.members.length]);

  const usageByMemberId = useMemo(() => {
    const map = new Map<string, { expenses: number; settlements: number }>();
    for (const m of group.members) {
      map.set(m.id, { expenses: 0, settlements: 0 });
    }
    for (const exp of group.expenses) {
      const involved = new Set<string>([exp.paidById, ...exp.shares.map((s) => s.memberId)]);
      for (const id of involved) {
        const cur = map.get(id);
        if (cur) cur.expenses += 1;
      }
    }
    for (const s of group.settlements) {
      const from = map.get(s.fromMemberId);
      if (from) from.settlements += 1;
      if (s.toMemberId !== s.fromMemberId) {
        const to = map.get(s.toMemberId);
        if (to) to.settlements += 1;
      }
    }
    return map;
  }, [group.members, group.expenses, group.settlements]);

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    onAddMember({
      id: createId('mem'),
      name: trimmed,
      color: newColor,
      upiId: newUpiId.trim() ? newUpiId.trim() : undefined,
      createdAt: new Date().toISOString(),
    });
    setNewName('');
    setNewUpiId('');
    setNewColor(MEMBER_COLORS[(group.members.length + 1) % MEMBER_COLORS.length]);
    setBlockedMemberMessage(null);
  };

  const startEdit = (member: Member) => {
    setEditingId(member.id);
    setEditName(member.name);
    setEditUpiId(member.upiId ?? '');
    setEditColor(member.color);
    setBlockedMemberMessage(null);
  };

  const saveEdit = (memberId: string) => {
    if (!editName.trim()) return;
    onUpdateMember(memberId, {
      name: editName.trim(),
      color: editColor,
      upiId: editUpiId.trim() ? editUpiId.trim() : undefined,
    });
    setEditingId(null);
  };

  const handleAttemptRemove = (member: Member) => {
    const usage = usageByMemberId.get(member.id) ?? { expenses: 0, settlements: 0 };
    if (usage.expenses > 0 || usage.settlements > 0) {
      const parts: string[] = [];
      if (usage.expenses > 0) {
        parts.push(`${usage.expenses} expense${usage.expenses === 1 ? '' : 's'}`);
      }
      if (usage.settlements > 0) {
        parts.push(`${usage.settlements} settlement${usage.settlements === 1 ? '' : 's'}`);
      }
      setBlockedMemberMessage(
        `Cannot remove ${member.name}: referenced by ${parts.join(' and ')}. Edit or delete those entries first to preserve ledger integrity.`,
      );
      return;
    }
    setBlockedMemberMessage(null);
    onRemoveMember(member.id);
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={`Manage Members · ${group.name}`}
      subtitle="Add participants, set optional UPI IDs, or safely remove unused members"
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        {/* Add Member Form */}
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-3"
        >
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Add New Member
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Name (e.g. Aarav)"
              aria-label="Member name"
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              value={newUpiId}
              onChange={(e) => setNewUpiId(e.target.value)}
              placeholder="UPI ID (optional)"
              aria-label="Member UPI ID"
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {MEMBER_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setNewColor(color)}
                  aria-label={`Select color ${color}`}
                  className={`h-6 w-6 rounded-full transition-transform ${
                    newColor === color
                      ? 'scale-110 ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={!newName.trim()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Member
            </button>
          </div>
        </form>

        {blockedMemberMessage && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{blockedMemberMessage}</span>
          </div>
        )}

        {/* Member List */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Current Members ({group.members.length})
          </p>

          {group.members.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-500 dark:text-slate-400">
              <AlertCircle className="h-4 w-4" />
              No members yet. Add at least two members above to split expenses.
            </div>
          ) : (
            group.members.map((member) => {
              const usage = usageByMemberId.get(member.id) ?? { expenses: 0, settlements: 0 };
              const hasRecords = usage.expenses > 0 || usage.settlements > 0;
              const isEditing = editingId === member.id;

              return (
                <div
                  key={member.id}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3"
                >
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          aria-label="Edit member name"
                          className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-sm text-slate-900 dark:text-slate-100"
                        />
                        <input
                          type="text"
                          value={editUpiId}
                          onChange={(e) => setEditUpiId(e.target.value)}
                          placeholder="UPI ID (optional)"
                          aria-label="Edit member UPI ID"
                          className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-sm text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {MEMBER_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setEditColor(c)}
                              className={`h-5 w-5 rounded-full ${
                                editColor === c
                                  ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900'
                                  : 'opacity-75'
                              }`}
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => saveEdit(member.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300"
                          >
                            <X className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <MemberAvatar name={member.name} color={member.color} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {member.name}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {member.upiId ? `UPI: ${member.upiId}` : 'No UPI ID'} ·{' '}
                            {hasRecords
                              ? `${usage.expenses} exp · ${usage.settlements} settled`
                              : 'No ledger entries'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(member)}
                          aria-label={`Edit ${member.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAttemptRemove(member)}
                          aria-label={`Remove ${member.name}`}
                          title={
                            hasRecords
                              ? 'Cannot remove member with existing expenses or settlements'
                              : `Remove ${member.name}`
                          }
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                            hasRecords
                              ? 'text-slate-300 dark:text-slate-600 hover:bg-amber-500/10 hover:text-amber-500'
                              : 'text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </ModalShell>
  );
}
