import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../../mocks/server';
import { createWrapper, renderHook } from '../../../test/render';
import {
  useAdminCategories,
  useBulkCreateCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from './category.queries';

const category = {
  id: 'cat-1',
  name: 'Developer Tools',
  slug: 'developer-tools',
  description: 'Build and ship software',
  parent_id: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-02T00:00:00Z',
  deleted_at: null,
};

const categoryPage = (items = [category]) => ({
  items,
  total: items.length,
  limit: 25,
  offset: 0,
  has_next: false,
  has_prev: false,
});

describe('category queries', () => {
  it('requests the first page with backend defaults', async () => {
    let requestedUrl = '';
    server.use(
      http.get('/api/v1/categories', ({ request }) => {
        requestedUrl = request.url;
        return HttpResponse.json(categoryPage());
      }),
    );

    const { result } = renderHook(() => useAdminCategories(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const params = new URL(requestedUrl).searchParams;
    expect(params.get('limit')).toBe('25');
    expect(params.get('offset')).toBe('0');
    expect(params.get('include_deleted')).toBe('false');
    expect(result.current.data).toMatchObject({ total: 1, items: [category] });
  });

  it('forwards explicit pagination and includeDeleted flags', async () => {
    let requestedUrl = '';
    server.use(
      http.get('/api/v1/categories', ({ request }) => {
        requestedUrl = request.url;
        return HttpResponse.json({ ...categoryPage(), total: 30, limit: 10, offset: 20, has_prev: true });
      }),
    );

    const { result } = renderHook(
      () => useAdminCategories({ limit: 10, offset: 20, includeDeleted: true }),
      { wrapper: createWrapper() },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const params = new URL(requestedUrl).searchParams;
    expect(params.get('limit')).toBe('10');
    expect(params.get('offset')).toBe('20');
    expect(params.get('include_deleted')).toBe('true');
    expect(result.current.data).toMatchObject({ total: 30, offset: 20, has_prev: true });
  });

  it('updates a category and returns the server payload', async () => {
    let received: { id?: string; body?: unknown } = {};
    server.use(
      http.patch('/api/v1/categories/:id', async ({ params, request }) => {
        received = { id: String(params.id), body: await request.json() };
        return HttpResponse.json({ ...category, name: 'Renamed', description: 'Updated' });
      }),
    );

    const { result } = renderHook(() => useUpdateCategory(), { wrapper: createWrapper() });
    const updated = await result.current.mutateAsync({
      id: 'cat-1',
      name: 'Renamed',
      description: 'Updated',
    });

    expect(received).toEqual({
      id: 'cat-1',
      body: { name: 'Renamed', description: 'Updated' },
    });
    expect(updated).toMatchObject({ id: 'cat-1', name: 'Renamed', description: 'Updated' });
  });

  it('creates a single category and a bulk batch', async () => {
    const received: unknown[] = [];
    server.use(
      http.post('/api/v1/categories', async ({ request }) => {
        received.push({ kind: 'single', body: await request.json() });
        return HttpResponse.json(category, { status: 201 });
      }),
      http.post('/api/v1/categories/bulk', async ({ request }) => {
        received.push({ kind: 'bulk', body: await request.json() });
        return HttpResponse.json(
          [
            { ...category, id: 'cat-2', name: 'Networking' },
            { ...category, id: 'cat-3', name: 'Security' },
          ],
          { status: 201 },
        );
      }),
    );

    const { result: create } = renderHook(() => useCreateCategory(), { wrapper: createWrapper() });
    const created = await create.current.mutateAsync({
      name: 'Developer Tools',
      description: 'Build and ship software',
    });
    expect(created).toMatchObject({ id: 'cat-1', name: 'Developer Tools' });

    const { result: bulk } = renderHook(() => useBulkCreateCategories(), { wrapper: createWrapper() });
    const createdBatch = await bulk.current.mutateAsync([
      { name: 'Networking', slug: 'networking' },
      { name: 'Security', description: 'Security tooling' },
    ]);
    expect(createdBatch).toHaveLength(2);
    expect(createdBatch[1]).toMatchObject({ id: 'cat-3', name: 'Security' });

    expect(received).toEqual([
      {
        kind: 'single',
        body: { name: 'Developer Tools', description: 'Build and ship software' },
      },
      {
        kind: 'bulk',
        body: {
          categories: [
            { name: 'Networking', slug: 'networking' },
            { name: 'Security', description: 'Security tooling' },
          ],
        },
      },
    ]);
  });

  it('deletes a category with a 204 response', async () => {
    let deletedId = '';
    server.use(
      http.delete('/api/v1/categories/:id', ({ params }) => {
        deletedId = String(params.id);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    const { result } = renderHook(() => useDeleteCategory(), { wrapper: createWrapper() });
    await expect(result.current.mutateAsync('cat-1')).resolves.toBeUndefined();
    expect(deletedId).toBe('cat-1');
  });
});
