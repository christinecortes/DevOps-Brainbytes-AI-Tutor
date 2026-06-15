// Tests the express-validator chains for the auth routes (register and login)
// in isolation — no server or database required.
const { registerValidator, loginValidator } = require('../../../validators/auth.validator');
const { validate } = require('../../helpers/validate');

describe('registerValidator', () => {
  // All required fields provided with valid values should pass
  it('passes when name, email, and password are all valid', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'alice@test.com',
      password: 'secret123',
    });
    expect(result.isEmpty()).toBe(true);
  });

  // Missing name field should fail
  it('fails when name is absent', async () => {
    const result = await validate(registerValidator, {
      email: 'alice@test.com',
      password: 'secret123',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([expect.objectContaining({ msg: 'Name is required' })])
    );
  });

  // Name must be at least 2 characters
  it('fails when name is a single character', async () => {
    const result = await validate(registerValidator, {
      name: 'A',
      email: 'alice@test.com',
      password: 'secret123',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ msg: 'Name must be at least 2 characters' }),
      ])
    );
  });

  // Missing email should fail with a required message
  it('fails when email is absent', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      password: 'secret123',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([expect.objectContaining({ msg: 'Email is required' })])
    );
  });

  // Malformed email string should fail with format message
  it('fails when email is not a valid email address', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'not-an-email',
      password: 'secret123',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([expect.objectContaining({ msg: 'Invalid email format' })])
    );
  });

  // Missing password should fail
  it('fails when password is absent', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'alice@test.com',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([expect.objectContaining({ msg: 'Password is required' })])
    );
  });

  // Password shorter than 6 characters should fail
  it('fails when password is fewer than 6 characters', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'alice@test.com',
      password: 'abc',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ msg: 'Password must be at least 6 characters' }),
      ])
    );
  });

  // Exactly 6-character password is the minimum acceptable value
  it('passes when password is exactly 6 characters', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'alice@test.com',
      password: 'abcdef',
    });
    expect(result.isEmpty()).toBe(true);
  });
});

describe('loginValidator', () => {
  // Both fields valid should pass
  it('passes when email and password are both provided', async () => {
    const result = await validate(loginValidator, {
      email: 'alice@test.com',
      password: 'secret123',
    });
    expect(result.isEmpty()).toBe(true);
  });

  // Missing email should fail
  it('fails when email is absent', async () => {
    const result = await validate(loginValidator, { password: 'secret123' });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([expect.objectContaining({ msg: 'Email is required' })])
    );
  });

  // Bad email format should fail
  it('fails when email format is invalid', async () => {
    const result = await validate(loginValidator, {
      email: 'badformat',
      password: 'secret123',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([expect.objectContaining({ msg: 'Invalid email format' })])
    );
  });

  // Missing password should fail
  it('fails when password is absent', async () => {
    const result = await validate(loginValidator, { email: 'alice@test.com' });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([expect.objectContaining({ msg: 'Password is required' })])
    );
  });
});
