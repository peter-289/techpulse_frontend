import { describe, expect, it } from 'vitest';
import {
  ApiError,
  getErrorCode,
  getErrorDetail,
  getErrorStatus,
  normalizeAxiosError,
} from './api-error';

describe('ApiError', () => {
  it('preserves its prototype and fields', () => {
    const error = new ApiError(404, 'Not found', { id: 1 }, 'NOT_FOUND');
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ApiError');
    expect(error.status).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
    expect(error.details).toEqual({ id: 1 });
    expect(error.isNetworkError).toBe(false);
  });
});

describe('getErrorStatus', () => {
  it('reads the status from a normalized ApiError', () => {
    expect(getErrorStatus(new ApiError(403, 'Forbidden'))).toBe(403);
    expect(getErrorStatus(new ApiError(0, 'Offline', undefined, 'NETWORK_ERROR', true))).toBe(0);
  });

  it('reads the status from a raw Axios-shaped error', () => {
    expect(getErrorStatus({ response: { status: 502 } })).toBe(502);
  });

  it('returns undefined when no status is available', () => {
    expect(getErrorStatus(new Error('offline'))).toBeUndefined();
    expect(getErrorStatus({ response: {} })).toBeUndefined();
    expect(getErrorStatus(null)).toBeUndefined();
  });
});

describe('getErrorDetail', () => {
  it('prefers string details over response data', () => {
    const error = new ApiError(400, 'Bad request', 'Plain detail');
    expect(getErrorDetail(error)).toBe('Plain detail');
  });

  it('reads a string response body', () => {
    expect(getErrorDetail({ response: { data: 'Raw response body' } })).toBe('Raw response body');
  });

  it('extracts detail, message or error from an object body', () => {
    expect(getErrorDetail({ details: { detail: 'Detail field' } })).toBe('Detail field');
    expect(getErrorDetail({ response: { data: { message: 'Message field' } } })).toBe('Message field');
    expect(getErrorDetail({ response: { data: { error: 'Error field' } } })).toBe('Error field');
  });

  it('falls back to the error message when the payload has no usable detail', () => {
    expect(
      getErrorDetail({ response: { data: { unexpected: true } }, message: 'Fallback message' }),
    ).toBe('Fallback message');
  });

  it('returns undefined when nothing usable is present', () => {
    expect(getErrorDetail(null)).toBeUndefined();
    expect(getErrorDetail({ response: { data: {} } })).toBeUndefined();
  });
});

describe('getErrorCode', () => {
  it('reads the code from a normalized ApiError', () => {
    expect(getErrorCode(new ApiError(410, 'Gone', undefined, 'expired_token'))).toBe(
      'expired_token',
    );
  });

  it('reads the code from a raw Axios-shaped error body', () => {
    expect(
      getErrorCode({ response: { data: { detail: 'x', code: 'token_used' } } }),
    ).toBe('token_used');
  });

  it('returns undefined when there is no usable code', () => {
    expect(getErrorCode(new ApiError(500, 'Server error'))).toBeUndefined();
    expect(getErrorCode({ response: { data: { detail: 'no code' } } })).toBeUndefined();
    expect(getErrorCode({ response: { data: { code: 42 } } })).toBeUndefined();
    expect(getErrorCode(null)).toBeUndefined();
  });
});

describe('normalizeAxiosError', () => {
  it('maps a missing response to a network error', () => {
    const result = normalizeAxiosError({ message: 'boom' });
    expect(result.status).toBe(0);
    expect(result.isNetworkError).toBe(true);
    expect(result.code).toBe('NETWORK_ERROR');
  });

  it('prefers response detail for the message', () => {
    const result = normalizeAxiosError({
      response: { status: 422, data: { detail: 'Invalid payload', code: 'VALIDATION' } },
    });
    expect(result.status).toBe(422);
    expect(result.message).toBe('Invalid payload');
    expect(result.code).toBe('VALIDATION');
    expect(result.isNetworkError).toBe(false);
  });

  it('falls back to message then error then a default', () => {
    expect(normalizeAxiosError({ response: { status: 400, data: { message: 'Bad' } } }).message).toBe('Bad');
    expect(
      normalizeAxiosError({ response: { status: 403, data: { error: 'Denied' } }, message: 'raw' })
        .message,
    ).toBe('Denied');
    expect(normalizeAxiosError({ response: { status: 400, data: {} }, message: 'raw' }).message).toBe('raw');
    expect(
      normalizeAxiosError({ response: { status: 503, data: null }, message: 'Service down' }).message,
    ).toBe('Service down');
    expect(normalizeAxiosError({ response: { status: 500, data: {} } }).message).toBe(
      'Unexpected error occurred',
    );
  });
});
