import { createContext } from 'preact';

/** Whether play buttons are enabled (the "Visa uppspelningsknappar" setting). Default on. */
export const PlayButtonsContext = createContext<boolean>(true);
