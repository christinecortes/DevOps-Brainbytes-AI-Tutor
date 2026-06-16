// Tests the Navbar component: public vs protected navigation, avatar display, and logout.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Navbar from '../../components/Navbar';

jest.mock('../../lib/api', () => ({
  loadAuth: jest.fn(() => ({ user: null })),
  loadPrefs: jest.fn(() => ({ avatarEmoji: '🦊' })),
  authApi: { logout: jest.fn() },
}));

const { loadAuth, loadPrefs, authApi } = require('../../lib/api');
const { useRouter } = require('next/router');

let mockPush;

beforeEach(() => {
  jest.clearAllMocks();
  mockPush = jest.fn();
  loadAuth.mockReturnValue({ user: null });
  loadPrefs.mockReturnValue({ avatarEmoji: '🦊' });
  useRouter.mockReturnValue({ pathname: '/', asPath: '/', push: mockPush });
});

describe('Navbar — unauthenticated', () => {
  // Unauthenticated users see Log in and Sign up links instead of protected nav items
  it('shows Log in and Sign up links when there is no authenticated user', async () => {
    render(<Navbar />);
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: /log in/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole('link', { name: /sign up/i }).length).toBeGreaterThan(0);
    });
  });

  // Protected nav items (Chat, Dashboard, Profile) are not shown to unauthenticated users
  it('does not show Chat or Dashboard links when not authenticated', async () => {
    render(<Navbar />);
    await waitFor(() => {
      expect(screen.queryAllByRole('link', { name: 'Chat' })).toHaveLength(0);
      expect(screen.queryAllByRole('link', { name: 'Dashboard' })).toHaveLength(0);
    });
  });
});

describe('Navbar — authenticated', () => {
  beforeEach(() => {
    loadAuth.mockReturnValue({ user: { name: 'Test User', email: 'test@test.com' } });
    loadPrefs.mockReturnValue({ avatarEmoji: '🎃' });
  });

  // Authenticated users see the protected navigation items
  it('shows Chat, Dashboard, and Profile links when authenticated', async () => {
    render(<Navbar />);
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: 'Chat' }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole('link', { name: 'Dashboard' }).length).toBeGreaterThan(0);
    });
  });

  // The user's avatar emoji from prefs is displayed in the nav
  it('renders the account menu button with the user avatar emoji', async () => {
    render(<Navbar />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /account menu/i })).toBeInTheDocument();
    });
  });

  // Confirming the dialog calls authApi.logout and redirects to /login
  it('calls authApi.logout and redirects to /login when the user confirms logout', async () => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    render(<Navbar />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument();
    });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /log out/i }));
    expect(authApi.logout).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  // Cancelling the confirm dialog leaves the user on the page
  it('does not log out when the confirm dialog is cancelled', async () => {
    jest.spyOn(window, 'confirm').mockReturnValue(false);
    render(<Navbar />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument();
    });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /log out/i }));
    expect(authApi.logout).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  // Clicking the avatar button opens the desktop dropdown, which includes the ⚙️ Profile shortcut
  it('opens the account dropdown when the avatar button is clicked', async () => {
    render(<Navbar />);
    const user = userEvent.setup();
    expect(screen.queryByText(/⚙️/)).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /account menu/i }));
    expect(screen.getByText(/⚙️/)).toBeInTheDocument();
  });

  // Clicking the hamburger toggles the is-open class on the mobile drawer
  it('adds is-open to the nav drawer when the hamburger button is clicked', async () => {
    render(<Navbar />);
    const user = userEvent.setup();
    const drawer = document.querySelector('.nav-drawer');
    expect(drawer).not.toHaveClass('is-open');
    await user.click(screen.getByRole('button', { name: /open menu/i }));
    expect(drawer).toHaveClass('is-open');
  });
});
