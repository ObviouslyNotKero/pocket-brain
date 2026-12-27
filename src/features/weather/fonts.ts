import { useFonts } from 'expo-font';
import { fonts, weather } from '../../theme';

const faces = {
  [weather.fonts.regular]: require('../../../assets/fonts/weather-words.ttf'),
  [weather.fonts.heavy]: require('../../../assets/fonts/weather-numbers.ttf'),
};

export function useWeatherFonts() {
  const [loaded] = useFonts(faces);
  return loaded ? weather.fonts : { regular: fonts.semibold, heavy: fonts.bold };
}
