import { describe, expect, it } from 'vitest';

import { GraphqlError } from '../errors/graphqlError';

import { formMessage, mapFieldErrors } from './fieldErrors';

const validation = new GraphqlError([
  {
    message: 'Check the highlighted fields.',
    extensions: {
      code: 'VALIDATION_ERROR',
      fields: [
        { path: 'input.name.family', rule: 'required', message: 'Family name is required.' },
        { path: 'input.name.family', rule: 'too_long', message: 'At most 80 characters.' },
        { path: 'input.birthDate', rule: 'future', message: 'Birth date cannot be in the future.' },
        { path: 'newPassword', rule: 'too_short', message: 'At least 12 characters.' },
      ],
    },
  },
]);

describe('mapFieldErrors', () => {
  it('keys by path without the prefix and keeps the first message per field', () => {
    expect(mapFieldErrors(validation)).toEqual({
      'name.family': 'Family name is required.',
      birthDate: 'Birth date cannot be in the future.',
      newPassword: 'At least 12 characters.',
    });
  });

  it('returns nothing for no error or an error without fields', () => {
    expect(mapFieldErrors(undefined)).toEqual({});
    expect(mapFieldErrors(GraphqlError.local('FORBIDDEN', 'Not allowed.'))).toEqual({});
  });
});

describe('formMessage', () => {
  it('is empty when every issue belongs to a field the form shows', () => {
    expect(formMessage(validation, ['name.family', 'birthDate', 'newPassword'])).toBe('');
  });

  it('lists the field messages when the form cannot place one of them', () => {
    expect(formMessage(validation, ['birthDate'])).toContain('Family name is required.');
  });

  it('uses the server sentence for non-field errors', () => {
    const error = GraphqlError.local('INVALID_CREDENTIALS', 'Email or password is incorrect.');
    expect(formMessage(error)).toBe('Email or password is incorrect.');
    expect(formMessage(undefined)).toBe('');
  });

  it('adds the wait when the server sends retryAfterSeconds', () => {
    const locked = new GraphqlError([
      {
        message: 'Account locked.',
        extensions: { code: 'ACCOUNT_LOCKED', retryAfterSeconds: 840 },
      },
    ]);
    expect(formMessage(locked)).toBe('Account locked. Try again in 14 minutes.');
    const soon = new GraphqlError([
      {
        message: 'Too many attempts.',
        extensions: { code: 'RATE_LIMITED', retryAfterSeconds: 20 },
      },
    ]);
    expect(formMessage(soon)).toBe('Too many attempts. Try again in 1 minute.');
  });
});
