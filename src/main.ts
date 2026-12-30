import { bootstrapApplication } from '@angular/platform-browser';
import { isDevMode } from '@angular/core';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { registerWorker } from './app/core/pwa/register-worker';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));

// While developing, an old copy would hide the latest changes.
if (!isDevMode()) registerWorker();
