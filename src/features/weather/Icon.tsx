import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Snowflake, Sun } from 'lucide-react-native';
import { skyFor } from './logic';

type Props = { code: number; isDay: boolean; size?: number; color: string };

export function SkyIcon({ code, isDay, size = 20, color }: Props) {
  const p = { size, color };
  switch (skyFor(code, isDay).kind) {
    case 'clear':
      return isDay ? <Sun {...p} /> : <Moon {...p} />;
    case 'partly':
      return isDay ? <CloudSun {...p} /> : <CloudMoon {...p} />;
    case 'fog':
      return <CloudFog {...p} />;
    case 'drizzle':
      return <CloudDrizzle {...p} />;
    case 'rain':
      return <CloudRain {...p} />;
    case 'snow':
      return code === 77 ? <Snowflake {...p} /> : <CloudSnow {...p} />;
    case 'storm':
      return <CloudLightning {...p} />;
    default:
      return <Cloud {...p} />;
  }
}
