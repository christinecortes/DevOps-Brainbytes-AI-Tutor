// Tests the global error handler middleware in isolation.
const errorMiddleware = require('../../../middleware/error.middleware');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

const req = {};
const next = jest.fn();

beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

describe('errorMiddleware', () => {
  // Custom status codes from the error object are forwarded to the client
  it('responds with err.statusCode when it is set', () => {
    const err = { statusCode: 422, message: 'Unprocessable entity', stack: '' };
    const res = mockRes();

    errorMiddleware(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Unprocessable entity' });
  });

  // Errors without a status code default to 500
  it('defaults to status 500 when err.statusCode is not set', () => {
    const err = { message: 'Something broke', stack: '' };
    const res = mockRes();

    errorMiddleware(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  // The error message is included in the response body
  it('includes err.message in the response body', () => {
    const err = { statusCode: 403, message: 'Forbidden', stack: '' };
    const res = mockRes();

    errorMiddleware(err, req, res, next);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Forbidden' }));
  });

  // Errors without a message fall back to a safe generic string
  it('defaults to "Internal Server Error" when err.message is not set', () => {
    const err = { stack: '' };
    const res = mockRes();

    errorMiddleware(err, req, res, next);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Internal Server Error' })
    );
  });

  // success is always false — an error is never a successful response
  it('always returns success: false in the response body', () => {
    const err = { statusCode: 400, message: 'Bad request', stack: '' };
    const res = mockRes();

    errorMiddleware(err, req, res, next);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });
});
