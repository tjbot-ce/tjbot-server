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

import { Ajv, type ErrorObject, type ValidateFunction } from 'ajv';
import { HttpError } from './http-error.js';

const ajv = new Ajv({ allErrors: true });

function formatErrors(errors: ErrorObject[] | null | undefined): unknown[] {
    if (!errors) {
        return [];
    }
    return errors.map((error) => ({
        instancePath: error.instancePath,
        schemaPath: error.schemaPath,
        keyword: error.keyword,
        message: error.message,
        params: error.params,
    }));
}

export function validateBody<T>(validator: ValidateFunction<T>, payload: unknown): T {
    const valid = validator(payload);
    if (!valid) {
        throw new HttpError(
            400,
            'VALIDATION_ERROR',
            'Request payload failed schema validation',
            formatErrors(validator.errors)
        );
    }
    return payload as T;
}

export { ajv };
