import { createContext, useContext } from 'react';

/** API keys live only in memory for this tab. They are never saved. */
export interface Keys {
  github: string;
  anthropic: string;
  setGithub: (v: string) => void;
  setAnthropic: (v: string) => void;
}

export const KeysContext = createContext<Keys>({ github: '', anthropic: '', setGithub: () => {}, setAnthropic: () => {} });
export const useKeys = () => useContext(KeysContext);
