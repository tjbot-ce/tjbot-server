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

import type { JSONSchemaType } from 'ajv';
import type { VisionInput } from './types.js';

export interface ShineBody {
    color: string;
}

export interface PulseBody {
    color: string;
    duration?: number;
}

export interface SpeakBody {
    text: string;
}

export interface PlayBody {
    soundFile: string;
}

export interface SeeBody {
    responseFormat?: 'base64' | 'binary';
}

export const emptyBodySchema: JSONSchemaType<Record<string, never>> = {
    type: 'object',
    additionalProperties: false,
    properties: {},
    required: [],
};

export const shineSchema: JSONSchemaType<ShineBody> = {
    type: 'object',
    additionalProperties: false,
    required: ['color'],
    properties: {
        color: { type: 'string', minLength: 1 },
    },
};

export const pulseSchema: JSONSchemaType<PulseBody> = {
    type: 'object',
    additionalProperties: false,
    required: ['color'],
    properties: {
        color: { type: 'string', minLength: 1 },
        duration: { type: 'number', minimum: 0.5, maximum: 2.0, nullable: true },
    },
};

export const speakSchema: JSONSchemaType<SpeakBody> = {
    type: 'object',
    additionalProperties: false,
    required: ['text'],
    properties: {
        text: { type: 'string', minLength: 1 },
    },
};

export const playSchema: JSONSchemaType<PlayBody> = {
    type: 'object',
    additionalProperties: false,
    required: ['soundFile'],
    properties: {
        soundFile: { type: 'string', minLength: 1 },
    },
};

export const seeSchema: JSONSchemaType<SeeBody> = {
    type: 'object',
    additionalProperties: false,
    required: [],
    properties: {
        responseFormat: {
            type: 'string',
            enum: ['base64', 'binary'],
            nullable: true,
        },
    },
};

export const visionInputSchema: JSONSchemaType<VisionInput> = {
    type: 'object',
    additionalProperties: false,
    oneOf: [{ required: ['imagePath'] }, { required: ['imageBase64'] }],
    properties: {
        imagePath: { type: 'string', minLength: 1, nullable: true },
        imageBase64: { type: 'string', minLength: 1, nullable: true },
    },
    required: [],
};
