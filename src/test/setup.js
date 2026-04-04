import '@testing-library/jest-dom';
import { indexedDB, IDBKeyRange } from 'fake-indexeddb';

// Polyfill IndexedDB for jsdom
globalThis.indexedDB = indexedDB;
globalThis.IDBKeyRange = IDBKeyRange;
