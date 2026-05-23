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

import { createServer } from 'node:http';
import { createApp } from './app.js';
import { tjbotService } from './tjbot-service.js';

const HOST = process.env.HOST ?? '0.0.0.0';
const PORT = Number(process.env.PORT ?? 8765);

async function main(): Promise<void> {
    await tjbotService.initialize();

    const app = createApp();
    const server = createServer(app);

    server.listen(PORT, HOST, () => {
        console.log(`TJBot server listening on http://${HOST}:${PORT}`);
    });

    const shutdown = (signal: string) => {
        console.log(`Received ${signal}, shutting down HTTP server...`);
        server.close((error) => {
            if (error) {
                console.error('Error while shutting down server:', error);
                process.exit(1);
            }
            process.exit(0);
        });
    };

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error) => {
    console.error('Failed to start TJBot server:', error);
    process.exit(1);
});
