import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { provideTransloco, TranslocoService } from '@jsverse/transloco';
import { apiErrorInterceptor } from '@core/http/api-error.interceptor';
import { writeQueueInterceptor } from '@core/http/write-queue.interceptor';
import { initialLanguage, LANGUAGES } from '@core/i18n/language';
import { TranslationLoader } from '@core/i18n/translation-loader';
import { skipWithinPage } from '@core/motion/route-transitions';
import { AppTitleStrategy } from '@core/seo/app-title-strategy';
import { expiredSessionInterceptor } from '@domain/auth/expired-session.interceptor';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: skipWithinPage,
      }),
    ),
    provideHttpClient(
      withFetch(),
      withInterceptors([expiredSessionInterceptor, apiErrorInterceptor, writeQueueInterceptor]),
    ),
    provideTransloco({
      config: {
        availableLangs: [...LANGUAGES],
        defaultLang: initialLanguage(),
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslationLoader,
    }),
    // The first screen waits for its text, so no translation keys flash by.
    provideAppInitializer(() => inject(TranslocoService).load(initialLanguage())),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
  ],
};
