/**
 * Copyright 2026-present TJBot Contributors. All Rights Reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import request from 'supertest';
import { describe, expect, test, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { HttpError } from '../src/http-error.js';

function createMockService() {
    return {
        getStatus: vi.fn().mockReturnValue({
            initialized: true,
            activeListenStream: false,
            lastKnown: {},
        }),
        listenOnce: vi.fn().mockResolvedValue('hello world'),
        isListenStreamActive: vi.fn().mockReturnValue(false),
        listenStream: vi.fn().mockImplementation(async ({ onPartial, onFinal }) => {
            onPartial('hello');
            onFinal('hello world');
        }),
        see: vi.fn().mockResolvedValue(Buffer.from('image-data')),
        detectObjects: vi.fn().mockResolvedValue([{ label: 'person', confidence: 0.99, bbox: [1, 2, 3, 4] }]),
        classifyImage: vi.fn().mockResolvedValue([{ label: 'cat', confidence: 0.95 }]),
        detectFaces: vi.fn().mockResolvedValue({ isFaceDetected: true, metadata: [] }),
        describeImage: vi.fn().mockResolvedValue({ description: 'a cat', confidence: 0.88 }),
        shine: vi.fn().mockResolvedValue(undefined),
        pulse: vi.fn().mockResolvedValue(undefined),
        getShineColors: vi.fn().mockReturnValue(['red', 'green', 'blue']),
        getRandomColor: vi.fn().mockReturnValue('red'),
        speak: vi.fn().mockResolvedValue(undefined),
        play: vi.fn().mockResolvedValue(undefined),
        wave: vi.fn().mockResolvedValue(undefined),
        armBack: vi.fn().mockResolvedValue(undefined),
        raiseArm: vi.fn().mockResolvedValue(undefined),
        lowerArm: vi.fn().mockResolvedValue(undefined),
    };
}

describe('tjbot-server routes', () => {
    test('GET /api/v1/status returns service status', async () => {
        const service = createMockService();
        const app = createApp(service as never);

        const response = await request(app).get('/api/v1/status');

        expect(response.status).toBe(200);
        expect(response.body.ok).toBe(true);
        expect(response.body.data.initialized).toBe(true);
        expect(service.getStatus).toHaveBeenCalledTimes(1);
    });

    test('POST /api/v1/shine validates payload', async () => {
        const service = createMockService();
        const app = createApp(service as never);

        const response = await request(app).post('/api/v1/shine').send({});

        expect(response.status).toBe(400);
        expect(response.body.ok).toBe(false);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');
        expect(service.shine).not.toHaveBeenCalled();
    });

    test('POST /api/v1/shine calls service', async () => {
        const service = createMockService();
        const app = createApp(service as never);

        const response = await request(app).post('/api/v1/shine').send({ color: 'red' });

        expect(response.status).toBe(200);
        expect(response.body.ok).toBe(true);
        expect(service.shine).toHaveBeenCalledWith('red');
    });

    test('POST /api/v1/vision/detect-objects validates one-of image input', async () => {
        const service = createMockService();
        const app = createApp(service as never);

        const response = await request(app).post('/api/v1/vision/detect-objects').send({});

        expect(response.status).toBe(400);
        expect(response.body.ok).toBe(false);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');
        expect(service.detectObjects).not.toHaveBeenCalled();
    });

    test('GET /api/v1/listen/stream returns 409 when stream already active', async () => {
        const service = createMockService();
        service.isListenStreamActive.mockReturnValue(true);
        const app = createApp(service as never);

        const response = await request(app).get('/api/v1/listen/stream');

        expect(response.status).toBe(409);
        expect(response.body.ok).toBe(false);
        expect(response.body.error.code).toBe('LISTEN_STREAM_ACTIVE');
        expect(service.listenStream).not.toHaveBeenCalled();
    });

    test('GET /api/v1/listen/stream emits SSE events', async () => {
        const service = createMockService();
        const app = createApp(service as never);

        const response = await request(app)
            .get('/api/v1/listen/stream')
            .buffer(true)
            .parse((res, callback) => {
                let data = '';
                res.setEncoding('utf8');
                res.on('data', (chunk) => {
                    data += chunk;
                });
                res.on('end', () => callback(null, data));
            });

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('text/event-stream');
        expect(response.body).toContain('event: partial');
        expect(response.body).toContain('{"text":"hello"}');
        expect(response.body).toContain('event: final');
        expect(response.body).toContain('{"text":"hello world"}');
        expect(response.body).toContain('event: done');
        expect(service.listenStream).toHaveBeenCalledTimes(1);
    });

    test('GET /api/v1/listen/stream emits SSE error event on HttpError', async () => {
        const service = createMockService();
        service.listenStream.mockRejectedValue(new HttpError(500, 'LISTEN_FAILED', 'stream failed'));
        const app = createApp(service as never);

        const response = await request(app)
            .get('/api/v1/listen/stream')
            .buffer(true)
            .parse((res, callback) => {
                let data = '';
                res.setEncoding('utf8');
                res.on('data', (chunk) => {
                    data += chunk;
                });
                res.on('end', () => callback(null, data));
            });

        expect(response.status).toBe(200);
        expect(response.body).toContain('event: error');
        expect(response.body).toContain('{"code":"LISTEN_FAILED","message":"stream failed","details":[]}');
    });

    test('POST /api/v1/see returns binary when requested', async () => {
        const service = createMockService();
        const app = createApp(service as never);

        const response = await request(app).post('/api/v1/see').send({ responseFormat: 'binary' });

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('image/jpeg');
        expect(Buffer.isBuffer(response.body)).toBe(true);
    });
});
