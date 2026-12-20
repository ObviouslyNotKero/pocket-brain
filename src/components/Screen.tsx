import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { ReactNode } from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space, tabBarSpace, type, ui } from '../theme';
import { IconButton } from './Button';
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

export function Screen({ title, aside, subtitle, tab, action, refreshing, onRefresh, children }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <KeyboardAvoidingView style={ui.screen} behavior="padding">
      <Shine />
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + space.m, paddingHorizontal: space.l, paddingBottom: insets.bottom + (tab ? tabBarSpace : space.xxxl) }}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.dim} colors={[colors.ink]} progressBackgroundColor={colors.accent} progressViewOffset={insets.top} /> : undefined}
      >
        {tab ? null : <IconButton icon={ChevronLeft} label="Back" onPress={back} filled style={{ marginBottom: space.s }} />}
        <View style={[ui.row, { marginBottom: space.l, gap: space.m, minHeight: 44 }]}>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={type.h1}>
              {aside ? `${title}, ` : title}
              {aside ? <Text style={{ color: colors.dim }}>{aside}</Text> : null}
            </Text>
            {subtitle ? <Text style={type.dim}>{subtitle}</Text> : null}
          </View>
          {action}
        </View>
        {children}
      </ScrollView>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: colors.bg, pointerEvents: 'none' }} />
    </KeyboardAvoidingView>
  );
}
