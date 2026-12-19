import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { DEMO_STORAGE_KEY, REAL_STORAGE_KEY } from '../lib/storage';

describe('StudySprint UI end-to-end flows', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows full-screen splash animation for ~2.5s before revealing the app', () => {
    vi.useFakeTimers();
    render(<App />);

    expect(screen.getByTestId('splash-screen')).toBeInTheDocument();
    expect(screen.queryByTestId('weekly-total-hours')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2600);
    });

    expect(screen.queryByTestId('splash-screen')).not.toBeInTheDocument();
    expect(screen.getByTestId('weekly-total-hours')).toHaveTextContent('3 hrs');
  });

  it('renders StudySprint with reminders on top, default subjects (Social Science & Hindi), Confidence label, and scrollable history', () => {
    render(<App skipSplash />);

    expect(screen.getByRole('heading', { name: 'StudySprint' })).toBeInTheDocument();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(screen.getByText(/You haven't studied Science for 3 days\. Time to revise it!/i)).toBeInTheDocument();
    expect(screen.getByText(/You're 7 hours short of this week's target\./i)).toBeInTheDocument();
    expect(screen.getByTestId('weekly-total-hours')).toHaveTextContent('3 hrs');
    expect(screen.getByTestId('weakest-subject-name')).toHaveTextContent('Science');
    expect(screen.getByText(/Science Preboard/i)).toBeInTheDocument();
    expect(screen.getByTestId('history-scroll-container')).toHaveClass('overflow-y-auto');

    // Subject defaults updated: Social Science & Hindi present; Physics & History absent
    const chartBars = screen.getByTestId('subject-chart-bars');
    expect(chartBars).toHaveTextContent(/Social Science/i);
    expect(chartBars).toHaveTextContent(/Hindi/i);
    expect(chartBars).toHaveTextContent(/Confidence 3\.0\/5/i);
    expect(chartBars).not.toHaveTextContent(/Physics/i);
    expect(chartBars).not.toHaveTextContent(/History/i);
  });

  it('auto-saves session to history when primary Focus Timer completes', () => {
    vi.useFakeTimers();
    render(<App skipSplash />);

    fireEvent.change(screen.getByLabelText(/^Subject$/i, { selector: '#hero-timer-subject' }), {
      target: { value: 'Science' },
    });
    fireEvent.change(screen.getByLabelText(/Custom timer minutes/i), {
      target: { value: '15' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Timer confidence 4' }));
    fireEvent.click(screen.getByRole('button', { name: /Start Focus/i }));

    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000 + 500);
    });

    expect(screen.getByText(/auto-saved 15m of Science to history/i)).toBeInTheDocument();
    expect(screen.getByTestId('session-history-list').children).toHaveLength(6);
    expect(screen.queryByText(/haven't studied Science/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('action-toast')).toHaveTextContent(/Timer Complete · Science/i);

    fireEvent.click(screen.getByRole('button', { name: /Dismiss notification/i }));
    expect(screen.queryByTestId('action-toast')).not.toBeInTheDocument();
  });

  it('switches to Custom tab inside the unified logger and validates invalid inputs (F1)', () => {
    render(<App skipSplash />);

    fireEvent.click(screen.getByRole('tab', { name: 'Custom' }));

    fireEvent.click(screen.getByRole('button', { name: /Add Study Session/i }));
    expect(screen.getByText(/Please enter a subject name\./i)).toBeInTheDocument();
    expect(screen.getByText(/Please enter minutes studied\./i)).toBeInTheDocument();
    expect(screen.getByText(/Please select a confidence rating/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Subject/i, { selector: '#session-subject' }), {
      target: { value: 'Biology' },
    });
    fireEvent.change(screen.getByLabelText(/Minutes studied/i), { target: { value: '-20' } });
    fireEvent.change(screen.getByLabelText(/^Date/i), { target: { value: '2099-01-01' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Study Session/i }));

    expect(screen.getByText(/Minutes studied must be greater than 0\./i)).toBeInTheDocument();
    expect(screen.getByText(/Future dates cannot be logged/i)).toBeInTheDocument();
  });

  it('adds a custom Science session, updates alerts/totals immediately, and persists after refresh (F1, F2, F6)', () => {
    const { unmount } = render(<App skipSplash />);

    fireEvent.click(screen.getByRole('tab', { name: 'Custom' }));
    fireEvent.change(screen.getByLabelText(/^Subject/i, { selector: '#session-subject' }), {
      target: { value: 'Science' },
    });
    fireEvent.change(screen.getByLabelText(/Topic \/ Note/i), { target: { value: 'Optics' } });
    fireEvent.change(screen.getByLabelText(/Minutes studied/i), { target: { value: '60' } });
    fireEvent.click(screen.getByRole('radio', { name: /Confidence 4/i }));
    fireEvent.click(screen.getByRole('button', { name: /Add Study Session/i }));

    expect(screen.queryByText(/haven't studied Science/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('weekly-total-hours')).toHaveTextContent('4 hrs');
    expect(screen.getByText(/You're 6 hours short of this week's target\./i)).toBeInTheDocument();
    expect(screen.getByTestId('session-history-list').children).toHaveLength(6);

    unmount();
    render(<App skipSplash />);
    expect(screen.getByTestId('weekly-total-hours')).toHaveTextContent('4 hrs');
    expect(screen.getByTestId('session-history-list').children).toHaveLength(6);
  });

  it('edits and deletes a record, shows upward notification with Undo, and updates dashboard immediately (F3)', () => {
    render(<App skipSplash />);

    const editBtn = screen.getByRole('button', { name: /Edit Science session/i });
    fireEvent.click(editBtn);

    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Minutes studied/i), {
      target: { value: '80' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '5' }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Save Changes/i }));

    expect(screen.getByTestId('weekly-total-hours')).toHaveTextContent('4 hrs');
    expect(screen.getByTestId('weakest-subject-name')).not.toHaveTextContent('Science');
    expect(screen.getByTestId('action-toast')).toHaveTextContent(/Session Updated · Science/i);

    fireEvent.click(screen.getByRole('button', { name: /Delete Hindi session/i }));
    expect(screen.getByTestId('weekly-total-hours')).toHaveTextContent('3.5 hrs');
    expect(screen.getByTestId('session-history-list').children).toHaveLength(4);
    expect(screen.getByTestId('action-toast')).toHaveTextContent(/Deleted Hindi/i);

    fireEvent.click(screen.getByRole('button', { name: /Undo/i }));
    expect(screen.getByTestId('weekly-total-hours')).toHaveTextContent('4 hrs');
    expect(screen.getByTestId('session-history-list').children).toHaveLength(5);
  });

  it('opens Streak menu from navbar and KPI card and updates hovered day hours', () => {
    render(<App skipSplash />);

    fireEvent.click(screen.getByRole('button', { name: /View study streak details/i }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/4 Day Streak/i);
    expect(screen.getByTestId('streak-days-grid').children).toHaveLength(14);
    fireEvent.click(screen.getByRole('button', { name: /Close streak dialog/i }));

    fireEvent.click(screen.getByRole('button', { name: /Open study streak details/i }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/4 Day Streak/i);
  });

  it('filters history (F4), updates weekly goal (F5), and toggles Dark/Demo modes in Settings', () => {
    const { unmount } = render(<App skipSplash />);

    // Filter
    fireEvent.change(screen.getByLabelText(/Search study sessions/i), {
      target: { value: 'Algebra' },
    });
    expect(screen.getByTestId('session-history-list').children).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /Clear Filters/i }));
    expect(screen.getByTestId('session-history-list').children).toHaveLength(5);

    // Goal
    fireEvent.click(screen.getByRole('button', { name: /Edit weekly study hours goal/i }));
    fireEvent.change(screen.getByLabelText(/Target hours per week/i), {
      target: { value: '3' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save weekly goal/i }));
    expect(screen.getByTestId('weekly-goal-display')).toHaveTextContent('100%');
    expect(screen.getByTestId('action-toast')).toHaveTextContent(/Weekly Goal Updated/i);
    expect(window.localStorage.getItem(DEMO_STORAGE_KEY)).toContain('"weeklyGoalHours":3');

    // Settings: Light mode & Personal mode
    fireEvent.click(screen.getByRole('button', { name: /Open settings/i }));
    fireEvent.click(screen.getByRole('switch', { name: /Toggle dark mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(screen.getByTestId('action-toast')).toHaveTextContent(/Light Mode On/i);

    fireEvent.click(screen.getByRole('switch', { name: /Toggle demo mode/i }));
    expect(screen.getByTestId('action-toast')).toHaveTextContent(/Personal Workspace Active/i);
    fireEvent.click(screen.getByRole('button', { name: /Close settings/i }));

    expect(screen.queryByText(/Science/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Demo')).not.toBeInTheDocument();
    expect(screen.getByTestId('weekly-total-hours')).toHaveTextContent('0 hrs');

    // Save personal session via timer Save Session button
    fireEvent.change(screen.getByLabelText(/^Subject$/i, { selector: '#hero-timer-subject' }), {
      target: { value: 'Economics' },
    });
    fireEvent.change(screen.getByLabelText(/Custom timer minutes/i), {
      target: { value: '60' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Timer confidence 5' }));
    fireEvent.click(screen.getByRole('button', { name: /Save Session/i }));

    expect(screen.getByTestId('weekly-total-hours')).toHaveTextContent('1 hr');
    expect(window.localStorage.getItem(REAL_STORAGE_KEY)).toContain('Economics');

    unmount();
    render(<App skipSplash />);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(screen.getByTestId('weekly-total-hours')).toHaveTextContent('1 hr');
  });
});
