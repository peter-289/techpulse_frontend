// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import { server } from './mocks/server';
import { httpClient } from './shared/api/http-client';

httpClient.defaults.baseURL = 'http://localhost:3000';
// adapter left to axios default (xhr in jsdom) for msw interception

// jsdom 25's Blob/File implement only size/slice/type. On Node 20, undici
// serializes a multipart FormData body it recognizes via MSW's XHR
// interceptor, and needs the standard Blob reading methods to finish that
// serialization; without them the request body stalls forever. Fill in the
// missing standard methods for File and Blob in the jsdom environment.
if (typeof Blob !== 'undefined' && typeof Blob.prototype.arrayBuffer !== 'function') {
  Blob.prototype.arrayBuffer = function readBlobArrayBuffer() {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error ?? new Error('Failed to read Blob'));
      reader.readAsArrayBuffer(this);
    });
  };

  Blob.prototype.text = function readBlobText() {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(reader.error ?? new Error('Failed to read Blob'));
      reader.readAsText(this);
    });
  };

  Blob.prototype.stream = function streamBlob() {
    return new ReadableStream({
      start: async (controller) => {
        try {
          const bytes = new Uint8Array(await this.arrayBuffer());
          controller.enqueue(bytes);
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });
  };
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = vi.fn();
}

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
