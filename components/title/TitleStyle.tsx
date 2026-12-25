import {
  createContext,
  type PropsWithChildren,
  useContext,
  useMemo,
} from "react";
import { Colors } from "@/constants/Colors";

/**
 * Set on the pages drawn in Cosmo's look: its fonts, and the colour of the
 * title shown as the accent. The shared components read it (Text, a section's
 * heading, a card's progress), so they keep their looks everywhere else.
 */
const TitleStyleContext = createContext<{ accent: string } | null>(null);

export const TitleStyle: React.FC<PropsWithChildren<{ accent: string }>> = ({
  accent,
  children,
}) => {
  const value = useMemo(() => ({ accent }), [accent]);
  return (
    <TitleStyleContext.Provider value={value}>
      {children}
    </TitleStyleContext.Provider>
  );
};

export const useHasBrandFonts = () => useContext(TitleStyleContext) !== null;

/** The page's accent colour: the title's on its page, the app's elsewhere. */
export const useAccentColor = () =>
  useContext(TitleStyleContext)?.accent ?? Colors.primary;
