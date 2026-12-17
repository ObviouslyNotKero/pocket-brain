import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Toast } from './src/components/Toast';
import { Home } from './src/screens/Home';
import { Progress } from './src/screens/Progress';
import { Summary } from './src/screens/Summary';
import { Workout } from './src/screens/Workout';
import { AppProvider, useApp } from './src/state';
import { colors, ui } from './src/theme';

type Screen = { name: 'home' } | { name: 'workout' } | { name: 'progress' } | { name: 'summary'; id: string };

function Root() {
  const { ready } = useApp();
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const home = () => setScreen({ name: 'home' });

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen.name === 'home') return false;
      home();
      return true;
    });
    return () => sub.remove();
  }, [screen]);

  if (!ready) {
    return (
      <View style={[ui.screen, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.dim} />
      </View>
    );
  }

  return (
    <View style={ui.screen}>
      {screen.name === 'home' ? (
        <Home
          openWorkout={() => setScreen({ name: 'workout' })}
          openProgress={() => setScreen({ name: 'progress' })}
          openSummary={(id) => setScreen({ name: 'summary', id })}
        />
      ) : null}
      {screen.name === 'workout' ? <Workout back={home} finished={(id) => setScreen({ name: 'summary', id })} /> : null}
      {screen.name === 'progress' ? <Progress back={home} /> : null}
      {screen.name === 'summary' ? <Summary id={screen.id} back={home} /> : null}
      <Toast />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" />
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}
