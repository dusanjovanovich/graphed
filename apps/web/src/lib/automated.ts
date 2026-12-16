// Whether the browser is driven by software (a test, a crawler): what is
// shown once to a person on a first visit stays out of their way.
export const automated = () => typeof navigator !== 'undefined' && navigator.webdriver
