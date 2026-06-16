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
      password: 'Secret123!',
    });
    expect(result.isEmpty()).toBe(true);
  });

  // Missing name field should fail
  it('fails when name is absent', async () => {
    const result = await validate(registerValidator, {
      email: 'alice@test.com',
      password: 'Secret123!',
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
      password: 'Secret123!',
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
      password: 'Secret123!',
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
      password: 'Secret123!',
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

  // Password shorter than 8 characters should fail
  it('fails when password is fewer than 8 characters', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'alice@test.com',
      password: 'abc',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ msg: 'Password must be at least 8 characters' }),
      ])
    );
  });

  // Exactly 8 characters but meeting all complexity rules is the minimum acceptable value
  it('passes when password is exactly 8 characters and meets all complexity rules', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'alice@test.com',
      password: 'Secret1!',
    });
    expect(result.isEmpty()).toBe(true);
  });

  // Password missing uppercase letter should fail
  it('fails when password has no uppercase letter', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'alice@test.com',
      password: 'secret1!',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ msg: 'Password must contain at least 1 uppercase letter' }),
      ])
    );
  });

  // Password missing lowercase letter should fail
  it('fails when password has no lowercase letter', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'alice@test.com',
      password: 'SECRET1!',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ msg: 'Password must contain at least 1 lowercase letter' }),
      ])
    );
  });

  // Password missing a number should fail
  it('fails when password has no number', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'alice@test.com',
      password: 'SecretABC!',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ msg: 'Password must contain at least 1 number' }),
      ])
    );
  });

  // Password missing a special character should fail
  it('fails when password has no special character', async () => {
    const result = await validate(registerValidator, {
      name: 'Alice',
      email: 'alice@test.com',
      password: 'Secret123',
    });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ msg: 'Password must contain at least 1 special character' }),
      ])
    );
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
