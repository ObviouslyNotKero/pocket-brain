import { ReactNode, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { space, type } from '../../theme';
import { webLink } from './briefs';
import { EntryHeader } from './EntryCard';
import { BriefSection, dayName, Entry } from './logic';

const isWeather = (section: BriefSection) => section.known && section.label === 'Weather';

function WeatherLines({ section }: { section: BriefSection }) {
  const [first, ...rest] = section.lines;
  return (
    <View style={{ gap: space.xs }}>
      {first ? (
        <Text selectable style={type.heading}>
          {first.text}
        </Text>
      ) : null}
      {rest.map((line, i) => (
        <Text key={i} selectable style={type.caption}>
          {line.text}
        </Text>
      ))}
    </View>
  );
}

export function WeatherCard({ section, footer }: { section: BriefSection; footer?: ReactNode }) {
  return (
    <Card title="Weather">
      <WeatherLines section={section} />
      {footer}
    </Card>
  );
}

function Part({ section }: { section: BriefSection }) {
  if (isWeather(section)) return <WeatherLines section={section} />;
  return (
    <View style={{ gap: space.s }}>
      <Text accessibilityRole="header" style={type.label}>
        {section.label || 'Brief'}
      </Text>
      {section.lines.map((line, i) => (
        <Text key={i} selectable style={type.body}>
          {line.text}
        </Text>
      ))}
    </View>
  );
}

const openPage = (page: string) => {
  const link = webLink(page);
  if (link) Linking.openURL(link).catch(() => {});
};

type Props = { entry: Entry; now: Date; newest: boolean };

export function BriefEntry({ entry, now, newest }: Props) {
  const [picked, setPicked] = useState<boolean | null>(null);
  const open = picked ?? newest;
  const brief = entry.brief;
  if (!brief) return null;
  const page = brief.page;
  const sections = [...brief.sections.filter(isWeather), ...brief.sections.filter((s) => !isWeather(s))];
  return (
    <View style={{ paddingBottom: open ? space.m : 0 }}>
      <EntryHeader title={dayName(entry.date, now)} name="Morning brief" summary={entry.lines[0]} open={open} onToggle={() => setPicked(!open)} />
      {open ? (
        <View accessibilityLabel={`Morning brief for ${dayName(entry.date, now)}`} style={{ gap: space.l, marginTop: space.s }}>
          {sections.map((section, i) => (
            <Part key={`${section.label}|${i}`} section={section} />
          ))}
          {page ? <Button title="Open brief page" kind="ghost" onPress={() => openPage(page)} style={{ alignSelf: 'flex-start' }} /> : null}
        </View>
      ) : null}
    </View>
  );
}
