
// src/context/AppContext.tsx
import { createContext, useState, useMemo, useContext } from "react";

interface IAppContext {
  isModoOscuro: boolean;
  toggleModo: () => void;
  getTextColor: () => string;
  getBgColor: () => string;
}

const DARK = "#000080";
const LIGHT = "#c7c7fc";

const initialCtx: IAppContext = {
  isModoOscuro: false,
  toggleModo: () => {},
  getTextColor: () => DARK,
  getBgColor: () => LIGHT,
};

export const AppContext = createContext<IAppContext>(initialCtx);

interface IAppProvider { children: React.ReactNode }

export const AppProvider = ({ children }: IAppProvider) => {
  const [isModoOscuro, setIsModoOscuro] = useState(false);
  const getTextColor = () => (isModoOscuro ? LIGHT : DARK);
  const getBgColor = () => (isModoOscuro ? DARK : LIGHT);
  const toggleModo = () => setIsModoOscuro((v) => !v);

  const value = useMemo(
    () => ({ isModoOscuro, toggleModo, getTextColor, getBgColor }),
    [isModoOscuro]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => useContext(AppContext);
