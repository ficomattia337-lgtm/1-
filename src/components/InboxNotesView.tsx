import React, { useState } from 'react';
import { Inbox, Plus, CheckCircle2, Circle, Trash2 } from 'lucide-react';
import { AppState, NoteItem } from '../types/os';
import { formatISODate } from '../data/mockData';

interface InboxNotesViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

export const InboxNotesView: React.FC<InboxNotesViewProps> = ({ state, onUpdateState }) => {
  const [filterKind, setFilterKind] = useState<'all' | NoteItem['kind']>('all');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [kind, setKind] = useState<NoteItem['kind']>('nota');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    const item: NoteItem = {
      id: `note-${Date.now()}`,
      title: title.trim() || 'Appunto rapido',
      content: content.trim(),
      kind,
      done: false,
      createdAt: formatISODate(new Date()),
    };
    onUpdateState((prev) => ({
      ...prev,
      notes: [item, ...prev.notes],
    }));
    setTitle('');
    setContent('');
  };

  const toggleDone = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, done: !n.done } : n)),
    }));
  };

  const deleteNote = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  };

  const visibleNotes =
    filterKind === 'all' ? state.notes : state.notes.filter((n) => n.kind === filterKind);

  const kindLabel: Record<NoteItem['kind'], string> = {
    nota: 'Nota',
    todo: 'To-Do',
    idea: 'Idea',
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
        <div className="flex items-center gap-2">
          <Inbox className="w-5 h-5 text-violet-500" />
          <div>
            <h1 className="font-display text-xl font-bold">Inbox & Note Rapide</h1>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Cattura idee, liste e appunti al volo per liberare la mente
            </p>
          </div>
        </div>

        <form onSubmit={handleAdd} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titolo breve..."
              className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none focus:border-violet-400"
            />
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as NoteItem['kind'])}
              className="px-3.5 py-2.5 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700"
            >
              <option value="nota">Nota</option>
              <option value="todo">To-Do</option>
              <option value="idea">Idea</option>
            </select>
          </div>
          <textarea
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Scrivi il contenuto dell'appunto o i punti della lista..."
            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none focus:border-violet-400 resize-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Salva nell&apos;Inbox</span>
          </button>
        </form>
      </section>

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'nota', 'todo', 'idea'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilterKind(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
              filterKind === f
                ? 'bg-zinc-900 dark:bg-indigo-500 text-white'
                : 'bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-800 text-zinc-600 dark:text-slate-300'
            }`}
          >
            {f === 'all' ? 'Tutti' : kindLabel[f]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleNotes.map((note) => (
          <div
            key={note.id}
            className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-slate-400">
                <span>
                  {kindLabel[note.kind]} · {note.createdAt}
                </span>
                <button
                  onClick={() => deleteNote(note.id)}
                  aria-label="Elimina nota"
                  className="p-1 rounded-lg hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <h2
                className={`font-display text-base font-semibold ${
                  note.done ? 'line-through opacity-60' : ''
                }`}
              >
                {note.title}
              </h2>
              {note.content && (
                <p className="text-xs text-zinc-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {note.content}
                </p>
              )}
            </div>

            {note.kind === 'todo' && (
              <button
                onClick={() => toggleDone(note.id)}
                className="pt-2 border-t border-zinc-100 dark:border-slate-800 flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-slate-300 cursor-pointer"
              >
                {note.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Circle className="w-4 h-4 text-zinc-400" />
                )}
                <span>{note.done ? 'Completato' : 'Segna completato'}</span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
