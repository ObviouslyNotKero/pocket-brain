import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { useFonts } from 'expo-font';

export const faces = { Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold };

export function useAppFonts() {
  const [loaded, failed] = useFonts(faces);
  return loaded || !!failed;
}
