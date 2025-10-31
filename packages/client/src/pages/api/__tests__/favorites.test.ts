/// <reference types="vitest" />

import type { NextApiRequest, NextApiResponse } from 'next';

import { describe, expect, it, vi } from 'vitest';

function createRequest({
  method,
  query = {},
  body,
}: {
  method: string;
  query?: Record<string, string>;
  body?: unknown;
}): NextApiRequest {
  return {
    method,
    query,
    body,
  } as unknown as NextApiRequest;
}

function createResponse<T>() {
  let statusCode = 0;
  let jsonPayload: T | undefined;

  const response = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(data: T) {
      jsonPayload = data;
      return this;
    },
  } as unknown as NextApiResponse<T>;

  return {
    res: response,
    getStatus: () => statusCode,
    getJson: () => jsonPayload,
  };
}

async function loadHandler() {
  vi.resetModules();
  return (await import('../favorites')).default;
}

describe('/api/favorites handler', () => {
  it('returns empty list on initial GET', async () => {
    const handler = await loadHandler();
    const request = createRequest({ method: 'GET' });
    const { res, getStatus, getJson } = createResponse<{
      favorites: string[];
    }>();

    await handler(request, res);

    expect(getStatus()).toBe(200);
    expect(getJson()).toEqual({ favorites: [] });
  });

  it('adds a favorite via POST and persists for subsequent GET', async () => {
    const handler = await loadHandler();

    const postReq = createRequest({
      method: 'POST',
      body: { playerId: 'p1' },
    });
    const postRes = createResponse<{ favorites: string[]; added: string }>();

    await handler(postReq, postRes.res);

    expect(postRes.getStatus()).toBe(201);
    expect(postRes.getJson()).toEqual({
      favorites: ['p1'],
      added: 'p1',
    });

    const getReq = createRequest({ method: 'GET' });
    const getRes = createResponse<{ favorites: string[] }>();

    await handler(getReq, getRes.res);

    expect(getRes.getStatus()).toBe(200);
    expect(getRes.getJson()).toEqual({ favorites: ['p1'] });
  });

  it('rejects POST without playerId', async () => {
    const handler = await loadHandler();

    const request = createRequest({ method: 'POST', body: {} });
    const { res, getStatus, getJson } = createResponse<{ error: string }>();

    await handler(request, res);

    expect(getStatus()).toBe(400);
    expect(getJson()).toEqual({ error: 'playerId is required' });
  });

  it('removes a favorite via DELETE', async () => {
    const handler = await loadHandler();

    const addReq = createRequest({
      method: 'POST',
      body: { playerId: 'p1' },
    });
    const addRes = createResponse<{ favorites: string[]; added: string }>();
    await handler(addReq, addRes.res);

    const deleteReq = createRequest({
      method: 'DELETE',
      query: { id: 'p1' },
    });
    const deleteRes = createResponse<{
      favorites: string[];
      removed: string;
    }>();

    await handler(deleteReq, deleteRes.res);

    expect(deleteRes.getStatus()).toBe(200);
    expect(deleteRes.getJson()).toEqual({
      favorites: [],
      removed: 'p1',
    });
  });

  it('rejects DELETE without id', async () => {
    const handler = await loadHandler();

    const request = createRequest({ method: 'DELETE' });
    const { res, getStatus, getJson } = createResponse<{ error: string }>();

    await handler(request, res);

    expect(getStatus()).toBe(400);
    expect(getJson()).toEqual({ error: 'id is required' });
  });
});
