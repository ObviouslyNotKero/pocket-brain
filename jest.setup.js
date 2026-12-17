jest.mock('./src/google', () => jest.requireActual('./src/google.web'));
jest.mock('./src/config', () => jest.requireActual('./src/config.web'));
jest.mock('./src/lib/net', () => jest.requireActual('./src/lib/net.web'));
jest.mock('expo-crypto', () => ({ randomUUID: () => require('crypto').randomUUID() }));
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
