// zone.js is loaded through "polyfills" in angular.json (the supported way). Importing it here as well
// would throw "Zone already loaded", and importing it ONLY here leaves Angular's change detection unreliable.
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
