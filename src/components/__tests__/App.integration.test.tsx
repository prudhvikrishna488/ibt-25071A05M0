import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MotionConfig } from 'framer-motion';
import App from '../../App';

function renderApp() {
  return render(
    <MotionConfig reducedMotion="always">
      <App />
    </MotionConfig>,
  );
}

describe('SplitFlow App Integration', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
  });

  it('starts cleanly with zero fake data and loads the sample trip on demand', async () => {
    const user = userEvent.setup();
    renderApp();

    // Zero fake data initially
    expect(screen.getAllByRole('button', { name: /Load Sample Trip/i }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Goa Weekend Getaway/i)).not.toBeInTheDocument();

    // Load sample trip
    await user.click(screen.getAllByRole('button', { name: /Load Sample Trip/i })[0]);

    expect(await screen.findByRole('heading', { name: /Goa Weekend Getaway/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Aarav/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Diya/i).length).toBeGreaterThan(0);
  });

  it('creates a new group, validates exact split mismatches, adds expense, and settles up to All Settled', async () => {
    const user = userEvent.setup();
    renderApp();

    // Open Create Group modal from welcome screen
    await user.click(screen.getByRole('button', { name: /^Create Group$/i }));

    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Group Name/i), 'Flat 402');

    // Add 2 members using the GroupModal draft member input
    const memberInput = within(dialog).getByLabelText(/New member name/i);
    await user.type(memberInput, 'Rohan');
    await user.click(within(dialog).getByRole('button', { name: /^Add$/i }));

    await user.type(memberInput, 'Neha');
    await user.click(within(dialog).getByRole('button', { name: /^Add$/i }));

    await user.click(within(dialog).getByRole('button', { name: /^Create Group$/i }));

    expect(await screen.findByRole('heading', { name: /Flat 402/i })).toBeInTheDocument();

    // Add an expense
    await user.click(screen.getAllByRole('button', { name: /Add Expense/i })[0]);
    const expenseDialog = await screen.findByRole('dialog');
    await user.type(within(expenseDialog).getByLabelText(/Description/i), 'WiFi Bill');
    await user.type(within(expenseDialog).getByLabelText(/Amount/i), '1000');

    // Verify exact split enforces strict sum validation
    await user.click(within(expenseDialog).getByRole('button', { name: /^Exact$/i }));
    const rohanExactInput = within(expenseDialog).getByLabelText(/Exact amount for Rohan/i);
    await user.clear(rohanExactInput);
    await user.type(rohanExactInput, '100');
    const submitBtn = within(expenseDialog).getByRole('button', { name: /Add Expense/i });
    expect(submitBtn).toBeDisabled();
    expect(within(expenseDialog).getByText(/Short by/i)).toBeInTheDocument();

    // Verify percentage split enforces 100.00% sum validation
    await user.click(within(expenseDialog).getByRole('button', { name: /^Percentage$/i }));
    const rohanPctInput = within(expenseDialog).getByLabelText(/Percentage share for Rohan/i);
    await user.clear(rohanPctInput);
    await user.type(rohanPctInput, '10');
    expect(submitBtn).toBeDisabled();
    expect(within(expenseDialog).getByText(/Remaining:/i)).toBeInTheDocument();

    // Switch back to Equal split and submit
    await user.click(within(expenseDialog).getByRole('button', { name: /^Equal$/i }));
    expect(submitBtn).toBeEnabled();
    await user.click(submitBtn);

    // Navigate to Settle Up tab
    await user.click(screen.getByRole('tab', { name: /Settle Up/i }));

    // Click Settle Now on the simplified transfer (Neha pays Rohan ₹500.00)
    const settleBtn = await screen.findByRole('button', { name: /Settle Now/i });
    await user.click(settleBtn);

    const settleDialog = await screen.findByRole('dialog');
    await user.click(within(settleDialog).getByRole('button', { name: /Record Payment/i }));

    // Should now reach celebratory All Settled state
    expect(await screen.findByText(/All Settled Up!/i)).toBeInTheDocument();
  }, 15000);

  it('opens Pro Roadmap Drawer and Share/Export modal', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getAllByRole('button', { name: /Load Sample Trip/i })[0]);
    await screen.findByRole('heading', { name: /Goa Weekend Getaway/i });

    // Open Pro Roadmap
    await user.click(screen.getAllByRole('button', { name: /Pro Roadmap/i })[0]);
    expect(await screen.findByText(/AI Receipt OCR/i)).toBeInTheDocument();
    expect(screen.getByText(/Multi-Currency Live FX/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Close Pro Roadmap/i }));

    // Open Share & Export
    await user.click(screen.getByRole('button', { name: /Share \/ Export/i }));
    const shareDialog = await screen.findByRole('dialog');
    expect(within(shareDialog).getByText(/WhatsApp \/ Plain-Text Summary/i)).toBeInTheDocument();
  });
});
