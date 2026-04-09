// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://139bed34b1b027e64ccc5cc30519517a@o1090554.ingest.us.sentry.io/4511179432787968",

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,
  // Enable logs to be sent to Sentry
  enableLogs: true,
  // Separa errores de dev vs prod en dashboard
  environment: process.env.NODE_ENV,
  tracesSampler: () => {
    if (process.env.NODE_ENV === "development") return 1;
    // En prod muestra el 10% de las trazas
    return 0.1;
  },
  profileSessionSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,
  replaysSessionSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,
  replaysOnErrorSampleRate: 1,
  attachStacktrace: true,

  // Enable sending user PII (Personally Identifiable Information)
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/options/#sendDefaultPii
  sendDefaultPii: true,

  integrations: [
    Sentry.replayIntegration({
      maskAllText: false, // Ocultar texto sensible
      maskAllInputs: false, // Ocultar inputs
      blockAllMedia: false, // Bloquear videos/imágenes
    }),
    Sentry.browserTracingIntegration({
      enableLongTask: true, // Detecta tareas que bloquean la UI (>50ms)
      enableInp: true, // Interaction to Next Paint (métrica Core Web Vital)
    }),
    Sentry.feedbackIntegration({
      colorScheme: "system",
      formTitle: "Reportar Problema",
      submitButtonLabel: "Enviar",
    }),
  ],
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
