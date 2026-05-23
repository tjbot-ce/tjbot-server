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

import express, { type NextFunction, type Request, type Response } from 'express';
import {
    emptyBodySchema,
    playSchema,
    pulseSchema,
    seeSchema,
    shineSchema,
    speakSchema,
    visionInputSchema,
    type PlayBody,
    type PulseBody,
    type SeeBody,
    type ShineBody,
    type SpeakBody,
} from './schemas.js';
import { tjbotService } from './tjbot-service.js';
import type { ErrorResponse, SuccessResponse, VisionInput } from './types.js';
import { ajv, validateBody } from './validation.js';
import { HttpError } from './http-error.js';

type TJBotServiceLike = typeof tjbotService;

const validateShine = ajv.compile(shineSchema);
const validatePulse = ajv.compile(pulseSchema);
const validateSpeak = ajv.compile(speakSchema);
const validatePlay = ajv.compile(playSchema);
const validateSee = ajv.compile(seeSchema);
const validateVisionInput = ajv.compile(visionInputSchema);
const validateEmptyBody = ajv.compile(emptyBodySchema);

function ok<T>(res: Response, data: T): void {
    const payload: SuccessResponse<T> = { ok: true, data };
    res.json(payload);
}

function ensureNoBody(req: Request): void {
    validateBody(validateEmptyBody, req.body ?? {});
}

function sseSend(res: Response, event: string, data: unknown): void {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function handleRouteError(error: unknown, next: NextFunction): void {
    next(error);
}

export function createApp(service: TJBotServiceLike = tjbotService): express.Express {
    const app = express();

    app.use(express.json({ limit: '10mb' }));

    app.get('/api/v1/status', (_req, res) => {
        ok(res, service.getStatus());
    });

    app.post('/api/v1/listen', async (req, res, next) => {
        try {
            validateBody(validateEmptyBody, req.body ?? {});
            const transcript = await service.listenOnce();
            ok(res, { transcript });
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.get('/api/v1/listen/stream', async (req, res, next) => {
        if (service.isListenStreamActive()) {
            next(new HttpError(409, 'LISTEN_STREAM_ACTIVE', 'A streaming listen session is already active'));
            return;
        }

        const closed = { value: false };

        req.on('close', () => {
            closed.value = true;
        });

        res.status(200);
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();

        try {
            await service.listenStream({
                onPartial: (text) => {
                    if (!closed.value) {
                        sseSend(res, 'partial', { text });
                    }
                },
                onFinal: (text) => {
                    if (!closed.value) {
                        sseSend(res, 'final', { text });
                    }
                },
            });

            if (!closed.value) {
                sseSend(res, 'done', {});
                res.end();
            }
        } catch (error) {
            if (!closed.value) {
                if (error instanceof HttpError) {
                    sseSend(res, 'error', {
                        code: error.code,
                        message: error.message,
                        details: error.details ?? [],
                    });
                    res.end();
                    return;
                }

                sseSend(res, 'error', {
                    code: 'LISTEN_FAILED',
                    message: 'Streaming listen failed',
                });
                res.end();
            }
        }
    });

    app.post('/api/v1/see', async (req, res, next) => {
        try {
            const body = validateBody<SeeBody>(validateSee, req.body ?? {});
            const image = await service.see();
            const responseFormat = body.responseFormat ?? 'base64';

            if (responseFormat === 'binary') {
                res.setHeader('Content-Type', 'image/jpeg');
                res.send(image);
                return;
            }

            ok(res, {
                imageBase64: image.toString('base64'),
                mimeType: 'image/jpeg',
            });
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/vision/detect-objects', async (req, res, next) => {
        try {
            const body = validateBody<VisionInput>(validateVisionInput, req.body ?? {});
            const results = await service.detectObjects(body);
            ok(res, { results });
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/vision/classify-image', async (req, res, next) => {
        try {
            const body = validateBody<VisionInput>(validateVisionInput, req.body ?? {});
            const results = await service.classifyImage(body);
            ok(res, { results });
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/vision/detect-faces', async (req, res, next) => {
        try {
            const body = validateBody<VisionInput>(validateVisionInput, req.body ?? {});
            const result = await service.detectFaces(body);
            ok(res, result);
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/vision/describe-image', async (req, res, next) => {
        try {
            const body = validateBody<VisionInput>(validateVisionInput, req.body ?? {});
            const result = await service.describeImage(body);
            ok(res, result);
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/shine', async (req, res, next) => {
        try {
            const body = validateBody<ShineBody>(validateShine, req.body ?? {});
            await service.shine(body.color);
            ok(res, {});
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/pulse', async (req, res, next) => {
        try {
            const body = validateBody<PulseBody>(validatePulse, req.body ?? {});
            await service.pulse(body.color, body.duration);
            ok(res, {});
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.get('/api/v1/shine/colors', (_req, res) => {
        ok(res, { colors: service.getShineColors() });
    });

    app.get('/api/v1/shine/random', (_req, res) => {
        ok(res, { color: service.getRandomColor() });
    });

    app.post('/api/v1/speak', async (req, res, next) => {
        try {
            const body = validateBody<SpeakBody>(validateSpeak, req.body ?? {});
            await service.speak(body.text);
            ok(res, {});
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/play', async (req, res, next) => {
        try {
            const body = validateBody<PlayBody>(validatePlay, req.body ?? {});
            await service.play(body.soundFile);
            ok(res, {});
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/wave', async (req, res, next) => {
        try {
            ensureNoBody(req);
            await service.wave();
            ok(res, {});
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/arm/back', async (req, res, next) => {
        try {
            ensureNoBody(req);
            await service.armBack();
            ok(res, {});
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/arm/raise', async (req, res, next) => {
        try {
            ensureNoBody(req);
            await service.raiseArm();
            ok(res, {});
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.post('/api/v1/arm/lower', async (req, res, next) => {
        try {
            ensureNoBody(req);
            await service.lowerArm();
            ok(res, {});
        } catch (error) {
            handleRouteError(error, next);
        }
    });

    app.use((_req, _res, next) => {
        next(new HttpError(404, 'NOT_FOUND', 'Route not found'));
    });

    app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
        if (res.headersSent) {
            return;
        }

        if (err instanceof HttpError) {
            const payload: ErrorResponse = {
                ok: false,
                error: {
                    code: err.code,
                    message: err.message,
                    details: err.details,
                },
            };
            res.status(err.status).json(payload);
            return;
        }

        const payload: ErrorResponse = {
            ok: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: err instanceof Error ? err.message : 'Internal server error',
            },
        };
        res.status(500).json(payload);
    });

    return app;
}
