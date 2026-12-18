// Original illustrations for IRAAVYA, drawn as vector art (no stock images, no licences needed).
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { C } from '../theme';

/** The IRAAVYA mark: a five-petal bloom with a crescent moon held inside. */
export function LogoMark({ size = 96, petals = 1 }: { size?: number; petals?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <LinearGradient id="lp" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F3D3C6" />
          <Stop offset="1" stopColor="#B76E79" />
        </LinearGradient>
        <LinearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F5E2CF" />
          <Stop offset="1" stopColor="#C9A27E" />
        </LinearGradient>
      </Defs>
      <G opacity={petals}>
        {[0, 72, 144, 216, 288].map((a) => (
          <Path key={a} d="M60 60 C46 44 46 22 60 12 C74 22 74 44 60 60Z" fill="url(#lp)" opacity={0.82} transform={`rotate(${a} 60 60)`} />
        ))}
      </G>
      <Circle cx="60" cy="60" r="15" fill="#FFFDFB" />
      <Path d="M66 50 A10 10 0 1 0 66 70 A12 12 0 0 1 66 50Z" fill="#D4AE8C" />
    </Svg>
  );
}

/** Line-art woman with flowers in her hair, used on the welcome screen. */
export function HeroWoman({ width = 280 }: { width?: number }) {
  const h = width * 1.05;
  return (
    <Svg width={width} height={h} viewBox="0 0 300 315">
      <Defs>
        <RadialGradient id="halo" cx="0.5" cy="0.45" r="0.55">
          <Stop offset="0" stopColor="#F6D9D2" stopOpacity="1" />
          <Stop offset="1" stopColor="#FBF5EF" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="hair" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7A574B" />
          <Stop offset="1" stopColor="#4A3530" />
        </LinearGradient>
        <LinearGradient id="dress" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#E8C4C0" />
          <Stop offset="1" stopColor="#D8A7A7" />
        </LinearGradient>
      </Defs>
      <Circle cx="150" cy="140" r="140" fill="url(#halo)" />
      {/* moon */}
      <Path d="M228 58 A26 26 0 1 0 228 110 A20 20 0 1 1 228 58Z" fill="#E8C9B0" opacity={0.9} />
      {/* hair back */}
      <Path d="M104 128 C92 70 140 44 170 56 C206 70 214 118 200 160 C194 188 204 214 218 236 C180 236 150 222 136 204 C116 180 110 156 104 128Z" fill="url(#hair)" />
      {/* face */}
      <Path d="M126 112 C126 84 146 70 164 74 C184 79 192 100 188 124 C185 146 172 162 156 164 C138 166 126 146 126 112Z" fill="#F2D3C4" />
      {/* hair front sweep */}
      <Path d="M122 116 C124 82 150 62 178 70 C194 76 200 92 196 104 C184 86 160 82 144 92 C134 98 128 108 122 116Z" fill="url(#hair)" />
      {/* closed eyes + smile */}
      <Path d="M144 118 Q150 122 156 118" stroke="#6B4E43" strokeWidth="2" fill="none" strokeLinecap="round" />
      <Path d="M168 116 Q174 120 180 116" stroke="#6B4E43" strokeWidth="2" fill="none" strokeLinecap="round" />
      <Path d="M158 142 Q164 147 171 142" stroke="#B76E79" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <Circle cx="146" cy="132" r="6" fill="#E8B4AC" opacity={0.6} />
      <Circle cx="182" cy="130" r="6" fill="#E8B4AC" opacity={0.6} />
      <Circle cx="163" cy="104" r="2" fill="#B76E79" />
      {/* neck + shoulders */}
      <Path d="M150 160 L150 184 C150 190 168 190 170 184 L168 158" fill="#F2D3C4" />
      <Path d="M88 300 C92 236 120 200 160 196 C204 200 228 238 232 300Z" fill="url(#dress)" />
      <Path d="M132 206 Q160 226 190 206" stroke="#FBF5EF" strokeWidth="3" fill="none" opacity={0.7} />
      {/* hair flowers */}
      {[
        [112, 92, 1],
        [104, 118, 0.8],
        [122, 72, 0.7],
      ].map(([x, y, s], i) => (
        <G key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <Ellipse key={a} cx="0" cy="-8" rx="6" ry="9" fill={i === 1 ? '#F6E4DF' : '#E8A8A8'} transform={`rotate(${a})`} />
          ))}
          <Circle cx="0" cy="0" r="4" fill="#C9A27E" />
        </G>
      ))}
      {/* leaves */}
      <Path d="M40 260 C60 220 90 214 96 230 C80 236 62 250 40 260Z" fill="#C9B09A" opacity={0.6} />
      <Path d="M260 250 C244 214 214 212 210 228 C226 232 244 242 260 250Z" fill="#C9B09A" opacity={0.6} />
    </Svg>
  );
}

