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

import TJBot from 'tjbot';
import { HttpError } from './http-error.js';
import type { LastKnownState, ListenStreamCallbacks, StatusPayload, VisionInput } from './types.js';

class TJBotService {
    private readonly tj = TJBot.getInstance();
    private initialized = false;
    private listenStreamActive = false;
    private commandQueue: Promise<void> = Promise.resolve();
    private readonly lastKnown: LastKnownState = {};

    async initialize(): Promise<void> {
        if (this.initialized) {
            return;
        }

        await this.tj.initialize();
        this.initialized = true;
    }

    getStatus(): StatusPayload {
        return {
            initialized: this.initialized,
            rpiModel: this.initialized ? this.tj.rpiModel : undefined,
            activeListenStream: this.listenStreamActive,
            lastKnown: { ...this.lastKnown },
        };
    }

    isListenStreamActive(): boolean {
        return this.listenStreamActive;
    }

    private touchLastKnown(partial: Partial<LastKnownState>): void {
        Object.assign(this.lastKnown, partial, {
            updatedAt: new Date().toISOString(),
        });
    }

    private enqueue<T>(work: () => Promise<T>): Promise<T> {
        const run = this.commandQueue.then(work, work);
        this.commandQueue = run.then(
            () => undefined,
            () => undefined
        );
        return run;
    }

    async shine(color: string): Promise<void> {
        await this.enqueue(async () => {
            await this.tj.shine(color);
            this.touchLastKnown({ color });
        });
    }

    async pulse(color: string, duration?: number): Promise<void> {
        await this.enqueue(async () => {
            if (typeof duration === 'number') {
                await this.tj.pulse(color, duration);
            } else {
                await this.tj.pulse(color);
            }
            this.touchLastKnown({ color });
        });
    }

    getShineColors(): string[] {
        return this.tj.shineColors();
    }

    getRandomColor(): string {
        return this.tj.randomColor();
    }

    async speak(text: string): Promise<void> {
        await this.enqueue(async () => {
            await this.tj.speak(text);
            this.touchLastKnown({ speechText: text });
        });
    }

    async play(soundFile: string): Promise<void> {
        await this.enqueue(async () => {
            await this.tj.play(soundFile);
            this.touchLastKnown({ audioFile: soundFile });
        });
    }

    async wave(): Promise<void> {
        await this.enqueue(async () => {
            await this.tj.wave();
            this.touchLastKnown({ armAction: 'wave' });
        });
    }

    async armBack(): Promise<void> {
        await this.enqueue(async () => {
            await this.tj.armBack();
            this.touchLastKnown({ armAction: 'armBack' });
        });
    }

    async raiseArm(): Promise<void> {
        await this.enqueue(async () => {
            await this.tj.raiseArm();
            this.touchLastKnown({ armAction: 'raiseArm' });
        });
    }

    async lowerArm(): Promise<void> {
        await this.enqueue(async () => {
            await this.tj.lowerArm();
            this.touchLastKnown({ armAction: 'lowerArm' });
        });
    }

    async listenOnce(): Promise<string> {
        if (this.listenStreamActive) {
            throw new HttpError(409, 'LISTEN_STREAM_ACTIVE', 'A streaming listen session is already active');
        }

        return this.enqueue(async () => {
            const transcript = await this.tj.listen();
            this.touchLastKnown({ speechText: transcript });
            return transcript;
        });
    }

    async listenStream(callbacks: ListenStreamCallbacks): Promise<void> {
        if (this.listenStreamActive) {
            throw new HttpError(409, 'LISTEN_STREAM_ACTIVE', 'A streaming listen session is already active');
        }

        this.listenStreamActive = true;
        try {
            await this.enqueue(async () => {
                await this.tj.listen(
                    (text) => callbacks.onPartial(text),
                    (text) => {
                        callbacks.onFinal(text);
                        this.touchLastKnown({ speechText: text });
                    }
                );
            });
        } finally {
            this.listenStreamActive = false;
        }
    }

    async see(): Promise<Buffer> {
        return this.enqueue(() => this.tj.see());
    }

    private resolveVisionImage(input: VisionInput): Buffer | string {
        if (input.imagePath) {
            return input.imagePath;
        }

        if (!input.imageBase64) {
            throw new HttpError(400, 'VALIDATION_ERROR', 'Exactly one of imagePath or imageBase64 is required');
        }

        return Buffer.from(input.imageBase64, 'base64');
    }

    async detectObjects(input: VisionInput): Promise<unknown[]> {
        return this.enqueue(() => this.tj.detectObjects(this.resolveVisionImage(input)) as Promise<unknown[]>);
    }

    async classifyImage(input: VisionInput): Promise<unknown[]> {
        return this.enqueue(() => this.tj.classifyImage(this.resolveVisionImage(input)) as Promise<unknown[]>);
    }

    async detectFaces(input: VisionInput): Promise<{ isFaceDetected: boolean; metadata: unknown[] }> {
        return this.enqueue(
            () =>
                this.tj.detectFaces(this.resolveVisionImage(input)) as Promise<{
                    isFaceDetected: boolean;
                    metadata: unknown[];
                }>
        );
    }

    async describeImage(input: VisionInput): Promise<{ description: string; confidence: number }> {
        return this.enqueue(
            () =>
                this.tj.describeImage(this.resolveVisionImage(input)) as Promise<{
                    description: string;
                    confidence: number;
                }>
        );
    }
}

export const tjbotService = new TJBotService();
