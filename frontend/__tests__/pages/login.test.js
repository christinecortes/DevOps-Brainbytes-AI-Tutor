// Tests the LoginPage component: form rendering, loading state, error display, redirect behavior,
// and the show/hide password toggle.
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from '../../pages/login';

jest.mock('../../lib/api', () => ({
  authApi: { login: jest.fn() },
}));

const { authApi } = require('../../lib/api');
const { useRouter } = require('next/router');

let mockPush;
let user;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockPush = jest.fn();
  useRouter.mockReturnValue({ query: {}, push: mockPush, pathname: '/login' });
  user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime.bind(jest) });
});

afterEach(() => jest.useRealTimers());

describe('LoginPage', () => {
  // Email input, password input, and submit button are all present on initial render
  it('renders the form with email, password, and submit button', () => {
    render(<LoginPage />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    // Use exact label text 'Password' to avoid matching the "Show password" aria-label on the eye button
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
  });

  // Button becomes disabled and shows "Logging in…" while the API call is in flight
  it('disables the submit button and shows a loading label during login', async () => {
    authApi.login.mockReturnValue(new Promise(() => {}));
    render(<LoginPage />);
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    expect(screen.getByRole('button', { name: /logging in/i })).toBeDisabled();
  });

  // Error message from the server is shown when success is false
  it('displays the server error message when login returns success: false', async () => {
    authApi.login.mockResolvedValue({ success: false, message: 'Invalid credentials' });
    render(<LoginPage />);
    await user.type(screen.getByLabelText(/email/i), 'bad@test.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(screen.getByText('Invalid credentials')).toBeInTheDocument());
  });

  // Network or server errors are surfaced without crashing the page
  it('displays an error message when the API call throws', async () => {
    authApi.login.mockRejectedValue({ response: { data: { message: 'Server unavailable' } } });
    render(<LoginPage />);
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(screen.getByText('Server unavailable')).toBeInTheDocument());
  });

  // Successful login with no next param redirects to the home page
  it('redirects to / on successful login', async () => {
    authApi.login.mockResolvedValue({ success: true });
    render(<LoginPage />);
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/'));
  });

  // success: false with no message falls back to the generic "Login failed" string
  it('shows "Login failed" when the server returns success: false with no message', async () => {
    authApi.login.mockResolvedValue({ success: false });
    render(<LoginPage />);
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(screen.getByText('Login failed')).toBeInTheDocument());
  });

  // A thrown error with no .response falls back to the generic server message
  it('shows "Could not reach the server" when the API throws without a response body', async () => {
    authApi.login.mockRejectedValue(new Error('Network error'));
    render(<LoginPage />);
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() =>
      expect(screen.getByText(/could not reach the server/i)).toBeInTheDocument()
    );
  });

  // Login with ?next=%2Fchat redirects to the encoded path after success
  it('redirects to the decoded next param path on successful login', async () => {
    useRouter.mockReturnValue({ query: { next: '%2Fchat' }, push: mockPush, pathname: '/login' });
    authApi.login.mockResolvedValue({ success: true });
    render(<LoginPage />);
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/chat'));
  });

  // Clicking the eye button switches the input type between password and text
  it('toggles the password field between hidden and visible when the eye button is clicked', async () => {
    render(<LoginPage />);
    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });
});
