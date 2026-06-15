// Configurable mock — tests can call useRouter.mockReturnValue({ ... }) per case
const useRouter = jest.fn(() => ({
  route: '/',
  pathname: '/',
  query: {},
  asPath: '/',
  push: jest.fn(),
  replace: jest.fn(),
  prefetch: jest.fn().mockResolvedValue(undefined),
  events: { on: jest.fn(), off: jest.fn(), emit: jest.fn() },
}));

module.exports = { useRouter };
