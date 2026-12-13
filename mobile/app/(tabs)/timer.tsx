import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import TimerScreen from '@/components/screens/TimerScreen';

export default function TimerPage() {
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.container}>
      <TimerScreen />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
