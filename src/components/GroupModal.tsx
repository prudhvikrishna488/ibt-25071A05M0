import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  CurrencyCode,
  GroupType,
  Member,
  SplitGroup,
} from '../types/splitflow';
import { CURRENCIES, GROUP_TYPES, MEMBER_COLORS } from '../lib';
import { createId } from '../utils/id';
import { MemberAvatar } from './MemberAvatar';
import { ModalShell } from './ModalShell';

interface GroupModalProps {
  open: boolean;
  onClose: () => void;
  editingGroup: SplitGroup | null;
  onCreateGroup: (group: SplitGroup) => void;
  onUpdateGroup: (
    groupId: string,
    updates: Pick<SplitGroup, 'name' | 'type' | 'currency' | 'description'>,
  ) => void;
}

export function GroupModal({
  open,
  onClose,
  editingGroup,
  onCreateGroup,
  onUpdateGroup,
}: GroupModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<GroupType>('trip');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [description, setDescription] = useState('');

  // Quick initial members builder for new groups
  const [draftMemberName, setDraftMemberName] = useState('');
  const [draftMembers, setDraftMembers] = useState<Member[]>([]);

  useEffect(() => {
    if (!open) return;
    if (editingGroup) {
      setName(editingGroup.name);
      setType(editingGroup.type);
      setCurrency(editingGroup.currency);
      setDescription(editingGroup.description ?? '');
      setDraftMembers([]);
      setDraftMemberName('');
    } else {
      setName('');
      setType('trip');
      setCurrency('INR');
      setDescription('');
      setDraftMembers([]);
      setDraftMemberName('');
    }
  }, [open, editingGroup]);

  const handleAddDraftMember = () => {
    const trimmed = draftMemberName.trim();
    if (!trimmed) return;
    const color = MEMBER_COLORS[draftMembers.length % MEMBER_COLORS.length];
    setDraftMembers((prev) => [
      ...prev,
      {
        id: createId('mem'),
        name: trimmed,
        color,
        createdAt: new Date().toISOString(),
      },
    ]);
    setDraftMemberName('');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    if (editingGroup) {
      onUpdateGroup(editingGroup.id, {
        name: trimmedName,
        type,
        currency,
        description: description.trim() ? description.trim() : undefined,
      });
      onClose();
      return;
    }

    const now = new Date().toISOString();
    // Include pending member text if user typed a name and hit Create directly
    const finalMembers = [...draftMembers];
    if (draftMemberName.trim()) {
      finalMembers.push({
        id: createId('mem'),
        name: draftMemberName.trim(),
        color: MEMBER_COLORS[finalMembers.length % MEMBER_COLORS.length],
        createdAt: now,
      });
    }

    onCreateGroup({
      id: createId('grp'),
      name: trimmedName,
      type,
      currency,
      description: description.trim() ? description.trim() : undefined,
      members: finalMembers,
      expenses: [],
      settlements: [],
      createdAt: now,
      updatedAt: now,
    });
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingGroup ? 'Edit Group Settings' : 'Create New Group'}
      subtitle={
        editingGroup
          ? 'Update group metadata or display currency'
          : 'Start a clean trip, room, or event ledger'
      }
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="group-name"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Group Name
          </label>
          <input
            id="group-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Coorg Weekend, Flat 402"
            className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="group-type"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Group Type
            </label>
            <select
              id="group-type"
              value={type}
              onChange={(e) => setType(e.target.value as GroupType)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {GROUP_TYPES.map((gt) => (
                <option key={gt.id} value={gt.id}>
                  {gt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="group-currency"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Currency
            </label>
            <select
              id="group-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {Object.values(CURRENCIES).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol}) — {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="group-description"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Description (optional)
          </label>
          <input
            id="group-description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Dates, location, or shared rent notes..."
            className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {!editingGroup && (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5 space-y-3">
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Add Members (optional — can also add later)
              </p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  value={draftMemberName}
                  onChange={(e) => setDraftMemberName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddDraftMember();
                    }
                  }}
                  placeholder="Enter member name..."
                  aria-label="New member name"
                  className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddDraftMember}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-slate-900 dark:bg-white px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>

            {draftMembers.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {draftMembers.map((m) => (
                  <span
                    key={m.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-1.5 pr-2 py-1 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    <MemberAvatar name={m.name} color={m.color} size="xs" />
                    {m.name}
                    <button
                      type="button"
                      onClick={() =>
                        setDraftMembers((prev) => prev.filter((item) => item.id !== m.id))
                      }
                      aria-label={`Remove ${m.name}`}
                      className="rounded-full p-0.5 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="min-h-[42px] rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {editingGroup ? 'Save Group' : 'Create Group'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
