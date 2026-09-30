import { describe, test, expect, beforeAll, afterAll, vi } from 'vitest';
import autocannon from 'autocannon';
import { getServer } from './fastify';

describe('inject request', () => {
    let app: Awaited<ReturnType<typeof getServer>>;

    beforeAll(async () => {
        app = await getServer();

        vi.spyOn(app.db, 'connect').mockImplementation(vi.fn());

        await app.ready();
    });

    afterAll(async () => {
        await app.close();
    });

    test('should return Hello', async () => {
        const response = await app.inject({ url: '/' });

        expect(response.body).toBe('Hello');
    });
});

describe('fetch request from live server', () => {
    let app: Awaited<ReturnType<typeof getServer>>;
    let port: number;
    let base: (path: string) => string;

    beforeAll(async () => {
        app = await getServer();

        vi.spyOn(app.db, 'connect').mockImplementation(vi.fn());

        await app.ready();
        await app.listen();

        const serverAddress = app.server.address();

        if (typeof serverAddress === 'string') {
        } else if (serverAddress?.port) {
            port = serverAddress.port;
        }

        base = (path) => `http://localhost:${port}${path}`;
    });

    afterAll(async () => {
        await app.close();
    });

    test('should listen and return Hello', async () => {
        const response = await fetch(base('/'));

        await expect(response.text()).resolves.toBe('Hello');
    });

    test('should have good performance', async () => {
        const results = await autocannon({ duration: 2, url: base('/') });

        expect(results.non2xx).toBe(0);
        expect(results.errors).toBe(0);
        expect(results.latency.average).toBeLessThan(0.1);
        expect(results.requests.total).toBeGreaterThan(40000);
    });
});

describe('spies', () => {
    let app: Awaited<ReturnType<typeof getServer>>;

    beforeAll(async () => {
        app = await getServer();

        vi.spyOn(app.db, 'connect').mockImplementation(vi.fn());

        await app.ready();
    });

    afterAll(async () => {
        await app.close();
    });

    test('should connect to database', () => {
        expect(app.db.connect).toHaveBeenCalled();
    });
});
