import { useState } from 'preact/hooks';

export interface TaskBriefProps {
  readonly briefEn: string;
  readonly defaultOpen?: boolean;
}

/** Collapsible English task brief shown at the top of a round. */
export function TaskBrief({ briefEn, defaultOpen = true }: TaskBriefProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section class="task-brief">
      <button
        type="button"
        class="task-brief__toggle"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        Uppdrag
      </button>
      {open ? <p class="task-brief__text">{briefEn}</p> : null}
    </section>
  );
}
