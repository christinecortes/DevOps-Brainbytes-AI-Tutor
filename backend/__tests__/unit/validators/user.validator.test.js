// Tests the express-validator chains for PUT /api/users/profile.
// All fields are optional, so an empty body must always pass.
const { updateProfileValidator } = require('../../../validators/user.validator');
const { validate } = require('../../helpers/validate');

describe('updateProfileValidator', () => {
  // An entirely empty body is valid because every field is optional
  it('passes with an empty body since all fields are optional', async () => {
    const result = await validate(updateProfileValidator, {});
    expect(result.isEmpty()).toBe(true);
  });

  // Name that meets the minimum length should pass
  it('passes when name meets the minimum length of 2 characters', async () => {
    const result = await validate(updateProfileValidator, { name: 'Al' });
    expect(result.isEmpty()).toBe(true);
  });

  // Name that is too short should fail
  it('fails when name is provided but is only 1 character', async () => {
    const result = await validate(updateProfileValidator, { name: 'A' });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ msg: 'Name must be at least 2 characters' }),
      ])
    );
  });

  // preferredSubjects must be an array when provided
  it('fails when preferredSubjects is a string instead of an array', async () => {
    const result = await validate(updateProfileValidator, { preferredSubjects: 'Math' });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ msg: 'Preferred subjects must be an array' }),
      ])
    );
  });

  // A valid array of subjects should pass
  it('passes when preferredSubjects is a valid array', async () => {
    const result = await validate(updateProfileValidator, {
      preferredSubjects: ['Math', 'Science'],
    });
    expect(result.isEmpty()).toBe(true);
  });

  // dailyMinutesGoal of 0 is below the minimum of 1
  it('fails when dailyMinutesGoal is 0', async () => {
    const result = await validate(updateProfileValidator, { dailyMinutesGoal: 0 });
    expect(result.isEmpty()).toBe(false);
  });

  // dailyMinutesGoal above 1440 exceeds one day
  it('fails when dailyMinutesGoal exceeds 1440', async () => {
    const result = await validate(updateProfileValidator, { dailyMinutesGoal: 1441 });
    expect(result.isEmpty()).toBe(false);
  });

  // A valid dailyMinutesGoal within range should pass
  it('passes when dailyMinutesGoal is within the valid range of 1–1440', async () => {
    const result = await validate(updateProfileValidator, { dailyMinutesGoal: 60 });
    expect(result.isEmpty()).toBe(true);
  });

  // studyGoals over 240 characters should fail
  it('fails when studyGoals exceeds 240 characters', async () => {
    const result = await validate(updateProfileValidator, { studyGoals: 'a'.repeat(241) });
    expect(result.isEmpty()).toBe(false);
  });

  // studyGoals at exactly 240 characters should pass
  it('passes when studyGoals is exactly 240 characters', async () => {
    const result = await validate(updateProfileValidator, { studyGoals: 'a'.repeat(240) });
    expect(result.isEmpty()).toBe(true);
  });

  // avatarEmoji must be a string when provided
  it('passes when avatarEmoji is a valid emoji string', async () => {
    const result = await validate(updateProfileValidator, { avatarEmoji: '🦊' });
    expect(result.isEmpty()).toBe(true);
  });
});
