import { Link, Stack } from 'expo-router';
import { StyleSheet } from 'react-native';
import { strings } from "@/constants/strings";

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: strings.common.notFoundTitle }} />
      <ThemedView style={styles.container}>
        <ThemedText type="title">{strings.common.notFoundMessage}</ThemedText>
        <Link href="/" style={styles.link}>
          <ThemedText type="link">{strings.common.goHome}</ThemedText>
        </Link>
      </ThemedView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
  },
});
