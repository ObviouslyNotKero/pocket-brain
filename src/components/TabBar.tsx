import { Tabs } from 'expo-router';
import { Apple, BookOpen, Clock3, Dumbbell, LucideIcon, Sun } from 'lucide-react-native';
import { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius, space } from '../theme';

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export const tabs: { name: string; label: string; icon: LucideIcon }[] = [
  { name: 'index', label: 'Today', icon: Sun },
  { name: 'gym', label: 'Gym', icon: Dumbbell },
  { name: 'food', label: 'Food', icon: Apple },
  { name: 'log', label: 'Day log', icon: Clock3 },
  { name: 'journal', label: 'Journal', icon: BookOpen },
];

export function TabBar({ state, emitter, navigateToTab }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + space.m, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, padding: 6, gap: 2 }}>
        {state.routes.map((route, i) => {
          const tab = tabs.find((t) => t.name === route.name);
          if (!tab) return null;
          const focused = state.index === i;
          const press = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: focused }}
              onPress={press}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.s, height: 48, minWidth: 52, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: focused ? colors.raised : 'transparent', opacity: pressed ? 0.7 : 1 })}
            >
              <tab.icon size={22} color={focused ? colors.accent : colors.dim} />
              {focused ? <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.text }}>{tab.label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
