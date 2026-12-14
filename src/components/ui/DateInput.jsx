import { useEffect, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';

export default function DateInput({ label, value, onChange }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = e => {
      if (!root.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  const date = value ? new Date(value + 'T00:00:00') : undefined;
  const selected = date && !isNaN(date.getTime()) ? date : undefined;
  return <div className="date" ref={root} onKeyDown={e => {
    if (e.key === 'Escape') close();
  }}>
    <button ref={trigger} aria-expanded={open} onClick={() => setOpen(!open)}>
      <CalendarDays size={16} strokeWidth={1.6} aria-hidden="true" />
      <span>{label}</span> {value || 'Any date'}
    </button>
    {open && <div className="calendar">
      <DayPicker mode="single" selected={selected} defaultMonth={selected} autoFocus
        onSelect={day => {
          onChange(day ? [day.getFullYear(), day.getMonth()+1, day.getDate()]
            .map(n => String(n).padStart(2,'0')).join('-') : '');
          close();
        }} />
    </div>}
  </div>;
}
