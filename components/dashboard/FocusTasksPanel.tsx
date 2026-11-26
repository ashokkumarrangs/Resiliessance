"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckSquare, CheckCircle2, Briefcase, User, ChevronRight } from 'lucide-react';
import { UnifiedAgendaItem } from '@/lib/services/tasks';

interface FocusTasksPanelProps {
  agendaItems: UnifiedAgendaItem[];
  handleCompleteTask: (id: string, name: string, type: 'personal' | 'work') => void;
  tasksDone: number;
  tasksTotal: number;
}

export function FocusTasksPanel({
  agendaItems = [],
  handleCompleteTask,
  tasksDone,
  tasksTotal,
}: FocusTasksPanelProps) {
  const [activeFilter, setActiveFilter] = useState<'all' | 'personal' | 'work'>('all');

  const personalItems = agendaItems.filter(i => i.type === 'personal' && !i.completed);
  const workItems = agendaItems.filter(i => i.type === 'work' && !i.completed);

  const displayedItems = agendaItems
    .filter(i => !i.completed)
    .filter(i => {
      if (activeFilter === 'personal') return i.type === 'personal';
      if (activeFilter === 'work') return i.type === 'work';
      return true;
    })
    // Sort: High priority first, then normal
    .sort((a, b) => {
      if (a.priority === 'high' && b.priority !== 'high') return -1;
      if (b.priority === 'high' && a.priority !== 'high') return 1;
      return 0;
    });

  return (
    <div className="bg-card rounded-md border border-border shadow-sm p-6 flex flex-col justify-between group hover:scale-[1.01] transition-all">
      {/* Top Header */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="text-[10px] font-black text-muted-foreground tracking-wider flex items-center gap-2 uppercase">
            <CheckSquare size={16} className="text-primary" /> Today's Agenda
          </div>
          <span className="text-[10px] font-black text-primary px-2 py-0.5 rounded-full bg-primary/10">
            {tasksDone}/{tasksTotal} Done
          </span>
        </div>

        {/* Filter Pills */}
        <div className="flex gap-1.5 mb-4">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
              activeFilter === 'all'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted/40 text-muted-foreground hover:bg-muted'
            }`}
          >
            All ({personalItems.length + workItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('personal')}
            className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
              activeFilter === 'personal'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted/40 text-muted-foreground hover:bg-muted'
            }`}
          >
            <User size={10} /> Personal ({personalItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('work')}
            className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
              activeFilter === 'work'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted/40 text-muted-foreground hover:bg-muted'
            }`}
          >
            <Briefcase size={10} /> SquareShift ({workItems.length})
          </button>
        </div>

        {/* Tasks List */}
        <div className="space-y-2 max-h-[220px] overflow-y-auto no-scrollbar pr-1">
          {displayedItems.length > 0 ? (
            displayedItems.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-2 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors group/item"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    role="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleCompleteTask(item.id, item.title, item.type);
                    }}
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                      item.priority === 'high'
                        ? 'border-rose-500/60 hover:bg-rose-500/10'
                        : item.type === 'work'
                        ? 'border-blue-500/60 hover:bg-blue-500/10'
                        : 'border-border/80 hover:bg-primary/10'
                    }`}
                  >
                    <div
                      className={`w-2 h-2 rounded scale-0 group-hover/item:scale-100 transition-transform duration-200 ${
                        item.priority === 'high'
                          ? 'bg-rose-500'
                          : item.type === 'work'
                          ? 'bg-blue-500'
                          : 'bg-primary'
                      }`}
                    />
                  </div>
                  <span className="text-xs font-bold text-foreground truncate">{item.title}</span>
                </div>

                {/* Priority / Project Tag */}
                <div className="shrink-0 flex items-center gap-1">
                  {item.priority === 'high' && (
                    <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500">
                      High
                    </span>
                  )}
                  {item.type === 'work' ? (
                    <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 max-w-[80px] truncate">
                      {item.projectName || 'Project'}
                    </span>
                  ) : (
                    <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                      Personal
                    </span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-6">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-500/10 px-3 py-1.5 rounded-full">
                <CheckCircle2 size={14} /> All {activeFilter !== 'all' ? activeFilter : ''} tasks completed!
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Navigation Links */}
      <div className="flex items-center justify-between pt-3 border-t border-border/20 mt-3 text-[10px] font-bold text-muted-foreground">
        <Link href="/tasks/inbox" className="hover:text-primary transition-colors flex items-center gap-0.5">
          Personal Tasks <ChevronRight size={10} />
        </Link>
        <Link href="/squareshift/notes" className="hover:text-primary transition-colors flex items-center gap-0.5">
          SquareShift Projects <ChevronRight size={10} />
        </Link>
      </div>
    </div>
  );
}
