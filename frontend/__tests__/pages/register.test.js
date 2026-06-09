// Tests the RegisterPage component: form rendering, client-side validation, loading state,
// error display, and redirect on success.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegisterPage from '../../pages/register';

jest.mock('../../lib/api', () => ({
  authApi: { register: jest.fn() },
}));

const { authApi } = require('../../lib/api');
const { useRouter } = require('next/router');

let mockPush;

beforeEach(() => {
  jest.clearAllMocks();
  mockPush = jest.fn();
  useRouter.mockReturnValue({ query: {}, push: mockPush, pathname: '/register' });
});

describe('RegisterPage', () => {
  // Name, email, password inputs and the submit button are all visible on mount
  it('renders the form with name, email, password inputs and submit button', () => {
    render(<RegisterPage />);
    expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  // Short password is caught client-side before any API call is made
  it('shows a validation error and skips the API when password is under 6 characters', async () => {
    render(<RegisterPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/your name/i), 'Test User');
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText(/password/i), '123');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  // Button becomes disabled and shows "Creating account…" while the request is in flight
  it('disables the submit button and shows a loading label during registration', async () => {
    authApi.register.mockReturnValue(new Promise(() => {}));
    render(<RegisterPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/your name/i), 'Test User');
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByRole('button', { name: /creating account/i })).toBeDisabled();
  });

  // Error message from the server is shown when success is false
  it('displays the server error message when registration returns success: false', async () => {
    authApi.register.mockResolvedValue({ success: false, message: 'Email already in use' });
    render(<RegisterPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/your name/i), 'Test User');
    await user.type(screen.getByLabelText(/email/i), 'taken@test.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => expect(screen.getByText('Email already in use')).toBeInTheDocument());
  });

  // Network or server errors are surfaced without crashing the page
  it('displays an error message when the API call throws', async () => {
    authApi.register.mockRejectedValue({ response: { data: { message: 'Server error' } } });
    render(<RegisterPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/your name/i), 'Test User');
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => expect(screen.getByText('Server error')).toBeInTheDocument());
  });

  // Validator.js error format (errors array) is shown instead of the generic message
  it('shows the first validation error when the API returns an errors array', async () => {
    authApi.register.mockRejectedValue({
      response: { data: { errors: [{ msg: 'Email is already in use' }] } },
    });
    render(<RegisterPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/your name/i), 'Test User');
    await user.type(screen.getByLabelText(/email/i), 'taken@test.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => expect(screen.getByText('Email is already in use')).toBeInTheDocument());
  });

  // A thrown error with no .response falls back to the generic server message
  it('shows "Could not reach the server" when the API throws without a response body', async () => {
    authApi.register.mockRejectedValue(new Error('Network error'));
    render(<RegisterPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/your name/i), 'Test User');
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() =>
      expect(screen.getByText(/could not reach the server/i)).toBeInTheDocument()
    );
  });

  // Successful registration redirects to the home page
  it('redirects to / on successful registration', async () => {
    authApi.register.mockResolvedValue({ success: true });
    render(<RegisterPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/your name/i), 'Test User');
    await user.type(screen.getByLabelText(/email/i), 'new@test.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/'));
  });
});
