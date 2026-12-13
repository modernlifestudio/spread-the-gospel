import { Platform } from 'react-native';
export const C = { parchment: '#F5F0E6', ocean: '#DCE7F2', gold: '#D49B2A', amber: '#F2C14E', blue: '#1B365D', blueSoft: '#2C4E7E', white: '#FFFFFF', ink: '#1F2733', sub: '#5C6675', line: '#E3DCCB', dot: '#B9C6D6', drift: '#7A8796', danger: '#A6463A', green: '#3E7D5A' };
export const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' });
