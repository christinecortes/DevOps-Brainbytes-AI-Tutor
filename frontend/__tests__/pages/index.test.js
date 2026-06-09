// Tests the Home page: signed-out hero view vs signed-in greeting based on auth state.
import { render, screen } from '@testing-library/react';
import Home from '../../pages/index';

jest.mock('../../lib/api', () => ({
  loadAuth:  jest.fn(() => ({ user: null })),
  loadPrefs: jest.fn(() => ({ avatarEmoji: '🦊' })),
}));

const { loadAuth, loadPrefs } = require('../../lib/api');
const { useRouter } = require('next/router');

beforeEach(() => {
  jest.clearAllMocks();
  loadAuth.mockReturnValue({ user: null });
  loadPrefs.mockReturnValue({ avatarEmoji: '🦊' });
  useRouter.mockReturnValue({ pathname: '/', query: {}, push: jest.fn() });
});

describe('Home — signed-out view', () => {
  // Unauthenticated visitors see the hero section with the BrainBytes welcome heading
  it('renders the BrainBytes welcome heading when there is no logged-in user', async () => {
    render(<Home />);
    expect(await screen.findByText(/welcome to brainbytes/i)).toBeInTheDocument();
  });

  // Unauthenticated visitors see a link to register and a link to log in
  it('shows Get started and Log in links when the user is not authenticated', async () => {
    render(<Home />);
    expect(await screen.findByText(/get started/i)).toBeInTheDocument();
    expect(screen.getByText(/i already have an account/i)).toBeInTheDocument();
  });
});

describe('Home — signed-in view', () => {
  // Authenticated users see a personalised greeting with their name
  it('renders a personalised greeting with the user name when authenticated', async () => {
    loadAuth.mockReturnValue({ user: { name: 'Maria', email: 'maria@test.com' } });
    render(<Home />);
    expect(await screen.findByText(/maria/i)).toBeInTheDocument();
  });

  // Authenticated users see quick-action cards linking to the main app areas
  it('shows action cards for Chat, dashboard progress, and Personalize when authenticated', async () => {
    loadAuth.mockReturnValue({ user: { name: 'Maria', email: 'maria@test.com' } });
    render(<Home />);
    expect(await screen.findByText(/start a chat/i)).toBeInTheDocument();
    expect(screen.getByText(/see your progress/i)).toBeInTheDocument();
    expect(screen.getByText(/personalize/i)).toBeInTheDocument();
  });
});
