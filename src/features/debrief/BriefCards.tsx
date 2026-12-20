import { Apple, Briefcase, CalendarDays, CloudSun, CornerDownRight, Dumbbell, ExternalLink, FileText, ListTodo, LucideIcon, Mail, StickyNote, Sunrise, Target } from 'lucide-react-native';
import { ReactNode, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { colors, hues, radius, space, type, ui } from '../../theme';
import { briefLabels, webLink } from './briefs';
import { EntryHeader } from './EntryCard';
import { BriefLine, BriefSection, dayName, Entry } from './logic';

type Look = { icon: LucideIcon; hue: string };

const looks: Record<(typeof briefLabels)[number], Look> = {
  Weather: { icon: CloudSun, hue: hues.weather },
  Calendar: { icon: CalendarDays, hue: hues.calendar },
  'To-dos': { icon: ListTodo, hue: hues.tasks },
  Goals: { icon: Target, hue: hues.tasks },
  Mail: { icon: Mail, hue: colors.dim },
  Jobs: { icon: Briefcase, hue: colors.dim },
  Gym: { icon: Dumbbell, hue: hues.gym },
  Food: { icon: Apple, hue: hues.food },
  'Carry over': { icon: CornerDownRight, hue: hues.journal },
  Notes: { icon: StickyNote, hue: hues.journal },
};

const plainLook: Look = { icon: FileText, hue: colors.dim };

const lookOf = (section: BriefSection): Look => (section.known ? (looks[section.label as keyof typeof looks] ?? plainLook) : plainLook);

function Row({ line, hue }: { line: BriefLine; hue: string }) {
  if (line.kind === 'text') {
    return (
      <Text selectable style={[type.body, { paddingVertical: space.xs }]}>
        {line.text}
      </Text>
    );
  }
  return (
    <View style={[ui.row, { gap: space.m, minHeight: 36, paddingVertical: space.xs }]}>
      <View style={{ width: 8, height: 8, borderRadius: radius.pill, backgroundColor: hue }} />
      <Text selectable style={[type.body, { flex: 1 }]}>
        {line.text}
      </Text>
    </View>
  );
}

export function WeatherCard({ section, footer }: { section: BriefSection; footer?: ReactNode }) {
  const [first, ...rest] = section.lines;
  return (
    <Card title="Weather" icon={CloudSun} hue={hues.weather}>
      {first ? (
        <Text selectable style={type.h2}>
          {first.text}
        </Text>
      ) : null}
      {rest.map((line, i) => (
        <Text key={i} selectable style={[type.dim, { marginTop: space.xs }]}>
          {line.text}
        </Text>
      ))}
      {footer}
    </Card>
  );
}

export function SectionCard({ section }: { section: BriefSection }) {
  if (section.known && section.label === 'Weather') return <WeatherCard section={section} />;
  const { icon, hue } = lookOf(section);
  return (
    <Card title={section.label || 'Brief'} icon={icon} hue={hue}>
      {section.lines.map((line, i) => (
        <Row key={i} line={line} hue={hue} />
      ))}
    </Card>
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
  return (
    <View>
      <Card>
        <EntryHeader title={dayName(entry.date, now)} name="Morning brief" icon={Sunrise} summary={entry.lines[0]} open={open} onToggle={() => setPicked(!open)} />
      </Card>
      {open ? (
        <View accessibilityLabel={`Morning brief for ${dayName(entry.date, now)}`}>
          {brief.sections.map((section, i) => (
            <SectionCard key={`${section.label}|${i}`} section={section} />
          ))}
          {page ? <Button title="Open full brief" icon={ExternalLink} kind="ghost" onPress={() => openPage(page)} style={{ marginBottom: space.m }} /> : null}
        </View>
      ) : null}
    </View>
  );
}
