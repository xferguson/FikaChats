import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { TaskBrief } from './TaskBrief';

describe('TaskBrief', () => {
  it('shows the brief and collapses on toggle', () => {
    render(<TaskBrief briefEn="You have 80 kr. Get a hot drink." />);
    const toggle = screen.getByRole('button', { name: /Uppdrag/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('You have 80 kr. Get a hot drink.')).toBeVisible();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('You have 80 kr. Get a hot drink.')).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(screen.getByText('You have 80 kr. Get a hot drink.')).toBeInTheDocument();
  });

  it('can start collapsed', () => {
    render(<TaskBrief briefEn="Brief" defaultOpen={false} />);
    expect(screen.queryByText('Brief')).not.toBeInTheDocument();
  });
});