export function Petal({ size = 18, color = C.pink }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d="M10 1 C16 5 16 13 10 19 C4 13 4 5 10 1Z" fill={color} />
    </Svg>
  );
}

export function Lotus({ size = 80 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.7} viewBox="0 0 120 84">
      <Path d="M60 80 C40 60 40 30 60 8 C80 30 80 60 60 80Z" fill="#E8C4C0" />
      <Path d="M60 80 C30 74 16 50 20 28 C42 36 56 56 60 80Z" fill="#D8A7A7" opacity={0.9} />
      <Path d="M60 80 C90 74 104 50 100 28 C78 36 64 56 60 80Z" fill="#D8A7A7" opacity={0.9} />
      <Path d="M60 80 C30 82 6 70 2 56 C24 52 46 62 60 80Z" fill="#EFD3CE" />
      <Path d="M60 80 C90 82 114 70 118 56 C96 52 74 62 60 80Z" fill="#EFD3CE" />
    </Svg>
  );
}

export function Branch({ width = 160, flip = false }: { width?: number; flip?: boolean }) {
  return (
    <Svg width={width} height={width * 0.5} viewBox="0 0 160 80" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Path d="M4 76 C40 60 80 40 150 8" stroke="#C9A27E" strokeWidth="1.6" fill="none" />
      {[
        [30, 64, -30],
        [52, 54, 20],
        [74, 44, -40],
        [96, 34, 25],
        [118, 24, -35],
      ].map(([x, y, r], i) => (
        <Ellipse key={i} cx={x} cy={y} rx="9" ry="4" fill="#D9C2AA" opacity={0.85} transform={`rotate(${r} ${x} ${y})`} />
      ))}
      <Circle cx="150" cy="8" r="5" fill="#E8A8A8" />
      <Circle cx="132" cy="18" r="3.5" fill="#E8C4C0" />
    </Svg>
  );
}

/** Small round illustration used as an empty-state picture. */
export function MoonGarden({ size = 160 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 160 160">
      <Circle cx="80" cy="80" r="76" fill="#F6E4DF" />
      <Path d="M100 40 A28 28 0 1 0 100 96 A22 22 0 1 1 100 40Z" fill="#E8C9B0" />
      <Path d="M20 130 C50 112 110 112 140 130 L140 156 L20 156Z" fill="#EFE3D3" />
      {[40, 64, 96, 120].map((x, i) => (
        <G key={x} transform={`translate(${x} ${118 - (i % 2) * 6})`}>
          <Path d="M0 0 L0 18" stroke="#C9A27E" strokeWidth="1.5" />
          {[0, 90, 180, 270].map((a) => (
            <Ellipse key={a} cx="0" cy="-5" rx="3.5" ry="5.5" fill={i % 2 ? '#E8A8A8' : '#D8A7A7'} transform={`rotate(${a})`} />
          ))}
        </G>
      ))}
    </Svg>
  );
}
