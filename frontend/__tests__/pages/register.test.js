// Tests the RegisterPage component: form rendering, client-side validation (strength + confirm),
// loading state, error display, redirect on success, and show/hide password toggles.
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegisterPage from '../../pages/register';

jest.mock('../../lib/api', () => ({
  authApi: { register: jest.fn() },
}));

const { authApi } = require('../../lib/api');
const { useRouter } = require('next/router');

// Meets all strong-password rules: 8+ chars, uppercase, lowercase, number, special char
const VALID_PASSWORD = 'Password1!';

let mockPush;
let user;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockPush = jest.fn();
  useRouter.mockReturnValue({ query: {}, push: mockPush, pathname: '/register' });
  user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime.bind(jest) });
});

afterEach(() => jest.useRealTimers());

// Fills out all fields with valid values and submits the form
async function fillAndSubmit({ password = VALID_PASSWORD, confirm = VALID_PASSWORD } = {}) {
  await user.type(screen.getByLabelText(/your name/i), 'Test User');
  await user.type(screen.getByLabelText(/email/i), 'test@test.com');
  // Use exact label text to avoid matching the eye button's aria-label
  await user.type(screen.getByLabelText('Password'), password);
  await user.type(screen.getByLabelText('Confirm password'), confirm);
  await user.click(screen.getByRole('button', { name: /create account/i }));
}

describe('RegisterPage', () => {
  // All four inputs and the submit button are present on initial render
  it('renders the form with name, email, password, confirm password inputs and submit button', () => {
    render(<RegisterPage />);
    expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  // Short password is caught client-side before any API call is made
  it('shows a validation error and skips the API when password is under 8 characters', async () => {
    render(<RegisterPage />);
    await user.type(screen.getByLabelText(/your name/i), 'Test User');
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText('Password'), '123');
    await user.type(screen.getByLabelText('Confirm password'), '123');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  // Missing uppercase letter is caught client-side
  it('shows a validation error when the password has no uppercase letter', async () => {
    render(<RegisterPage />);
    await user.type(screen.getByLabelText(/your name/i), 'Test User');
    await user.type(screen.getByLabelText(/email/i), 'test@test.com');
    await user.type(screen.getByLabelText('Password'), 'password1!');
    await user.type(screen.getByLabelText('Confirm password'), 'password1!');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByText(/uppercase/i)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  // Mismatched confirm password is caught client-side
  it('shows an error and skips the API when passwords do not match', async () => {
    render(<RegisterPage />);
    await fillAndSubmit({ password: VALID_PASSWORD, confirm: 'Different1!' });
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  // Button becomes disabled and shows "Creating account…" while the request is in flight
  it('disables the submit button and shows a loading label during registration', async () => {
    authApi.register.mockReturnValue(new Promise(() => {}));
    render(<RegisterPage />);
    await fillAndSubmit();
    expect(screen.getByRole('button', { name: /creating account/i })).toBeDisabled();
  });

  // Error message from the server is shown when success is false
  it('displays the server error message when registration returns success: false', async () => {
    authApi.register.mockResolvedValue({ success: false, message: 'Email already in use' });
    render(<RegisterPage />);
    await fillAndSubmit();
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(screen.getByText('Email already in use')).toBeInTheDocument());
  });

  // Network or server errors are surfaced without crashing the page
  it('displays an error message when the API call throws', async () => {
    authApi.register.mockRejectedValue({ response: { data: { message: 'Server error' } } });
    render(<RegisterPage />);
    await fillAndSubmit();
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(screen.getByText('Server error')).toBeInTheDocument());
  });

  // Validator.js error format (errors array) is shown instead of the generic message
  it('shows the first validation error when the API returns an errors array', async () => {
    authApi.register.mockRejectedValue({
      response: { data: { errors: [{ msg: 'Email is already in use' }] } },
    });
    render(<RegisterPage />);
    await fillAndSubmit();
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(screen.getByText('Email is already in use')).toBeInTheDocument());
  });

  // A thrown error with no .response falls back to the generic server message
  it('shows "Could not reach the server" when the API throws without a response body', async () => {
    authApi.register.mockRejectedValue(new Error('Network error'));
    render(<RegisterPage />);
    await fillAndSubmit();
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() =>
      expect(screen.getByText(/could not reach the server/i)).toBeInTheDocument()
    );
  });

  // Successful registration redirects to the home page
  it('redirects to / on successful registration', async () => {
    authApi.register.mockResolvedValue({ success: true });
    render(<RegisterPage />);
    await fillAndSubmit();
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/'));
  });

  // Clicking the eye button on the password field toggles its type
  it('toggles the password field between hidden and visible', async () => {
    render(<RegisterPage />);
    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');
    // There are two "Show password" buttons; getAllByRole lets us pick the first one
    await user.click(screen.getAllByRole('button', { name: /show password/i })[0]);
    expect(passwordInput).toHaveAttribute('type', 'text');
    await user.click(screen.getAllByRole('button', { name: /hide password/i })[0]);
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  // Clicking the eye button on the confirm password field toggles its type
  it('toggles the confirm password field between hidden and visible', async () => {
    render(<RegisterPage />);
    const confirmInput = screen.getByLabelText('Confirm password');
    expect(confirmInput).toHaveAttribute('type', 'password');
    await user.click(screen.getAllByRole('button', { name: /show password/i })[1]);
    expect(confirmInput).toHaveAttribute('type', 'text');
    await user.click(screen.getAllByRole('button', { name: /hide password/i })[1]);
    expect(confirmInput).toHaveAttribute('type', 'password');
  });
});
