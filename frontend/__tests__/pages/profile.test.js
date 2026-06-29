// Tests the ProfilePage: loading, data display, save flow,
// error handling, avatar picker, and logout.
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProfilePage from '../../pages/profile';

jest.mock('../../lib/useRequireAuth', () => jest.fn(() => ({ ready: true, user: null })));

jest.mock('../../lib/api', () => ({
  userApi: { getProfile: jest.fn(), updateProfile: jest.fn() },
  authApi: { logout: jest.fn() },
  loadPrefs: jest.fn(() => ({
    avatarEmoji: '🦊',
    gradeLevel: 'College',
    dailyMinutesGoal: 30,
    studyGoals: '',
  })),
  savePrefs: jest.fn(),
  loadAuth: jest.fn(() => ({ token: 'tok', user: { name: 'Test User', _id: 'u1' } })),
}));

const { userApi, authApi } = require('../../lib/api');
const { useRouter } = require('next/router');

const PROFILE = {
  user: {
    name: 'Test User',
    email: 'test@test.com',
    preferredSubjects: [],
    avatarEmoji: '🦊',
    dailyMinutesGoal: 30,
    studyGoals: '',
  },
};

let mockPush;
let user;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockPush = jest.fn();
  useRouter.mockReturnValue({ push: mockPush });
  userApi.getProfile.mockResolvedValue(PROFILE);
  userApi.updateProfile.mockResolvedValue({ success: true });
  user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime.bind(jest) });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('ProfilePage — loading and data display', () => {
  // Component shows a loading message while the profile API call is in flight
  it('shows a loading message while the profile is being fetched', () => {
    userApi.getProfile.mockReturnValue(new Promise(() => {}));
    render(<ProfilePage />);
    expect(screen.getByText(/loading your profile/i)).toBeInTheDocument();
  });

  // Name and email from the API response are pre-filled into the form inputs
  it('pre-fills the name and email inputs after the profile loads', async () => {
    render(<ProfilePage />);
    expect(await screen.findByDisplayValue('Test User')).toBeInTheDocument();
    expect(screen.getByDisplayValue('test@test.com')).toBeInTheDocument();
  });

  // Failed fetch shows an error banner instead of crashing
  it('shows an error banner when the profile cannot be loaded', async () => {
    userApi.getProfile.mockRejectedValue(new Error('Network error'));
    render(<ProfilePage />);
    await waitFor(() =>
      expect(screen.getByText(/could not load your profile/i)).toBeInTheDocument()
    );
  });
});

describe('ProfilePage — save flow', () => {
  // Save button becomes disabled and shows "Saving…" while the request is in flight
  it('disables the save button and shows "Saving…" during save', async () => {
    render(<ProfilePage />);
    await screen.findByRole('button', { name: /save preferences/i });
    userApi.updateProfile.mockReturnValue(new Promise(() => {}));
    await user.click(screen.getByRole('button', { name: /save preferences/i }));
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
  });

  // Successful save shows the confirmation banner after the 2-second delay
  it('shows a success banner after preferences are saved', async () => {
    render(<ProfilePage />);
    await screen.findByRole('button', { name: /save preferences/i });
    await user.click(screen.getByRole('button', { name: /save preferences/i }));
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(screen.getByText(/saved/i)).toBeInTheDocument());
  });

  // Server error message is shown in the error banner on save failure
  it('shows the server error message when saving fails with a response', async () => {
    userApi.updateProfile.mockRejectedValue({
      response: { data: { message: 'Display name is too short' } },
    });
    render(<ProfilePage />);
    await screen.findByRole('button', { name: /save preferences/i });
    await user.click(screen.getByRole('button', { name: /save preferences/i }));
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() => expect(screen.getByText('Display name is too short')).toBeInTheDocument());
  });

  // Generic fallback is shown when the save error has no response body
  it('shows a generic error when saving fails without a response body', async () => {
    userApi.updateProfile.mockRejectedValue(new Error('Network error'));
    render(<ProfilePage />);
    await screen.findByRole('button', { name: /save preferences/i });
    await user.click(screen.getByRole('button', { name: /save preferences/i }));
    await act(async () => {
      jest.runAllTimers();
    });
    await waitFor(() =>
      expect(screen.getByText(/could not save your preferences/i)).toBeInTheDocument()
    );
  });
});

describe('ProfilePage — avatar picker', () => {
  // Selecting a new avatar chip updates the value that gets sent on save
  it('sends the newly selected avatar emoji when saving after changing it', async () => {
    render(<ProfilePage />);
    await screen.findByRole('button', { name: /save preferences/i });
    await user.click(screen.getByRole('button', { name: /pick 🐱/i }));
    await user.click(screen.getByRole('button', { name: /save preferences/i }));
    await waitFor(() =>
      expect(userApi.updateProfile).toHaveBeenCalledWith(
        expect.objectContaining({ avatarEmoji: '🐱' })
      )
    );
  });
});

describe('ProfilePage — logout', () => {
  // Confirming the dialog calls authApi.logout and redirects to the login page
  it('logs out and redirects to /login when the confirm dialog is accepted', async () => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    render(<ProfilePage />);
    await screen.findByRole('button', { name: /save preferences/i });
    await user.click(screen.getByRole('button', { name: /log out/i }));
    expect(authApi.logout).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  // Cancelling the dialog leaves the user on the page without logging out
  it('does not log out when the confirm dialog is cancelled', async () => {
    jest.spyOn(window, 'confirm').mockReturnValue(false);
    render(<ProfilePage />);
    await screen.findByRole('button', { name: /save preferences/i });
    await user.click(screen.getByRole('button', { name: /log out/i }));
    expect(authApi.logout).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
