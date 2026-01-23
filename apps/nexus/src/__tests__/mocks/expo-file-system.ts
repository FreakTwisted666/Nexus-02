/**
 * Mock for expo-file-system (no vitest imports to avoid typeof errors)
 */

export const documentDirectory = 'file://document/';
export const cacheDirectory = 'file://cache/';

export const getInfoAsync = () =>
  Promise.resolve({
    exists: true,
    size: 1000,
    uri: '',
    modificationTime: 0,
  });

export const readAsStringAsync = () => Promise.resolve('file content');

export const writeAsStringAsync = () => Promise.resolve();

export const deleteAsync = () => Promise.resolve();

export const makeDirectoryAsync = () => Promise.resolve();

export const readDirectoryAsync = () => Promise.resolve([]);

export const copyAsync = () => Promise.resolve();

export const moveAsync = () => Promise.resolve();

export const downloadAsync = () =>
  Promise.resolve({
    uri: 'file://downloaded',
    status: 200,
    headers: {},
  });

export const uploadAsync = () =>
  Promise.resolve({
    status: 200,
    headers: {},
    body: '{}',
  });
