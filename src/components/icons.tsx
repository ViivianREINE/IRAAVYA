import Svg, { Path } from 'react-native-svg';
import { C } from '../theme';

export function MicIcon({ color = C.rose, size = 22 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3z" fill={color} />
      <Path d="M6 11a6 6 0 0012 0M12 17v4M9 21h6" stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" />
    </Svg>
  );
}


export function SpeakerIcon({ color = C.muted, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 9h4l5-4v14l-5-4H4z" fill={color} />
      <Path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11" stroke={color} strokeWidth={1.6} fill="none" strokeLinecap="round" />
    </Svg>
  );
}
