import { describe, expect, it } from 'vitest';
import { normalizeSoftwareResponse } from './software.queries';

describe('normalizeSoftwareResponse', () => {
  it('extracts software items from a backend tuple response', () => {
    const responseData = [
      [
        {
          id: 'pkg-1',
          name: 'Alpha',
          description: 'First package',
          is_public: true,
          latest_version: '1.2.0',
          download_count: 12,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-05T00:00:00Z',
        },
      ],
      1,
    ];

    const result = normalizeSoftwareResponse(responseData);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 'pkg-1',
      name: 'Alpha',
      latest_version: '1.2.0',
    });
  });

  it('accepts a direct array response as-is', () => {
    const responseData = [
      {
        id: 'pkg-2',
        name: 'Beta',
        description: 'Second package',
        is_public: false,
        latest_version: null,
        download_count: 0,
      },
    ];

    const result = normalizeSoftwareResponse(responseData);

    expect(result).toHaveLength(1);
    expect(result[0]?.name).toBe('Beta');
  });

  it('does not treat a two-item list of rows as a tuple', () => {
    const result = normalizeSoftwareResponse([
      { id: 1, name: 'One' },
      { id: 2, name: 'Two' },
    ]);

    expect(result.map((item) => item.name)).toEqual(['One', 'Two']);
    expect(result.map((item) => item.id)).toEqual(['1', '2']);
  });

  it('extracts software items from an items envelope', () => {
    const result = normalizeSoftwareResponse({
      items: [{ id: 7, name: 'Gamma' }],
    });

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: '7',
      name: 'Gamma',
      description: '',
      owner_id: '',
      is_public: false,
      category: 'others',
      price_cents: 0,
      currency: 'USD',
      viewer_has_access: false,
      latest_version: null,
      download_count: 0,
    });
  });

  it('returns an empty list for malformed responses', () => {
    expect(normalizeSoftwareResponse(null)).toEqual([]);
    expect(normalizeSoftwareResponse('unexpected')).toEqual([]);
    expect(normalizeSoftwareResponse({ items: null })).toEqual([]);
    expect(normalizeSoftwareResponse({})).toEqual([]);
  });
});
