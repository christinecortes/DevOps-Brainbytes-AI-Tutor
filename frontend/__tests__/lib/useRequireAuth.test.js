// Tests the useRequireAuth hook: redirects unauthenticated users
// and returns ready state for authenticated ones.
import { render, screen, waitFor } from '@testing-library/react';
import useRequireAuth from '../../lib/useRequireAuth';

jest.mock('../../lib/api', () => ({
  loadAuth: jest.fn(() => ({ token: null, user: null })),
}));

const { loadAuth } = require('../../lib/api');
const { useRouter } = require('next/router');

let mockReplace;

beforeEach(() => {
  jest.clearAllMocks();
  mockReplace = jest.fn();
  useRouter.mockReturnValue({ asPath: '/dashboard', replace: mockReplace });
});

// Thin wrapper so the hook can be exercised through a rendered component
function AuthTest() {
  const { ready, user } = useRequireAuth();
  return (
    <div>
      <span data-testid="ready">{String(ready)}</span>
      <span data-testid="user">{user?.name ?? 'none'}</span>
    </div>
  );
}

describe('useRequireAuth', () => {
  // Unauthenticated visitor is sent to /login with the original path encoded as the next param
  it('redirects to /login?next=<encoded-path> when there is no token', async () => {
    render(<AuthTest />);
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith('/login?next=%2Fdashboard')
    );
    expect(screen.getByTestId('ready')).toHaveTextContent('false');
  });

  // Authenticated user gets ready: true and the user object without any redirect
  it('returns ready: true and the user when a valid token is present', async () => {
    loadAuth.mockReturnValue({ token: 'tok', user: { name: 'Maria', email: 'maria@test.com' } });
    render(<AuthTest />);
    await waitFor(() =>
      expect(screen.getByTestId('ready')).toHaveTextContent('true')
    );
    expect(screen.getByTestId('user')).toHaveTextContent('Maria');
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
