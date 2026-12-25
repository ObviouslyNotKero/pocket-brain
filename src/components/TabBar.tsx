import { Tabs } from 'expo-router';
import { Apple, BookOpen, Clock3, Dumbbell, LucideIcon, Sun } from 'lucide-react-native';
import { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors, radius, space, stroke, tabBarSpace, touch, type } from '../theme';

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export const tabs: { name: string; label: string; icon: LucideIcon }[] = [
  { name: 'index', label: 'Today', icon: Sun },
  { name: 'gym', label: 'Gym', icon: Dumbbell },
  { name: 'food', label: 'Food', icon: Apple },
  { name: 'log', label: 'Day log', icon: Clock3 },
  { name: 'journal', label: 'Journal', icon: BookOpen },
];

function Fade({ height }: { height: number }) {
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height, pointerEvents: 'none' }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="tabBarFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.bg} stopOpacity={0} />
            <Stop offset="0.3" stopColor={colors.bg} stopOpacity={0.88} />
            <Stop offset="0.5" stopColor={colors.bg} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#tabBarFade)" />
      </Svg>
    </View>
  );
}

export function TabBar({ state, emitter, navigateToTab }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: insets.bottom + tabBarSpace, paddingBottom: insets.bottom + space.m, paddingHorizontal: space.m, justifyContent: 'flex-end', pointerEvents: 'box-none' }}>
      <Fade height={insets.bottom + tabBarSpace} />
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: colors.bg, borderRadius: radius.pill, borderWidth: stroke.hair, borderColor: colors.hairline, paddingHorizontal: space.s, paddingVertical: space.s }}>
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
              style={({ pressed }) => ({ flex: 1, minHeight: touch, alignItems: 'center', justifyContent: 'center', gap: space.xs, opacity: pressed ? 0.7 : 1 })}
            >
              <View style={{ paddingHorizontal: space.m, paddingVertical: space.xs, borderRadius: space.m, overflow: 'hidden', backgroundColor: focused ? colors.selected : 'transparent' }}>
                <tab.icon size={24} color={focused ? colors.text : colors.dim} strokeWidth={2} />
              </View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[type.small, focused ? { color: colors.text } : null]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
