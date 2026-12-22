import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { Button } from '../../components/Button';
import { ListRow } from '../../components/List';
import { haptic } from '../../lib/haptics';
import { clearCache, storageUsed, Usage } from '../../lib/usage';
import { useApp } from '../../state';
import { space } from '../../theme';
import { describeUsage } from './logic';

export function StorageRow() {
  const { setMessage } = useApp();
  const [usage, setUsage] = useState<Usage | null>(null);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    void storageUsed().then(setUsage);
  }, []);

  const clear = async () => {
    setClearing(true);
    const cleared = await clearCache().then(
      () => true,
      () => false,
    );
    setUsage(await storageUsed());
    setClearing(false);
    void haptic(cleared ? 'success' : 'reject');
    if (cleared) setMessage('Cache cleared. It loads again from Google.');
  };

  const ask = () =>
    Alert.alert('Clear cache?', 'This removes the copies of your Google data kept on this phone. They load again when you are online. Entries waiting to send are kept.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clear },
    ]);

  return (
    <View style={{ paddingBottom: space.s }}>
      <ListRow label="Storage" detail={usage ? describeUsage(usage) : undefined} />
      <Button title="Clear cache" kind="ghost" onPress={ask} disabled={clearing || !usage || usage.cache === 0} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}
