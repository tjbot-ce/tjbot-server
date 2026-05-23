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

export interface ApiErrorPayload {
    code: string;
    message: string;
    details?: unknown[];
}

export interface SuccessResponse<T> {
    ok: true;
    data: T;
}

export interface ErrorResponse {
    ok: false;
    error: ApiErrorPayload;
}

export type ResponseEnvelope<T> = SuccessResponse<T> | ErrorResponse;

export interface LastKnownState {
    color?: string;
    speechText?: string;
    audioFile?: string;
    armAction?: 'wave' | 'armBack' | 'raiseArm' | 'lowerArm';
    updatedAt?: string;
}

export interface StatusPayload {
    initialized: boolean;
    rpiModel?: string;
    activeListenStream: boolean;
    lastKnown: LastKnownState;
}

export interface ListenStreamCallbacks {
    onPartial: (text: string) => void;
    onFinal: (text: string) => void;
}

export interface VisionInput {
    imagePath?: string;
    imageBase64?: string;
}
