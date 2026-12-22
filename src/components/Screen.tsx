import { useRouter, useScrollToTop } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { ReactNode, useRef } from 'react';
import { KeyboardAvoidingView, Pressable, RefreshControl, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space, tabBarSpace, touch, type, ui } from '../theme';
import { Shine } from './Shine';

type Props = {
  title: string;
  aside?: string;
  subtitle?: string;
  tab?: boolean;
  action?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  children: ReactNode;
};

const backInset = touch - space.m;

export function Screen({ title, aside, subtitle, tab, action, refreshing, onRefresh, children }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <KeyboardAvoidingView style={ui.screen} behavior="padding">
      <Shine />
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + space.m, paddingHorizontal: space.m, paddingBottom: insets.bottom + (tab ? tabBarSpace : space.xl) }}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.dim} colors={[colors.accentInk]} progressBackgroundColor={colors.accent} progressViewOffset={insets.top} /> : undefined}
      >
        <View style={{ marginBottom: space.m }}>
          <View style={[ui.row, { minHeight: touch, gap: space.m }]}>
            {tab ? null : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={back}
                style={({ pressed }) => ({ width: touch, height: touch, marginLeft: -space.m, marginRight: -space.m, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
              >
                <ChevronLeft size={24} color={colors.text} />
              </Pressable>
            )}
            <Text accessibilityRole="header" style={[type.title, { flex: 1 }]}>
              {aside ? `${title}, ` : title}
              {aside ? <Text style={{ color: colors.dim }}>{aside}</Text> : null}
            </Text>
            {action}
          </View>
          {subtitle ? <Text style={[type.caption, tab ? null : { marginLeft: backInset }]}>{subtitle}</Text> : null}
        </View>
        {children}
      </ScrollView>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: colors.bg, pointerEvents: 'none' }} />
    </KeyboardAvoidingView>
  );
}
